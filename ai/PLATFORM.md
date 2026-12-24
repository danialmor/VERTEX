# II — AI (ai/) — the ecosystem's AI engine

Platform II was "Training"; on 1405/09/10 the owner turned it into **AI**, an independent platform that powers every other platform.
Slug `ai`, colour #f25a22, icon `spark`, page `ai/` (hub module `ai`, site `ai`).

## What it owns
- **Engine:** `shared/ai/ai.js` (chat UI, context, providers, streaming), `shared/ai/stt.js` (voice), `shared/ai/worker.js` (local model).
- **Settings:** cloud doc `ai-config` (providers list in priority order, model, base prompt, on/off), edited only in the control panel → AI (`admin/aipro.js`, `admin/aiset.js`).
- **Knowledge base:** cloud doc `ai-kb`; usage/log: `ai-usage`, `ai-log`.
- **Servers:** `cloud/worker.js` → `/ai/v1/*` (Cloudflare Workers AI, `AI` binding) and `/relay/<host>/…` (allow-listed AI providers, XingChi Responses translation).
- **Page:** `ai/index.html` = full-screen assistant with the shared chat archive.

## How other platforms use it (the only allowed way)
- Load `shared/ai/ai.js` (auth.js/dock load it on demand). Never call an AI provider directly from a platform.
- Public API: `window.VXAI.open()`, `VXAI.full()`, `VXAI.send(text)`, `await VXAI.ask(question, systemText) → answer text`, `VXAI.ready()`.
- Give it your page's data by defining `window.VX_CTX(q) → text` (and optionally `VX_DATA()`, `VX_FACTS(q)`).
- Project Control publishes `msp-ai-ctx` (VX-032) so the assistant knows the projects on every page.
- Provider fallback order, keys and models are central: change them once in the control panel and every platform follows.

## Rules
- Keys only in `ai-config` (obfuscated) or the worker; never in a page or the repo.
- Design follows `DESIGN.md`.

## Danial-only free tier (1.4.0, 1405/09/14) — freellmapi idea inside the existing router
- Source idea: github.com/danialmor/freellmapi (fork of tashfeenahmed/freellmapi). Not run as a server: GitHub Pages cannot run Node; the idea is ported into `shared/ai/ai.js`.
- `ai-config.providers[]` new fields: `tier` ('owner' = used only when the session role is `admin`, i.e. Danial; '' = everyone) and `rpd` (requests/day per key, 0 = no cap, UTC day).
- `k` may hold several keys (space/comma/newline). `chain()` expands them into entries `<id>#n`; the router (fastest first, cool-down, hedge) rotates them.
- Public users: only providers without tier 'owner' — the APIs Danial adds now and later in the AI tab.
- Control panel → AI: free-tier presets (Cerebras, Groq, Gemini, Mistral, OpenRouter :free, GitHub Models, NVIDIA NIM via relay, Zhipu, LLM7), "Danial only" checkbox, requests/day field, (Danial only) note in the table.
- Worker 1.6.0 adds relay hosts for these providers (needs `wrangler deploy`).
- Control panel tab **Free tier (freellmapi)** (`admin/freetier.js`, NAV_ADMIN = Danial only): live check of every free-tier service and each key; read-only.

## Platform tabs (1.5.0, 1405/09/14)
- `shared/ai/tabs.js` (loaded only by ai/index.html): tab bar Chat · Services · Usage · Compare · Prompts · Free tier (session role admin only).
- Engine API added in ai.js: `VXAI.services()` (route order with speed, today count, cap, rest time) and `VXAI.askVia(id, q) → {a, ms}`.
- Usage reads cloud doc `ai-usage`; Prompts = cloud doc `ai-prompts` {items:[{id,c,t,p}]} (seeded with 8 construction prompts until first save; only Danial edits).
- Free-tier catalogue + live check moved to `shared/ai/freetier-core.js` (window.VXFREE), used by this tab and by admin/freetier.js.
- One AI everywhere (1405/09/14): ai.js loads tabs.js + freetier-core.js itself when the assistant goes full screen, so the dashboard's full view and ai/ are the same page. ai/index.html no longer loads its own imagine.css or tabs. Assistant mode (online/local) is never stored on the device (vxaiCfg keeps no `mode`); it comes from ai-config, or VX_AI_LOCAL on the control panel only. Every page loads the same engine version (ai.js?v=433).
- Every AI button (rail ✦, dock AI tab, Project Control AI buttons, floating button) opens VERTEX/ai/ (1405/09/14). Other pages' questions go as ?q= and are asked on the AI page; VXAI.ask (in-page answers) unchanged.


## VX-064 — AI language direction (2026-12-24)
The assistant now follows the root document direction set by the shared translator (LTR by default, RTL for Persian/Arabic). The conversation sidebar opens and closes on the correct inline side on desktop and phone, including the mirrored toggle and message corners. Code blocks remain LTR. No AI provider, chat data, access or project context logic changed. The full standalone entry and data/action parity remain a separate migration.


## VX-065 — Explicit new conversation (2026-12-24)
New Conversation creates and selects a visible empty draft immediately, reuses the active empty draft on repeat clicks, clears the composer/search, and titles the draft from its first message. Old chats remain intact. Remove only the previous conversation URL parameter, preserving the AI route and other parameters; delayed cloud retrieval cannot restore the old selected conversation after explicit navigation. Block new/open navigation while a reply is generating to avoid associating the answer with the wrong conversation. Existing account and cloud storage are unchanged.

## AI toolbar contrast and control availability
The outline, glyphs and button labels are black on the actual light header surface and white on dark, including where the platform's global theme token disagrees with the painted AI surface. The toolbar samples the composited computed header/ancestor backgrounds and updates when theme or layout changes. Button visibility honors the existing hidden flags, so unsupported speech output and controls unavailable on the full AI page are no longer exposed by the global button style. Toolbar reset now uses the same generation-safe new conversation action once, without clearing the current display first; past conversations remain intact. Sidebar and speech state expose accessible ARIA indicators. All current LTR/RTL direction and conversation navigation logic is preserved. Synthetic/source tests are not a substitute for an iPad interaction check.


## VX-069 — AI 03 identity (2026-12-24)
Use the approved gold-orange 03 mark (#D47800, highlight #DB8E29) on the AI entry and full assistant query only. The tab title and AI header read VERTEX AI. Graphite/silver follows the painted toolbar tone if available, then explicit site theme, then OS preference. The AI entry has dedicated static favicon, touch and manifest icons; the existing full assistant route applies them dynamically. PC 01, unrelated platform routes, root logo and Home stay unchanged. Routing, data, AI provider settings, chat, permissions and project actions are untouched. Full standalone context parity and installed iPad web-clip theme behavior remain separate verification tasks.

## Dedicated VERTEX AI entry route
`/ai/` is the permanent top-level VERTEX AI title, icon and URL. It renders the existing same-origin project-control AI full view in a full-viewport frame. The renderer retains the project-control pathname and exact dashboard script sequence, so its auth and access guards, real cloud data, project context (VX_CTX/VX_DATA/VX_FACTS), action handler (VXAI_ACT), AI settings, conversation archive, question panels and responsive behavior are unchanged. The shell reads only the renderer's location, document visibility and UI language/theme; it does not read/copy data, tokens, messages, AI credentials or tenant state. Login and access-denied redirects are forwarded to the top level, and the original dashboard navigation opens at the top level. Existing `?solo=1` still loads the former light assistant markup on the same top-level route without the full renderer. Only known full-view URL parameters are forwarded, and consumed q/c are removed from the shell to prevent accidental replay. No new permission or business data is introduced. This is a shared-renderer migration, not a separate AI data engine or assertion of real-device parity. Before publishing, verify authenticated iPad/phone LTR + RTL, theme change, New Conversation and reload, a synthetic project Q&A and authorized action, dashboard return, and unauthenticated/denied/expired subscription routes. The current source and synthetic route tests are not proof of actual browser acceptance.

## VX-070 — AI dedicated entry and theme control (2026-12-24)
A single sun/moon button changes the existing effective light/dark setting through the dashboard display theme functions when available, otherwise through the shared document theme preference. The actual painted toolbar tone determines the current state; black/white contrast and the AI 03 mark update with the theme. The protected full view at the dedicated top-level AI URL uses the same existing dashboard renderer and authorized data/actions. The direct full assistant URL remains available as a fallback. Real iPad/phone microphone, navigation, and access-state acceptance remain separate from the synthetic tests.
