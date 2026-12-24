"""Real local HTTP requests, ephemeral synthetic Hub only."""
import http.client
import json
import time
import unittest
from unittest.mock import patch
from concurrent.futures import ThreadPoolExecutor
import test_intelligence_fixture_admin as base
from intelligence_fixture_http import PATH, MAX_BODY, run_fixture_http, RateLimiter

class HttpFixtureTest(unittest.TestCase):
    auth = base.AdminLifecycleTest.auth
    manage = base.AdminLifecycleTest.manage

    def setUp(self):
        base.AdminLifecycleTest.setUp(self)

    def call(self, s, body=None, auth=None, path=PATH, method='POST', headers=None):
        if body is None:
            body = {'operation': 'project.progress', 'projectId': 'SAMPLE-A1'}
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        h = {'Content-Type': 'application/json', 'Authorization': self.auth(1) if auth is None else auth}
        h.update(headers or {})
        c = http.client.HTTPConnection('127.0.0.1', s.server_port, timeout=4)
        try:
            c.request(method, path, body=body, headers=h)
            r = c.getresponse()
            payload = r.read()
            return r.status, json.loads(payload) if payload else None, dict(r.getheaders())
        finally:
            c.close()

    def raw(self, s, pairs, body=b'', path=PATH):
        c = http.client.HTTPConnection('127.0.0.1', s.server_port, timeout=4)
        try:
            c.putrequest('POST', path, skip_host=True, skip_accept_encoding=True)
            c.putheader('Host', '127.0.0.1:' + str(s.server_port))
            for k, v in pairs:
                c.putheader(k, v)
            c.endheaders(body)
            r = c.getresponse()
            return r.status, json.loads(r.read()), dict(r.getheaders())
        finally:
            c.close()

    def test_read_and_mapping_tenant(self):
        self.assertTrue(self.manage(auth=self.auth(4), target=2, pid='SAMPLE-A1')['changed'])
        with run_fixture_http(self.h) as s:
            self.assertEqual(s.server_address[0], '127.0.0.1')
            self.assertGreater(s.server_port, 0)
            a = self.call(s)
            b = self.call(s, auth=self.auth(2))
            self.assertEqual(a[0], 200)
            self.assertEqual(a[1]['result']['actual'], 63)
            self.assertEqual(b[1]['result']['actual'], 66)
            self.assertEqual(self.call(s, {'operation':'project.progress','projectId':'SAMPLE-B1'})[0], 404)
            self.d.execute("UPDATE intelligence_fixture_mapping SET active=0 WHERE tenant_id=1 AND project_id='SAMPLE-A1'")
            # Deliberately reinsert stale grant; mapping must still be checked.
            self.d.execute("INSERT INTO intelligence_fixture_acl VALUES(1,1,'SAMPLE-A1','project.progress')")
            self.assertEqual(self.call(s)[0], 404)
            self.assertEqual(self.call(s, auth=self.auth(2))[0], 200)
            self.d.execute('DROP TABLE intelligence_fixture_audit')
            status, response, _ = self.call(s, auth=self.auth(2))
            self.assertEqual(status, 503)
            self.assertNotIn('result', response)

    def test_transport_rejections(self):
        with run_fixture_http(self.h, limit=100) as s:
            for method in ('GET','PUT','PATCH','DELETE','OPTIONS','TRACE','BREW'):
                self.assertEqual(self.call(s, method=method)[0], 405)
            for path in ('/fixture/intelligence/manage', PATH + '?token=irrelevant', '/' + PATH, 'http://127.0.0.1:' + str(s.server_port) + PATH):
                self.assertEqual(self.call(s, path=path)[0], 404)
            for origin in ('null','https://example.invalid','http://127.0.0.1:' + str(s.server_port)):
                st, _, h = self.call(s, headers={'Origin':origin})
                self.assertEqual(st, 403)
                self.assertFalse(any(k.lower().startswith('access-control-') for k in h))
            self.assertEqual(self.call(s, headers={'Host':'example.invalid'})[0], 403)
            self.assertEqual(self.call(s, headers={'Content-Type':'text/plain'})[0], 415)
            self.assertEqual(self.call(s, auth='')[0], 401)
            self.assertEqual(self.call(s, auth='token=irrelevant')[0], 401)
            for b in (b'{', b'\xff', b'{"operation":"project.progress","operation":"portfolio.summary"}', b'{"operation":NaN}', b'{"operation":"project.progress","projectId":"SAMPLE-A1","tenant":2}', b'[]'):
                self.assertEqual(self.call(s,b)[0],400)
            p=[('Content-Type','application/json'),('Authorization',self.auth(1))]
            self.assertEqual(self.raw(s,p)[0],411)
            self.assertEqual(self.raw(s,p+[('Content-Length',str(MAX_BODY+1))])[0],413)
            self.assertEqual(self.raw(s,p+[('Content-Length','0'),('Content-Length','0')])[0],400)
            for header in ('Transfer-Encoding','Expect','Content-Encoding'):
                self.assertEqual(self.raw(s,p+[('Content-Length','0'),(header,'chunked')])[0],400)
            self.assertEqual(self.raw(s,p+[('Content-Length','0'),('Authorization',self.auth(1))])[0],401)
            self.assertEqual(self.raw(s,p+[('Content-Length','0'),('Content-Type','application/json')])[0],415)
            self.assertEqual(self.raw(s,p+[('Content-Length','0'),('Host','example.invalid')])[0],403)

    def test_hub_expiry_revocation_and_rate(self):
        tok1=self.auth(1)
        tok2='Bearer '+self.h.sign({'u':1,'tv':1,'exp':time.time()+100})
        expired='Bearer '+self.h.sign({'u':1,'tv':1,'exp':time.time()-10})
        with run_fixture_http(self.h,limit=2,window=60) as s:
            self.assertEqual(self.call(s,auth=expired)[0],401)
            self.assertEqual(self.call(s,auth=tok1)[0],200)
            self.assertEqual(self.call(s,auth=tok2)[0],200)
            self.assertEqual(self.call(s,auth=tok1)[0],429)
            self.assertEqual(self.call(s,{'operation':'project.progress','projectId':'SAMPLE-B1'},auth=self.auth(2))[0],200)
            self.d.execute('UPDATE users SET tv=2 WHERE id=1')
            self.assertEqual(self.call(s,auth=tok1)[0],401)
            self.d.execute('UPDATE users SET active=0 WHERE id=2')
            self.assertEqual(self.call(s,auth=self.auth(2))[0],401)

    def test_rate_key_bound(self):
        r=RateLimiter(limit=1,window=60,max_keys=2)
        self.assertTrue(r.allow((1,1)))
        self.assertFalse(r.allow((1,1)))
        self.assertTrue(r.allow((2,1)))
        self.assertFalse(r.allow((3,1)))
        self.assertEqual(len(r.buckets),2)

    def test_rate_expiry_reclaims_key(self):
        with patch('intelligence_fixture_http.time.monotonic',return_value=10):
            r=RateLimiter(limit=1,window=2,max_keys=1)
            self.assertTrue(r.allow((1,1)))
            self.assertFalse(r.allow((2,2)))
        with patch('intelligence_fixture_http.time.monotonic',return_value=13):
            self.assertTrue(r.allow((2,2)))
            self.assertNotIn((1,1),r.buckets)

    def test_requires_installed_fixture_schema(self):
        self.d.execute('DROP TABLE intelligence_fixture_audit')
        with self.assertRaises(RuntimeError):
            with run_fixture_http(self.h):
                pass

    def test_concurrent_rate(self):
        with run_fixture_http(self.h,limit=3,window=60) as s:
            tok=self.auth(1)
            with ThreadPoolExecutor(max_workers=6) as exe:
                results=list(exe.map(lambda _:self.call(s,auth=tok)[0],range(6)))
            self.assertEqual(sorted(results),[200,200,200,429,429,429])

    def test_headers_audit_and_module_rights(self):
        with run_fixture_http(self.h,limit=20) as s:
            t=self.auth(1)
            status, response, headers=self.call(s,auth=t)
            self.assertEqual(status,200)
            self.assertEqual(headers['Cache-Control'],'no-store')
            self.assertEqual(headers['X-Content-Type-Options'],'nosniff')
            self.assertNotIn(t,json.dumps(response))
            self.assertFalse(any(k.lower().startswith('access-control-') for k in headers))
            rows=[dict(r) for r in self.d.execute('SELECT * FROM intelligence_fixture_audit')]
            self.assertEqual(len(rows),1)
            self.assertEqual(rows[0]['correlation_id'],response['correlationId'])
            self.assertNotIn(t,json.dumps(rows))
            self.assertNotIn('Synthetic fixture',json.dumps(rows))
            self.d.execute("UPDATE users SET mods='[\"project-control\"]' WHERE id=1")
            self.assertEqual(self.call(s,auth=t)[0],403)
            self.d.execute("UPDATE subscriptions SET ends=0.1 WHERE tenant_id=1")
            self.assertEqual(self.call(s,auth=t)[0],403)

    def test_fixture_only(self):
        self.h.cfg['test_mode']=False
        with self.assertRaises(RuntimeError):
            with run_fixture_http(self.h):
                pass

    def test_fixture_mode_disabled_during_running(self):
        with run_fixture_http(self.h) as s:
            self.h.cfg['test_mode']=False
            self.assertEqual(self.call(s)[0],503)

if __name__=='__main__':
    unittest.main()
