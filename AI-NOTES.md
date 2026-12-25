> **Standing rule (2026-12-03):** English is the base language. Whatever you touch, rewrite it in English (text, labels, comments, release notes). Other languages come only from translator/engine.js.


## 6.4.0 — VX-015 user profiles / VX-016 skip initial password
- admin/people.js (window.VXP): own profile editor (details, photo, documents) mounted on the Profile page; read-only profile dialog for admins
  (head-office staff, subscription users, tenant detail) via `data-vxp` buttons; "Last connected" column, lists sorted by it, online = seen < 5 min.
- Files: cloud site `vxp-<ucode>` (photo.<ext>, documents `<kind>-<id>-<name>`); metadata in user.profile {photo, photo_t, docs[]}.
- demo.js: /me updates last_seen (max every 5 min) and pushes; login pushes last_login; /auth/change-pin and /me/profile wait for the
  cloud save (push(true)) and return `cloud:true|false`; pending saves are flushed on pagehide.
- hub/server.py mirrors the profile fields; /me refreshes last_login; tenant and staff lists return profile.
- Initial password screen: «فعلاً رد شو (Skip)» enters without changing; must_change stays, so it is asked again next sign-in.

## 6.4.1 — VX-017
- User menu «تغییر رمز» opens a dialog (old, new, repeat) → /auth/change-pin, waits for the cloud save.
- The ecosystem admin (code Admin) is renamed to «دانیال» on login / first request when the name is still a default; i18n shows "Danial".

## 6.5.0 — VX-018
- Tenant detail: «نام کاربری / رمز» column, masked; 👁 calls GET /admin/tenants/:id/creds (ecosystem admin only, audit tenant.creds.view) and shows username/password with Copy. Demo (github.io) stores passwords in plain text so it works there; the real hub stores hashes and cannot show them.

## 6.5.1
- New panel page #creds (NAV_ADMIN, group Customers & users): GET /admin/creds lists every subscription user with password (masked until "Show passwords"), search, copy, last connected. Verified on the live data copy.

## 6.6.0 — VX-019 corner dock
- shared/vxdock.js (loaded by auth.js for signed-in users, top frame, not the landing): VERTEX button bottom-left; tap fans out tabs AI (VXAI.open, loads ai.js if missing), Chat (if allowed messenger), About (vxAbout), Home (not on home/app). body.vx-dock hides #vxaiFab #vxAb #vxMsg #vxHomeBtn. Bell stays bottom-right.

## VX-020 Plugin tab
- msp-bi: new tab data-v="plugin" (#v-plugin, MSP LIVE preview shell, sub-tab bar disabled until the design preview is approved — see the MSP LIVE design brief). Projects tab (#v-proj) kept intact but hidden by default.
- Tab switches: module settings.tabs {proj, plugin} for project-control, edited in admin/platforms.js (Dashboard tabs fieldset), exposed publicly as modules[].tabs; msp-bi applies them (cached in localStorage vxTabs), show() refuses hidden tabs.

## VX-021 icon button standard
- shared/ui-btn.css (loaded by auth.js everywhere; html[data-vxui=page|panel]). Frame: 38px circle; tree toggles 30px; AI header 34px (header wraps to two rows). Light page = A outline ring, admin light = I neumorphic, dark = E dark glass. Use class .vxb for any new icon button.
- Bell: #vxBell hidden when the dock is present; dock tab "bell" clicks it, #vxBellBox moves to the left; unread count mirrored on #vxDockB.

## VX-022 auto update
- auth.js polls shared/releases.json (no-store) on load, every 5 min and on visibilitychange; version change → reload if hidden, else green "new version" bar. msp-bi/sw.js navigation fetch uses cache:no-cache.
- sw.js (root) and msp-bi/sw.js: same-origin pages/scripts/styles network-first with cache:no-cache, cache only as offline fallback. Root sw no longer builds new Request() from navigate requests (threw). Verified: changed page visible on the first reload despite max-age=600.

## VX-023 token vault
- shared/vault.js; see msp-bi/PLATFORM.md for crypto, doc names, tests and limits.

## VX-026 search autofill
- auth.js guards every search-like input (type=search, placeholder/aria/id with جست/search/find, data-dlq, .tfq): autocomplete=off, readonly until pointerdown/focus/keydown, and clears a value not typed by the user during the first 13 s. vxplKey is now type=text with text-security so browsers do not pair it with a username.

## VX-027/028
- Header stat chips (.ms in efStats/dlStats/fiStats/pvStats/scStats/inStats) → 38px circles; tip #vxTip (data-vx-t/data-vxt, separate from the dashboard [data-tip]).
- msp-bi VERSION now comes from shared/releases.json project-control; About also shows ecosystem version; releases changelog entries are prepended (dedupe by version+title — the old dashboard history reused 3.6x–3.7x numbers). Never bump VERSION/CHANGELOG in msp-bi by hand again; bump releases.json.

## Dashboard sub-tabs (1405/09/09)
- Visible sub-tab bar = DPAGES list (not the hidden [data-e] buttons). Removed e:perf and e:eff; their data lives in the SPI table (added stage, sub, efficiency columns). Saved views e:perf/e:eff fall back to e:spi.

## DESIGN.md (1405/09/10)
- Root `DESIGN.md` is the mandatory design law (owner request). Read it before any UI change; update it when a design rule changes.

## VX-040/041 (1405/09/10)
- Theme project (github.com/danialmor/theme v1.1, adds pure-black glass themes obsidian/onyx) is loaded on every page by `shared/theme/bridge.js` (via auth.js); `shared/theme/adapter.css` maps --t-* onto VERTEX tokens under html[data-vxt]. Choice = localStorage vxThemeRepo {light,dark}; default dark = obsidian. VERTEX keeps its own light/dark switch; bridge calls Theme.use/setDark.
- Per-person settings: `shared/prefs.js` saves vx.theme, dsDisp2 (Project Control display settings) and vxThemeRepo into the user profile (`/me/profile` → prefs, JSON, max 6000) and restores them on every page/device. hub/server.py and demo.js accept `prefs`.
- Display settings drawer: 520px, 2 per row, theme rows, colours for every real project, whole drawer scrolls.
- VXCTX: one context menu (right-click / long-press / ⋯) in Project Control: plugin cards (open, edit identity, versions, copy code/file, delete) and Design Planning rows (edit, status, progress, designer, +7 days, Rev+1, copy, delete).

## 2026-12-02
- Owner rule: digits are always Latin (0–9) on every page in every language. `shared/latin-digits.js` (MutationObserver over text, attributes, inputs and same-origin iframes) is loaded before `</body>` on every VERTEX page except `aide/` (Aide does it in its own source). DESIGN.md updated.
- Theme fix: app/index.html is marked html[data-vxui=app] and adapter.css maps its own tokens (--bg --card --card2 --txt --mut --line …) to the Theme; before, a light Theme turned only the page background light. bridge v3, adapter v3, auth.js cache bumped.
- msp-bi: upload page split into tabs (مرکز داده · فایل‌های mpp · راهنما · گزارش فایل) by a renderFiles wrapper; project-control timeline (drawTl) is paged to fit the viewport (tlPageSlice, buttons data-tlpg).
- One panel for everyone: admin/ is the home for admins, subscription owners and their users (NAV_USER = My platforms + My profile, view UV); app/ redirects to admin/#overview; demo.js and hub/server.py give panel=true and home=/admin/; auth.js and vxdock send people to admin/.
- msp-bi management summary: KPI strip slimmed (.efx .tile one-line).
- msp-bi map: real world map (Leaflet 1.9.4 from unpkg + OpenStreetMap tiles, dark theme by CSS invert; CARTO now needs an API key so it is not used). Project places in localStorage mspGeo {code:[lat,lng]}; 📍 + click map or place search (Nominatim) sets them; unset projects shown approximately (dashed, ≈). drawMap is reassigned near the end of the main script.
- msp-bi: #smart in the URL no longer auto-opens the smart page on load (it stayed in the URL and hijacked every reopen). Map places also saved to VERTEX Cloud doc msp-geo (merged on load).
- New: docs/WORKPLAN-fa.md — owner work plan "نوشتن برنامه زمان‌بندی جدید" (project data, units, materials, WBS, auto activities, calendars, baseline, 3D model). Tick items there as they are done.
- msp-bi plugin «تحلیل پروژه → گانت»: replaced the date table with ganttTree(rows): WBS tree open/close like «درخت», Shamsi dates, progress, timeline bar with today line; late rows red, critical names red.
- Panel overview: each «بخش‌های اشتراک» card is a link to its platform (BRAND.platform(slug).href); planned or unknown parts stay plain.

## AI router — one channel for the whole ecosystem (2026-12-04)
- Every platform (home, msp-bi, admin, ai, app, desk, files, trading, aide, translator) asks through `window.VXAI` from `shared/ai/ai.js`. No platform may call an AI provider directly (admin's provider test in admin/aipro.js is the only exception).
- Providers = Coarena (key in config) + every OpenAI-compatible provider the admin adds in Control panel › AI. Adding a new AI = adding a provider there; nothing else changes.
- Routing (`route()` in ai.js):
  1. Fastest first, by rolling average answer time per provider (this device, seeded from cloud doc `ai-usage`, last 7 days). Unknown providers count as 4 s.
  2. Failure or timeout puts a provider in cool-down: 1, 2, 4, 8, 15 min. Cooled-down providers are still tried last, so the channel heals itself.
  3. Time limits: streams must send the first token within 15 s; `ask` must answer within 45 s. Then the next provider takes over.
  4. `ask` is hedged: if the fastest has not answered in 3.5 s, the next one starts as well; first good answer wins, the others are cancelled.
  5. `cfg.route === 'priority'` keeps the admin order instead of speed.
- Debug: `VXAI_ROUTE()` in the browser console lists the current order, average ms and cool-downs.
- Not yet covered: the own-server hub path (`VIAHUB`, `/api/v1/ai`) proxies to one key on the server and has no failover.

## Standing working rule (Danial, 2026-12-04)
- Solve every issue at the root, never case by case or superficially: find the underlying cause, fix it once in the shared layer so it applies to every page and platform, then confirm which places it covers.

## Rule: delegated click attributes (2026-12-04)
- Click handlers find their target with closest('[data-x]'). Never put the same data-x on a container as a state marker: every click inside it then triggers the handler (this broke the Upload drop zone: #fiBody had data-ft, the tab handler re-rendered the page on each click and the file input was destroyed before the picker opened). Use a different name for markers (Upload now uses data-fv) and scope tab handlers to their bar (#fiTabs [data-ft]).

## Danial-only free tier (1405/09/14)
- AI stays II at ai/ — no rename. Danial-only free-tier providers (freellmapi idea) — see ai/PLATFORM.md. Fields tier/rpd in ai-config providers; multi-key rotation in chain(); cap check in route().

## VX-050 themed dialogs (1405/09/14)
- shared/dialog.js (loaded by auth.js; direct tag in aide/, msp-bi-next/, trading pages without auth.js). Replaces window.alert/confirm/prompt with one themed floating box.
- Old sync calls: inside a user action the box opens, the call returns no/null, and after OK the same action is replayed with the answers (chained questions supported). Outside a user action the browser box is used.
- New code MUST use `await VXD.confirm(t)`, `await VXD.prompt(t, v)`, `await VXD.alert(t)` — never the browser boxes.

## VX-056 one calendar (1405/09/14)
- shared/cal.js (window.VXCAL), loaded by auth.js (direct tag in aide/, msp-bi-next/, trading pages). Person's choice = localStorage vx.cal ('persian' default | 'gregory' | other Intl), synced by prefs.js, set in the profile card.
- Display-layer pass over all text nodes (SVG included) + title/aria-label/placeholder: Jalali numeric / day-month-year / month-year (Persian or English month names) ⇄ Gregorian numeric (yyyy-mm-dd) / "5 Dec 2026" / "Dec 26". Data and inputs are never changed.
- translator/engine.js calStr delegates to VXCAL.conv. New code: write dates in any of these forms, or use VXCAL.fmt(date, 'num'|'dmy'|'my'). Use data-nocal on an element to opt out.

## English source rewrite — Project Control (1405/09/14)
- msp-bi/index.html: Persian display text replaced with English from cloud doc tr-en (key = djb2 of trimmed text, same as translator/engine.js). Markup text and title/aria-label/placeholder, plus JS string literals whose every use in the file is display-only. Phrases also used in comparisons, object keys, regex or double-quoted strings were held back (still Persian; translator covers them). Next: review the held-back phrases one by one, then other platforms.

## English base — rewrite plan (1405/09/14, owner decision)
- English is the base and source language of the whole platform; pages start lang="en" dir="ltr"; Persian comes only from translator/engine.js.
- Two calendars only: Gregorian and Solar Hijri, both written in Latin (cal.js turns Persian month names into Latin ones).
- Project Control rewrite: stage 1 done (translation memory + dictionary /tmp batches; rule: a phrase is replaced only where every use is display-only).
  Left: ~1,350 display phrases (mostly demo data and release notes), ~1,080 phrases also used in logic/data matching (need code changes: keep Persian aliases for Excel matching, English for display).

## Rule: global names
- One global per job. `window.VXCAL` = shared calendar converter (shared/cal.js). The msp-bi working calendar is `window.VXWORKCAL`. Before adding a window.X global, grep the whole repo for it.

## msp-bi source is English (2026-12-05)
- 4,317 Persian UI texts in msp-bi/index.html were rewritten in English by tools/fa2en-convert.js (acorn tokenizer: only string literals, comments and HTML text; never regex, object keys, compared/looked-up values, header-alias lists). The original Persian wording was written into the Persian translation memory (tr-fa), so the Persian UI reads exactly as before.
- Persian that remains in the source is data logic on purpose: values stored in data (e.g. due==="امروز", priority "فوری"), Persian activity-name classifiers (regex for concrete/slab/wall…), Excel header aliases. Do not translate those.

## Schedule understanding (msp-bi/understand.js, 2026-12-05)
- Columns: loose header matching (synonyms EN/FA, letter forms, extra words) inside normRows; if Name/Start/Finish are still missing the parser throws code 'cols' and ingest opens «Which column is which?» (AI pre-fills); the mapping is remembered per header layout (localStorage vxColMap).
- WBS levels: level 1 = first real WBS level (a single project-summary row is not a level). Each level is classified group / activity / location / phase / other from the names (trade words, place words, repetition) + AI second opinion. Confident → saved automatically; unsure → «How is this schedule organised?» dialog. Saved per project in cloud doc msp-struct {p:{code:{levels,main,by}}}.
- Main level is used by: dashboard groups (A.groups), stage detection, progress-by-group tiles, AI Planner phase list, Project data «Schedule structure» card (Review button). API VXSTRUCT.main(code) / mainD(P) (parser depth).
- Free sign-up: Start free → Free plan (1 project) → msp-bi/?start=1#files.

## Delay explainer (VX-095, msp-bi)
- `VX_SLIP(code)` / `VX_SLIPTXT(code)`: split a project's finish slip (current finish − first-plan finish) into driving activities
  (late start/waiting vs longer duration, already-happened vs forecast). Walks leaves in start order, crediting each rise of the running slip.
- Fed into `vxAiPack(q)` for the selected project or any project named/coded in the question, so the AI assistant can answer "why is X delayed?".
- Schedule details: the red delay status chip opens the same breakdown.
- Finding 2026-12-05 (Sajad 1009, Sarzamin): 116 d comes from the schedule file, not the dashboard — start +21 d, excavation waits until 1405/10/03,
  and excavation 15→32 d, debris hauling 3→36 d, foundation and shoring longer than first plan; most of it is forecast, not yet happened.

## Mobile address (VX-096, msp-bi)
- Phones (iPhone/Android Mobile UA, or touch screen narrower than 600px) are sent from /msp-bi/ to /msp-bi/m/ (query and #hash kept). iPad stays on desktop.
- /msp-bi/m/ is a shell that loads ../index.html with `<base href="../">`, `window.VX_MOBILE=1` and `html.vx-m`; phone CSS lives in msp-bi/m/mobile.css (scoped to html.vx-m). One codebase, same data and permissions.
- `?desktop=1` keeps a phone on the desktop page (remembered in localStorage vxDesk; opening /m/ clears it).
- VX-097 phone bottom tabs: Letters/Messages hidden until `window.VX_MAIL_ON` / `VX_CHAT_ON` are set (platforms launched). ☰ in the phone top bar lets each user pick up to 4 tabs per role (localStorage `vxMTabs:<role>`); AI always sits in the middle. Available tabs = role tabs + any view the role has (MV[role:id] or MV[id]).
- VX-098 phone pages (supervisor + project manager): Report = Daily · Delay · Answers (PM: answer delays) · Progress (in-progress activities, % per day kept in MD.prog per project|WBS); Plan = AI plan (VXAIPLAN.latest) · Next 30 days (schedule leaves); Downloads = cloud files named <code>_…, drawings, blank templates; Home adds "My projects". A project picker sits on each page (MD.proj). Note: `data-mpgs` is the alerts button — don't reuse it.
- VX-099 msp-bi/work.js (`VXWORK`): in-progress activity progress in cloud doc `msp-work` (per tenant), one entry per activity per day; project files (drawings/PDF/any) in file site `msp-docs[-tenant]`, names `<code>__<file>`. Used by phone Report › Progress + Downloads and desktop Project Control › In-progress work + Upload › Project files.
- Phone scroll fix: mobRender only scrolls to top when the page (role/tab/sub/project) changes; data refreshes keep the scroll position.
- Phone AI tab: panel sits between top bar and bottom tabs, uses page colours, hides close/full/page/side buttons; tapping another tab closes it.
- RULE (repeated by Danial 2026-12-06): everything built for him is English — UI text, sample/demo data, labels, comments. Persian appears only through the translator. Exception: Persian column aliases that match his real Excel/Forms exports (parser lookups) stay as they are.
- 2026-12-06: phone views cleaned — status labels (On track / need attention / Critical), workforce trades, delay causes, sample data now English.
- VX-101 AI on phones: never full-screen (no platform tabs: Chat/Services/Usage/Compare/Prompts) — `setFull` is forced off when `window.VX_MOBILE`. Empty chat shows the welcome (greeting + category pills + 2-column suggestion cards); bubbles and pill composer styled in msp-bi/m/mobile.css. Welcome tiles and texts in shared/ai/ai.js rewritten in English.
- VX-102 msp-bi access (control panel › Dashboard access, owner): job titles × permissions (upload, files, aiplan, progress, delays, answer, manage, all) stored per subscription (`msp_roles`); each user gets `msp_title` + `msp_projects` (project-code tick boxes, also in the user form). "Dashboard admin" is fixed, full access, max 5 people (error msp-admins-full). Session carries `msp_access` → vxSess.acc → msp-bi/access.js (`VXACC`): html.acc-no-<perm> classes, read-only when no upload/manage/files, file lists filtered to assigned codes when no "all", phone role from title (sup/eng → supervisor on his project, pm/control → PM board, director → CEO), role switch locked. Users without a title keep the old rules (leader = edit). People must sign in again to get new rights.
- VX-103 delete guard: shared/delguard.js (loaded by msp-bi and the control panel). Any confirm() about delete/remove and every VX_CLOUD.delFile asks for the subscription's admin delete password (owner sets it in Control panel › Dashboard access; stored as SHA-256 of "<tenant code lowercase>:<password>" in tenant.del_hash, carried in the session as vxSess.dh). No password set → type DELETE. One confirmation unlocks deletes for 2 minutes. Temporary codes sent to the owner are not built (no email/SMS channel yet).
- Control panel theme fix: ui/2027-adminkit.css sidebar no longer hard-codes white text (it assumed a dark sidebar); brand, group titles, items, icons, hover and active state now use --sideInk, which the theme adapter sets for light and dark. Added sidebar icons for Dashboard access, Scores, Subscription.
- Dashboard access: titles/permissions now save automatically 0.7 s after any change (status next to Save titles); a person's Save first saves pending title edits; renaming a title updates the people menus. Cause of 'titles lost': edits were only kept in the page until Save titles was pressed.
- VX-104 phone Report › Progress record card: three ways to pick — Next 15 days (starts from 7 days ago to 15 days ahead, or finishes within 15 days; grouped by location/parent), By WBS (level 1 → level 2 → activity), New activity (free text).
- VX-105 phone Report › Progress: project tabs (pills) above the record card for anyone with 2+ projects (assigned codes from Dashboard access, PM's projects, or all for admins); the tab sets MD.proj, so recording and the list below are per project. PM phone tabs now Home · Report · AI · Delays · Projects. Record button label is 'Save' (the translator turned 'Record' into 'رکورد').
- Project tabs now sit under the page title on every phone project page (Report, Planning, Downloads) via mHead(); hidden only when Dashboard access limits the person to one project (then the fixed project name shows).
- Service workers (sw.js root, msp-bi/sw.js): page navigations fetch a unique URL (?_vx=time, no-store) so GitHub Pages' 10-minute CDN copy is skipped; the response is re-wrapped so the page URL stays clean. New releases show on the next open.
- VX-106 phone UI redesign (msp-bi/m/phone-ui.css, scoped html.vx-m): soft grey canvas, white 24px cards, big tabular numbers, one red accent, iOS segmented controls, black active pills, floating pill dock with line icons (MICO/mIco in index.html replace emoji in the bars). Reference: Danial's alarm-app video + HeroUI design language (HeroUI itself is React, not usable directly).
- vxPhoneOn() (head of msp-bi/index.html): phone layout + phone design also turn on whenever the app shows its phone view (window ≤ 820 px, ?m=1, mobForce), e.g. the installed desktop app in a narrow window — not only on real phones.
- VX-107 phone: project manager home redesigned (hero line, 3 big numbers, one wide card per open project with big actual %, plan/actual bar, delay/efficiency/vs-plan); light/dark button in the phone top bar (uses #themeBtn); AI tab uses the phone palette, never opens full-screen on narrow windows (vxPhoneOn also on ≤820px at load), AI pill stays active across re-renders.
- VX-108 phone pages per person (VXACC.phoneRoles): 1 project → Site supervisor; 2+ projects → Supervisor + Project manager; all projects / Deputy title → Deputy of execution + PM + Supervisor; Executive affairs expert → own (Follow-up, Reports) + Deputy + Supervisor + PM; Secretary → Secretary + CEO; Design manager → own + Designer; Designer → own. Role switcher lists only allowed pages. New roles dep (Portfolio, Delays, Projects, Planning) and exp (Follow-up, Reports, Delays, Projects). New standard titles in Dashboard access (deputy, expert, secretary, dmgr, designer) appear for existing subscriptions unless removed (tenant.msp_removed). Dock z-index above AI panel; bottom tabs only from the role's own pages.
- VX-109 simulation (🧪) on the phone: only for subscription admins (eco admin, owner, Dashboard admin) and only while the subscription has no real projects (mSimAllowed) — hidden for Sarzamin.
- VX-109 AI actions: msp-bi sets window.VXAI_ACT {prompt(q), run(action)}. shared/ai/ai.js adds prompt(q) to the system context and, after each answer, runs every ```action {json}``` block (runActions), showing ✓/✕ lines. Types: progress {project, wbs, activity, percent} → VXWORK (WBS from the project's activity list given to the model, so Persian speech maps to English schedule names; else fuzzy match; else "added on site"), pour {project, date today|tomorrow|YYYY-MM-DD, title, volume} → MD.pours, delay {project, activity, days, cause, desc} → MD.dl. Permissions checked with VXACC. Works by voice because the mic only fills the question.
- VX-110 Project Control › Work board (msp-bi/workboard.js, VXWB): six tiles per project — Activities in progress, Work cycles, Concrete pours (date, roof/level, elevation code, element, m³, poured), Permits (steps by permit, status, paper-file location, latest step), Progress invoices (items with approved tick), Tasks (owner, due, done, late). Small tile = key number + latest entries; click → full list + add form. Records live in VXWORK.recs/rec/unrec (msp-work doc, field r[code][kind], merged by id). AI actions cycle/permit/invoice/task/pour write to it, and the prompt carries the project's records so the AI can answer 'which permit step / where is the paper file / what's approved / what to do next'. Bridge window.VXB exposes drawSched, mode, vxWorkUI, jdn, toast, esc (appMain functions are not global).
- VX-111 Project Control › AI screen (msp-bi/aiscreen.js, VXAIS): the tab is an AI-designed display per project. snapshot() gathers project KPIs, delay breakdown (VX_SLIP), schedule (late, running, next 14 days), progress reports and all VXWORK records; VXAI.ask returns JSON {headline, mood, accent, panels[hero|kpis|bars|donut|timeline|list|checklist|plan|note, span 2/3/4/6]} rendered as a bento deck. Cached per project 20 min (localStorage vxAis:<tc>:<code>), 'Redesign' forces a new one; without AI a local rule-based designer fills it. Command bar sends text to the AI with VXAI_ACT (records + answers) and redesigns after recording. 'Recorded data' shows the old tile tables for editing. Test switch localStorage vxAisNoAI=1 = local design, no AI call.
- AI screen versions: last 10 designs per project kept (localStorage + cloud doc msp-ais, shared in the subscription); a new version is made when the project's data signature changes (any command, record, report or schedule upload) instead of a 20-min timer; ‹ Version n of N › switcher to look at older ones.
- AvalAI added as an AI service preset (admin/aipro.js): base https://vertex-cloud…workers.dev/relay/api.avalai.ir/v1 (worker relay, api.avalai.ir added to RELAY and deployed 2026-12-06), model gpt-5.6-luna. Key is entered by Danial in Control panel › AI. Note: the deployed worker differed from cloud/worker.js (fewer RELAY hosts); only api.avalai.ir was added live.
- VX-112 phone home = smart tiles: VXAIS.phone(code) shows the AI screen's latest design for the project as full-width tiles (designs it if missing, same 10-version history); supervisor home uses it. mAnn() now lists real upcoming items (open tasks, pours ahead, unfinished permit steps from VXWORK); sample notices only in simulation or when nothing real exists. Layout fixes: ellipsis on long names, wrapping numbers, content clears the dock.
- Phone: profile button (avatar, [data-vxprofile]) at the end of the top bar opens shared/profile.js (#vxpf, z-index above the phone bars); role title in the top bar truncates.
- Sign out: shared/profile.js has a red 'Sign out' button at the bottom of My profile (every platform, phone included) → VX_AUTH.logout() (clears session, back to admin/ sign-in).

## 2026-12-06 · VX-113/114
- Phone AI tab: compact hero and one-line tiles (2 columns), big "Talk to the assistant" button (clicks the mic), larger mic/send; the box no longer focuses the textarea on phone (no keyboard until the user taps it).
- Phone top bar: "Trial version" only when there are no real projects; otherwise "<tenant name> · N projects" (vxSess.tn added at sign-in).
- Access: dadmin title counts as full; full/all-projects users see every project in every role page (mMine, mPick).
- Delays: phone Delay/Answers/Delays pages now use the site form (openDelayReport) and the same "Requests and responses" records (mDlRows/mDlList); tapping a card opens dlOpenResp. Activities and categories in the form are collapsible dropdowns (details.dldd).
- VX-115: phone delay form is inline in the tab (openDelayReport(pre,host) / dlOpenResp(id,host) render into a host instead of the sheet); answers open in place under each card. Deputy home lists delays awaiting response (answer in place). Full-access users get all projects as MD.pms (PM home).
- VX-115: phone AI plan read saved rows as arrays [w,n,bs,bf,s,f,ns,nf,cut,mv,crit] (they were shown blank); milestones card added; plan lookup by code/uid or project name (mAiPlan); re-renders on vx:aiplans.
- VX-116: CEO phone home shows the desktop spotlight tile (spotSlides data) as #mSpot with dots, arrows and swipe.
- VX-117 (phone slow/stuck scroll): on a new device inboxPull2 downloaded and parsed every project xlsx (~6 s main-thread block each, ~90 s frozen). Files whose version is already loaded from the online store (FILES snap / HIST) are now marked done without parsing; done list also kept in memory (INB.done) in case localStorage is full.
- VX-118: notices removed from the phone (bell hidden, mAnn shows only real "Coming up" work items).
- VX-119: phone top bar language button (فا / EN) calls VXLANG.set — translator engine already runs on /m/.
- VX-120: phone Talk button follows the mic class (rec/busy): black idle, green + pulse "Listening… tap again to finish", red "Stopped" for 1.5 s, then "Converting…" while busy.
- VX-121: smart tile (#mSpot, desktop spotlight data) on the home of every phone role; AI plan shown as a WBS tree (Level 1/2/3/All, collapsible groups, names from plan.gn). Top bar no longer duplicates its buttons.
- VX-122 AI schedule lookup: "فارابی طبقه 5 کی بتن ریزی" found nothing — the question used a digit and Persian words while matching only used English ordinals. Now digits (Persian/Latin) after طبقه/سقف/دال/level become ordinals (پنجم/fifth) and elevations (+4/+5); Persian words match too; a concrete question puts the structure (column/slab) group first and lists its child activities under "BEST MATCHES" at the top of the schedule context.
- VX-123 translator: exact glossary terms (tr-glossary) and a built-in fixed list now win over the translation memory; "Dashboard" always shows «داشبورد». engine.js v=12, auth.js v=1796430001.
- VX-124 AI "mind" (window.VXMIND, in appMain after the VX_CTX schedule wrapper): per project a structured model (outline to WBS 3 with status/slip/critical, every concrete pour with its floor, open/late work, delay reports by cause, site records, latest AI plan). Questions pick projects by meaning (name/code/selected project), get the model + the stored understanding at the top of the context. Background learning: once per project when its data changes (max every 20 h), the AI writes a 220-word understanding, saved in cloud doc msp-ai-mind (+ localStorage vxMind). Off with localStorage vxMindOff=1 or vxAisNoAI=1.
- VX-125: sortable table headers (th.tfh) always show ⇅; the sorted column shows ▲/▼ in brand colour with a tinted header. AI Planner change column has a 4th compare: "Days recovered (vs Current · vs First plan)" — two pills per WBS row.
- VX-126: AI Planner table — New dur. and change columns shrink to content (select 132px), activity column min 300px.
- VX-127/128: drag header grip ⠿ to move a column, drag the header edge to resize (saved per table in localStorage vxCols; double-click the edge resets). AI Planner dates shown as two lines Start/Finish (dr2). Plan settings panel folds to a 46px strip (vxApFold).
- VX-129: column moving removed. Widths spreadsheet-style: ⇔ button in the first header toggles edit mode; dragging the line between two columns trades width between them (last column set by the line before it); double-tap ⇔ resets. Saved in vxCols, now part of the online-synced prefs (prefs.js v=2).
- VX-130: phone voice input uses the device speech recognition (webkitSpeechRecognition fa-IR/en-US) instead of in-browser Whisper (OOM on phones: 'failed to allocate buffer', 'Aborted()'); Whisper OOM sets vxSttBad=1 and switches the device to it. Server Whisper on the worker (/ai/stt) was prepared but deploying the worker was blocked.
- VX-131: phone AI — Talk bar (.talkbar) replaces the message box on every screen of the AI tab; 'Type a message instead' opens the keyboard box (#vxai.kbon, with a 🎙 back button); sending returns to the Talk bar. Welcome no longer has its own Talk block.
- VX-133: AI-recorded delays now use the form's record shape (acts/cats/by/pn/src:'form') and storePush('delays') — before they stayed only on the recording device. One-time push of old AI delays (vxDlAiPushed). Header project (gsSet/GS) and the Requests list project filter (DLV.p) are kept in sync both ways.
- VX-134: main tab Intelligence (#v-intel): AI plans, AI screen (Project Control body moved in), AI Planner (#v-aip moved in, top tab hidden), Map (#inBody), Mine. Nodes are restored before any other tab draws (show wrapper). Mine = private per-user page (vxMine JSON {items}, synced only in the user's own prefs): 'Ask and keep' asks the AI with dashboard context and keeps the answer; AI chat action {type:'mine',title,text} saves from conversation.
- VX-135: terminal type theme (shared/ai/term.css, .vxterm: black, JetBrains Mono + Vazirmatn, mint/blue/lavender, corner brackets, faint constellation lines, vxScramble decode effect) on AI answers, the AI screen (in Intelligence) and Mine. AI box has a lavender 'Mine' switch (vxMineOn): while on, every answer (vxai-answer event) is saved to Mine via window.VXMINE_ADD.
- VX-136: Intelligence tabs sit in the title row; content is a framed box (#intelBody) sized to the window (intelFit) with its own scroll; page scroll locked while Intelligence is open (html.intelon).
- VX-137: Intelligence frame removed from #intelBody (inner views carry their own frame → one frame); AI Planner header (title, stats, tools) moved into the Intelligence title row; term.css follows the site theme (light glass + deep ink / dark translucent) keeping the monospace font and decode effect; AI screen prompt: dense, compact, no empty space; .aisg dense grid.
- VX-138: AI screen — new prompt with a 6-column grid contract (rows must sum to 6), length limits per field, chart choice by data (line/donut/bars/gauge/timeline/plan/checklist), the display owns margins and padding. Renderer guard pack(): fills short rows, caps items; new panel types gauge and line (SVG); panels 14/16 px padding, 10 px gaps, max-height 340 with inner scroll, 2 columns under 900 px. term.css rewritten: .vxtype (font + heading colours only: AI answers, AI screen) and .vxterm (type + normal site card: Mine) — backgrounds always from the site theme. Tested with a synthetic design in light and dark themes.
- VX-139: AI screen reads ai-log (team Q&A), msp-ai-mind and msp-ask; 'ask' panels (ready answers + free text, confirmed when need people agree, cloud msp-ask). Vision + roadmap in docs/AI-INTELLIGENCE-ROADMAP.md (owner rule: Intelligence pages analyse knowledge from outside the numbers; one new piece per release).
- VX-140: msp-bi/aiask.js — the assistant asks: when the AI panel opens it shows up to 3 question cards for the person's projects (activity start passed with 0% → "Have you started?" Yes/No; overdue → "Why late?" with ready causes; "By voice" sets VXAI_PREFIX context and starts the mic). Answers act through VXAI_ACT (progress 5% / delay request). Once per question per day (vxAsk:<date>). ai.js exposes window.VXAI_UI and VXAI_PREFIX.
- VX-141: AI screen has no charts now (bars/donut/gauge/line/kpis/timeline filtered); new "idea" panel — practical new suggestions from construction-industry practice with their source; analysis + help board. (Real web search needs a search API key, e.g. Tavily/Exa from his API catalog — not connected yet.)
- VX-142: Map tab works: the real Leaflet map (vxDrawMap) is now used (it was never reached: scope); OSM tiles tinted to the site theme by a CSS filter 'prompt' (light: cool grey-blue; dark: inverted night tint), pin markers as divIcons, map LTR inside RTL page, attribution flag removed. CARTO tiles need a key here, so not used.
- VX-143: AI screen rebuilds only on NEW INFORMATION (dataSig: schedule file version/count, site records, delay requests, project conversations, confirmed answers, AI understanding) — no clock-driven values; waits for the knowledge docs before deciding; header shows the version's date and time. Tested: re-opening 4 times kept 1 version.
- VX-144: map pins red with a double pulse ring; each project has a red dashed boundary — its drawn polygon (geo['<code>:b'], 'Draw boundary' in the pin popup: tap corners, double-tap to finish, saved online in msp-geo) or a 45 m circle until drawn.
- VX-145: Weather tab in Intelligence (msp-bi/weather.js): map with project pins + RainViewer radar, Open-Meteo 16-day forecast tiles (now, wind compass, humidity, pressure, visibility, UV, sun, 24 h wind/rain bars, 16 days, site-work impact list). Map: admin-only editing (location 📍, Draw boundary with Undo/Save/Cancel bar — no double-tap); selected header project centred at street zoom with a red label, other labels on hover; header project change redraws map/weather.
- VX-148: Weather tab rebuilt after MSN: layered map (toolbar Temperature/Feels/Precipitation/Radar/Wind/Clouds/Humidity/Visibility/Pressure/Satellite, timeline + play, legend; model layers from a 9x9 Open-Meteo grid 48 h, radar/satellite RainViewer), 10-day strip, MSN-style tiles (temperature, feels like, cloud cover, precipitation, wind compass, humidity bars, UV and AQI gauges, visibility, pressure, sun arc, moon phase, site risks).
- VX-149: Intelligence tabs ordered AI screen, Weather, Map, Mine, AI plans, AI Planner. Weather follows the header project pill (all projects = free map fitted to every project, labels on hover); uniform line-icon toolbar; right-click on the weather map = forecast for that point. Map: list dots red; admin check also accepts owner/admin role or 'manage'; right-click on the map (admin) = 'Set a project here'.

## VX-150 (2026-12-07)
One-at-a-time AI questions in the start-page hero (desktop+phone) with question bank, admin-approved templates, role-weighted answers; Mine button relocated + screen glow; desktop Talk bar + Dashboard button; themed header buttons; weather + team answers in VX_CTX. Rules package: docs/AI-PACKAGE.md.

## Standing rule (2026-12-07)
Every release must add its entry to shared/releases.json → platforms.project-control.changelog (shown in the About tab) and bump the version. Danial noticed it had stopped.

- VX-186 (1405/09/16): Project data tab (msp-bi/pdata.js, VX_PD.all) is the single register of projects. A project exists if it has project information (PINFO) or uploaded schedule data; metaList() filters to that. Every list must derive from metaList()/VX_PD.all().

- VX-196 (1405/09/17): RULE — no project data on the device. msp-bi kvGet/kvSet are memory-only (MEMKV); head script deletes dashdb* IndexedDB and data localStorage keys on every load; html.vx-boot curtain until FILES are in (VXBOOT.lift). Only UI preferences, login and the encrypted admin vault stay local.

- VX-199/200 (1405/09/17): RULE — never write msp-*.json (index/p-/pinfo/dim/delays) before storePull has read the cloud (GHS.rt) unless the cloud confirmed empty (GHS.empty); never save an empty index over a non-empty one. Incident 12:56: empty index.json + delays.json written to msp-t002 by an early storePush after VX-196 wiped ghHash; earlier copies are in KV doc:msp-t002-*.

- VX-205 (1405/09/17): AI rule — V gets VXHEALTH.text() (per-file real numbers + contradiction flags) for progress/zero/file questions; mkProj replaces a 0% MS Project top row with the leaves weighted progress (root.pFix).


### V-CAR initial design record (2026-12-25)
The owner selected the uppercase hyphenated project name V-CAR and a modern map-first, voice-first secondary interaction, media-second visual direction. Brand Studio records the initial 0.1.0 prototype and authentic browser test captures at brand-studio/v-car-history.html. The prototype accent/icon are not an approved numbered identity; preserve the 17 approved identities and reserved slots. No Home listing or operational integration is implied.
