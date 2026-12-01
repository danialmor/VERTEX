
## 2026-11-28 — GitHub-hosted Windows x64 1.7.2 candidate build
- Purpose: replace the self-hosted-only pipeline with a GitHub-hosted Windows build; no private Windows computer or Microsoft Project installation is required on the runner.
- Changed: `.github/workflows/msp-optimizer-build.yml`, `installer/build-hosted.ps1`, `installer/build.ps1`, `installer/Setup.iss`, `add-in/UniversalMspOptimizer.csproj`.
- Technique: pin Inno Setup 6.4.0; verify Microsoft signatures on .NET 4.8 offline runtime and Office 2010 PIA redistributable; use Microsoft Visual Studio Interop 17.14.40260 only on hosted builds; compile x64 add-in and updater; package a fixed-name installer; upload an unsigned test artifact and build log to Actions (7-day retention). Local Extensibility.dll build remains supported.
- Verified CI result: **success** at https://github.com/danialmor/VERTEX/actions/runs/46145040661 (source commit `40ee7980a8eed25cf92fa60610c578460232c205`). Installer `VERTEX-MSP-Setup.exe` SHA256 `8E56B3675A1A751F56D0845BD673CFFAD5C084D6C36D387D6996428115CDFF38`; test ZIP artifact ID `15263257293`, logs artifact ID `15263347120`.
- Failed builds and repair evidence: run `46144493909` blocked by preinstalled newer Inno; run `46144596560` lacked Extensibility.dll; run `46144819290` could not embed VS SDK interop as PIA; source repairs committed before the successful run. Failed/cancelled CI attempts must not count as verified releases.
- **NOT tested**: clean Windows install/uninstall, Microsoft Project 2016/2024 COM load/ribbon/data parity, production security, packaging license clearance, updater rollback/health recovery, code signing, signature manifest, cloud pairing. Existing unsigned 1.7.2 helper and WBS optimizer are not production-ready. No GitHub Release created. The user-approved 1.8.0 base acceptance remains open; current source is still 1.7.2.
- Decision: no auto-published unsigned release, no private signing key uploaded or embedded; GitHub Actions artifact is for isolated validation only, not for installation on business projects. `publishedVersion` stays null. Changes stay on feature branch without merging main.
- Rollback: revert hosted CI + PIA compatibility commits `f559c1b3`, `f5d4ffd5`, `536e2615`, `58ecd6ba`, `79e9a85c`, `e1e7878d`, `dc717a66`, `40ee7980` in reverse order. Preserve old self-hosted workflow from Git history if needed.
- Next: review installer COM runtime dependency and Microsoft license, test clean Windows and Project x64 integration, finish recovery engine and multi-project registry, sign with owner's offline V2 key, verify 1.8.0 acceptance before any official Release.

# Changelog
## Unreleased — 0.6.0 target
- Establish mandatory documentation protocol and retrospective development baseline.
- Planned: Ribbon icons, comprehensive reader, cloud pairing/sync and MSP LIVE.
## 0.5.1-beta (source)
- Offline .NET 4.8 runtime packaging, signature check, restart handling; classic MSBuild project removes SDK dependency.
- User reported successful DLL build and ribbon display in Project 2024 x64. Installer not built/tested.
## 0.5.0-beta
- Installer and build workflow foundation.
## Earlier development (unversioned milestones)
- Isolated web module and architecture; read-only COM snapshot; authenticated loopback bridge; Equal planner and local WBS profiles; experimental reversible trial on disposable MPP only.

## 2026-11-26 — v0.6 reader/Ribbon source milestone
Connect.cs: large Office imageMso buttons, VERTEX MSP tab, AutoDispatch for callback testing. SnapshotReader.cs: additive optional project/task/resource/assignment fields via late-bound COM property reads, null and capped warnings for unavailable fields; existing protection logic preserved. SnapshotForm.cs: counts. No cloud upload added. Existing local bridge may now serialize expanded fields after explicit sharing; review privacy before sharing. Compile, image IDs, callbacks, COM reflection, performance and data parity unverified. Calendars/custom fields/baselines 1–10/timephased data not complete. Rollback via reverting the three source commits. Next: Windows build and Inspect on disposable MPP; compare counts and warnings before cloud work.

## 2026-11-26 — 0.6.0-dev.2
Added UpdateChecker.cs and Ribbon Update Plugin/Refresh Data callbacks in Connect.cs; LocalBridge.cs atomically replaces serialized snapshot while retaining session token, only after explicit refresh consent. Startup/manual check uses official repository latest release endpoint, accepts numeric msp-v tags, prompts to open official releases page. No automatic download/install or binary replacement yet: signed release pipeline and signer verification required. Latest repository release may be unrelated; dedicated MSP feed needed. No published installer verified. Build/runtime tests pending; test startup offline, no release, refresh with/without sharing, token retention and Project restart. Rollback: revert three source commits. Next: build/test dev.2, establish signed release feed and installer upgrade with Project closed. No main merge.

## 2026-11-26 — 0.6.0-dev.3 update policy
User-approved defaults: autoCheck=true, autoDownload=true, keepPreviousVersion=true, checkInterval=startup. Recorded in config/defaults.json and UpdateChecker.cs compiled defaults. Startup check respects policy; auto-download and previous-version retention are preferences only, not implemented until trusted signed release and rollback pipeline exists. No executable downloaded or installed. Compile/runtime tests pending; verify settings parity, startup and manual check, then signed download and rollback. Rollback: revert config and checker commits. Main unchanged.


## 2026-11-28 — 0.7.0-dev.2 extended extraction
User reported successful local connection on dev.3. Extended sharing now enumerates local task/resource custom field families via PjField/GetField, catalog IDs, display names, aliases and formulas (best effort), per-field failure counts, extra task/resource/assignment properties and baseline 1–10. Existing basic reader remains default for optimizer/Inspect; Share Snapshot and shared Refresh use extended mode with explicit consent. Local serializer limit raised to 64M characters; memory/time and COM compatibility not tested. No cloud or writeback. Custom values are formatted strings; enterprise fields, lookup tables, calendars/exceptions, timephased values, assignment custom fields and full built-in coverage remain pending. No claim of complete MSP fidelity. Windows compile and parity tests required (renamed fields, formulas, zero/blank, baseline, resource and assignment values, large projects, privacy). Rollback: revert 7c1b343349d517015d6c6de3c8ca8e5306432b6a, 1ae44ed7f19675f8556bc2897c013cdae00ced2f, 7803102a2fe24f1d54bee9394f60d8894e298322, 19e440ee90eda15affc53675c14412d2ec6628e8 in reverse order. Next: dashboard dynamic field explorer, Windows test, structured typed values and coverage manifest. Main unchanged by this source change.


## 2026-11-28 — 0.7.0-dev.3 update staging
UpdateChecker discovers stable msp-v releases on first 100 results, checks version, verifies RSA SHA256 detached manifest signature and package SHA256, bounds downloads and restricts HTTPS redirect hosts, stages package only. TrustedPublicKey intentionally empty: fail closed until release owner provisions offline signing key. No elevated launch, automatic installation or rollback yet; secure privileged handoff and previous trusted installer retention pending. Snapshot exposes PluginVersion/UpdateStatus; ribbon icon changed to RefreshAll. Installer version aligned, automatic application closure disabled, build supports Inno 6/7. No Windows compile or runtime tests; test wrong signature/hash, offline, redirect, oversized package, version and running Project before enabling install. Rollback: revert source commits f4e53fa745f710cdad599681a83a5a4f55893942, f180dd460d7324da30feaec2c93fd770f0591e9e, 48c47837f7cec8966423531aef133844494ca248, b30c37d79e5c4edd4ef3c94bc4015aa6d8256175, 3b45463f71f07ff62da71cb366d943fbc6350e2e. Release contract: msp-vX.Y.Z assets msp-manifest.json (tag, asset, sha256), msp-manifest.sig (raw RSA PKCS#1 SHA256 signature of exact manifest bytes), VERTEX-MSP-Setup.exe. Never commit private key. Next provision trust, secure installer handoff, rollback and Windows build/test. Main plugin source unchanged.


## 2026-11-28 — 0.7.0-dev.4 About and shared release information
AboutForm.cs and Connect.cs add About VERTEX ribbon dialog, installed build, brand VERTEX, developer danialmor, official website/dashboard/releases/changelog and user-authorized public Telegram @Danimor1991. Both desktop and dashboard read public main msp-bi/plugin-about.json (metadata only, never executable trust). Offline fallback and fixed safe links. Main dashboard overview and Connection & Plugin tab updated. Release rule: update shared JSON sourceVersion/history on each milestone; publishedVersion only after verified binary release, keep installed version separate. Contact changes must update fixed fallback links in both clients too. No legal company identity supplied; brand only. No compile/browser deployment test. Rollback revert AboutForm/Connect/UpdateChecker/Setup changes and main metadata/UI commits 95af16b27f3d006d884597015b2afcef523d3446 and 29155329d33ccd763d28ebc932f3aacc99620720. Next Windows test, release automation enforcement and secure updater completion.


## 2026-11-28 — 0.7.0-dev.5 release preparation
Added installer/new-release-key.ps1 (local RSA 3072 key generation, restricted directory outside repo; private key must remain offline) and sign-release.ps1 (stable version, pinned public key match, exact manifest bytes, SHA256, signature self-test, copied asset hash). Corrected UpdateChecker version comparison to derive from Build and allow equal stable only from prerelease; increased JSON parser limit. Installer version aligned. No key generated, no package signed/published, no Windows execution. Scripts are source only; signing does not establish binary provenance, require reviewed build and test before signing. Private XML is unencrypted at rest; use protected offline storage. Next owner generates key, shares public XML only, then secure installer handoff and rollback implementation. Rollback revert c6fb43bed19806563983da3d73be1fc978aa3284, b9871b32757abc4fa9c7ebe5270ea22a4e88a79f, 3cf566a2bb1c0e305da8bd01cfe7aadc55e9a647, 789397c1d79f0631e0908b33bfbbff35db2bf0ea. No production release.


## 2026-11-28 — 1.7.2 updater source candidate
Pinned V2 public key; user reports dev.5 installed and local connection; prior build log confirms dev.5 compilation. Added elevated VertexUpdater worker, signed full-package retrieval, current signed installer required before update, recovery reinstall on nonzero installer exit, fixed Program Files path and directory checks, build and installer integration. Source only: no Windows compile, runtime, signature publication, successful-install health check, manual rollback, power-loss recovery or complete extraction parity. Current unsigned bootstrap cannot auto-update until a matching signed release exists. Security review and tests required before enabling production. Revert updater source, checker, installer and build commits to undo. Hosting/identity requirements remain documented, not implemented. Next: test on disposable Windows VM and add recovery journal/health checks. No main merge.

## 2026-11-28 — Persistent local device token (1.8.0 development)
LocalBridge now loads a 256-bit token protected with Windows DPAPI CurrentUser; DeviceToken uses atomic creation and a per-user session mutex. Explicit Revoke token stops the current bridge and deletes the protected token; ordinary stop/shutdown pauses sharing without deleting it. Explicit Share consent remains required. No cloud storage or auto-sharing added. CI and Windows restart/revocation tests pending; concurrent Project instances and cross-session revocation require further validation. Rollback: revert this commit and revoke/delete the protected local token. Next: authenticated server vault and browser restore; no production release.


## 2026-11-29 — 1.8.0 multi-project initial source candidate
Added ProjectRegistry.cs, changed Connect.cs, SnapshotReader.cs and LocalBridge.cs: local path-to-GUID registry, explicit sharing, separate in-memory snapshots, authenticated project list and selected snapshot. Legacy /v1/snapshot returns last shared project. Registry is path-based: rename/move/Save As and cross-device identity are not resolved; snapshots disappear on stop/restart, no cloud persistence, revision history, auto-sync or existing-site linking. No Windows compile/runtime tests performed. Test two saved MPPs, same task IDs, refresh A without replacing B, unauthorized requests, memory cap, stop/revoke and restart. Rollback: discard feature/msp-multiproject-1.8 branch or revert its commits; original feature branch preserved. Next: durable identity and history, build/test, then site integration. No release or main UI changes.


## 2026-11-30 — Bootstrap build preparation (target 1.8.0-beta.1)
Purpose: preserve automatic and local Windows build routes before bootstrap acceptance. Files: BUILD-EXE.cmd, VERSION.json, workflow and development records. Added local wrapper around existing hosted prerequisite validation; upgraded checkout/upload-artifact to v5 (Node 24). Existing binary source version remains 1.7.2; no beta functionality or release claimed. Tests: source review only; CI and local Windows execution pending. Existing updater accepts stable tags only and requires signed recovery assets for current build; beta channel, recovery journal and health acceptance remain pending. No signing or main changes. Rollback: revert this commit; no user data migration. Next: verify CI, implement beta channel and recovery, then test on disposable MSP files.


## 2026-11-30 — Separate connection and project sharing (1.7.2 source candidate)
Connect.cs and LocalBridge.cs: separate token, path-based registration, sync and connection status; empty authenticated bridge returns 404 for missing snapshot. Existing callbacks retained. No durable UUID or cloud receipt claimed. Tests: source review only; Windows CI and runtime pending. User Build #12 reported Ribbon, About, Register/Sync, Update button and site connection working; multi-project untested. Rollback: revert commit. Next: dashboard project list and runtime verification.


## 2026-11-30 — Dashboard local connection panel
Added msp-bi/vertex-local-projects.js and linked it in index.html on feature branch only. Token kept in page memory; authenticated project list polls every five seconds and shows names, timestamps and task counts; read-only task outline preview. No cloud upload, no remote actions, no main deployment. Source review only; browser/MSP tests pending. Rollback: revert this commit. Next: verify local bridge in browser and integrate with existing project navigation.


## 2026-11-30 — Native Plugin Center
Replaced floating panel with native themed project tab and registration dialog. See docs/PLUGIN_CENTER_DESIGN.md for frontend/backend contract, limitations, test evidence and rollback. JS syntax passed; browser runtime pending. No main deployment.


## 2026-12-01 — Plugin-only visual refinement
Scoped responsive project cards, four-column KPI layout, architectural vector placeholders and registration dialog styling to #v-plugin / #vp-dialog. No shared CSS, other tab markup or backend changes. JS syntax validated; browser visual comparison pending. Rollback: revert this commit. Central registry and real building photos remain pending.


## 2026-12-01 — Execution policy
Recorded owner execution-first preference in AGENTS.md. Documentation only; no runtime or version change. Verification: repository commit; no build required. Rollback: revert this documentation commit. Next: implement and test DPA full-package update.


## 2026-12-01 — DPA stage 1 / 1.8.0-beta.1 source candidate
Changed UpdateChecker, independent updater, Setup.iss, signing script, build script and version tests. Canonical beta/stable tags, monotonic version selection, stable channel isolation, one explicit Ribbon consent plus UAC, full installer replacement with signed current recovery package required. Startup checks only; automatic background download not implemented. Silent installer suppresses redundant experimental prompt; protected install path and host checks retained. Eight version policy tests wired into build; not run at commit time. No private key, release, main merge or Windows runtime verification. Recovery journal, health check, authenticated central status, module configuration and signing remain pending. Rollback: revert this source commit. Next: inspect hosted CI and implement transaction recovery.


## 2026-12-01 — DPA stage 2 recovery source
Protected transaction directories retain both signed manifests, signatures and complete packages. Persistent pending journal is written before installation, and previous package is re-verified offline before restoration. An interrupted update offers recovery on the next helper launch; manual rollback button added. Exact approved tag forwarded to elevated worker; changed release selection requires confirmation. No automatic reboot task or COM health acceptance; successful installer exit is not proof of healthy Project. Storage cleanup, power-loss/runtime tests and signing remain pending. Paths: UpdateChecker.cs, updater/Program.cs, Connect.cs. Rollback: revert this source commit; do not delete recovery directories during an interrupted update. Next: CI and local status endpoint.


## 2026-12-01 — DPA stage 3a: local status API
GET /v1/status on 127.0.0.1:18765 uses the existing exact Origin and bearer checks. Returns pluginId, instanceId (per launch, not durable device ID), pluginVersion, availableVersion (null until detected), hostApplication, hostVersion, connectionStatus, updateStatus, startedUtc, observedUtc, sharedProjectCount and compiled activeModules. No project paths, notes, tokens or exception details. Available only after explicit Get Token or Sync; no automatic cloud telemetry. Existing project endpoints unchanged. The live main dashboard is not modified; site integration needs the authenticated local read and separately authorized tenant-scoped cloud pairing for remote access. No remote commands or unsigned module loading. Files: LocalBridge.cs, Connect.cs, UpdateChecker.cs. CI/runtime pending. Rollback: revert this source commit. Next: verify build, coordinate panel consumer and signed release.
