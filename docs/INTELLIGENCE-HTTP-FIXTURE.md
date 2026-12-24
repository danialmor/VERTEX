# Intelligence connector: isolated HTTP transport regression

## Scope and status

This test harness runs only on an ephemeral loopback port, with an explicitly initialized synthetic Hub configured in test mode. It is **not** a production web service, a public connector endpoint, or an AI provider integration. No live Hub server routes, permissions, user records, provider configuration or existing Project Control/AI workflows are changed. The existing AI stays authoritative until feature parity, production security tests, rollout and rollback are separately approved.

## Contract

- `POST /fixture/intelligence/query` using an exact HTTP/1.0 or HTTP/1.1 request target and the loopback Host header. No trailing slash, query, absolute URI, management endpoint, or other method.
- One Authorization header with a Hub-signed Bearer token. The fixture authenticates and rate-limits by verified numeric tenant and user, not token text or caller-supplied identity. The managed query independently rechecks auth and subscription, module/site access, exact project grant, active authoritative synthetic mapping and data evidence before returning the result.
- Exactly one Content-Length (maximum 8192 bytes), one JSON Content-Type, strict UTF-8, no duplicate JSON keys, non-finite JSON constants, transfer/content encoding, or Expect. No Origin (even loopback or null), no broad CORS. Invalid/project IDs, operation or extra fields remain rejected by the managed query.
- Rate buckets are locked, bounded and expired with monotonic time (default 12 calls per 60 seconds per verified tenant/user; at most 1024 live keys). Rejected new keys fail closed when the bound is reached. Rate state is local to the fixture process and not a distributed production limit.
- Responses are JSON with no-store, nosniff and closed connections. No request logging, no echo of arbitrary request material, and no tokens retained in limiter. Transport failures before delegation are not written to the domain audit. Successfully delegated managed calls retain the existing transactional audit contract and refuse data if the audit fails.

## Reproduce

Run locally from the repository root (Python standard library only):

```sh
python3 hub/tests/test_intelligence_fixture_http.py -v
python3 hub/tests/test_intelligence_fixture_admin.py -v
python3 hub/tests/test_intelligence_fixture.py -v
```

The tests construct ephemeral SQLite Hub instances, establish real local HTTP connections, and cover two tenants sharing a project ID, stale grants and revoked mappings, scope/subscription/module protection, expired and revoked HMAC tokens, malformed and ambiguous HTTP requests, denied origins, rate limits including simultaneous requests and bucket expiry, audit correlation, and fail-closed audit errors. They do not use private project records or call any external API. The fixture does not start automatically; the test context explicitly starts and stops it.

## Before production

Do not deploy or expose this harness. A production transport requires review of the actual authorization and project mapping provisioning, HTTP framework/proxy normalization and failure handling, TLS, bounded connection budgets and timeouts, shared rate limits, safe operational audit of rejected requests, account/subscription/tenant isolation, actual data-source projections and same-date evidence, and secure connector interoperability. Move to production only with validated feature parity and a tested rollback plan, and only after explicit approval for cutover.
