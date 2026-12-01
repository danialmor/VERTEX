# DPA implementation stages
2026-12-01 — owner authorized execution.
1. Signed full-package update: beta version ordering, one approval, installer replacement, recovery safeguards. Keep existing trust root.
2. Protected transaction journal and rollback, verify health after restart.
3. Authenticated central status and module/Ribbon configuration; preserve existing site UI and tenant isolation.
4. Hosted Windows x64 candidate build and isolated real MSP tests; no production release without signed assets and acceptance.
Risk: locked host files, missing signed recovery package, partial installation, unsafe cloud pairing. No main edits or private keys. Revert each source commit to roll back.
