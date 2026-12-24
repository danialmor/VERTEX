"""Synthetic staging bridge: actual Hub HTTP to exact-response validating client."""
from dataclasses import asdict
import json
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler,HTTPServer
import threading
import test_intelligence_fixture_admin as base
from intelligence_fixture_http import run_fixture_http
from intelligence_fixture_client import LoopbackClient,_decode,MAX_RESPONSE

REQ={'operation':'project.progress','projectId':'SAMPLE-A1'}

class ClientTest(unittest.TestCase):
    auth=base.AdminLifecycleTest.auth
    manage=base.AdminLifecycleTest.manage
    def setUp(self):base.AdminLifecycleTest.setUp(self)
    def test_exact_scope_real_hub(self):
        self.assertTrue(self.manage(auth=self.auth(4),target=2,pid='SAMPLE-A1')['changed'])
        with run_fixture_http(self.h) as server:
            a=LoopbackClient(server.server_port,('SAMPLE-A1',))
            b=LoopbackClient(server.server_port,('SAMPLE-A1','SAMPLE-B1'))
            x=a.read(self.auth(1),REQ);y=b.read(self.auth(2),REQ)
            self.assertTrue(x.ok);self.assertEqual(x.rows[0].actual,63)
            self.assertTrue(y.ok);self.assertEqual(y.rows[0].actual,66)
            self.assertEqual(set(asdict(x.rows[0])),{'projectId','planned','actual','variancePoints','revision','asOf'})
            self.assertEqual(a.read(self.auth(1),{'operation':'project.progress','projectId':'SAMPLE-B1'}).status,404)
            self.assertEqual(a.read(self.auth(1),{'operation':'portfolio.summary'}).status,200)
            wrong=LoopbackClient(server.server_port,('SAMPLE-A1','SAMPLE-B1'))
            denied=wrong.read(self.auth(1),{'operation':'portfolio.summary'})
            self.assertEqual(denied.status,503);self.assertEqual(denied.rows,())
            self.assertEqual(self.h.one('SELECT status FROM intelligence_fixture_audit WHERE correlation_id=?',(x.correlationId,))['status'],200)
    def test_revocation_and_no_stale_cache(self):
        with run_fixture_http(self.h) as s:
            c=LoopbackClient(s.server_port,('SAMPLE-A1',))
            auth=self.auth(1);self.assertTrue(c.read(auth,REQ).ok)
            self.manage(action='revoke',pid='SAMPLE-A1')
            denied=c.read(auth,REQ);self.assertEqual(denied.status,404);self.assertEqual(denied.rows,())
            self.d.execute('UPDATE users SET tv=2 WHERE id=1')
            self.assertEqual(c.read(auth,REQ).status,401)
            self.assertEqual(c.read('Bearer '+self.h.sign({'u':1,'tv':2,'exp':time.time()-1}),REQ).status,401)
    def test_null_and_audit_failure(self):
        self.d.execute("UPDATE intelligence_fixture_progress SET planned=NULL WHERE tenant_id=1 AND project_id='SAMPLE-A1'")
        with run_fixture_http(self.h) as s:
            c=LoopbackClient(s.server_port,('SAMPLE-A1',))
            z=c.read(self.auth(1),REQ);self.assertTrue(z.ok);self.assertIsNone(z.rows[0].variancePoints)
            self.d.execute('DROP TABLE intelligence_fixture_audit')
            self.assertEqual(c.read(self.auth(1),REQ).rows,())
    def test_rate_and_concurrent_clients(self):
        with run_fixture_http(self.h,limit=2) as s:
            c=LoopbackClient(s.server_port,('SAMPLE-A1',));auth=self.auth(1)
            with ThreadPoolExecutor(max_workers=4) as exe:
                rows=list(exe.map(lambda _:c.read(auth,REQ),range(4)))
            self.assertEqual(sorted(r.status for r in rows),[200,200,429,429])
            self.assertTrue(all(not r.rows for r in rows if not r.ok))
    def test_no_query_claims_or_external_target(self):
        with run_fixture_http(self.h) as s:
            c=LoopbackClient(s.server_port,('SAMPLE-A1',))
            self.assertEqual(c.read(self.auth(1),{**REQ,'tenant':1}).status,400)
            self.assertEqual(c.read('Bearer invalid\r\nHost: evil',REQ).status,401)
            self.assertIsNone(self.h.one('SELECT 1 FROM intelligence_fixture_audit'))
        for invalid in ('http://example.invalid',True,0,65536):
            with self.assertRaises(ValueError):LoopbackClient(invalid,('SAMPLE-A1',))
        for scope in (['SAMPLE-A1'],('SAMPLE-A1','SAMPLE-A1'),('REAL-PROJECT',)):
            with self.assertRaises(ValueError):LoopbackClient(12345,scope)
    def test_client_no_redirect_and_closed_port(self):
        calls=[]
        class Redirect(BaseHTTPRequestHandler):
            def log_message(self,*a):pass
            def do_POST(self):
                calls.append(self.path);self.send_response(302);self.send_header('Location','/other');self.send_header('Content-Length','0');self.end_headers()
        s=HTTPServer(('127.0.0.1',0),Redirect)
        thread=threading.Thread(target=s.serve_forever,daemon=True);thread.start()
        c=LoopbackClient(s.server_port,('SAMPLE-A1',))
        try:self.assertEqual(c.read(self.auth(1),REQ).status,503);self.assertEqual(calls,['/fixture/intelligence/query'])
        finally:s.shutdown();s.server_close();thread.join()
        self.assertEqual(c.read(self.auth(1),REQ).status,503);self.assertEqual(calls,['/fixture/intelligence/query'])
    def test_wire_framing_and_privacy_fail_closed(self):
        raw=json.dumps({'ok':False,'mode':'synthetic','status':404,'code':'project-unavailable'}).encode()
        mutations=[('Content-Type','text/html'),('Content-Length',str(MAX_RESPONSE+1)),('Cache-Control','public'),('X-Content-Type-Options','none'),('Access-Control-Allow-Origin','*'),('Content-Encoding','gzip'),('Transfer-Encoding','chunked'),('Content-Length',str(len(raw)+10))]
        for key,value in mutations:
            class Corrupt(BaseHTTPRequestHandler):
                def log_message(self,*a):pass
                def do_POST(self):
                    self.send_response(404)
                    attrs={'Content-Type':'application/json; charset=utf-8','Content-Length':str(len(raw)),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}
                    attrs[key]=value
                    for k,v in attrs.items():self.send_header(k,v)
                    self.end_headers();self.wfile.write(raw)
            server=HTTPServer(('127.0.0.1',0),Corrupt)
            thread=threading.Thread(target=server.handle_request,daemon=True);thread.start()
            try:
                result=LoopbackClient(server.server_port,('SAMPLE-A1',)).read(self.auth(1),REQ)
                self.assertEqual(result.status,503);self.assertEqual(result.rows,())
            finally:thread.join(2);server.server_close()
    def test_response_tamper(self):
        name='Synthetic fixture'
        raw={'ok':True,'status':200,'mode':'synthetic','operation':'project.progress','correlationId':'req-'+'a'*24,'result':{'projectId':'SAMPLE-A1','name':name,'planned':72,'actual':63,'variancePoints':-9,'evidence':{'projectId':'SAMPLE-A1','source':'synthetic-project-control','revision':'demo-1','asOf':'2026-01-15'}}}
        def verify(x,status=200,body=REQ,scope=('SAMPLE-A1',)):
            return _decode(status,json.dumps(x).encode(),body,scope)
        self.assertTrue(verify(raw).ok)
        for key,value in [('status',201),('mode','production'),('operation','portfolio.summary'),('correlationId','bad'),('actor_id',1),('token','secret')]:
            invalid=dict(raw);invalid[key]=value;self.assertEqual(verify(invalid).rows,())
        for key,value in [('projectId','SAMPLE-B1'),('planned',True),('actual',101),('variancePoints',9),('extra','secret'),('name','')]:
            invalid={**raw,'result':{**raw['result'],key:value}};self.assertEqual(verify(invalid).rows,())
        for key,value in [('asOf','2026-02-30'),('projectId','SAMPLE-B1'),('source','real'),('revision','')]:
            invalid={**raw,'result':{**raw['result'],'evidence':{**raw['result']['evidence'],key:value}}};self.assertEqual(verify(invalid).rows,())
        self.assertEqual(verify(raw,status=404).rows,())
        self.assertEqual(verify(raw,scope=('SAMPLE-B1',)).rows,())
        p={**raw,'operation':'portfolio.summary','result':[raw['result'],raw['result']]}
        self.assertEqual(verify(p,body={'operation':'portfolio.summary'},scope=('SAMPLE-A1','SAMPLE-B1')).rows,())
        error={'ok':False,'mode':'synthetic','status':404,'code':'project-unavailable'}
        self.assertEqual(verify(error,404).status,404)
        self.assertEqual(verify({**error,'result':raw['result']},404).status,503)
        self.assertEqual(verify({**error,'code':'private text'},404).status,503)
        for b in (b'{',b'{"status":200,"status":404}',b'{"status":NaN}',b' '* (MAX_RESPONSE+1)):
            self.assertEqual(_decode(200,b,REQ,('SAMPLE-A1',)).rows,())
if __name__=='__main__':unittest.main()
