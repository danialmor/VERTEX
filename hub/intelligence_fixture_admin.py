"""Ephemeral Intelligence ACL management and mapped reads; no live route."""
import json
import re
import secrets
import time
import uuid
from intelligence_fixture import PID,TEN,OPS,deny,safe_date,valid_metric,_read

DIM=re.compile(r'[0-9]{3,6}\Z')
SCHEMA='''
CREATE TABLE intelligence_fixture_manager(
 tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 PRIMARY KEY(tenant_id,user_id));
CREATE TRIGGER intelligence_fixture_manager_insert BEFORE INSERT ON intelligence_fixture_manager
 WHEN NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.user_id AND tenant_id=NEW.tenant_id AND role='owner')
 BEGIN SELECT RAISE(ABORT,'manager-owner-mismatch'); END;
CREATE TRIGGER intelligence_fixture_manager_update BEFORE UPDATE OF tenant_id,user_id ON intelligence_fixture_manager
 WHEN NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.user_id AND tenant_id=NEW.tenant_id AND role='owner')
 BEGIN SELECT RAISE(ABORT,'manager-owner-mismatch'); END;
CREATE TABLE intelligence_fixture_mapping(
 tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL,
 dim_code NOT NULL CHECK(typeof(dim_code)='text' AND length(dim_code) BETWEEN 3 AND 6 AND dim_code NOT GLOB '*[^0-9]*'),
 technical_uuid TEXT, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 PRIMARY KEY(tenant_id,project_id));
CREATE UNIQUE INDEX intelligence_fixture_dim_unique ON intelligence_fixture_mapping(tenant_id,CAST(dim_code AS INTEGER));
CREATE UNIQUE INDEX intelligence_fixture_uuid_unique ON intelligence_fixture_mapping(tenant_id,lower(technical_uuid)) WHERE technical_uuid IS NOT NULL;
-- Canonical identity cannot be retargeted while retaining a stable project ID.
CREATE TRIGGER intelligence_fixture_mapping_immutable BEFORE UPDATE OF tenant_id,project_id,dim_code,technical_uuid ON intelligence_fixture_mapping
 WHEN NEW.tenant_id!=OLD.tenant_id OR NEW.project_id!=OLD.project_id OR NEW.dim_code!=OLD.dim_code
   OR NEW.technical_uuid IS NOT OLD.technical_uuid
 BEGIN SELECT RAISE(ABORT,'mapping-identity-immutable'); END;
-- Withdrawal destroys old grants. A future activation needs explicit re-grant.
CREATE TRIGGER intelligence_fixture_mapping_retire AFTER UPDATE OF active ON intelligence_fixture_mapping
 WHEN OLD.active=1 AND NEW.active=0
 BEGIN DELETE FROM intelligence_fixture_acl WHERE tenant_id=OLD.tenant_id AND project_id=OLD.project_id; END;
CREATE TRIGGER intelligence_fixture_mapping_delete AFTER DELETE ON intelligence_fixture_mapping
 BEGIN DELETE FROM intelligence_fixture_acl WHERE tenant_id=OLD.tenant_id AND project_id=OLD.project_id; END;
CREATE TABLE intelligence_fixture_admin_audit(
 correlation_id TEXT PRIMARY KEY, ts REAL NOT NULL, actor_id INTEGER, tenant_id INTEGER,
 action TEXT NOT NULL, target_user_id INTEGER, project_id TEXT, operation TEXT,
 changed INTEGER NOT NULL, status INTEGER NOT NULL);
'''

def install_admin_schema(hub):
    if hub.cfg.get('test_mode') is not True:raise RuntimeError('fixture-only')
    with hub.lock:
        if hub.db.in_transaction:raise RuntimeError('fixture transaction active')
        try:hub.db.executescript('BEGIN IMMEDIATE;\n'+SCHEMA+'\nCOMMIT;')
        except Exception:
            if hub.db.in_transaction:hub.db.execute('ROLLBACK')
            raise

def mapping_guard(hub,tid,pid):
    m=hub.one('SELECT dim_code,technical_uuid,active FROM intelligence_fixture_mapping WHERE tenant_id=? AND project_id=?',(tid,pid))
    if not m or m['active']!=1 or not isinstance(m['dim_code'],str) or not DIM.fullmatch(m['dim_code']):return False
    if m['technical_uuid'] is not None:
        try:
            if str(uuid.UUID(m['technical_uuid']))!=m['technical_uuid']:return False
        except (ValueError,TypeError,AttributeError):return False
    return True

def source_ok(hub,tid,pid):
    r=hub.one('SELECT name,revision,as_of,planned_as_of,actual_as_of,planned,actual FROM intelligence_fixture_progress WHERE tenant_id=? AND project_id=?',(tid,pid))
    return bool(r and r['name'] and len(r['name'])<=160 and r['revision'] and len(r['revision'])<=80 and safe_date(r['as_of']) and r['planned_as_of']==r['as_of']==r['actual_as_of'] and valid_metric(r['planned']) and valid_metric(r['actual']))

def pin_ok(hub,u):
    m=json.loads(u.get('meta') or '{}')
    return isinstance(m,dict) and ('mc' not in m or m['mc'] is False) and not hub.mc(u)

def module_views(hub,u):
    rights=hub.uperms(u) or {}
    for slug,site in [('intelligence','intelligence'),('project-control','msp-bi')]:
        m=hub.module(slug)
        if not hub.one('SELECT 1 FROM sites WHERE slug=? AND active=1',(site,)) or not m or m['site']!=site or m['status']!='live' or rights.get(slug,{}).get('view') is not True or not hub.can(u,site,False):return False
    return True

def _manage(hub,authorization,body,meta):
    if not isinstance(authorization,str) or not authorization.startswith('Bearer ') or not authorization[7:].strip() or len(authorization)>8192:return deny(401,'authentication-required')
    u=hub.verify(authorization[7:])
    if not u or not u.get('active'):return deny(401,'authentication-required')
    tid=u.get('tenant_id');uid=u.get('id')
    t=hub.one('SELECT code FROM tenants WHERE id=?',(tid,)) if tid else None
    if not t or not uid or not TEN.fullmatch(t['code']) or not TEN.fullmatch(str(u.get('code',''))) or not hub.sub_ok(tid) or u['role']!='owner' or not pin_ok(hub,u) or not module_views(hub,u):return deny(403,'management-required')
    meta.update(actor_id=uid,tenant_id=tid)
    if not hub.one('SELECT 1 FROM intelligence_fixture_manager WHERE tenant_id=? AND user_id=?',(tid,uid)):return deny(403,'management-required')
    if type(body) is not dict or set(body)!={'action','targetUserId','projectId','operation'}:return deny(400,'invalid-request')
    action=body['action'];target=body['targetUserId'];pid=body['projectId'];op=body['operation']
    if action not in ('grant','revoke') or type(target) is not int or target<=0 or type(pid) is not str or not PID.fullmatch(pid) or op not in OPS:return deny(400,'invalid-request')
    meta.update(action=action,operation=op)
    if target==uid:return deny(403,'self-management-denied')
    raw=hub.one('SELECT * FROM users WHERE id=? AND tenant_id=?',(target,tid))
    if not raw:return deny(404,'target-unavailable')
    target_user=dict(raw)
    if not TEN.fullmatch(str(target_user.get('code',''))):return deny(404,'target-unavailable')
    meta.update(target_user_id=target,project_id=pid)
    if action=='grant':
        if not target_user.get('active') or target_user['role']=='service' or not pin_ok(hub,target_user) or not module_views(hub,target_user):return deny(403,'target-access-required')
        if not mapping_guard(hub,tid,pid) or not source_ok(hub,tid,pid):return deny(404,'project-unavailable')
        cur=hub.db.execute('INSERT INTO intelligence_fixture_acl(tenant_id,user_id,project_id,operation) VALUES(?,?,?,?) ON CONFLICT(tenant_id,user_id,project_id,operation) DO NOTHING',(tid,target,pid,op))
    else:
        # Cleanup exact tenant grant, even if target lost access or mapping/source retired.
        cur=hub.db.execute('DELETE FROM intelligence_fixture_acl WHERE tenant_id=? AND user_id=? AND project_id=? AND operation=?',(tid,target,pid,op))
    changed=cur.rowcount==1;meta['changed']=int(changed)
    return {'ok':True,'status':200,'mode':'synthetic','action':action,'changed':changed}

def _transaction(hub,authorization,body,management):
    correlation='req-'+secrets.token_urlsafe(18)
    def failed():return {**deny(503,'connector-unavailable'),'correlationId':correlation}
    if hub.cfg.get('test_mode') is not True:return failed()
    meta={'actor_id':None,'tenant_id':None,'action':'unvalidated','target_user_id':None,'project_id':None,'operation':'unvalidated','changed':0}
    with hub.lock:
        if hub.db.in_transaction:return failed()
        began=False
        try:
            hub.db.execute('BEGIN IMMEDIATE');began=True
            # Any unexpected exception rolls back writes; never commit partial management state.
            out=_manage(hub,authorization,body,meta) if management else _read(hub,authorization,body,meta,mapping_guard=mapping_guard)
            if management:hub.db.execute('INSERT INTO intelligence_fixture_admin_audit VALUES(?,?,?,?,?,?,?,?,?,?)',(correlation,time.time(),meta['actor_id'],meta['tenant_id'],meta['action'],meta['target_user_id'],meta['project_id'],meta['operation'],meta['changed'],out['status']))
            else:hub.db.execute('INSERT INTO intelligence_fixture_audit VALUES(?,?,?,?,?,?)',(correlation,time.time(),meta['actor_id'],meta['tenant_id'],meta['operation'],out['status']))
            hub.db.execute('COMMIT');began=False
            return {**out,'correlationId':correlation}
        except Exception:
            if began and hub.db.in_transaction:
                try:hub.db.execute('ROLLBACK')
                except Exception:pass
            return failed()

def manage_grant(hub,authorization,body):return _transaction(hub,authorization,body,True)
def query_managed(hub,authorization,body):return _transaction(hub,authorization,body,False)
