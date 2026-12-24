# Intelligence connector: isolated Hub ACL fixture

**Status:** test-only implementation, not a deployed endpoint. No production module, route, schema migration, server config, account, project record, provider, credential or existing AI history is changed.

The standalone [Intelligence contract candidate](https://github.com/danialmor/VERTEX-Intelligence/commit/40730c202b54220c04320f2cdfb6fdd69a1cab9d) is ported to a Python standard-library fixture using the actual VERTEX Hub authentication methods and an ephemeral SQLite database. The base Hub source is `9c770854b675788397dce130d9992d92b470fc93` (`hub/server.py` blob `edc7dc9995d5fd449a096ae284ce6301f2725d3f`). It is unchanged. The independent `intelligence` module and site are installed **only in the temporary test fixture**; existing `ai` grants do not imply access.

## Boundary and model

- `install_fixture_schema` is called only by tests on a test-mode Hub; setup is atomic. No import or invocation is added to the Hub runtime.
- The exact stable grant key is (tenant ID, user ID, project ID, read-only operation). Foreign keys and tenant-user matching triggers reject a mismatched grant at insertion/update. Revoking a grant or changing an account's tenant removes access immediately. No owner, admin, wildcard, UI, query token or broad site grant bypass.
- The query receives only an authorization header and the minimal request. Existing HMAC verification, live subscription, PIN-change state, active source and Intelligence sites, live module registry, per-module view rights and site grants are all required. Explicit project and operation ACL is checked before any row read; both ACL and projection are tenant-scoped. Any missing authorization, project or resolver fails closed. Portfolio is limited to 100 explicit projects.
- Progress fixtures contain only sample name, planned/actual percentages, common as-of date and revision; no arbitrary Hub record, role or token is exported. Source date mismatches and invalid metrics are rejected; missing values stay null. Fixture identifiers are restricted to synthetic patterns.
- Verification, granted-ID lookup, source projection and audit are performed under the existing Hub lock in a SQLite transaction. Audit is written first, response returned only after commit; errors roll back and return a generic response. Audit stores generated opaque correlation ID, actor/tenant IDs, validated operation and HTTP-like status, not query body, bearer token, raw source or project details.

## Actual validation (2026-12-24)

Run from repository root:
```
python3 hub/tests/test_intelligence_fixture.py -v
python3 hub/tests/test_hub.py
python3 hub/tests/test_tenants.py
```
- **11 new fixture tests PASS** on Python 3.12 against exact Hub source and ephemeral SQLite. Cases: actual signed token tamper/expiry/revocation/disabled account, two tenants sharing a project ID, denied module/view/site and owner bypass, PIN-change/malformed metadata, ACL insert/update and revocation, portfolio cap, malformed inputs, same-date evidence, missing metric, protected audit failure, nested transaction and test-only migration.
- **13 existing Hub tests PASS** on unchanged source. Existing tenant suite: 4 pass, one fails in pre-existing `test_1_full_flow` because that test expects non-owner `panel=False` while current Hub returns `panel=True` (current one-panel policy). It was independently run against unchanged Hub; no change to that suite or baseline. Do not claim full existing suite passes.
- No real HTTP connector, browser, live authentication, production storage, iPad or provider tests. No deployment to main.

## Next gates

Design an authoritative admin-managed persistent project grant lifecycle and canonical stable project mapping; do not derive authorization from the browser or old public data. A reviewed real source adapter must derive same-date evidence from authorized source data. Then implement a feature-flagged server route using only the Authorization header; test real request transport against **synthetic** tenants, concurrency/revocation, rate limits, audit retention, and parity. Keep current VERTEX AI and Project Control untouched until security, history, authorized actions, iPad acceptance and owner-approved cutover/rollback are verified.
