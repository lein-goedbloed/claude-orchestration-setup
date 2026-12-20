# Model routing

The orchestrator reads this file before every brief and names the starting model for each role in it. The weekly
review changes it from your closeouts, so the setup learns which model each kind of task really needs.

## Defaults

| Role | Model | Effort |
|---|---|---|
| Orchestrator | Opus | high |
| Builder | Sonnet | default |
| Searcher | Haiku | default |
| Reviewer | Opus | default |

## Escalation (during a task)

- A builder's fix that fails review twice goes one step up: the next fix runs on an Opus builder (start the `builder`
  agent with model `opus`). Never more than one step at a time.
- A task that is still open after the review loop's three rounds goes to the owner, not to a bigger model.
- Every escalation is written in the closeout: what, from which model to which, and why.

## Starting models by kind of task (learned)

The weekly review fills this table. A kind of task that escalated twice in recent weeks starts on the stronger model.
A kind that has not escalated for three weeks starts one step lower again. Cheap is the default; it has to be earned
away, with data.

| Kind of task | Builder starts on | Since | Evidence (closeouts) |
|---|---|---|---|
