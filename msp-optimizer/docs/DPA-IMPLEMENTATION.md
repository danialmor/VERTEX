# DPA implementation stages
2026-12-01 — owner authorized execution.
1. Signed full-package update: beta version ordering, one approval, installer replacement, recovery safeguards. Keep existing trust root.
2. Protected transaction journal and rollback, verify health after restart.
3. Authenticated central status and module/Ribbon configuration; preserve existing site UI and tenant isolation.
4. Hosted Windows x64 candidate build and isolated real MSP tests; no production release without signed assets and acceptance.
Risk: locked host files, missing signed recovery package, partial installation, unsafe cloud pairing. No main edits or private keys. Revert each source commit to roll back.


## 2026-12-01 — DPA stage 1 / 1.8.0-beta.1 source candidate
Changed UpdateChecker, independent updater, Setup.iss, signing script, build script and version tests. Canonical beta/stable tags, monotonic version selection, stable channel isolation, one explicit Ribbon consent plus UAC, full installer replacement with signed current recovery package required. Startup checks only; automatic background download not implemented. Silent installer suppresses redundant experimental prompt; protected install path and host checks retained. Eight version policy tests wired into build; not run at commit time. No private key, release, main merge or Windows runtime verification. Recovery journal, health check, authenticated central status, module configuration and signing remain pending. Rollback: revert this source commit. Next: inspect hosted CI and implement transaction recovery.


## 2026-12-01 — DPA stage 2 recovery source
Protected transaction directories retain both signed manifests, signatures and complete packages. Persistent pending journal is written before installation, and previous package is re-verified offline before restoration. An interrupted update offers recovery on the next helper launch; manual rollback button added. Exact approved tag forwarded to elevated worker; changed release selection requires confirmation. No automatic reboot task or COM health acceptance; successful installer exit is not proof of healthy Project. Storage cleanup, power-loss/runtime tests and signing remain pending. Paths: UpdateChecker.cs, updater/Program.cs, Connect.cs. Rollback: revert this source commit; do not delete recovery directories during an interrupted update. Next: CI and local status endpoint.
