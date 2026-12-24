# Synthetic Hub provider audit and durable admission

This fixture extends the isolated Hub provider trial; explicitly install the
provider schema only in a test-mode ephemeral Hub, after the base and managed
ACL schemas. No live endpoint or provider is registered.

## Ledger

The append-only SQLite ledger links a private generated route correlation to
the initial authorization snapshot, each pre-dispatch authorization snapshot,
each mock outcome, and the final release authorization snapshot. Each snapshot
and associated decision are committed atomically. Failed initial authorization,
audit insertion, mapping, evidence, quota or deadline cannot authorize dispatch.
Before fallback, an explicit unavailable outcome must be committed and a new
authority snapshot must match the initial envelope. Successful responses require
the final audit and authority commit. Failures produce a terminal event whenever
the ledger is writable; if it is not writable the caller receives a generic
failure. A recorded dispatch authorizes the attempt, does not prove a network
call occurred; a release decision does not prove a response reached a client.
No crash replay is implemented. An incomplete dispatch is an uncertain outcome,
never an instruction to retry automatically.

Append-only triggers reject updates/deletes in the fixture. The ledger contains
internal actor and tenant numeric IDs, operation, fixed mock ID, attempt number,
status, bounded classifications, correlation and linked snapshot IDs. It stores
no token, input text, project ID, source name, mapping, evidence values, model
output or provider exception. Caller responses never expose internal identities or
ledger rows. A cooperative mock timeout is classified as uncertain; there is
no fallback, and its per-router worker slot remains occupied until exit.

## Durable quota

Admission is reserved using the successful authorization event itself in the
same SQLite BEGIN IMMEDIATE transaction. A rolling wall-clock window counts
admissions by verified tenant/user, not by token or browser claims, with a
bounded active-key cap. Fallback consumes the same admission and at most one
additional mock attempt. Concurrent routers sharing the same database cannot
race independent in-memory quotas; a reopened Hub retains the reservations.
Failed admission or audit writes cannot create a usable admission. The fixture
does not reclaim admitted quota after a crash or network uncertainty. A backward
clock jump retains future reservations conservatively; a forward jump can
expire them, so trusted clocks and distributed capacity enforcement are required
before production. This test schema has no production retention/archive or
tamper-evident external logging. The worker semaphore is per router, not a
distributed concurrency limit.

## Acceptance and outstanding release gates

Run the four provider/HTTP/managed/base test suites listed in
INTELLIGENCE-HUB-PROVIDER-FIXTURE.md. New tests cover correlation, append-only,
durable admission across routers and reopened Hub, concurrent admission and
fallback, cross-tenant separation, rate expiry and key cap, audit failure at
authorize/dispatch/outcome/release, permission revocation and timeout.

Before any actual migration:
- Define production tenant-scoped conversation and attachment storage with
  export/recovery; existing protected AI history must remain available.
- Verify parity with existing AI, including actual language direction,
  accessibility, keyboard/voice, conversation CRUD, version history and
  non-repeating welcome suggestions. Public workspace is synthetic only.
- Agree the server-to-server authenticated connector contract, explicit
  project grants and stable mapping lifecycle; ensure private transport and
  no query-string credentials. Real identity provisioning is not implemented.
- Validate a production-rated quota and audit store, retention/access controls,
  tamper protection, operational monitoring and cancellation. The test ledger
  is not a distributed production service.
- Choose and approve real provider configuration and data-processing scope,
  test tenant isolation and rollback on synthetic staging, and separately
  authorize any real data/provider test and final cutover.

Current protected VERTEX AI and its provider routes are unchanged. No real
provider, company records, or production endpoints were accessed.
