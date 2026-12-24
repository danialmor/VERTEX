"""Test-only Intelligence ACL on ephemeral Hub. Never register a live route."""
import json
import math
import re
import secrets
import time
from datetime import date

PID=re.compile(r'SAMPLE-[A-Z][0-9]{1,3}\Z')
TEN=re.compile(r'synthetic-[a-z0-9-]{1,40}\Z')
OPS=('project.progress','portfolio.summary')
SCHEMA='''
CREATE TABLE intelligence_fixture_acl(
 tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL, operation TEXT NOT NULL CHECK(operation IN ('project.progress','portfolio.summary')),
 PRIMARY KEY(tenant_id,user_id,project_id,operation));
CREATE TABLE intelligence_fixture_progress(
 tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
 project_id TEXT NOT NULL, name TEXT NOT NULL, planned REAL, actual REAL,
 revision TEXT NOT NULL, as_of TEXT NOT NULL, planned_as_of TEXT NOT NULL, actual_as_of TEXT NOT NULL,
 PRIMARY KEY(tenant_id,project_id));
CREATE TABLE intelligence_fixture_audit(
 correlation_id TEXT PRIMARY KEY, ts REAL NOT NULL, actor_id INTEGER, tenant_id INTEGER,
 operation TEXT NOT NULL, status INTEGER NOT NULL);
CREATE TRIGGER intelligence_fixture_acl_tenant_insert BEFORE INSERT ON intelligence_fixture_acl
 WHEN NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.user_id AND tenant_id=NEW.tenant_id)
 BEGIN SELECT RAISE(ABORT,'tenant-user-mismatch'); END;
CREATE TRIGGER intelligence_fixture_acl_tenant_update BEFORE UPDATE OF tenant_id,user_id ON intelligence_fixture_acl
 WHEN NOT EXISTS (SELECT 1 FROM users WHERE id=NEW.user_id AND tenant_id=NEW.tenant_id)
 BEGIN SELECT RAISE(ABORT,'tenant-user-mismatch'); END;
'''

def install_fixture_schema(hub):
    # Explicit test setup only. Never call from Hub.__init__/deployment.
    if hub.cfg.get('test_mode') is not True: raise RuntimeError('fixture-only')
    with hub.lock:
        if hub.db.in_transaction: raise RuntimeError('fixture transaction active')
        try:
            hub.db.executescript('BEGIN IMMEDIATE;\n'+SCHEMA+'\nCOMMIT;')
        except Exception:
            if hub.db.in_transaction: hub.db.execute('ROLLBACK')
            raise

def deny(status,code):
    return {'ok':False,'status':status,'code':code,'mode':'synthetic'}

def safe_date(s):
    return isinstance(s,str) and date.fromisoformat(s).isoformat()==s

def valid_metric(v):
    return v is None or type(v) in (float,int) and math.isfinite(v) and 0<=v<=100

def _read(hub,authorization,body,meta,mapping_guard=None):
    if not isinstance(authorization,str) or not authorization.startswith('Bearer ') or not authorization[7:].strip() or len(authorization)>8192:
        return deny(401,'authentication-required')
    u=hub.verify(authorization[7:])
    if not u or not u.get('active'): return deny(401,'authentication-required')
    tid=u.get('tenant_id'); uid=u.get('id')
    if not tid or not uid or not hub.sub_ok(tid): return deny(403,'permission-required')
    tenant=hub.one('SELECT code FROM tenants WHERE id=?',(tid,))
    if not tenant or not TEN.fullmatch(tenant['code']) or not TEN.fullmatch(str(u.get('code',''))):
        return deny(403,'fixture-scope-required')
    # Hub.mc on malformed meta returns False; independently reject malformed flags.
    um=json.loads(u.get('meta') or '{}')
    if not isinstance(um,dict) or ('mc' in um and um['mc'] is not False) or hub.mc(u): return deny(403,'permission-required')
    meta.update(actor_id=uid,tenant_id=tid)
    permissions=hub.uperms(u) or {}
    for slug,site in [('intelligence','intelligence'),('project-control','msp-bi')]:
        module=hub.module(slug)
        active_site=hub.one('SELECT 1 FROM sites WHERE slug=? AND active=1',(site,))
        if (not active_site or not module or module['site']!=site or module['status']!='live' or permissions.get(slug,{}).get('view') is not True or not hub.can(u,site,False)):
            return deny(403,'module-view-required')
    if type(body) is not dict or set(body)-{'operation','projectId'}: return deny(400,'invalid-request')
    op=body.get('operation')
    if op not in OPS: return deny(400,'operation-not-supported')
    meta['operation']=op
    # Stable numeric tenant/user, exact operation grant; no role/owner/admin fallback.
    if op=='project.progress':
        pid=body.get('projectId')
        if not isinstance(pid,str) or not PID.fullmatch(pid): return deny(400,'invalid-project-id')
        grant=hub.one('SELECT 1 FROM intelligence_fixture_acl WHERE tenant_id=? AND user_id=? AND project_id=? AND operation=?',(tid,uid,pid,op))
        if not grant: return deny(404,'project-unavailable')
        ids=[pid]
    else:
        if 'projectId' in body: return deny(400,'invalid-request')
        grants=hub.all('SELECT project_id FROM intelligence_fixture_acl WHERE tenant_id=? AND user_id=? AND operation=? ORDER BY project_id LIMIT 101',(tid,uid,op))
        if not grants: return deny(403,'operation-not-granted')
        if len(grants)>100: return deny(403,'portfolio-scope-too-large')
        ids=[g['project_id'] for g in grants]
    rows=[]
    for pid in ids:
        if not isinstance(pid,str) or not PID.fullmatch(pid): return deny(503,'connector-unavailable')
        if mapping_guard is not None and not mapping_guard(hub,tid,pid): return deny(404,'project-unavailable')
        r=hub.one('SELECT project_id,name,planned,actual,revision,as_of,planned_as_of,actual_as_of FROM intelligence_fixture_progress WHERE tenant_id=? AND project_id=?',(tid,pid))
        if not r:return deny(404,'project-unavailable')
        if (not r['name'] or len(r['name'])>160 or not r['revision'] or len(r['revision'])>80 or not safe_date(r['as_of']) or r['planned_as_of']!=r['as_of'] or r['actual_as_of']!=r['as_of'] or not valid_metric(r['planned']) or not valid_metric(r['actual'])):
            return deny(503,'connector-unavailable')
        variance=None if r['planned'] is None or r['actual'] is None else round(r['actual']-r['planned'],6)
        result={'projectId':pid,'name':r['name'],'planned':r['planned'],'actual':r['actual'],'variancePoints':variance,'evidence':{'projectId':pid,'source':'synthetic-project-control','revision':r['revision'],'asOf':r['as_of']}}
        if variance is None:result['reason']='missing-progress-value'
        rows.append(result)
    return {'ok':True,'status':200,'mode':'synthetic','operation':op,'result':rows[0] if op=='project.progress' else rows}

def query(hub,authorization,body):
    # No entry route; caller can only supply actual Authorization header in a future test transport.
    correlation='req-'+secrets.token_urlsafe(18)
    def failed(): return {**deny(503,'connector-unavailable'),'correlationId':correlation}
    if hub.cfg.get('test_mode') is not True:return failed()
    meta={'actor_id':None,'tenant_id':None,'operation':'unvalidated'}
    with hub.lock:
        if hub.db.in_transaction:return failed()
        began=False
        try:
            hub.db.execute('BEGIN IMMEDIATE');began=True
            try:out=_read(hub,authorization,body,meta)
            except Exception:out=deny(503,'connector-unavailable')
            # Audit before releasing any response. No request/body/token/source/private data.
            hub.db.execute('INSERT INTO intelligence_fixture_audit VALUES (?,?,?,?,?,?)',(correlation,time.time(),meta['actor_id'],meta['tenant_id'],meta['operation'],out['status']))
            hub.db.execute('COMMIT');began=False
            return {**out,'correlationId':correlation}
        except Exception:
            if began:
                try:hub.db.execute('ROLLBACK')
                except Exception:pass
            return failed()
