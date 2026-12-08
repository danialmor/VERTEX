# VERTEX AI package — standing design + behaviour rules (kept up to date every release)

## UI
- Start page (desktop + phone): the assistant's questions appear one at a time in the hero box under the greeting; the next appears after an answer. Default text/buttons show only when no question is waiting.
- Talk bar (black idle / green listening / red ~1.5 s after stop) replaces the message box on phone AND desktop; "Type a message instead" opens the keyboard (desktop: any key also opens it).
- Mine switch: phone → its own row under the tiles, above Talk; desktop → above Talk and beside the message box. When on, the whole screen gets an Apple-style glow border in the Mine colour (lavender), reduced-motion respected.
- Header buttons: 34 px round, theme card background + line border (no faint/transparent buttons). Desktop has a "Dashboard" button (back to msp-bi).
- Terminal font (.vxtype) for AI answers, AI screen, Mine; backgrounds follow the site theme. No charts on AI screen / Mine.

## Questions engine (msp-bi/aiask.js, cloud doc msp-ask)
- Sources: admin approves proposed templates → weekly per-project team questions → "Ask the team" bank (questions the AI could not answer, routed to that project's people) → schedule questions (not started / overdue).
- Answer forms: ready options, free text, voice, I don't know (stays open for others), Skip.
- Reliability weight per role for site facts: site supervisor 3 > project manager 2 > deputy/executive 1.5 > others 1. The AI uses the weighted top answer.

## Knowledge for the AI (VX_CTX → msp-ai-ctx snapshot for every page)
- Dashboard data, schedule, delays, AI plan, project understanding (msp-ai-mind), team answers (weighted), 7-day site weather per project (Open-Meteo, 3-hourly refresh), AI conversations log.
- Next: every Intelligence tab adds its own summary to VX_CTX.

## One AI (VX-161)
- The AI page is the ecosystem's main panel. It runs inside the dashboard (msp-bi/?ai=1) so it has full dashboard data, actions, questions, weather, Mine — the same engine as the phone AI tab. ai/ redirects there; ai/?solo=1 only for people without dashboard access.
- Every question card names its project. People on many projects (e.g. design manager) get 3 projects a day, rotating; a project chosen in the header limits questions to it.

## Project understanding & corrections (VX-162/164)
- Baseline repository msp-ai-base: the first Excel file of each project = baseline; learned once, shared, used by tree + AI.
- Project digest msp-ai-dig: each schedule read once per data change into per-discipline lines (structure, MEP, masonry, finishing, facade, elevator: dates, % done, next activity, baseline slip); always given to the AI → portfolio questions ("nearest MEP") answerable.
- AI understanding msp-ai-mind: AI-written summary per project, once per data change.
- Cross-project activity search for questions naming no project.
- Unanswered questions retried with full data → green "I found the answer" card for the asker.
- Corrections: a user correcting the AI is saved (msp-ask src:fix) and other project people are asked "Is this correct?"; weight ≥3 → verified knowledge; until then used as unconfirmed.

## One central AI for the whole ecosystem (VX-165)
- Every page with the AI (dashboard, AI page, phone, files, desk, mail, trading, admin, home, aide, translator…) loads the same central layer (msp-bi/aiask.js via shared/ai/ai.js): one-by-one questions, team bank, found answers, corrections, project digest, baseline, team answers. Pages without dashboard data get it through VXAI_EXTRA + the cloud snapshot. Every new AI rule is added to this shared layer, never to one page.

## Ecosystem-wide by design (2026-12-07)
- Every AI pattern first used for one subscription (e.g. Sarzamin) is built generically for all subscriptions: questions, digest, baseline, corrections, team bank. Only data (e.g. the Sarzamin design matrix seed) is per subscription.
- Proposed team questions are approved once per subscription by that subscription's admin (owner / dashboard admin); the ecosystem admin sees them too.

## Data health (VX-205)
- For questions about progress, zero values, files or versions, V receives `VXHEALTH.text()`: per schedule file the real numbers (activities, with progress, weighted actual, planned today, top-row %, earlier snapshots) and flags (0% top row, no progress column, weights not 100, progress falling between snapshots, structure jumps, file-name date vs snapshot, upload not confirmed on server).
- V must name the file and the cause, not guess.

## Learning (VX-207)
- PCK: built-in project-control playbook always in V context (progress, EVM, critical path/float, delay analysis, look-ahead, baseline, data quality first, required rate, recovery, management answer shape).
- msp-ai-gold (per subscription): answers marked 👍 with their question, reused as worked examples.
- vx-ai-methods (global, all subscriptions): for each 👍, V writes once a data-free method (KIND | HOW); patterns shared, data never shared.
