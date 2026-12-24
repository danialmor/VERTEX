# Independent Intelligence: protected staging and rollback plan

Status: **local synthetic transport demonstrated; no production cutover.**
This branch continues the isolated ephemeral Python Hub regression suite.
The public Intelligence preview (v0.3.0) remains command-only and has no
network access. No legacy conversations, actual project records, active
credentials, cloud configuration, or model providers were read or contacted.

## Verified local demonstration

`hub/intelligence_fixture_client.py` is a minimal fixture-only server-side
client using an exact numeric port, fixed 127.0.0.1 transport and the existing
authenticated POST path. No URL from the caller, redirects, proxy, retry,
query token, browser CORS, or provider. The caller supplies only the existing
synthetic bearer and exact operation; expected project scope is independent
trusted fixture configuration, not a browser claim and not a production grant
source. The Hub is still the actual authority. The client fails closed on
nonconforming response headers/framing/size/status/JSON, cross-scope or
duplicate/omitted evidence, inconsistent numeric variance, missing revision,
invalid date, unsolicited result on denial, and unexpected error codes.
Only validated minimized evidence (no source name, actor, tenant, token, or
raw payload) can leave the decoder. There is no retained cache. A portfolio
response is compared with the explicitly expected fixture scope; a real
deployment needs an authenticated authoritative scope rather than manual
configuration. This is plain HTTP loopback only; timeout is per socket
operation, not a production deadline, and localhost is not TLS identity.
The existing Hub HTTP fixture stays unchanged and cannot call a provider.

Run this new client suite and all previous fixture suites from the repository root:

    python3 hub/tests/test_intelligence_fixture_client.py -v
    python3 hub/tests/test_intelligence_fixture_provider.py -q
    python3 hub/tests/test_intelligence_fixture_http.py -q
    python3 hub/tests/test_intelligence_fixture_admin.py -q
    python3 hub/tests/test_intelligence_fixture.py -q

## Source review: legacy chat continuity

Reference: VERTEX main b7ec9d289736a72677159f7c758a7ea616053bbd.
`shared/ai/ai.js` blob aa44452ea0c0ff3a0e2c37007938d34da800f99b,
lines 669–740 and nearby archive controls: current per-user local archive
uses a session-derived username key and a cloud document name normalized
to lowercase and truncated. Each conversation contains ID, title, time,
role/content/timestamp messages, and optional capability, folder, pin and
deletion flags; folders have separate metadata and timestamps. Local/cloud
sync stores up to 300 conversations and merges by ID/latest time, filtering
deleted items. The cloud write is debounced. `shared/cloud.js` blob
3703e003ef22af0bfddd982cccb6bc409abd083e lines 31–40: browser-side namespace
logic explicitly handles msp documents and ai-log/ai-kb; ai-chats is not
explicitly covered by that rule. Server-side effective authorization and
collision behavior have NOT been established by this source review. No claim
is made that actual accounts or data are exposed. A migration cannot assume
username normalization is an authoritative tenant/user identifier or that
the visible 300 items are a complete historical archive.

Required mapping is server-verified immutable tenant ID + user ID + legacy
conversation ID, with collision detection and explicit ownership resolution.
Preserve folders, titles, pin, timestamps, role/content, capability references,
and deletion semantics. Do not copy tokens, credentials, local config, model
keys, browser storage wholesale, or learned cross-tenant methods. Do not
reconstruct missing history. Real data must remain in an authorized private
environment and never enter GitHub or the synthetic preview. Legacy source
writes are not changed by this branch.

## Recommended sequence (no paid services)

1. **Approve a private staging location**: a separate instance/namespace on
   an existing authorized backend with independent synthetic fixture storage,
   or a separate free private environment if one is available. Do not deploy
   over production, publish a private dataset to Pages, or activate billing.
   Create its own scoped test credentials, test tenant identities and audit
   namespace. Production provider keys are not needed.
2. **Secure transport**: enforce TLS with authenticated server identities,
   fixed allowlisted destination, short-lived audience-scoped credentials,
   no query tokens, exact methods and schemas, network cancellation,
   server-owned authorization and distributed quota. Bind each response to
   the authenticated request/scope/revision on the trusted server boundary.
   Reject cross-tenant and missing scope; prove audit, denial, and replay
   handling from two synthetic tenants. No actual provider call at this stage.
3. **Feature parity**: compare the independent AI UI with protected existing
   AI. Actual accounts, folder/search/pin/rename/delete, chat generation,
   language, accessibility, voice, authorized data/actions, settings and
   history export/recovery require acceptance tests. Current source-only
   parity table is in Intelligence docs/AI-CORE-PARITY-AND-ARCHIVE.md.
4. **Dry-run migration** in the isolated private staging store using fabricated
   legacy records: conflicting/duplicated IDs, normalization collisions,
   deletion markers, concurrent local/cloud edits, unresolved owner mappings,
   folder consistency and checksum/count reconciliation. Never replay a
   historical prompt/action as an actual operation. Return a read-only report
   and leave the legacy store untouched.
5. **Explicit approval for real data test**, only after the above checks pass.
   Create a verified owner-authorized private export/snapshot and idempotent
   migration ledger. Use an allowlisted test account scope. Validate counts,
   content hashes and tombstones privately; mismatches stay in review. Do
   not silently overwrite/delete source history or log transcript contents.
6. **Separate explicit cutover approval**, after the real test and full parity.
   Freeze only the migration scope briefly, reconcile final deltas and test
   the connector against staging. Switch a reversible server-owned route
   flag for a pilot account, retaining the current /VERTEX/ai/ route and all
   original archives. Roll back by disabling the pilot route and restoring
   the previously verified connector configuration. Preserve new independent
   conversations as a separate private export for later reconciliation; never
   merge them blindly into the old source. Reconcile all pilot records before
   any cleanup; no deletion by default.

## Decision and blockers

Local synthetic tests can continue without approval; to test an actual private
network deployment, the owner must identify/approve the separate staging
target and authorize creation of synthetic-only resources there. No real
provider, data, production credential, shared learning or cutover is implied
by that approval. Actual cloud archive access rules and stable owner mappings
must be independently validated before any real history migration. Until then,
current protected AI and Project Control remain unchanged and operational
status of the new service must be shown as not connected.
