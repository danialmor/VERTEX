"""Private, synthetic-only provider routing on the real ephemeral Hub ACL.
Never register this module as a production route or configure real providers.
"""
from dataclasses import dataclass
from queue import Queue, Empty
from types import MappingProxyType
import secrets
import threading
import time
from intelligence_fixture import _read, deny, OPS
from intelligence_fixture_admin import mapping_guard
from intelligence_fixture_provider_audit import append, quota_allows, record

MOCKS = frozenset(('mock-primary', 'mock-secondary', 'mock-fallback'))

@dataclass(frozen=True)
class Evidence:
    projectId: str
    planned: float | None
    actual: float | None
    variancePoints: float | None
    revision: str
    asOf: str

@dataclass(frozen=True)
class _Envelope:
    actor: int
    tenant: int
    operation: str
    rows: tuple
    mappings: tuple

def _snapshot(hub, auth, body, correlation, phase, attempt=0, provider=None,
              original=None, quota=None, deadline=None):
    """Read and bind authority/evidence in one audited transaction, never serialize envelope."""
    if hub.cfg.get('test_mode') is not True:
        return None, deny(503, 'connector-unavailable')
    meta = dict(actor_id=None, tenant_id=None, operation='unvalidated')
    with hub.lock:
        if hub.db.in_transaction:
            return None, deny(503, 'connector-unavailable')
        try:
            hub.db.execute('BEGIN IMMEDIATE')
            out = _read(hub, auth, body, meta, mapping_guard=mapping_guard)
            env = None
            if out['ok']:
                data = [out['result']] if out['operation'] == 'project.progress' else out['result']
                evidence = tuple(Evidence(r['projectId'], r['planned'], r['actual'],
                    r['variancePoints'], r['evidence']['revision'], r['evidence']['asOf']) for r in data)
                mappings = tuple((m['dim_code'],m['technical_uuid']) for m in (hub.one(
                    'SELECT dim_code,technical_uuid FROM intelligence_fixture_mapping WHERE tenant_id=? AND project_id=?',
                    (meta['tenant_id'], r.projectId)) for r in evidence))
                env = _Envelope(meta['actor_id'], meta['tenant_id'], out['operation'], evidence, mappings)
            snapshot='req-'+secrets.token_urlsafe(18)
            now=time.time()
            hub.db.execute('INSERT INTO intelligence_fixture_audit VALUES(?,?,?,?,?,?)',
                (snapshot,now,meta['actor_id'],meta['tenant_id'],meta['operation'],out['status']))
            if env is not None:
                if original is not None and env!=original:
                    out=deny(409,'authority-or-evidence-changed');env=None
                elif deadline is not None and time.monotonic()>=deadline:
                    out=deny(503,'provider-unavailable');env=None
                elif quota is not None and not quota_allows(hub,meta,*quota,now):
                    out=deny(429,'rate-limited');env=None
            detail='authorized' if env else 'denied'
            # Bind decision to the exact authority snapshot in the same commit.
            append(hub,correlation,phase,attempt,provider,meta,snapshot,out['status'],detail,now)
            hub.db.execute('COMMIT')
            return env, None if env else out
        except Exception:
            if hub.db.in_transaction:
                hub.db.execute('ROLLBACK')
            return None, deny(503,'connector-unavailable')

class FixtureRouter:
    def __init__(self, hub, providers, policies, *, limit=12, window=60,
                 max_keys=1024, max_workers=4, timeout=1.0, total=2.0):
        if hub.cfg.get('test_mode') is not True:
            raise RuntimeError('fixture-only')
        if type(max_workers) is not int or not 1<=max_workers<=16 or not 0<timeout<=total<=5:
            raise ValueError('invalid fixture limits')
        if set(providers)-MOCKS or not all(callable(p) for p in providers.values()):
            raise ValueError('mock providers only')
        checked = {}
        for (tenant,op), route in policies.items():
            if (type(tenant) is not int or tenant<=0 or op not in OPS or
                type(route) is not tuple or not 1<=len(route)<=2 or len(set(route))!=len(route) or
                any(p not in providers for p in route)):
                raise ValueError('invalid mock routing policy')
            checked[tenant,op]=route
        self.hub=hub
        self.providers=MappingProxyType(dict(providers))
        self.policies=MappingProxyType(checked)
        if type(limit) is not int or limit<1 or type(max_keys) is not int or max_keys<1 or not 0<window<float('inf'):
            raise ValueError('invalid durable quota')
        self.quota=(limit,window,max_keys)
        self.slots=threading.BoundedSemaphore(max_workers)
        self.timeout=timeout
        self.total=total

    def _invoke(self, provider, envelope, deadline):
        remaining=min(self.timeout,deadline-time.monotonic())
        if remaining<=0 or not self.slots.acquire(blocking=False):
            return 'not-dispatched'
        results=Queue(maxsize=1)
        cancelled=threading.Event()
        # Only minimum evidence and operation cross the mock boundary. No identity,
        # token, source name, mapping, arbitrary prompt, model or private metadata.
        payload=MappingProxyType({'operation':envelope.operation,'evidence':envelope.rows})
        def run():
            try:
                reply=self.providers[provider](payload,cancelled)
                value=reply if type(reply) is str and reply in ('ok','unavailable') else 'invalid-reply'
            except Exception:
                value='mock-error'
            finally:
                self.slots.release()
            results.put_nowait(value)
        started=time.monotonic()
        try:
            threading.Thread(target=run, daemon=True).start()
        except Exception:
            self.slots.release()
            return 'not-dispatched'
        try:
            value=results.get(timeout=max(0,min(deadline,started+remaining)-time.monotonic()))
            if time.monotonic()>=min(deadline,started+remaining):
                cancelled.set()
                return 'timeout'
            return value
        except Empty:
            # A mock may ignore cancellation; it retains its worker slot until exit.
            # Never start a fallback after an uncertain or timed-out result.
            cancelled.set()
            return 'timeout'

    def route(self, authorization, body):
        correlation='route-'+secrets.token_urlsafe(18)
        original=None
        def fail(out=None, attempt=0, provider=None):
            error=out or deny(503,'provider-unavailable')
            if not record(self.hub,correlation,'terminal',attempt,provider,original,error['status'],'denied'):
                error=deny(503,'connector-unavailable')
            return {**error,'correlationId':correlation}
        if type(body) is not dict or set(body)-{'operation','projectId'} or any(type(v) is not str for v in body.values()):
            return fail(deny(400,'invalid-request'))
        request=dict(body)
        deadline=time.monotonic()+self.total
        original,error=_snapshot(self.hub,authorization,request,correlation,'authorize',
                                 quota=self.quota,deadline=deadline)
        if error:return fail(error)
        route=self.policies.get((original.tenant,original.operation))
        if not route:return fail(deny(503,'provider-not-configured'))
        for index,provider in enumerate(route,1):
            fresh,error=_snapshot(self.hub,authorization,request,correlation,'dispatch',
                                  index,provider,original,deadline=deadline)
            if error:return fail(error,index,provider)
            reply=self._invoke(provider,fresh,deadline)
            status=200 if reply=='ok' else 503
            if not record(self.hub,correlation,'outcome',index,provider,original,status,reply):
                return fail(deny(503,'connector-unavailable'),index,provider)
            if reply=='unavailable' and index<len(route):continue
            if reply!='ok':return fail(None,index,provider)
            # This single transaction is the release audit AND final authorization.
            final,error=_snapshot(self.hub,authorization,request,correlation,'release',
                                  index,provider,original,deadline=deadline)
            if error:return fail(error,index,provider)
            # A very late commit is still conservatively denied.
            if time.monotonic()>=deadline:return fail(None,index,provider)
            return {'ok':True,'status':200,'mode':'synthetic','provider':provider,
                    'operation':original.operation,'attempts':index,'correlationId':correlation}
        return fail()
