"""Loopback-only synthetic HTTP regression harness. NOT a production service."""
from collections import deque
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import re
import threading
import time
from intelligence_fixture import TEN, deny
from intelligence_fixture_admin import query_managed

PATH = '/fixture/intelligence/query'
MAX_BODY = 8192
_AUTH = re.compile(r'Bearer [A-Za-z0-9_.-]{1,8192}\Z')
_LEN = re.compile(r'(?:0|[1-9][0-9]{0,8})\Z')
_TYPE = re.compile(r'application/json(?:\s*;\s*charset=utf-8)?\Z', re.I)

class RateLimiter:
    def __init__(self, limit=12, window=60, max_keys=1024):
        if type(limit) is not int or limit < 1 or type(max_keys) is not int or max_keys < 1 or not isinstance(window, (int, float)) or not 0 < window < float('inf'):
            raise ValueError('invalid rate settings')
        self.limit = limit
        self.window = window
        self.max_keys = max_keys
        self.lock = threading.Lock()
        self.buckets = {}

    def allow(self, key):
        with self.lock:
            now = time.monotonic()
            for k, q in list(self.buckets.items()):
                while q and q[0] <= now - self.window:
                    q.popleft()
                if not q:
                    del self.buckets[k]
            if key not in self.buckets:
                if len(self.buckets) >= self.max_keys:
                    return False
                self.buckets[key] = deque()
            q = self.buckets[key]
            if len(q) >= self.limit:
                return False
            q.append(now)
            return True

def _pairs(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise ValueError('duplicate-json-key')
        out[k] = v
    return out

def _constant(_):
    raise ValueError('invalid-json-number')

class _Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.0'
    server_version = 'IntelligenceFixture'
    sys_version = ''

    def setup(self):
        super().setup()
        self.connection.settimeout(3)

    def log_message(self, *args):
        pass

    def _reply(self, status, body):
        self.close_connection = True
        payload = json.dumps(body, ensure_ascii=True, allow_nan=False, separators=(',', ':')).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(payload)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Connection', 'close')
        self.end_headers()
        if getattr(self, 'command', None) != 'HEAD':
            self.wfile.write(payload)

    def _deny(self, status, code):
        return self._reply(status, deny(status, code))

    def send_error(self, code, message=None, explain=None):
        # Never reflect parser exceptions or arbitrary method/path/header values.
        self._deny(405 if code == 501 else 400, 'method-not-allowed' if code == 501 else 'invalid-http')

    def _method(self):
        return self._deny(405, 'method-not-allowed')

    do_GET = do_HEAD = do_PUT = do_PATCH = do_DELETE = do_OPTIONS = do_TRACE = do_CONNECT = _method

    def do_POST(self):
        # Check the original request-target too: BaseHTTPRequestHandler may normalize //.
        if self.path != PATH or self.requestline not in ('POST ' + PATH + ' HTTP/1.0', 'POST ' + PATH + ' HTTP/1.1'):
            return self._deny(404, 'not-found')
        if self.headers.defects:
            return self._deny(400, 'invalid-http')
        if self.headers.get_all('Origin') is not None:
            return self._deny(403, 'origin-not-allowed')
        hosts = self.headers.get_all('Host') or []
        if hosts != ['127.0.0.1:' + str(self.server.server_port)]:
            return self._deny(403, 'host-not-allowed')
        if any(self.headers.get_all(k) is not None for k in ('Transfer-Encoding', 'Expect', 'Content-Encoding')):
            return self._deny(400, 'invalid-framing')
        lengths = self.headers.get_all('Content-Length') or []
        if not lengths:
            return self._deny(411, 'length-required')
        if len(lengths) != 1 or not _LEN.fullmatch(lengths[0]):
            return self._deny(400, 'invalid-framing')
        size = int(lengths[0])
        if size > MAX_BODY:
            return self._deny(413, 'body-too-large')
        types = self.headers.get_all('Content-Type') or []
        if len(types) != 1 or not _TYPE.fullmatch(types[0]):
            return self._deny(415, 'json-required')
        auths = self.headers.get_all('Authorization') or []
        if len(auths) != 1 or not _AUTH.fullmatch(auths[0]):
            return self._deny(401, 'authentication-required')
        auth = auths[0]
        hub = self.server.hub
        if hub.cfg.get('test_mode') is not True:
            return self._deny(503, 'connector-unavailable')
        try:
            with hub.lock:
                u = hub.verify(auth[7:])
                if not u:
                    return self._deny(401, 'authentication-required')
                tid, uid = u.get('tenant_id'), u.get('id')
                t = hub.one('SELECT code FROM tenants WHERE id=?', (tid,)) if tid else None
                if not t or not uid or not TEN.fullmatch(t['code']) or not TEN.fullmatch(str(u.get('code', ''))) or not hub.sub_ok(tid):
                    return self._deny(403, 'permission-required')
                key = (int(tid), int(uid))
            # Rate only verified identities; never tokens or user-supplied identity claims.
            if not self.server.rate.allow(key):
                return self._deny(429, 'rate-limited')
            raw = self.rfile.read(size)
            if len(raw) != size:
                return self._deny(400, 'invalid-json')
            try:
                body = json.loads(raw.decode('utf-8'), object_pairs_hook=_pairs, parse_constant=_constant)
            except (UnicodeError, ValueError, RecursionError):
                return self._deny(400, 'invalid-json')
            out = query_managed(hub, auth, body)
            return self._reply(out['status'], out)
        except (TimeoutError, ConnectionError):
            return
        except Exception:
            return self._deny(503, 'connector-unavailable')

class _FixtureServer(ThreadingHTTPServer):
    def handle_error(self, request, client_address):
        # Suppress default traceback logging for malformed or disconnected clients.
        pass

@contextmanager
def run_fixture_http(hub, *, limit=12, window=60, max_keys=1024):
    if hub.cfg.get('test_mode') is not True:
        raise RuntimeError('fixture-only')
    with hub.lock:
        for table in ('intelligence_fixture_acl', 'intelligence_fixture_mapping', 'intelligence_fixture_progress', 'intelligence_fixture_audit'):
            if not hub.one('SELECT 1 FROM sqlite_master WHERE type=? AND name=?', ('table', table)):
                raise RuntimeError('fixture-schema-required')
    limiter = RateLimiter(limit, window, max_keys)
    server = _FixtureServer(('127.0.0.1', 0), _Handler)
    server.daemon_threads = True
    server.hub = hub
    server.rate = limiter
    thread = threading.Thread(target=server.serve_forever, kwargs={'poll_interval': 0.05}, daemon=True)
    thread.start()
    try:
        yield server
    finally:
        server.shutdown()
        server.server_close()
        thread.join(timeout=5)
