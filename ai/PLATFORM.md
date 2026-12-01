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
