# Hub-bound synthetic provider fixture

This isolated feature branch connects the earlier provider-routing design to
the actual ephemeral Hub's HMAC authentication, active subscription, PIN-reset
gate, module/site views, managed exact project grants, and canonical source
mapping. It is not a production route, provider integration, or migration.
No external model, private data, credentials, or live Hub was used.

The private envelope is built inside the same SQLite transaction as the
managed progress read and audit insertion. It binds the verified numeric actor
and tenant, operation, authorized rows, exact mapping, same-date evidence and
revision. It is never returned via a public response or supplied by a browser.
Only operation and immutable minimized evidence fields cross the mocked
provider boundary. Source name, canonical source mapping, tenant, actor,
authorization token, and caller-supplied prompts/model/URL are excluded.

The injected mock policy is server-owned and restricted to a fixed mock name
allowlist, per-tenant/operation, with at most two distinct providers. Every
dispatch performs a fresh audited read, and a fresh audited read is required
before accepting an OK result. A changed scope, mapping, evidence, token or
permission fails closed. Fallback is permitted only on explicit unavailable,
never on an exception, malformed status, or uncertain timeout. Mock worker
slots remain occupied until the mock actually exits. Durable per-verified-principal
admission reservations and a bounded per-router mock-worker pool limit requests.
Explicit test-only provider schema installation and ledger details are in
[INTELLIGENCE-HUB-PROVIDER-AUDIT.md](INTELLIGENCE-HUB-PROVIDER-AUDIT.md).
Deadline and cancellation are cooperative; uncertain work is never retried.
The route returns synthetic status metadata only, not evidence or generated text.
Existing HTTP fixture remains unchanged and cannot invoke the provider router.

## Verification / limits

Run from the repository root:

    python3 hub/tests/test_intelligence_fixture_provider.py -v
    python3 hub/tests/test_intelligence_fixture_http.py -q
    python3 hub/tests/test_intelligence_fixture_admin.py -q
    python3 hub/tests/test_intelligence_fixture.py -q

This demonstrates authorization-before-dispatch and authorization-before-release,
not continuous authorization during a provider call. A revocation after a
dispatch cannot retract data already sent, and a non-cooperating mock may keep
a bounded worker occupied. The synthetic ledger correlates authorization and provider attempt outcomes. A production
design still needs an operational audit store, retention, distributed quotas,
trusted transport, enforced network cancellation and explicit approved provider
configuration, data handling and tenant isolation. Production integration,
real data, live routes, provider calls, and migration are not authorized here.
