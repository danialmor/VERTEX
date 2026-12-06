# VERTEX Intelligence — vision and roadmap

Owner rule (Danial, 1405/09/15): the **AI screen** and **Mine** are analysis pages for knowledge the AI gathers
from *outside* the dashboard numbers — colleagues' work conversations, questions people ask the AI and its answers —
with careful, detailed analysis. When the AI is unsure it asks the team on the page, offers several ready answers,
asks several people and only treats an answer as true when enough of them agree. Every release adds one more piece
until this is a complete platform.

## Done
- VX-124 AI mind: per-project model + stored written understanding (cloud `msp-ai-mind`), context chosen by meaning.
- VX-134/136 Intelligence tab: AI plans, AI screen, AI Planner, Map, Mine.
- VX-135 Mine: private per-user page; "Ask and keep"; Mine switch saves every AI answer.
- VX-138 AI screen layout contract (6-column rows, limits, chart by data, gauge/line charts, layout guard).
- VX-139 Knowledge from outside the numbers on the AI screen: team Q&A with the AI (`ai-log`), the AI's understanding,
  and **questions to people** (`ask` panels, cloud `msp-ask`): ready answers + free answer, several users, confirmed when
  `need` people agree; confirmed answers go back into the AI's data with "confirmed by N people".

## Next (one piece per release)
1. Messenger / colleagues' chats as a source (when the chat platform is on): per-project digest of work conversations.
2. Ask routing: send a question to chosen roles/people (supervisor of that project, PM) with a notice; reminders.
3. Answer weighting by role and by track record; conflicting answers shown as a dispute to resolve.
4. Mine: the AI proposes items to keep from conversations ("you asked about permits three times — keep a list?").
5. Facts store: confirmed answers become durable project facts used by every AI feature (chat, planner, reports).
6. Source links: every claim on the AI screen opens its evidence (conversation, record, schedule row).
7. Weekly intelligence brief per role, generated from facts + changes, kept in Mine.
