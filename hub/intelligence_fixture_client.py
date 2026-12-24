"""Loopback-only test client for the independent Intelligence connector.
No production endpoint, provider, proxy, credentials file or browser access.
"""
from dataclasses import dataclass
import http.client
import json
import re
from intelligence_fixture import PID, OPS, deny, safe_date, valid_metric
from intelligence_fixture_http import PATH, _pairs, _constant

MAX_RESPONSE=128*1024
CORRELATION=re.compile(r'req-[A-Za-z0-9_-]{24}\Z')
AUTH=re.compile(r'Bearer [A-Za-z0-9_.-]{1,8192}\Z')
ERRORS={
    400:frozenset(('invalid-request','invalid-project-id','operation-not-supported','invalid-json','invalid-http','invalid-framing')),
    401:frozenset(('authentication-required',)),
    403:frozenset(('permission-required','fixture-scope-required','module-view-required','operation-not-granted','portfolio-scope-too-large','origin-not-allowed','host-not-allowed')),
    404:frozenset(('project-unavailable','not-found')),
    429:frozenset(('rate-limited',)),
    503:frozenset(('connector-unavailable',))
}

@dataclass(frozen=True)
class Evidence:
    projectId:str
    planned:float|None
    actual:float|None
    variancePoints:float|None
    revision:str
    asOf:str

@dataclass(frozen=True)
class Result:
    ok:bool
    status:int
    code:str|None=None
    correlationId:str|None=None
    operation:str|None=None
    rows:tuple=()

def unavailable():return Result(False,503,'invalid-or-unavailable-response')

def _scope(scope):
    return type(scope) is tuple and len(scope)<=100 and all(type(x) is str and PID.fullmatch(x) for x in scope) and len(set(scope))==len(scope)

def _request(body):
    if type(body) is not dict:return False
    op=body.get('operation')
    return (op=='portfolio.summary' and set(body)=={'operation'} or
        op=='project.progress' and set(body)=={'operation','projectId'} and
        type(body['projectId']) is str and PID.fullmatch(body['projectId']) is not None)

def _decode(status,raw,body,scope):
    """No unvalidated result content is returned, even on a claimed success."""
    try:
        if not _request(body) or not _scope(scope) or type(raw) is not bytes or len(raw)>MAX_RESPONSE:return unavailable()
        out=json.loads(raw.decode('utf-8'),object_pairs_hook=_pairs,parse_constant=_constant)
        if type(out) is not dict or type(out.get('status')) is not int or out['status']!=status or out.get('mode')!='synthetic':return unavailable()
        correlation=out.get('correlationId')
        if 'correlationId' in out and (type(correlation) is not str or not CORRELATION.fullmatch(correlation)):return unavailable()
        if status!=200:
            if (out.get('ok') is not False or set(out)-{'ok','status','code','mode','correlationId'} or
                type(out.get('code')) is not str or out['code'] not in ERRORS.get(status,())):return unavailable()
            return Result(False,status,out['code'],correlation)
        if out.get('ok') is not True or correlation is None or set(out)!={'ok','status','mode','operation','result','correlationId'} or out['operation']!=body['operation']:return unavailable()
        one=body['operation']=='project.progress'
        if one and body['projectId'] not in scope:return unavailable()
        rows=[out['result']] if one else out['result']
        expected={body['projectId']} if one else set(scope)
        if type(rows) is not list or not rows or len(rows)!=len(expected) or len(rows)>100:return unavailable()
        seen=set(); evidence=[]
        for r in rows:
            if type(r) is not dict:return unavailable()
            keys={'projectId','name','planned','actual','variancePoints','evidence'}
            if r.get('planned') is None or r.get('actual') is None:keys.add('reason')
            if set(r)!=keys:return unavailable()
            pid=r['projectId']; e=r['evidence']
            if type(pid) is not str or pid not in expected or pid in seen or type(r['name']) is not str or not 1<=len(r['name'])<=160:return unavailable()
            if type(e) is not dict or set(e)!={'projectId','source','revision','asOf'} or e['projectId']!=pid or e['source']!='synthetic-project-control' or type(e['revision']) is not str or not 1<=len(e['revision'])<=80 or not safe_date(e['asOf']):return unavailable()
            if not valid_metric(r['planned']) or not valid_metric(r['actual']):return unavailable()
            variance=None if r['planned'] is None or r['actual'] is None else round(r['actual']-r['planned'],6)
            if variance is None:
                if r['variancePoints'] is not None or r['reason']!='missing-progress-value':return unavailable()
            elif type(r['variancePoints']) not in (int,float) or r['variancePoints']!=variance:return unavailable()
            seen.add(pid);evidence.append(Evidence(pid,r['planned'],r['actual'],variance,e['revision'],e['asOf']))
        if seen!=expected:return unavailable()
        return Result(True,200,correlationId=correlation,operation=body['operation'],rows=tuple(evidence))
    except (ValueError,TypeError,KeyError,OverflowError,UnicodeError,RecursionError):return unavailable()

class LoopbackClient:
    """Trusted fixture configuration: exact numeric ephemeral port and independent expected scope."""
    def __init__(self,port,expected_scope,*,timeout=2):
        if type(port) is not int or not 1024<=port<=65535 or not _scope(expected_scope) or not 0<timeout<=3:
            raise ValueError('invalid fixture configuration')
        self.port=port;self.scope=expected_scope;self.timeout=timeout
    def read(self,authorization,body):
        if type(authorization) is not str or not AUTH.fullmatch(authorization):return Result(False,401,'authentication-required')
        if not _request(body):return Result(False,400,'invalid-request')
        request=dict(body)
        # http.client does not follow redirects or use environment proxies.
        connection=http.client.HTTPConnection('127.0.0.1',self.port,timeout=self.timeout)
        try:
            connection.request('POST',PATH,body=json.dumps(request,separators=(',',':'),allow_nan=False).encode(),
                 headers={'Authorization':authorization,'Content-Type':'application/json','Accept':'application/json'})
            response=connection.getresponse()
            headers=response.headers
            lengths=headers.get_all('Content-Length') or []
            if (len(lengths)!=1 or not re.fullmatch(r'(?:0|[1-9][0-9]{0,8})',lengths[0]) or int(lengths[0])>MAX_RESPONSE or
                headers.get_all('Content-Type')!=['application/json; charset=utf-8'] or
                headers.get_all('Cache-Control')!=['no-store'] or headers.get_all('X-Content-Type-Options')!=['nosniff'] or
                any(headers.get_all(k) is not None for k in ('Content-Encoding','Transfer-Encoding','Location')) or
                any(k.lower().startswith('access-control-') for k in headers.keys())):return unavailable()
            raw=response.read(int(lengths[0])+1)
            if len(raw)!=int(lengths[0]):return unavailable()
            return _decode(response.status,raw,request,self.scope)
        except (OSError,http.client.HTTPException,ValueError):return unavailable()
        finally:connection.close()
