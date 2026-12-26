# I — Project Control (msp-bi/)

> AI-readable record of this platform. Read before redesigning. Keep it current with every release.
> Version + changelog are generated into `msp-bi/platform.json` by `node tools/platform_meta.js`.

## Purpose
Project-portfolio control dashboard for an architecture/construction company: schedules (MS Project exports),
progress, SPI/efficiency, delays (Microsoft Forms export), timeline, calendars, project cards, next-30-days.
Owner: Danial (sole admin). UI language: Persian (RTL).

## Build
- Single file `msp-bi/index.html` (~830 KB). App code in `<script id="appMain">`, started by a loader that waits for DOMContentLoaded.
- `msp-bi/sw.js` service worker; cache name `dash-v<VERSION>` — bump each release.
- `VERSION` + Persian `CHANGELOG` array near line ~1966 of index.html (source of truth for platform.json).
- Brand from `shared/brand.js` (platform slug `project-control`, number I, color #e0262f).

## Data
- Uploads: project schedule xlsx (snapshots), `Project_information.xlsx` (PINFO), `dev.xlsx` delays (Forms export).
- Stored in browser (kv) and pushed to the public repo `msp-bi/data/store/` (`index.json`, `p-<uid>.json`, `dim.json`, `pinfo.json`, `delays.json`) via GitHub API (`storePush/storePull`, token only in localStorage `ghTok`).
- `dashReal` flag: real data vs. sample ("ghost") mode; ghost mode is admin-only in Settings.
- Key functions: `syncPX`, `syncS`, `pinfoParse`, `dlImportXlsx`, `dlRealRows`, `realPref/realSet`, `isAdm`.

## Real-data mode (3.65)
- Store now holds DimProject/DimSnapshot (dim.json), schedules p-1001 (16 snapshots) and p-1002 (baseline), pinfo, delays — imported through the app itself (scratch script mkstore2.js drives the upload tab with a mocked GitHub API).
- English names: `enOf(fa)` matches DimProject.ProjectName by the PERSIAN name, not the code (DimProject swaps 1008/1009 vs Project_information; Project_information wins). `ENX` holds names DimProject lacks (Dowran, Hezar Jarib, Hasht Behesht). `NM(fa,en)` renders English line + Persian line (project list, project header, info cards, dashboard chips).
- `metaList()` merges Project_information rows missing from DimProject.
- Home / Planning / Score: `rlHome/rlPlan/rlScore` replace sample content when PXREAL (observer on .view class + 20 s refresh while data loads). Planning comes from Project_information des/desN/desT (no designer names or sheet due dates exist in the data). Score shows real people with 0 points until activity is recorded.
## 3.66
- `NM(fa,en,code)` shows the DimProject code (ProjectUID, e.g. 1001) as a chip before the English name.
- Dashboard hero: code, English line, Persian line; "last update" is a `<select class="dsnap">` of all snapshots. `dashSnap(m,H,T)` overrides headline figures from the stored history entry (plan/act/EVM/status counts/dates/delay/S-curve). Only the LATEST snapshot keeps full tasks, so task-level tiles always use the latest (note shown).
- Global scope `GS` (localStorage gScope): header `.pillsel` is a real picker (all / one project). Applied by wrapping `leaves`, `filt`, `drawTl`, `treeHtml`, `rlHome`, `rlPlan`; dashboard switches DS_.src; project list rows hidden by data-pvopen. Mobile/iPad-portrait UI (role-based) keeps its own project picker.
- Gantt rewritten (`drawGantt` + `gzBar`, state GZ in localStorage gz): auto range over visible rows, zoom day/week/month/quarter, sticky name/start/end/% columns, filters late/critical/running/milestone, open/close all, jump to today, late overrun stripe, critical outline, milestone diamonds, Friday shading in day zoom.
## 3.70 — estimates from Project_information
- `piA(I,T)`: for projects with no schedule file, or whose latest schedule is >75 days old while Project_information shows more progress (Bolvar Mehr), planned% = elapsed share of contract start→finish, actual% = Project_information pct, delay days = schedule variance in days (or overrun past finish). Flag `est` on PX entries.
- Executive summary / efficiency / SPI / performance / time pages (renderEff) now include every project with project info (were limited to projects with schedules); a note lists estimated projects.
## Layout rules (see docs/THEME-RULES.md §0 and §6)
- One standard box. Page locked at ≥900px (`--vh`), only `#stage` scrolls.
- `fitPanes`/`fitBoxes`/`fillBody` size boxes; wrap resizes with `scSave/scRest` to avoid scroll jumps.
- Timeline: `tlPlace` equal-height row packing.

## Connections
- `?app=mail` runs the Letters / My Work Desk tabs as platform VI (`mail/` iframe). In Project Control these appear only when enabled in Settings → "Connect platforms" (`pcConn`).
- Admin panel tab "I — Project Control" reads `msp-bi/platform.json` and this file.

## Open needs
- Revit 3D model + drawings linked to schedule (completion timing) — not started.
- Real visit statistics need the private server (currently per-browser counters only).
- Real iPad Safari verification.

## 3.72.0 — project scope only inside Project Control
- `gsOn()` = `GS!=='all' && cur==='sched'`; `gIn`, `leaves`/`filt`, `drawTl`, `treeHtml`, `rlHome`, `rlPlan` scope only when it is true. Home, dashboard, projects, planning and efficiency always show all projects; `gsSet` no longer touches `DS_`/`ef`.
- The full-width `#gsBan` row was removed. The selected project shows as the inline `#gsSeg` chip before `#segS` (click opens the picker, ✕ clears). Header pill shows "all" outside Project Control.
- Timeline: bar runs to the planned end (`e-dl`), the red `.ex` hatch runs to the end with delays (`e`, `endD`), with the date in `.exl`; the row caption shows both dates.

## 3.73.0 — local AI assistant
- See `shared/ai/README.md`. Floating icon (bottom-left) and a rail button open the chat; `window.VX_DATA()` / `window.VX_CTX()` expose project facts (actual, planned-to-date, delay, planned/forecast end).

## 3.74.0 — assistant online engine (Coarena)
- Default engine is Coarena's free OpenAI-compatible API; key and model are set by the user in the panel ⚙ (stored in localStorage only). Local Qwen remains selectable. See `shared/ai/README.md`.

## 3.75.0 — server verification badges; admin-set assistant key
- Data center: `srvVerify()` compares every `stPayload()` file with the repo copy (GitHub contents API, falling back to Pages) and `dcBadges()` shows `✓ روی سرور` / `⚠ فقط این مرورگر` / `⚠ با سرور فرق دارد` per project, for pinfo and for delays, plus a summary with "ذخیره روی سرور" (admin, re-pushes all).
- `window.VX_ADMIN.put(path,obj)` writes any repo file with the admin GitHub key. The assistant key is saved by the admin to `shared/ai/config.json` (`k` = reversed+base64, NOT secret; the repo is public), and every user's assistant reads it.

## 3.76.0 — encrypted admin vault
- `shared/vault.json` = `{v,alg,salt,iv,ct,t}`; payload `{gh, coarena}` encrypted with PBKDF2-SHA256 (250k) → AES-256-GCM from the admin password (WebCrypto). Saved from the Data center "🔐" box (needs the GitHub key on that browser). On a new browser, the password unlocks it → `ghTok` stored locally → `storePush` then auto-saves every upload to the repo.
- Plain GitHub tokens must never be committed: GitHub revokes tokens pushed to public repos.

## 3.77.0 — one sign-in for the ecosystem (GitHub Pages)
- `shared/auth.js`: users in `shared/users.json` (`{u,role,sites[],salt,h}`, PBKDF2-SHA256 150k). `<script src="../shared/auth.js" data-require="<slug>">` guards a page: no session → `admin/?next=…`; slug not allowed → root `?denied=`. Used by msp-bi (project-control), trading, mail, files (file-manager), aide (executive-desk). Only active on `*.github.io`; the own server keeps its hub login.
- `admin/` on github.io: sign-in against users.json (first run = create admin + GitHub key, which also writes the vault); after sign-in → `next` or the root page. An admin opening `admin/` again enters the panel.
- Root `index.html`: signed-in users see their platforms; others are greyed with 🔒; "Sign out".
- msp-bi Data center 👥 box (admin): add/update/delete users, role and allowed platforms. Admin sign-in password also unlocks the vault (`sessionStorage.vxPw` → `vxAfterLogin`).
- 3.77.1: `admin/` on github.io uses the original panel sign-in again (demo hub users and passwords, no GitHub key, no users.json). Successful sign-in writes `vxSess` (role admin for the ecosystem admin, `sites` = the user's modules) and goes to `next` or the root page. The users.json/vault setup screen was removed from sign-in.
- Panel data (shared/demo.js on github.io): the whole hub database (users, subscriptions, modules, sign-ups…) is one file in the repo, `data/vertex.json` `{v,t,hub}`. Every browser loads it before the first API answer (newer `t` wins). Every change (not GET, not login) is written back after 1.2 s with the GitHub key already on the admin's browser (`localStorage.ghTok`); without it the bar says changes stay in this browser. The reset button was removed because the data is shared. On the own server, the hub replaces all of this.

## 3.78.0 — key-free upload via repo inbox
- Upload tab box "📤 بارگذاری روی سرور": opens GitHub's own upload page for `msp-bi/data/inbox/` (the owner is signed in to GitHub, so no key in the app). `inboxPull()` lists the folder through the public contents API (no key), downloads new files (tracked by sha in `localStorage.inboxDone`) and runs `ingest()`. Every browser does this on load, so the data is shared. Projects loaded from inbox files count as "✓ روی سرور".

## 3.79.0 — uploads on our own server
- Hub (`hub/server.py`): `GET /api/v1/files/<site>` (list: name,size,ts,by,sha), `PUT /api/v1/files/<site>/<name>` (raw body, ≤ `max_file` 25 MB, needs write grant), `GET …/<name>` (download, read grant), `DELETE …/<name>` (manager/admin). Stored under `<data_dir>/files/<site storage key>/` with `.meta.json`; per-subscription isolation via `ss()`. Tests: `hub/tests/test_files.py`.
- Dashboard: when not on github.io (`HUBF`), `ingest()` first PUTs every dropped/selected file to the hub with `hub.token`, then loads it; `inboxPull()` lists the hub folder and loads new files in every browser. On github.io the GitHub inbox flow (3.78) stays.

## 3.90–3.95
- Top-bar project picker drives the whole dashboard; compare pages (portfolio, eff, SPI, perf, time, cards) keep all projects and highlight the selected one (`dsHi`, `DS_.hiC`); `efFit` sizes tiles to the screen with one inner scroll and auto-zoom.
- Tab «برنامه» (`v-upd`, `UPD`): tree schedule editor working on a copy (`UPD.T`, outline level `L`); `updFix` renumbers WBS and rolls up summaries; save = `mkProj`+`dashMeta`+`addP`+`saveFiles`+`storePush` as a new dated version; CSV / MSPDI XML export.
- AI context (`VX_CTX(q)`) adds the schedule of the named / selected project.
- mpp: uploaded to the cloud; `.github/workflows/mpp.yml` (every 10 min) runs `tools/mpp2xml.py` (MPXJ) and writes `<name>.xml` back; the inbox ingests it.
- Subscriptions (panel, `admin/billing.js`, hub `/plans`, `/register`, `/orders`, `/admin/plans`, `/admin/orders`): unpaid owners only see «اشتراک و خرید»; `vxSess.paid=false` sends every platform page to `admin/#buy` (`shared/auth.js`).


## 2026-11-28 — MSP LIVE local preview 0.7.0-dev.1
Existing v-plugin tab preserved; overview now reads the installed dev.3 add-in snapshot via explicit temporary bearer key and GET loopback. Counts and task table rendered with textContent; no persistence or upload by this module. Other tabs remain disabled. Browser local-network permission and listener ACL may block access; runtime not tested. Cloud account pairing, server storage and write-back pending. Rollback: revert dashboard commit 6097b54a6d58d81fdbe21d7ccb3774568a5dd05f. Next: test Share Snapshot and Refresh Data on Windows, then implement authenticated private server integration. Existing project tab unchanged.

### 2026-11-28 — Local connection acceptance
User reports successful connection after entering the temporary Share Snapshot key. This confirms user-reported local connection only; full field accuracy, refresh after schedule changes, disconnect and cloud pairing remain unverified. No credentials or project data recorded. Next: validate snapshot counts and refresh, then implement private account-scoped cloud sync.

## 2026-11-28 — MSP Update Center
Existing plugin tab now enables Connection & Plugin subtab with snapshot-reported PluginVersion and UpdateStatus, official releases and changelog links. Old snapshots show unknown version; source dev.3 explicitly not published. No browser-triggered installation, no cloud changes. Existing local read preserved. Runtime untested; rollback revert 8abe67ee3a378a62e575e3e5da215ff747bc0b16. Next test with installed old plugin and new Windows build after trust provisioning.


## 2026-11-28 — 0.7.0-dev.4 About and shared release information
AboutForm.cs and Connect.cs add About VERTEX ribbon dialog, installed build, brand VERTEX, developer danialmor, official website/dashboard/releases/changelog and user-authorized public Telegram @Danimor1991. Both desktop and dashboard read public main msp-bi/plugin-about.json (metadata only, never executable trust). Offline fallback and fixed safe links. Main dashboard overview and Connection & Plugin tab updated. Release rule: update shared JSON sourceVersion/history on each milestone; publishedVersion only after verified binary release, keep installed version separate. Contact changes must update fixed fallback links in both clients too. No legal company identity supplied; brand only. No compile/browser deployment test. Rollback revert AboutForm/Connect/UpdateChecker/Setup changes and main metadata/UI commits 95af16b27f3d006d884597015b2afcef523d3446 and 29155329d33ccd763d28ebc932f3aacc99620720. Next Windows test, release automation enforcement and secure updater completion.

## MSP LIVE token in the user record (VX-023, development version)
- Owner decision 1405/09/07: during development keep it simple — the token is stored in the subscription user's record (`/me/profile` → `profile.msp_token`, `msp_token_t`, `msp_dev`), no extra encryption; security comes with the move to the secure host.
- Plugin tab `#vxplVault`: Save online / Restore / Remove; auto-restore after sign-in on any device; masked display (last 3 chars). Admin profile view (admin/people.js) shows it masked.
- Tested: save → refresh → restore; second device same user → restore; other subscription → nothing visible.
- `shared/vault.js` (encrypted variant) stays in the repo, unused by the plugin tab.

## 4.31.1 — MSP portfolio preview
Encrypted subscription archive via existing VX_CLOUD, explicit passphrase, manual new/update selection, saved snapshot selection for analysis tabs. No raw MPP, no automatic identity or version history. Cloud KV is not authenticated tenant isolation; test data only. Browser and live persistence tests pending.

## 4.31.3 — MSP Task & WBS Manager
Read-only selected project, summary branch filter, search, status filters, 100-row pagination, task details. Uploaded dashboard schedules and live snapshots have different field coverage. Runtime testing pending.

## Plugin repository (VX-024)
- Independent store for the Plugin tab, per subscription: index doc `msp-plugin-index` (→ `msp-<tc>-plugin-index` via shared/cloud.js) `{t, projects:[{id,key,name,start,finish,status,tasks,resources,uploadedAt,by,versions:[{t,hash,file,size,tasks,by,plugin}]}]}`; snapshot JSON files in files site `vxpl-<tc|head>` named `<id>-<ts>.json` (max 20 versions kept in the index).
- Recognition: key = project Name (lower-case, without .mpp); fingerprint = SHA-256 of task identity/dates/progress/cost. Badge `#vxplUpBox`: ✗ red not uploaded · ! amber changed · ✓ green uploaded; upload button turns it green.
- Projects sub-tab = `repoUI()`: cards per schedule, version picker, open in plugin tabs, remove (deletes files). Plugin data (`data`) is local to the plugin script; the dashboard is not touched.
- The old passphrase archive (`projectUI`, doc `msp-plugin-portfolio`) is no longer called.
- Add-in note: the snapshot has no project GUID/FullName yet; adding `Project.GetServerProjectGuid`/`FullName` would make recognition independent of renaming.
- Tested (mock cloud): ✗ → upload → ✓; changed → ! → upload → ✓ (2 versions); second schedule separate; reload → status kept; open version → Activities tab shows it.

## Dashboard data source (VX-025)
- Settings panel (#disp, rail gear) → "منبع داده‌ی داشبورد": `upload` | `plugin`; saved per subscription as `dashSource` in `msp-plugin-index` (cache `localStorage vxDashSrc`). `window.VXSRC.get()/set()`.
- Code lives inside the main closure (before `window.VX_DATA`). Plugin mode: latest version of every repo schedule → `toT()` (snapshot task → dashboard task: dates→ms, TotalSlack minutes→days/480, cost/EVM fields) → `mkProj()`; code = `pr.link` or `PL<n>`. Uploaded `FILES` are kept in memory (`UP`) and restored on switch back; `saveFiles`/`storePush` are paused while plugin data is shown; `storePull` re-applies plugin mode after it loads.
- Badge `#vxSrcBadge` in the top bar. Tested: plugin → Project Control timeline shows PL1/PL2; reload keeps plugin; switch back restores 1001/1002/1006.
- Open: linking a plugin schedule to an existing dashboard project code (`pr.link`) for names/PM from dim/pinfo; per-tab source choice later.


## 2026-12-01 — Plugin project workspace
Production implementation preserves existing plugin analysis tabs and subscription cloud repository. Project identity dialog before explicit upload; editable display/code/short/manager/color on existing records; duplicate code validation within loaded subscription index. Scoped CSS and KPI cards. Existing name-based matching remains; central dashboard ingestion not yet enabled. Browser tests pending. Rollback: revert release commit.


2026-12-01: Plugin-only workspace refinement: searchable grid/list, project creation, source identity dialog, architectural illustrative covers. Existing cloud repository and analysis callbacks retained. Not pixel exact; browser tests pending. Revert commit to roll back.


2026-12-01 — Plugin frontend: five primary navigation controls, analysis disclosure, themed project cards, real repository metrics, status overlays, registration dialog. Connection opens existing overview connection controls; history uses existing sync view. Illustrative SVG covers retained. No backend changes. Two inline scripts syntax checked; browser and Pages verification pending. Revert commit for rollback.

## Plugin Center redesign (VX-038, 1405/09/10)
- Reference: owner-approved image «مرکز افزونه» (ChatGPT, 2026-12-01) + owner rule "follow the Dashboard tab pattern".
- Layout = Dashboard pattern: `.wkbar` title row («مرکز افزونه — <section>», connection status, section pills `.seg2`), one fixed `.dframe.vxpc-frame` whose inner `.vxpc-sc` scrolls (page never scrolls at ≥900px).
- Sections: Overview, Projects (default), Connection, Sync history (real versions from `msp-plugin-index`), Settings; analysis views stay under «تحلیل پروژه».
- Projects: 4 KPI cards from real records (connection = live snapshot received; registered; synced = has ≥1 cloud version; needs setup = no code + unregistered live snapshot), toolbar (new project, grid/list remembered in `vxplMode`, search by name/code/short), cards (illustrative SVG cover marked «تصویر نمادین» — no fake photos, status flag, name+dot, code, source file, last sync, revision vN.0, task count, open dashboard / complete setup, ⋯ menu: edit identity, other version, delete with confirm).
- Registration panel (`projectIdentity`): floating left dialog, source file + UUID (copy), name*, code* (normalised: trim, spaces→-, upper; pattern A–Z 0–9 - _; unique in the subscription index), short name, manager, colour swatches; Escape/cancel = nothing saved. Opens automatically once per project per session when an unknown snapshot arrives (`vxplAsk:<scope>:<key>`).
- Files: `msp-bi/plugin-center.css` (scoped `.vxpc`, `.vxpl-identity`), `window.VXPLI` icons, `repoUI()`/`syncUI()`/`projectIdentity()` in index.html. Data schema unchanged (`msp-plugin-index` projects[].identity {display,code,short,manager,color}); no migration.
- Limits: code uniqueness is checked in the browser against the latest index + CAS save (`X-If-T`), not a server-side unique constraint; identity is still keyed by snapshot name (`keyOf`), not a durable MSP UUID; covers are illustrative until owners upload photos.
- Rollback: revert the VX-038 commit (index.html + plugin-center.css).
- (VX-038b) Sections now: Projects · Project analysis · Connection · Sync history · Settings. «Overview» was a duplicate of Connection (same panel) and is merged into it. Project analysis = second pill row inside the frame (like Design Planning's designer row): Summary (new: average progress, tasks, done, not started, critical, start/finish/status date, progress bar) · Tasks/WBS · Gantt · EVM · Resources · Cost · Baseline · Critical path · WBS lock · Errors. «Open dashboard» on a card opens the project's Summary. Empty analysis shows a designed empty state with a link to Projects.
- (VX-039) «مرکز کنترل» section: server-managed plugin settings (owner concept "Install once — update forever"). Plugin picker (MS Project active; Revit, AutoCAD, Excel marked "coming soon"), Feature Manager switches, Ribbon Manager checkboxes with a live ribbon preview. Stored in global cloud doc `vxpl-control` {t, plugins:{msp:{features:{extract,multi,cloud,pm,wbs,aisched,risk}, ribbon:[inspect,conn,projects,wbsopt,ai,about]}}} with CAS save; only the ecosystem admin edits. Add-in contract: GET `<cloud>/doc/vxpl-control` at start-up. **Not yet read by the current add-in** (needs add-in support on the plugin branch); the page says so.

## PC-040 — Multi-project local refresh (2026-12-02)
The connection reads /v1/projects every five seconds while the browser is visible, uses /v1/snapshot?projectId=UUID for the selected project, starts on token entry/restoration and pauses on explicit disconnect. New projects appear as pending cards and require an explicit upload; archive history is retained. Prefer sourceId match, with legacy name fallback for records without sourceId; no data migration. Full snapshot fingerprint excludes capture timestamp/update metadata, so first post-change upload may create a revision. Token stays in existing input/account flow; no new browser persistence or cloud token store. GitHub Pages cannot provide private hub profile API itself. Actual Windows/browser validation pending; syntax checked affected inline scripts. Revert this commit for rollback.


## PC-042 — Adaptive Project Control 01 identity (2026-12-23)
The approved 01 red (#FC4447) number and triangle stay fixed; the V switches graphite/silver based on the effective app theme, with OS fallback. A route-gated loader activates only Project Control desktop/mobile, not AI or app query routes. SVG tab and header assets are theme-aware; the static opaque PNG is used for pinned web-app icons. iPadOS controls the Home Screen and Favorites cache; real-device verification is separate. Home and the main VERTEX mark are unchanged until the final coordinated rollout. No data, identity IDs, access or app logic change. Reverting the release restores the former icon assets.

## PC-043 · MSP schedule reports
Plugin Center → Projects → Open Dashboard opens Schedule report for the chosen version. The report uses only that snapshot, without switching the subscription source. The plugin dashboard source also uses the new progress series for fully baselined schedules.
Use BaselineStart/Finish (original Baseline), ActualStart/Finish and PercentComplete from active leaf tasks. Use Number4 if all weights are positive, otherwise inclusive baseline calendar days, or equal weights when baselines are incomplete. StatusDate takes precedence over capture and upload dates. Linearly interpolate to each recorded percentage over the actual interval, ending at status for open tasks. This is a reconstruction, not timephased work. Undated progress appears only at cutoff. Incomplete baselines suppress comparisons in Schedule report. Run node msp-bi/plugin-report.test.cjs.

## Manual project registration (4.2.1)
Project data normalizes Persian and Arabic numeric input. Manual cloud saves update the subscription project information and index without publishing plugin schedules. The form keeps the draft on failure and refreshes the list after acknowledgement.

## Project data and archive (4.2.2)
Project data owns Active, Archive and Deleted. A confirmed deletion is recoverable. The subscription's msp-archive document stores separate codes and deleted maps. Keep project codes reserved and linked files, information and schedules intact. Restore returns the original project to Active. Both the project information and status editors check document versions on supported cloud servers. Delay records use project IDs and only fall back to unique exact names. Run node msp-bi/tests/project-registration.cjs for offline regression coverage.
