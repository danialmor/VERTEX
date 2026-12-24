"""Authenticated synthetic grant lifecycle tests against actual ephemeral Hub."""
import json
import sqlite3
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
import test_intelligence_fixture as base
from intelligence_fixture_admin import install_admin_schema,manage_grant,query_managed

class AdminLifecycleTest(unittest.TestCase):
    def setUp(self):
        base.ConnectorTest.setUp(self)
        self.d=self.h.db;install_admin_schema(self.h)
        mods=json.dumps(['intelligence','project-control'])
        for uid,tid in [(3,1),(4,2),(5,1)]:
            self.d.execute('INSERT INTO users(id,code,name,role,active,tv,tenant_id,level,mods,meta) VALUES(?,?,?,?,1,1,?,1,?,?)',(uid,'synthetic-owner-'+str(uid),'Synthetic owner','owner',tid,mods,'{}'))
        self.d.execute('INSERT INTO intelligence_fixture_manager VALUES(1,3)')
        self.d.execute('INSERT INTO intelligence_fixture_manager VALUES(2,4)')
        for tid,pid,code in [(1,'SAMPLE-A1','003'),(1,'SAMPLE-A2','004'),(2,'SAMPLE-B1','004'),(2,'SAMPLE-A1','003')]:
            self.d.execute('INSERT INTO intelligence_fixture_mapping(tenant_id,project_id,dim_code) VALUES(?,?,?)',(tid,pid,code))
        self.owner=self.auth(3)
    def auth(self,uid):return 'Bearer '+self.h.issue(dict(self.h.one('SELECT * FROM users WHERE id=?',(uid,))))
    def manage(self,action='grant',target=1,pid='SAMPLE-A2',op='project.progress',auth=None,extra=None):
        body={'action':action,'targetUserId':target,'projectId':pid,'operation':op};body.update(extra or {})
        return manage_grant(self.h,self.owner if auth is None else auth,body)
    def read(self,pid='SAMPLE-A2',uid=1):return query_managed(self.h,self.auth(uid),{'operation':'project.progress','projectId':pid})
    def count(self,pid='SAMPLE-A2',tid=1,uid=1,op='project.progress'):
        return self.d.execute('SELECT COUNT(*) FROM intelligence_fixture_acl WHERE tenant_id=? AND user_id=? AND project_id=? AND operation=?',(tid,uid,pid,op)).fetchone()[0]
    def test_grant_revoke_idempotency(self):
        self.assertEqual(self.read()['status'],404)
        self.assertTrue(self.manage()['changed']);self.assertFalse(self.manage()['changed']);self.assertEqual(self.count(),1)
        self.assertEqual(self.read()['result']['actual'],45)
        self.assertTrue(self.manage('revoke')['changed']);self.assertFalse(self.manage('revoke')['changed']);self.assertEqual(self.count(),0);self.assertEqual(self.read()['status'],404)
    def test_owner_authority_and_cross_tenant(self):
        self.assertEqual(self.manage(auth=self.auth(1))['status'],403);self.assertEqual(self.manage(auth=self.auth(5))['status'],403)
        self.assertEqual(self.manage(auth='Bearer invalid')['status'],401);self.assertEqual(self.manage(target=3)['status'],403)
        expired=self.h.sign({'u':3,'tv':1,'exp':time.time()-10})
        self.assertEqual(self.manage(auth='Bearer '+expired)['status'],401)
        self.d.execute('UPDATE users SET tv=2 WHERE id=3');self.assertEqual(self.manage()['status'],401)
        self.d.execute('UPDATE users SET tv=1 WHERE id=3')
        self.assertEqual(self.manage(target=2,pid='SAMPLE-A1')['status'],404)
        self.assertEqual(self.manage(extra={'tenant':2})['status'],400)
        self.assertTrue(self.manage(auth=self.auth(4),target=2,pid='SAMPLE-A1')['changed']);self.assertEqual(self.read('SAMPLE-A1',2)['result']['actual'],66);self.assertEqual(self.read('SAMPLE-A1',1)['result']['actual'],63)
        self.d.execute("UPDATE users SET role='member' WHERE id=3");self.assertEqual(self.manage()['status'],403)
    def test_target_access_and_retired_mapping(self):
        self.assertTrue(self.manage()['changed']);self.d.execute('UPDATE users SET active=0 WHERE id=1');self.assertEqual(self.manage()['status'],403);self.assertTrue(self.manage('revoke')['changed']);self.d.execute('UPDATE users SET active=1 WHERE id=1');self.assertEqual(self.read()['status'],404)
        self.assertTrue(self.manage()['changed']);self.d.execute("UPDATE intelligence_fixture_mapping SET active=0 WHERE tenant_id=1 AND project_id='SAMPLE-A2'");self.assertEqual(self.read()['status'],404);self.assertEqual(self.manage()['status'],404)
        self.assertEqual(self.count(),0)
        self.d.execute("UPDATE intelligence_fixture_mapping SET active=1 WHERE tenant_id=1 AND project_id='SAMPLE-A2'");self.assertEqual(self.read()['status'],404)
        self.assertTrue(self.manage()['changed'])
        self.d.execute("DELETE FROM intelligence_fixture_progress WHERE tenant_id=1 AND project_id='SAMPLE-A2'");self.assertTrue(self.manage('revoke')['changed']);self.assertEqual(self.read()['status'],404)
    def test_mapping_exact_and_denied_before_source(self):
        self.assertEqual(self.d.execute("SELECT dim_code FROM intelligence_fixture_mapping WHERE tenant_id=1 AND project_id='SAMPLE-A1'").fetchone()[0],'003')
        with self.assertRaises(sqlite3.IntegrityError):self.d.execute("INSERT INTO intelligence_fixture_mapping(tenant_id,project_id,dim_code) VALUES(1,'SAMPLE-A3','0003')")
        with self.assertRaises(sqlite3.IntegrityError):self.d.execute("INSERT INTO intelligence_fixture_mapping(tenant_id,project_id,dim_code) VALUES(1,'SAMPLE-A3','A03')")
        with self.assertRaises(sqlite3.IntegrityError):self.d.execute("INSERT INTO intelligence_fixture_mapping(tenant_id,project_id,dim_code) VALUES(1,'SAMPLE-A3',123)")
        self.assertTrue(self.manage()['changed']);self.d.execute("DELETE FROM intelligence_fixture_mapping WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.assertEqual(self.count(),0)
        # Simulate a legacy stale grant, so the mapped read guard itself is exercised.
        self.d.execute("INSERT INTO intelligence_fixture_acl VALUES(1,1,'SAMPLE-A2','project.progress')")
        seen=[];self.d.set_trace_callback(seen.append)
        try:self.assertEqual(self.read()['status'],404)
        finally:self.d.set_trace_callback(None)
        self.assertFalse(any('intelligence_fixture_progress' in sql for sql in seen));self.assertTrue(self.manage('revoke')['changed'])
    def test_audit_and_transaction(self):
        self.assertTrue(self.manage()['changed']);rows=[dict(r) for r in self.d.execute('SELECT * FROM intelligence_fixture_admin_audit')];self.assertEqual(len(rows),1);self.assertEqual(rows[0]['changed'],1);self.assertNotIn(self.owner,json.dumps(rows));self.assertNotIn('Synthetic fixture',json.dumps(rows))
        self.d.execute('BEGIN IMMEDIATE')
        try:self.assertEqual(self.manage('revoke')['status'],503);self.assertEqual(self.count(),1);self.assertTrue(self.d.in_transaction)
        finally:self.d.execute('ROLLBACK')
        self.d.execute('DROP TABLE intelligence_fixture_admin_audit');self.assertEqual(self.manage('revoke')['status'],503);self.assertEqual(self.count(),1)
    def test_concurrent_idempotent_changes(self):
        with ThreadPoolExecutor(max_workers=4) as exe:grants=list(exe.map(lambda _:self.manage(),range(4)))
        self.assertTrue(all(x['ok'] for x in grants));self.assertEqual(sum(x['changed'] for x in grants),1);self.assertEqual(self.count(),1)
        with ThreadPoolExecutor(max_workers=4) as exe:revokes=list(exe.map(lambda _:self.manage('revoke'),range(4)))
        self.assertTrue(all(x['ok'] for x in revokes));self.assertEqual(sum(x['changed'] for x in revokes),1);self.assertEqual(self.count(),0)
    def test_module_and_pin_rights(self):
        self.d.execute('UPDATE users SET meta=? WHERE id=3',(json.dumps({'mc':True}),));self.assertEqual(self.manage()['status'],403);self.d.execute("UPDATE users SET meta='{}' WHERE id=3")
        self.d.execute('UPDATE users SET mods=? WHERE id=1',(json.dumps(['intelligence']),));self.assertEqual(self.manage()['status'],403)
        self.d.execute('UPDATE subscriptions SET ends=0.1 WHERE tenant_id=1');self.assertEqual(self.manage()['status'],403)
    def test_invalid_mapping_uuid_and_source(self):
        self.d.execute("DELETE FROM intelligence_fixture_mapping WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.d.execute("INSERT INTO intelligence_fixture_mapping VALUES(1,'SAMPLE-A2','004','invalid',1)")
        self.assertEqual(self.manage()['status'],404)
        self.d.execute("DELETE FROM intelligence_fixture_mapping WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.d.execute("INSERT INTO intelligence_fixture_mapping VALUES(1,'SAMPLE-A2','004','12345678-1234-1234-1234-123456789abc',1)")
        self.d.execute("UPDATE intelligence_fixture_progress SET actual_as_of='2026-01-16' WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.assertEqual(self.manage()['status'],404)
        self.d.execute("UPDATE intelligence_fixture_progress SET actual_as_of='2026-01-15' WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.assertTrue(self.manage()['changed'])
        with self.assertRaises(sqlite3.IntegrityError):self.d.execute("UPDATE intelligence_fixture_mapping SET technical_uuid='bad' WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        with self.assertRaises(sqlite3.IntegrityError):self.d.execute("UPDATE intelligence_fixture_mapping SET dim_code='005' WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.assertTrue(self.read()['ok'])
        self.d.execute("DELETE FROM intelligence_fixture_mapping WHERE tenant_id=1 AND project_id='SAMPLE-A2'")
        self.d.execute("INSERT INTO intelligence_fixture_mapping VALUES(1,'SAMPLE-A2','004','bad',1)")
        self.assertEqual(self.read()['status'],404)
    def test_missing_managed_schema_never_falls_back(self):
        self.d.execute('DROP TABLE intelligence_fixture_mapping')
        self.assertEqual(self.read('SAMPLE-A1')['status'],503)
    def test_manager_authority_removed(self):
        self.d.execute('DELETE FROM intelligence_fixture_manager WHERE user_id=3')
        self.assertEqual(self.manage()['status'],403);self.assertEqual(self.count(),0)
    def test_audit_failure_rolls_back_new_grant(self):
        self.d.execute('DROP TABLE intelligence_fixture_admin_audit')
        self.assertEqual(self.manage()['status'],503);self.assertEqual(self.count(),0)

if __name__=='__main__':unittest.main()
