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
- Kind of task: <one word from the list in `docs/workflow/model-routing.md`>
- Models: <model and effort per role>; review rounds: <n>; escalated: <no, or what, from which level to which, and why>
- Session: <this session's id: `/status`, or the name of the newest `.jsonl` file in the `~/.claude/projects/` folder named after this session's
  working directory>
- Caused by: <if this task fixes a bug: the closeout of the task whose change caused it, else "none">

Then save anything future sessions must know (a decision and its reason) to memory, one fact per file. The
orchestrator archives the session right after: an idle session still holds memory.
