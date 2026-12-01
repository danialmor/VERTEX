# Translator (ترجمه‌گر) — translator/ (VX-042)

Independent engine that makes every VERTEX page multilingual. No UI of its own.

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
