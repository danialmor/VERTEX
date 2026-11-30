# Plugin Center — approved design implementation

2026-11-30. RTL Vazirmatn, native theme variables (--glass, --glass2, --ink, --line, --green-s, --blue-s), native card/btn/chip classes, responsive project grid, native tab navigation and side-positioned dialog. Approved image is visual reference, not pixel-exact implementation; project covers use neutral glyphs rather than invented site photos. No fabricated project metrics.

Frontend: index.html adds v-plugin and data-v=plugin before native tab initialization; vertex-local-projects.js replaces previous floating panel. Overview/projects, connection, current sync timestamps and settings. First unseen bridge ID prompts registration while tab is active; cancel defers until page reload. Editable name/code/short/manager/color. Case-normalized unique code within browser registry. Text content rendered via DOM APIs. LocalStorage vertex.plugin.registry.v1 stores metadata only; token in memory. No snapshot persistence or cross-account isolation yet.

Backend contract: existing authenticated GET http://127.0.0.1:18765/v1/projects returns project ID keyed metadata Name, CapturedUtc, TaskCount. Five-second polling; timeout; no new backend endpoints. IDs remain path-based in current add-in. Browser local-network permissions may be required. No central project registry integration yet: do not claim dashboard KPI ingestion, cloud sync, durable UUID, global uniqueness, full history or receipt acknowledgment. Next: authenticated server registry, explicit snapshot adapter into existing PX/FILES pipeline, tenant isolation, durable UUID, revision history and integration tests. No main merge.

Tests: JS syntax check via Function constructor; browser runtime pending. Rollback: revert commit. User manual evidence Build 46407369066: ribbon/token/register/sync successful; bridge running screenshot; dashboard receipt and multi-project unverified. No private project data in docs.


## 2026-12-01 — Plugin-only visual refinement
Scoped responsive project cards, four-column KPI layout, architectural vector placeholders and registration dialog styling to #v-plugin / #vp-dialog. No shared CSS, other tab markup or backend changes. JS syntax validated; browser visual comparison pending. Rollback: revert this commit. Central registry and real building photos remain pending.
