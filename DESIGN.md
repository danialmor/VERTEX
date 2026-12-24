# DESIGN.md — VERTEX design law (read FIRST, before any change)

> **MANDATORY.** Any AI or person changing anything visible in this repository MUST read this whole file before
> writing code, and MUST follow it. If a request conflicts with this file, follow the request only when the owner
> (Danial) explicitly says so, then update this file in the same commit. When unsure, keep the existing look.
> Words: **MUST / MUST NOT** = hard rule. **SHOULD** = default unless there is a stated reason.

Order of authority: owner's explicit words in the current task → this file → `docs/THEME-RULES.md` (dashboard detail)
→ `AGENTS.md` (process) → existing code.

---

## 0. Who and where (drives every decision)
- Owner: Danial, architect / construction PM. Primary device: **iPad, Safari, browser only**; second: Windows, Chrome.
  Everything MUST work by touch on iPad Safari (no hover-only actions, no right-click-only actions, no desktop-only APIs).
- Users: ~30–40 people of a construction company, Persian speakers.
- Free / low-cost solutions only. No new paid service without asking.

## 1. Language and direction
- **MANDATORY (Danial's standing rule, 2026-12-03): English is the base and main language of the whole ecosystem.** Every part you change or fix MUST be rewritten in English in the same commit: visible text, labels, messages, release notes, comments. Never add new Persian source text. Step by step the whole site becomes English; Persian and every other language are shown only through the translator.
- **The design base is English (LTR).** Design every new screen in English first; names, labels and layouts are
  decided in English. The home page and the control panel show English. Platform names: English is the base
  (`en` / `desc_en` in `shared/brand.js` and the control-panel editor), Persian is the translation.
- Persian (RTL, correct ZWNJ half-space «می‌شود») is the second language: it must fit the same layout mirrored.
  Pages that still show Persian (e.g. Project Control) keep working, but new design work starts from English.
- Control panel: source strings may be Persian; `admin/i18n-en.js` shows them in English. Every new Persian string
  shown in the panel (also `shared/releases.json` text) MUST get an English entry there.
- Numbers: **always Latin digits (0–9)** in every language, Persian included (owner rule 2026-12-02; enforced by `shared/latin-digits.js` on every page). Dates: **Jalali** (e.g. 1405/09/10).
- Code, comments, docs for maintainers: English.
- Copy: short, plain, active verbs, sentence case. Buttons say exactly what happens («ذخیره»، not «تأیید»).
  Errors say what went wrong and how to fix it. No marketing tone.

- **Translator (VX-042):** pages are written in English only; `translator/engine.js` shows them in fa, ar, tr, ru, fr, de using the ecosystem AI and a shared translation memory. Never hard-code another language's text in a new page; mark untranslatable bits with `translate="no"`. Use logical CSS so RTL works.

## 2. Brand (single source: `shared/brand.js`)
- Name **VERTEX**; logo = inverted triangle with a bright point at the lower vertex (`assets/vertex-mark.svg`).
- 12 platforms, each with a Roman numeral and a colour. Always display as **`<numeral> — <name>`**
  (e.g. «I — کنترل پروژه» / "I — Project Control"), description smaller underneath.
- Platform mark = inverted triangle in the platform colour with its numeral: `BRAND.mark(slug,size)`.
- MUST NOT hard-code brand name, logo, platform names, colours or links in a page: use `data-brand="…"`,
  `BRAND.label()`, `BRAND.desc()`, `BRAND.platform()`.

| # | slug | colour |
|---|---|---|
| I | project-control | #A970F6 |
| II | ai (AI engine, ex-Training) | #f25a22 |
| III | messenger | #f7941d |
| IV | users-panel | #fbb817 |
| V | executive-desk | #e8d200 |
| VI | mail | #8dc63f |
| VII | file-manager | #00a650 |
| VIII | portfolio | #00a99d |
| IX | shared-cursor | #0072bc |
| X | designer | #2e3192 |
| XI | crm | #662d91 |
| XII | trading | #c2185b |

Platform colours are **identity marks only** (marks, small accents). They MUST NOT become page backgrounds or large fills.

## 3. Two design languages (never mix them on one page)
| Area | Language | Source of tokens |
|---|---|---|
| Platforms (Project Control `msp-bi/`, desk, files, trading, landing…) | **Glass**: soft gradient background, translucent frames, blur | `msp-bi/index.html` THEME CONTRACT + STANDARD BOX blocks; `docs/THEME-RULES.md` |
| Control panel `admin/` | **TailAdmin flat**: gray-50 canvas, white cards, gray-200 lines, brand blue | `admin/panel.css` `:root` and `html[data-theme=dark]` |

Both have light and dark themes (`html[data-theme=dark]`). Every new UI MUST be checked in **both**.

### 3a. Control panel tokens (`admin/panel.css`) — use only these names
`--bg --bg2 --card --card2 --ink --ink2 --muted --faint --line --line2 --brand(#465fff) --brand6 --brand50 --brand100
--ok --okS --warn --warnS --bad --badS --r(16px) --r2(8px) --gap(16px) --shadow --shadow-lg --ease --spring`.
- Cards: `--card` background, 1px `--line` border, radius `--r`, padding 16–24px, `--shadow`.
- Status colours only for status (ok / warn / bad), always as text + soft background badge (`--okS` etc.).
- Text size in the panel is **small**: body 13px, meta 11.5–12px. Titles do not exceed ~18px.

### 3b. Platform (glass) tokens — the THEME CONTRACT
- Frames and cards take colour and shape **only** from tokens: `--bx-* `(frame), `--bx2-*` (card),
  `--tf-line` (divider), `--sb-thumb`, `--sb-thumb-h` (scrollbar). Theme packs set only base variables
  (`--glass --glass2 --line --line2 --rad --r-xl --card-border --ink --bg1 --bg2 --bg3 …`).
- MUST NOT write a literal colour, border, radius, shadow or background on a frame, card or scrollbar.

## 3b. Tab header pattern (Danial's preferred, 2026-12-03)
Every dashboard tab uses the Project Control header: `.head` row = title (`<h1>Word <b>word</b></h1>`) + `.stats` live figures (icon + big number + small label) + actions on the far side; then a `.bar` row = view pills (`.seg`) + filter chips / project picker + search. Content follows below in the frame. New tabs and redesigns MUST use it.

## 4. Boxes: exactly two levels
| level | what | how |
|---|---|---|
| 1 Frame | big box directly on the page background | class `.card` (or add to the level-1 selector list): radius `--rad`, 1px line, glass bg, shadow, 14px padding |
| 2 Card | box inside a frame | automatic for `.card` inside a frame: radius `--rad − 8px` (min 10px), 1px line, no shadow, no blur |
- No third bordered level. Inside a card use divider lines only.
- A new box MUST NOT define its own radius/border/shadow/background.
- Exceptions: chat bubbles, pills/chips, buttons, the dark home hero.

## 5. Layout, height, scrolling (iPad Safari rules)
- Width ≥ 900px: **the page never scrolls**. `html, body` = `var(--vh)` tall, `overflow:hidden`; the top bar never moves.
- Long content scrolls **inside a fixed frame** (frame stays, content moves): `fitBoxes()` / `fitPanes()` /
  `fillBody()` / `.pgsc` in `msp-bi`. Every renderer that changes a frame's content calls `fitBoxes()` at the end.
- MUST NOT use `100vh` or `dvh` (CSS or JS). Use `var(--vh)` / `VHs()` / `svh`.
- A frame that scrolls inside itself has **no backdrop blur** (Safari draws broken corners).
- Minimum frame height 220px (360px if screen < 560px tall). Fitted heights `Math.floor(…) - 2`.
- `overscroll-behavior:contain` on scrollers; inner scrollbars hidden or thin themed (`--sb-thumb`).
- Must be checked at 1366×922, 1180×760, 1024×700, light and dark: page scroll = 0; and in the **15-project
  simulation** ("ghost" mode) so layouts hold at full load.
- Safe areas: respect `env(safe-area-inset-*)`.

## 6. Buttons and icons (VX-021, `shared/ui-btn.css`)
- **Icon buttons**: one frame everywhere — circle **38px** (`--vxb`), small/tree toggles **30px** (`--vxb-s`),
  AI header 34px. Use class `.vxb` for any new icon button. Never invent a new icon-button shape.
  - Light platform pages: style **A — outline ring** (white, 1.5px #d0d5dd, ink #344054).
  - Light control panel: style **I — neumorphic** (#eef1f5, soft double shadow, inset when pressed).
  - Dark theme (all): style **E — dark glass** (white 4%, 1px rgba(127,182,255,.35), ink #cfe0ff).
- **Icons**: single-line (outline) SVG, `stroke:currentColor`, stroke-width **1.6**, round caps/joins, 18px in a 38px
  button. No filled/emoji/multicolour icons as UI controls (emoji only inside chat/content). Same visual weight for all icons.
- Focus: visible ring `outline:3px solid #7fb6ff; outline-offset:2px` on every interactive element.
- Touch target ≥ 30px; primary actions ≥ 38px.
- Real actions look like buttons; list rows are rows (`role="row"`, `tabindex="0"`), not buttons.
- Do not duplicate the same action twice on one page.

## 7. Stat circles and tooltips (VX-027)
- Header stats are **circles with the same size as the sort/zoom buttons** (measured from `[data-vt]`, 30px):
  number only, perfectly centred, no label text inside.
- The explanation lives in a floating tooltip (`#vxTip`, attributes `data-vxt` / `data-vxtT`), shown on
  hover, focus and tap. Never use the browser `title` tooltip for this, never two tooltips on one element.

## 8. The VERTEX dock (VX-019, `shared/vxdock.js`)
- One round VERTEX button bottom-left (52px, dark #111827, 1px rgba(127,182,255,.45) ring).
  Tap fans out tabs: AI, Chat, Notifications (bell), About, Home.
- Fan tabs = style **F dark glass**, tab width fitted to its label, not fixed.
- MUST NOT add other floating buttons on a page (no separate AI FAB, bell, home button): add a dock tab instead.

## 9. Typography
- Persian: **Vazirmatn** (fallback Tahoma, sans-serif). Latin/numbers in the control panel: **Inter**
  (fallback 'Segoe UI', system-ui). Monospace only for code/IDs.
- Label text never smaller than **10.5px**. Panel body 13px.
- Thin/light weight for large titles in platforms (e.g. 300 at 30px); medium/semibold for small headings.
- No all-caps labels, no letter-spaced eyebrow labels, no accenting a single word in a headline.

## 10. Motion
- Short and purposeful: 0.15–0.25s, `--ease` (cubic-bezier(.2,.8,.2,1)); `--spring` only for the dock / pop-ups.
- Motion only to answer a user action (open, expand, confirm). No looping or decorative animation.
- Respect `prefers-reduced-motion`.

## 11. Content patterns
- Filters inside a frame = tabs (`.pvtab`), not filled chips.
- Charts with many items switch to dense layout (`.efx.many`) and scroll inside their card; one item → detail view.
- Empty state = one sentence + the action to take. Loading = quiet text/skeleton inside the frame, never a blank page.
- Tables: sticky header with `top:0` inside the scroller; numbers right-aligned in LTR, left in RTL consistently.
- Search fields MUST be protected from username autofill (VX-026 guard in `shared/auth.js`; use `type=search`
  or a search-like placeholder so the guard applies).

## 12. Every platform page MUST
1. Load `shared/brand.js` in `<head>` and `shared/auth.js` (it brings ui-btn.css, the dock, About, auto-update, release poll).
2. Include `shared/track.js` with `data-site="<slug>"`.
3. Read its version from `shared/releases.json` (never hard-code a version).
4. Work on iPad Safari by touch, in light and dark.
5. Have `<platform>/PLATFORM.md` (English, AI-readable) kept up to date.

## 13. Data and security rules that affect UI
- Business data lives on the server / cloud (`shared/cloud.js`, hub); the browser keeps only a working copy.
- Per-subscription isolation: subscription users only ever see their own data; they never see the control panel.
- MUST NOT show, store or commit keys, tokens, private keys or seed phrases in pages, localStorage or the repo.
  Mask secrets in UI (•••• + last 4).
- Trading UI: read-only views by default; never ask for a wallet seed phrase or private key in the browser.

## 14. Release discipline (visible to the owner)
- Every change: `python3 tools/release.py …` (see AGENTS.md "Version center"); new feature → a `VX-`/`PC-`/… code in
  `shared/releases.json` with `files`, `links`, `check`; shows in the control panel's Control center.
- New panel strings → `admin/i18n-en.js`.
- Update `AI-NOTES.md` / `AGENTS.md` / the platform's `PLATFORM.md` with any new design decision, and this file when a rule changes.

## 15. Quick checklist before you finish
- [ ] Read this file. Used only existing tokens; no literal colours/radii on frames/cards/scrollbars.
- [ ] Only two box levels. Icon buttons = `.vxb` 38/30px, 1.6-stroke outline icons.
- [ ] No page scroll at ≥900px; no `100vh`/`dvh`; frames scroll inside; no blur on scrolling frames.
- [ ] Light + dark checked; 15-project simulation checked (dashboard).
- [ ] Persian RTL with ZWNJ (panel: English + i18n entry). Jalali dates.
- [ ] Brand/platforms from `shared/brand.js`; no new floating buttons (use the dock).
- [ ] No secrets anywhere. Version bumped via `tools/release.py`; feature code added.

## 16. MUST NOT (summary)
- Hard-code brand, platform names, versions or colours of frames/cards.
- Format dates by hand for one calendar only — every date goes through VXCAL (shared/cal.js, VX-056) so the person's calendar applies.
- Use the browser's alert/confirm/prompt boxes — use `VXD.confirm/prompt/alert` (shared/dialog.js, VX-050).
- Add a third nested bordered box, a new icon-button shape, filled/emoji icons as controls.
- Use `100vh`/`dvh`, let the whole page scroll on tablet/desktop, or blur a scrolling frame.
- Add floating buttons outside the dock, hover-only actions, or duplicate actions.
- Mix the glass language into the control panel or TailAdmin flat into platforms.
- Use large text in the control panel, all-caps labels, decorative looping animation.
- Store or display secrets; commit company data.

## 17. Promotional landing (owner-approved V3, 2026-12-02)
The root `index.html` is the approved English-first long-scroll dark marketing page, not an application workspace. Its approved editorial typography, spacing, illustrative dashboards, scroll behavior, and visual design are an explicit exception to the application-frame layout and two-theme rules above. Keep the existing session redirect, official brand root, translation engine and sign-in route. Clearly distinguish illustrative data and future capabilities; free plan availability depends on subscription activation. Do not apply this exception to any application or control panel.

## Messenger color exception (owner approved 2026-12-05)
Messenger dark mode retains soft navy and blue-gray surfaces rather than pure black, including when the shared Theme project selects Obsidian or Onyx. Individual single-color outline icons may use coordinated semantic accent colors. This exception is limited to Messenger; other platforms retain the shared theme behavior.


## Home directory exception (owner approved 2026-12-23; sequence revised 2026-12-24)
The existing `home/index.html` is a compact Universe directory, not the promotional root landing. It lists the active ecosystem workspaces and first-party public GitHub Pages together, using the existing colored glass card design. The visible list uses the approved Brand Studio identity plan (01–17, stable slug; core colors from the plan), not old display ordinals. The owner directed Home-first rollout on 2026-12-24, followed by project-level icon alignment, while preserving legacy internal platform Roman identifiers, authorization, project links and the existing dark glass directory. The old 21 Trading label migrates to 06. Marks use shared sculpted V geometry, silver in dark mode and graphite on light, with exact approved accent colors and Latin identity numbers. Home shows the approved target during staged project-level migration, not proof that each separate website has been updated. Each visible number equals the number inside the corresponding Home icon. Reserved IDs are never reused. Cards link to the workspace/site, with a separate GitHub link. Hide forks and unpublished workspaces, except an explicitly requested public repository-only card or anonymized reserved identity. Never expose private repository metadata via public static assets. Keep the existing top navigation and sign-in behavior; do not change the original VERTEX logo or root promotional landing.
