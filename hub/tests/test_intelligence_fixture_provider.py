"""Real ephemeral Hub authorization with trusted injected mock providers only."""
import json
import threading
import time
import unittest
from dataclasses import asdict
import test_intelligence_fixture_admin as setup
from intelligence_fixture_provider import FixtureRouter

class ProviderTest(unittest.TestCase):
    def setUp(self):
        setup.AdminLifecycleTest.setUp(self)
        self.calls=[]
        self.body={'operation':'project.progress','projectId':'SAMPLE-A1'}
        self.policies={(1,'project.progress'):('mock-primary','mock-fallback'),
                       (2,'project.progress'):('mock-fallback',),
                       (1,'portfolio.summary'):('mock-primary',)}
    auth=setup.AdminLifecycleTest.auth
    manage=setup.AdminLifecycleTest.manage
    def router(self,primary=None,fallback=None,**kwargs):
        def ok(payload,cancel):
            self.calls.append(payload)
            return 'ok'
        return FixtureRouter(self.h,{'mock-primary':primary or ok,'mock-fallback':fallback or ok},self.policies,**kwargs)
    def route(self,r,uid=1,body=None,auth=None):
        return r.route(self.auth(uid) if auth is None else auth,self.body if body is None else body)
    def test_exact_payload_and_tenants(self):
        r=self.router()
        self.assertTrue(self.route(r)['ok'])
        p=self.calls[0];self.assertEqual(set(p),{'operation','evidence'})
        self.assertEqual(asdict(p['evidence'][0]),dict(projectId='SAMPLE-A1',planned=72,actual=63,variancePoints=-9,revision='demo-1',asOf='2026-01-15'))
        with self.assertRaises(TypeError):p['actor']=1
        self.assertEqual(self.route(r,2)['status'],404)
        self.assertTrue(self.manage(target=2,pid='SAMPLE-A1',auth=self.auth(4))['changed'])
        self.assertEqual(self.route(r,2)['provider'],'mock-fallback')
        self.assertEqual(self.calls[-1]['evidence'][0].actual,66)
        self.assertNotIn('evidence',self.route(r))
    def test_auth_permissions_and_mapping(self):
        r=self.router()
        self.assertEqual(self.route(r,auth='Bearer invalid')['status'],401)
        expired=self.h.sign({'u':1,'tv':1,'exp':time.time()-1})
        self.assertEqual(self.route(r,auth='Bearer '+expired)['status'],401)
        old=self.auth(1);self.d.execute('UPDATE users SET tv=2 WHERE id=1')
        self.assertEqual(self.route(r,auth=old)['status'],401)
        for field,value in [('meta','{"mc":true}'),('mods','["intelligence"]')]:
            self.d.execute('UPDATE users SET '+field+'=? WHERE id=1',(value,))
            self.assertEqual(self.route(r)['status'],403)
            self.d.execute('UPDATE users SET meta=?,mods=? WHERE id=1',('{}',json.dumps(['intelligence','project-control'])))
        self.d.execute("UPDATE intelligence_fixture_mapping SET active=0 WHERE tenant_id=1 AND project_id='SAMPLE-A1'")
        self.assertEqual(self.route(r)['status'],404);self.assertEqual(self.calls,[])
    def test_owner_subscription_and_request(self):
        r=self.router()
        self.d.execute("UPDATE users SET role='owner' WHERE id=1")
        self.d.execute('UPDATE subscriptions SET ends=0.1 WHERE tenant_id=1')
        self.assertEqual(self.route(r)['status'],403)
        self.assertEqual(self.route(r,body={**self.body,'tenant':2})['status'],400)
        self.assertEqual(self.calls,[])
    def test_fallback_explicit_only(self):
        r=self.router(primary=lambda p,c:'unavailable')
        self.assertEqual(self.route(r)['attempts'],2);self.assertEqual(len(self.calls),1)
        for primary in (lambda p,c:{'status':'ok'}, lambda p,c:'other', lambda p,c:1,
                        lambda p,c:(_ for _ in ()).throw(RuntimeError('mock failure'))):
            self.calls.clear()
            self.assertEqual(self.route(self.router(primary=primary))['status'],503)
            self.assertEqual(self.calls,[])
    def test_revoke_before_fallback(self):
        def revoke(p,c):
            self.manage(action='revoke',pid='SAMPLE-A1')
            return 'unavailable'
        self.assertEqual(self.route(self.router(primary=revoke))['status'],404)
        self.assertEqual(self.calls,[])
    def test_revoke_before_release(self):
        def revoke(p,c):
            self.manage(action='revoke',pid='SAMPLE-A1')
            return 'ok'
        self.assertEqual(self.route(self.router(primary=revoke))['status'],404)
        self.assertEqual(self.calls,[])
    def test_changed_evidence(self):
        def change(p,c):
            with self.h.lock:self.d.execute("UPDATE intelligence_fixture_progress SET actual=64 WHERE tenant_id=1 AND project_id='SAMPLE-A1'")
            return 'ok'
        self.assertEqual(self.route(self.router(primary=change))['status'],409)
    def test_mapping_retarget_detected(self):
        def replace(p,c):
            with self.h.lock:
                self.d.execute("DELETE FROM intelligence_fixture_mapping WHERE tenant_id=1 AND project_id='SAMPLE-A1'")
                self.d.execute("INSERT INTO intelligence_fixture_mapping(tenant_id,project_id,dim_code) VALUES(1,'SAMPLE-A1','005')")
                self.d.execute("INSERT INTO intelligence_fixture_acl VALUES(1,1,'SAMPLE-A1','project.progress')")
            return 'ok'
        self.assertEqual(self.route(self.router(primary=replace))['status'],409)
    def test_audit_failure_after_dispatch(self):
        def fail_audit(p,c):
            with self.h.lock:self.d.execute('DROP TABLE intelligence_fixture_audit')
            return 'ok'
        self.assertEqual(self.route(self.router(primary=fail_audit))['status'],503)
    def test_policy_allowlist(self):
        with self.assertRaises(ValueError):
            FixtureRouter(self.h,{'actual-provider':lambda p,c:'ok'}, {})
        with self.assertRaises(ValueError):
            FixtureRouter(self.h,{'mock-primary':lambda p,c:'ok'}, {(1,'project.progress'):('mock-primary','mock-primary')})
        self.assertEqual(self.route(self.router(),2,body={'operation':'portfolio.summary'})['status'],403)
    def test_portfolio_and_null(self):
        self.d.execute("UPDATE intelligence_fixture_progress SET planned=NULL WHERE tenant_id=1 AND project_id='SAMPLE-A1'")
        r=self.router()
        self.assertTrue(self.route(r,body={'operation':'portfolio.summary'})['ok'])
        self.assertIsNone(self.calls[0]['evidence'][0].variancePoints)
        self.assertEqual(len(self.calls[0]['evidence']),1)
    def test_bounded_timeout_and_worker_slot(self):
        entered=threading.Event();released=threading.Event();cancel_seen=threading.Event()
        def slow(p,c):
            entered.set()
            if c.wait(1):cancel_seen.set()
            released.wait(1)
            return 'unavailable'
        r=self.router(primary=slow,timeout=.03,total=.15,max_workers=1)
        try:
            self.assertEqual(self.route(r)['status'],503)
            self.assertTrue(entered.is_set());self.assertTrue(cancel_seen.wait(.5))
            self.assertEqual(self.route(r)['status'],503);self.assertEqual(self.calls,[])
        finally:
            released.set()
            deadline=time.monotonic()+1
            while time.monotonic()<deadline:
                if r.slots.acquire(blocking=False):
                    r.slots.release();break
                time.sleep(.001)
            else:self.fail('mock worker did not exit')
    def test_per_principal_rate(self):
        r=self.router(limit=1)
        self.assertTrue(self.route(r)['ok']);self.assertEqual(self.route(r)['status'],429)
        self.assertTrue(self.route(r,2,body={'operation':'project.progress','projectId':'SAMPLE-B1'})['ok'])
        self.assertEqual(len(self.calls),2)
    def test_audit_failure_and_disabled(self):
        r=self.router();self.d.execute('DROP TABLE intelligence_fixture_audit')
        self.assertEqual(self.route(r)['status'],503);self.assertEqual(self.calls,[])
        self.h.cfg['test_mode']=False;self.assertEqual(self.route(r)['status'],503)
        with self.assertRaises(RuntimeError):self.router()

if __name__=='__main__':unittest.main()
