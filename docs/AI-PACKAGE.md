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
