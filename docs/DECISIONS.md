# Decision log
Each entry: date · decision · reason. Do not reverse without the owner's approval.

- **2026-11** · One domain, path-based sites (`/msp-bi`, `/admin`, `/aide`, `/api`). · One login cookie-free token, one TLS certificate, simple hosting.
- **2026-11** · Backend = single Python process using only the standard library + SQLite (WAL). · Runs on the smallest VPS, no package installs, easy backup (one file).
- **2026-11** · VPS (Ubuntu 24.04) + Caddy; shared PHP hosting rejected. · Needs a long-running process, live updates and a local AI option.
- **2026-11** · **All data on the server; nothing persistent in the browser.** Browser keeps a session copy wiped at logout. · Explicit owner requirement ("not local").
- **2026-11** · Offline writes are not supported in hub mode for the dashboard (saves show an error and retry); the SDK supports an outbox for other sites. · Simplicity; data must reach the server.
- **2026-11** · Conflict policy: merge arrays by `id`, the saving user wins for the same item; never silently drop changes. · Multi-user editing of shared documents.
- **2026-11** · Test mode with `Admin` / `Admin123` for every environment until real data. · Owner request; must be switched off before production.
- **2026-11** · GitHub repo `danialmor/VERTEX` (formerly `Dash-Project---MSP`) is the source of truth; the server pulls `main` every 10 minutes. · Owner wants automatic updates without manual uploads.
- **2026-11** · No GitHub Actions dependency. · The AI connector cannot write workflow files.
- **2026-11** · Dashboard keeps a "local mode" for preview (claude.ai artifact, GitHub Pages). · Design reviews happen in the preview.
- **2026-11** · Landing page is `noindex`; shows the 12 ecosystem modules; only live modules link to their sites. · Private business system.
- **2026-11** · Delay report form copies the owner's Microsoft Form fields exactly (project, reporter, affected activities, obstacle categories, description, impact, start/end, duration, unit). · Continuity with 128 existing responses (importable).
- **2026-11** · Delay responses (full / partial / reject with reason) must be restricted to CEO and deputies once user panels are live. · Owner requirement.
- **2026-11** · User-facing text in Persian (RTL); developer documentation in English. · Owner requirement for AI hand-over.
- **2026-11** · The public repo must never contain real company data. · Privacy.
- **2026-11** · Multi-tenancy inside the same hub and database; isolation by storage key `site~<tenantCode>` instead of one database per customer. · One small server, one backup, simple operations.
- **2026-11** · Three roles of people: ecosystem admin, subscription admin (`owner`), subscription users. **Only admins enter the control panel**; users go straight to their module. · Owner requirement.
- **2026-11** · Up to **10 levels** per subscription (the ecosystem admin sets the maximum per subscription; the subscription admin names them; level 1 is the highest). · Owner requirement.
- **2026-11** · Every user gets a personal code `<tenant>-<NNNN>` that shows which subscription they belong to; usable as login name. · Owner requirement.
- **2026-11** · Usernames are unique across the whole ecosystem. · One login page for everyone.
- **2026-11** · Brand is **TSUBA** (鍔 the guard · 刀 KATANA the sword · 家紋 KAMON the crest). · Owner decision.
- **2026-11** · **One brand root** `shared/brand.js` holds the name, logo, taglines and the 12 platforms; pages only reference it (`data-brand=…`, `BRAND.label()`). · Owner wants to change the brand once and have every page follow.
- **2026-11** · Every platform is shown as its Roman numeral + em dash + its function (`IV — کنترل پنل کاربران`) with the description in smaller text below. · Owner requirement.
- **2026-11** · Control panel keeps its own blue design (Tabler redesign rejected by the owner). · Owner preference.
- **2026-11** · Logo stored as a text SVG wrapping a WebP (`assets/tsuba-emblem.svg`). · The AI connector can only commit text files.
- **2026-11** · GitHub Pages runs a browser-only demo hub for the panel (`shared/demo.js`). · Owner wants to see results on GitHub before having a server.
- **2026-11-14** · Brand renamed **VERTEX**; mark = glowing inverted triangle with a lime point at its lower vertex (`assets/vertex-mark.svg`). The repository is still named `TSUBA` until the owner renames it. · Owner decision.
- **2026-11-14** · Landing page: the twelve platforms sit on the three sides of the triangle (four per side), dark violet with lime accents. · Owner asked for a triangle identity.

## 2026-11-15 — Uploaded dashboard data is stored in the public repo
Owner chose to keep uploaded Excel data (schedules, project information, delay reports with names) in `msp-bi/data/store/` of the public repo, after being told it is visible to everyone and hard to remove from history. Writes need a fine-grained token entered per device. Revisit when the hub server is live.

- **2026-12-02** · Owner approved V3 as the root promotional landing. Focus on MSP-BI, field reporting, intelligence and future ecosystem. Preserve existing signed-in routing, the unified login, and noindex pending a separate public-indexing decision. Three-project free access is a planned offer, not an entitlement change in this release.


- **2026-12-23** · Owner requested the existing `home/` become The VERTEX Universe: a unified numbered directory of available ecosystem workspaces and first-party public GitHub Pages. Remove the introductory hero/orbit and principles on this page; keep the root marketing landing, original VERTEX brand, platform access rules and stable identities. Directory display ordinals are distinct from existing Brand Studio icon IDs. Exclude private links, forks and repositories without a confirmed entry page. Use `shared/project-registry.js` for the public independent-project catalogue, to be integrated with Brand Studio.

- **2026-12-23** · Owner clarified that Universe display order and number must match each actual permanent icon identity. Preserve external IDs 01–10 (including Design Studio 03). Owner expressly reassigned the inactive private V-Intelligence purple 02 identity to Project Control ; the owner subsequently reported deletion, and GitHub returned 404 for V-Intelligence while VERTEX-Intelligence remained public; Assign fixed new IDs 11–21 to the other original VERTEX platforms in platform order, retaining their existing brand colors and internal Roman keys; active entries are sorted numerically. Brand Studio will distribute the new Home icon assignments to their respective websites incrementally without altering the main VERTEX logo.

- **2026-12-23 · Latest owner-approved Brand Studio design.** One-time migration to 17 identities ordered by recorded development activity (active internal platforms first; 01 Project Control, 02 AIDE, 03 AI as explicit owner choices), then fixed identities. Twenty core hues starting red at 18° spacing, plus twenty lighter and twenty muted colors; future additions do not renumber existing projects. Small black Latin number and colored inverted triangle inside a sculpted V; graphite on light, silver on dark, site theme first and OS fallback. Original main VERTEX brand untouched. The read-only design record and archive live at `brand-studio/`; current deployed project IDs and colors are not migrated by this documentation release. Authenticated central registry and coordinated rollout remain separate engineering work.

- **2026-12-23 · Master mark candidate, not deployment.** The owner preferred 02C-1 Data Flow and requested six refinements. C1-C (smooth electric-blue paths) is the tentative favorite only; the final selection is deferred and the original live root mark remains unchanged. Record the six studies and rationale in the Brand Studio master design journey.

- **2026-12-24 · Home-first identity rollout (owner decision).** Publish the approved 17 entries in the Home directory sorted by canonical Brand Studio ID (not the obsolete display order), with matching numbers, colors and adaptive marks; preserve all existing links, separate GitHub repository links, access gates, legacy app identifiers and original master logo. Project icon updates continue as a separate incremental rollout; Home display is not proof of their deployment.
