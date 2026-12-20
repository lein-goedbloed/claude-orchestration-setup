---
name: closeout
description: Close a session before it is archived. Required at the end of every lead chat and before the orchestrator hands off.
---

Append to `docs/workflow/closeouts.md`:

## <date> <task>
- Goal:
- Done: <commits>
- Not on main: <branch, commits>
- Open: <items, owner steps>
- Next: <the proposed next task>
- Measured: <the numbers this task moved, if any>
- Kind of task: <a short label, the same words each time, for example "migration", "UI screen", "edge function">
- Models: <model and effort per role>; review rounds: <n>; escalated: <no, or what, from which level to which, and why>
- Tokens: <the session's total if the app shows it (`/cost`, usage view), else "not measured">

Then save anything future sessions must know (a decision and its reason) to memory, one fact per file. The
orchestrator archives the session right after: an idle session still holds memory.
