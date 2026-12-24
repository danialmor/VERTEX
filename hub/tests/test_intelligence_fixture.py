"""Synthetic only: real Hub HMAC/auth and ephemeral SQLite ACL integration tests."""
import json
import os
import sys
import sqlite3
import tempfile
import time
import unittest
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
from server import Hub, DEF
from intelligence_fixture import install_fixture_schema, query

class ConnectorTest(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory()
        self.h=Hub(dict(DEF,data_dir=self.tmp.name,test_mode=True))
        self.addCleanup(self.tmp.cleanup);self.addCleanup(self.h.db.close)
        d=self.h.db
        for site in ('intelligence','msp-bi'):
            d.execute('INSERT INTO sites(slug,title,path,active) VALUES(?,?,?,1)',(site,site,'/'+site+'/'))
        for slug,site in [('intelligence','intelligence'),('project-control','msp-bi')]:
            d.execute('INSERT INTO modules(slug,name_fa,name_en,status,path,site) VALUES(?,?,?,?,?,?)',(slug,slug,slug,'live','/'+site+'/',site))
        mods=json.dumps(['intelligence','project-control'])
        for tid,tenant in [(1,'synthetic-a'),(2,'synthetic-b')]:
            d.execute('INSERT INTO tenants(id,code,name,status,perms) VALUES(?,?,?,?,?)',(tid,tenant,tenant,'active','{}'))
            d.execute('INSERT INTO subscriptions(tenant_id,modules,max_levels,status,ends) VALUES(?,?,3,?,?)',(tid,mods,'active',time.time()+10000))
            d.execute('INSERT INTO users(id,code,name,role,active,tv,tenant_id,level,mods,meta) VALUES(?,?,?,?,1,1,?,2,?,?)',(tid,'synthetic-user-'+str(tid),'Synthetic user','member',tid,mods,'{}'))
        install_fixture_schema(self.h)
        for tid,pid,planned,actual in [(1,'SAMPLE-A1',72,63),(1,'SAMPLE-A2',40,45),(2,'SAMPLE-B1',90,70),(2,'SAMPLE-A1',88,66)]:
            d.execute('INSERT INTO intelligence_fixture_progress VALUES(?,?,?,?,?,?,?,?,?)',(tid,pid,'Synthetic fixture',planned,actual,'demo-1','2026-01-15','2026-01-15','2026-01-15'))
        d.execute('INSERT INTO intelligence_fixture_acl VALUES(1,1,?,?)',('SAMPLE-A1','project.progress'))
        d.execute('INSERT INTO intelligence_fixture_acl VALUES(1,1,?,?)',('SAMPLE-A1','portfolio.summary'))
        d.execute('INSERT INTO intelligence_fixture_acl VALUES(2,2,?,?)',('SAMPLE-B1','project.progress'))
        self.user=dict(self.h.one('SELECT * FROM users WHERE id=1'))
        self.token=self.h.issue(self.user)
    def req(self,body=None,auth=None):
        if body is None:body={'operation':'project.progress','projectId':'SAMPLE-A1'}
        if auth is None:auth='Bearer '+self.token
        return query(self.h,auth,body)
    def test_hub_token_and_acl(self):
        a=self.req();self.assertTrue(a['ok']);self.assertEqual(a['result']['variancePoints'],-9);self.assertEqual(a['result']['evidence']['revision'],'demo-1');self.assertEqual(a['result']['evidence']['asOf'],'2026-01-15');self.assertTrue(a['correlationId'].startswith('req-'))
        for pid in ('SAMPLE-A2','SAMPLE-B1','SAMPLE-Z9'):
            self.assertEqual(self.req({'operation':'project.progress','projectId':pid})['status'],404)
        b=self.req({'operation':'portfolio.summary'});self.assertEqual([x['projectId'] for x in b['result']],['SAMPLE-A1'])
        self.assertNotIn('SAMPLE-B1',json.dumps(b));self.assertNotIn('synthetic-a',json.dumps(b))
        self.h.db.execute("DELETE FROM intelligence_fixture_acl WHERE operation='portfolio.summary'");self.assertEqual(self.req({'operation':'portfolio.summary'})['status'],403)
    def test_auth(self):
        expired=self.h.sign({'u':1,'tv':1,'exp':time.time()-5})
        for a in ('','token='+self.token,'Bearer bad','Bearer '+expired,'Bearer '+self.token[:-1]+'!'):
            self.assertEqual(self.req(auth=a)['status'],401)
        self.h.db.execute('UPDATE users SET tv=2 WHERE id=1');self.assertEqual(self.req()['status'],401)
        self.h.db.execute('UPDATE users SET tv=1,active=0 WHERE id=1');self.assertEqual(self.req()['status'],401)
    def test_rights(self):
        d=self.h.db
        d.execute("UPDATE tenants SET perms=? WHERE id=1",(json.dumps({'intelligence':{'view':1}}),));self.assertEqual(self.req()['status'],403)
        d.execute("UPDATE tenants SET perms='{}' WHERE id=1")
        d.execute("UPDATE users SET mods='[\"project-control\"]' WHERE id=1");self.assertEqual(self.req()['status'],403)
        d.execute('UPDATE users SET mods=?,meta=? WHERE id=1',(json.dumps(['intelligence','project-control']),json.dumps({'mc':True})));self.assertEqual(self.req()['status'],403)
        d.execute("UPDATE users SET meta='broken' WHERE id=1");self.assertEqual(self.req()['status'],503)
        d.execute("UPDATE users SET meta='{}',role='owner' WHERE id=1")
        d.execute("DELETE FROM intelligence_fixture_acl WHERE tenant_id=1 AND user_id=1 AND operation='project.progress'");self.assertEqual(self.req()['status'],404)
        d.execute("UPDATE subscriptions SET ends=0.1 WHERE tenant_id=1");self.assertEqual(self.req()['status'],403)
    def test_input_and_audit(self):
        for body in ({'operation':'write'},{'operation':'project.progress','projectId':'SAMPLE-A1','tenant':2},{'operation':'project.progress','projectId':'SAMPLE-A1','role':'owner'},{'operation':'portfolio.summary','projectId':'SAMPLE-A1'},[]):self.assertEqual(self.req(body)['status'],400)
        self.assertTrue(self.req()['ok'])
        logs=[dict(r) for r in self.h.db.execute('SELECT * FROM intelligence_fixture_audit')];self.assertEqual(len(logs),6);self.assertNotIn(self.token,json.dumps(logs));self.assertNotIn('Synthetic fixture',json.dumps(logs));self.assertNotIn('SAMPLE-A1',json.dumps(logs))
        self.assertEqual(len({r['correlation_id'] for r in logs}),6)
        self.h.db.execute('DROP TABLE intelligence_fixture_audit');self.assertEqual(self.req()['status'],503)
    def test_evidence(self):
        d=self.h.db
        for field,val in [('actual_as_of','2026-01-16'),('planned_as_of','2026-01-16'),('revision',''),('actual',101),('as_of','2026-02-30')]:
            d.execute('UPDATE intelligence_fixture_progress SET '+field+'=? WHERE tenant_id=1 AND project_id=?',(val,'SAMPLE-A1'))
            self.assertEqual(self.req()['status'],503)
            d.execute('UPDATE intelligence_fixture_progress SET actual_as_of=?,planned_as_of=?,as_of=?,revision=?,actual=63 WHERE tenant_id=1',('2026-01-15','2026-01-15','2026-01-15','demo-1'))
        d.execute("UPDATE intelligence_fixture_progress SET planned=NULL WHERE tenant_id=1");self.assertIsNone(self.req()['result']['variancePoints']);self.assertEqual(self.req()['result']['reason'],'missing-progress-value')
    def test_tenant_trigger_and_no_bypass(self):
        with self.assertRaises(sqlite3.IntegrityError):self.h.db.execute('INSERT INTO intelligence_fixture_acl VALUES(2,1,?,?)',('SAMPLE-B1','project.progress'))
        with self.assertRaises(sqlite3.IntegrityError):self.h.db.execute('UPDATE intelligence_fixture_acl SET tenant_id=2 WHERE tenant_id=1 AND user_id=1')
        self.h.db.execute('UPDATE users SET tenant_id=2 WHERE id=1');self.assertEqual(self.req()['status'],404)
        self.h.cfg['test_mode']=False;self.assertEqual(self.req()['status'],503)
        with self.assertRaises(RuntimeError):install_fixture_schema(self.h)
    def test_same_project_id_two_tenants(self):
        d=self.h.db; d.execute('INSERT INTO intelligence_fixture_acl VALUES(2,2,?,?)',('SAMPLE-A1','project.progress'))
        b=dict(self.h.one('SELECT * FROM users WHERE id=2'));tb=self.h.issue(b)
        x=self.req();y=self.req(auth='Bearer '+tb)
        self.assertEqual(x['result']['actual'],63);self.assertEqual(y['result']['actual'],66)
        self.assertNotEqual(x['correlationId'],y['correlationId'])
    def test_module_missing_and_cap(self):
        d=self.h.db
        for i in range(2,102):d.execute('INSERT INTO intelligence_fixture_acl VALUES(1,1,?,?)',('SAMPLE-A'+str(i),'portfolio.summary'))
        self.assertEqual(self.req({'operation':'portfolio.summary'})['code'],'portfolio-scope-too-large')
        d.execute("UPDATE sites SET active=0 WHERE slug='intelligence'");self.assertEqual(self.req()['status'],403)
        d.execute("UPDATE sites SET active=1 WHERE slug='intelligence'")
        d.execute("DELETE FROM modules WHERE slug='intelligence'");self.assertEqual(self.req()['status'],403)
    def test_transaction_isolation(self):
        d=self.h.db; d.execute('BEGIN IMMEDIATE')
        try:self.assertEqual(self.req()['status'],503)
        finally:d.execute('ROLLBACK')
        self.assertTrue(self.req()['ok'])
    def test_project_grant_revocation(self):
        self.h.db.execute("DELETE FROM intelligence_fixture_acl WHERE tenant_id=1 AND user_id=1 AND operation='project.progress'")
        self.assertEqual(self.req()['status'],404)
        self.assertTrue(self.req({'operation':'portfolio.summary'})['ok'])
    def test_no_route_or_implicit_migration(self):
        with tempfile.TemporaryDirectory() as tmp:
            h=Hub(dict(DEF,data_dir=tmp,test_mode=True))
            try:
                self.assertIsNone(h.one("SELECT name FROM sqlite_master WHERE name='intelligence_fixture_acl'"))
                self.assertIsNone(h.module('intelligence'))
                self.assertEqual(query(h,'',{})['status'],503)
            finally:h.db.close()

if __name__=='__main__':unittest.main()
