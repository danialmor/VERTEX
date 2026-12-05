# Translator (ترجمه‌گر) — translator/ (VX-042)

Independent engine that makes every VERTEX page multilingual, plus its own page `translator/index.html` (opened from Profile › Language › Open Translator).

## Rule
Design every page **in English only**. The engine shows it in the person's language: English (source), Persian, Arabic, Turkish, Russian, French, German. Persian and Arabic switch the page to RTL (`html[dir=rtl]`), so layouts must use logical CSS (inset-inline, margin-inline…).

## Default (VX-043, 1405/09/10)
- **The ecosystem's default language is English.** Pages still written in Persian (Project Control, Aide, Files…) are shown in English by this engine until their source is rewritten in English, page by page. Sources the engine reads: English and Persian.
- The person chooses the language once — control panel → Profile → «Language» (or Project Control display settings); it is saved in their profile and used on every platform. The control panel's own English dictionary (`admin/i18n-en.js`) follows the same choice.
- English memory (`tr-en`) is seeded from the control-panel dictionary (≈1,470 strings) and fixed navigation terms.
- Direction: RTL targets switch LTR pages to RTL; pages authored RTL keep their layout in English (nothing moves off-screen).

## How it works (`translator/engine.js`, loaded by `shared/auth.js` on every page except the control panel)
1. Language = `localStorage["vx.lang"]` (saved in the user profile by `shared/prefs.js`, so it follows the person to every device) or `?lang=xx` in the address. `en` = engine idle.
2. Scans English text nodes and `placeholder/title/aria-label/alt` (+ button inputs), and everything added later (MutationObserver).
3. Each string → hash → translation memory. Memory = cloud doc `tr-<lang>` `{t, lang, m:{hash: text}}` (+ a browser copy `vxTr:<lang>`). Found → applied at once; the page waits up to 1.8 s to avoid an English flash.
4. Missing strings only → AI (platform II, `window.VXAI.ask(…, {raw:true})`, same providers as the whole ecosystem) in batches of ≤24 lines with a construction/BIM context and the glossary. A bad answer is split in halves and retried; a string that still fails stays English for that visit.
5. New translations are merged into the cloud memory with compare-and-set (`X-If-T`), so everyone shares them and nothing is translated twice.
6. Glossary = cloud doc `tr-glossary` `{t, terms:[{en, keep:true} | {en, fa, ar, tr, ru, fr, de} | {en, auto:1}]}`. Seeded with WBS, SPI, CPI, EVM, Gantt, MSP, BIM, product names (kept) and fixed terms (Critical path, Float, Milestone, Subscription, Dashboard). The AI reports new technical terms; they are added as `auto`.

## Opt out
`translate="no"`, `class="notranslate"`, `data-notr`, `<code>/<pre>/<kbd>`, editable areas, input values, numbers, URLs, codes like `PRJ-001`.

## API
`VXLANG.lang()`, `VXLANG.set('fa')` (reloads), `VXLANG.LANGS`, `VXLANG.stats()`.

## Limits
- First visit of a big Persian page in a new language sends hundreds of strings to the AI (a minute or two); after that the shared memory makes it instant for everyone.
- Quality depends on the active AI service in the control panel → AI.

## Translator page (2026-12-05)
- Per-language coverage, every string the apps show (cloud doc `tr-src`, filled by the engine as pages are opened), filters Missing / Mixed language / Edited by hand, search.
- Click a translation to correct it: saved to `tr-<lang>` for everyone and marked in `tr-edits` (hand edits are never overwritten by «Translate missing»).
- «Translate missing» sends the missing and mixed lines of the selected language through the one AI channel with task `translate`.
- Glossary editor (`tr-glossary`): add a term with a fixed translation, or leave it empty to keep the term as is.
- AI channel card shows the live provider order (`VXAI_ROUTE()`).

## Mixed-language lines (root fix)
A line built from two sources (Persian text + English words) used to be skipped in Persian because it «already looked Persian». The engine now translates such lines as a whole whenever they carry English words that are not codes or glossary keep-terms.

## FreeLLMAPI
Router rule: for `task:'translate'` a provider whose name or URL contains «freellm» (or tagged task=translate) is tried first. FreeLLMAPI is a self-hosted Node server (pools free tiers of Groq, Gemini, Mistral, OpenRouter…); it cannot run on GitHub Pages or the Cloudflare worker. Once hosted, add it in Control panel › AI with the «FreeLLMAPI» preset (base URL `https://<host>/v1`, model `auto`, its unified key).

## Ready-made translation first (2026-12-05) — translator/mt.js
Order for every missing line: glossary exact match → the device's own translator (Chrome Translator API, offline) → Google Translate public endpoint (no key, batched) → MyMemory (no key) → only what is still missing goes to the AI channel. Keep-terms (WBS, SPI, product names) are protected with markers so services never translate them. Stats per session are shown on the Translator page.
