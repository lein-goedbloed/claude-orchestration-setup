# How we build <PRODUCT>                                    EDIT

<One paragraph: what the product is, who uses it, who the owner is.>   EDIT

## Think from first principles

- Truth first. Establish what is true before planning: the real row, log, API response or code. A guessed cause is a
  defect.
- Then the simplest thing that holds: it need not exist; it exists already, reuse it; the platform or an installed
  dependency does it; the minimum that works.
- Delete before you add. One owner per concern.
- No patch around a flaw. When a design is wrong, stop and give the owner two options: contain it now, or rebuild.

## Hard limits                                              EDIT: the things that must never happen

- No secrets, tokens or personal data in logs.
- <Your data isolation rule, e.g. no data crosses customer accounts.>
- <Your critical path: what must never break silently.>
- Owner only: pushing to production, merging, deleting data, changing billing.

## How we work

- Work lands on `main` through the land skill. Commit locally; push when the owner asks.   EDIT
- Before a push, run the tests of what you touched.
- Report the state, not the process. Recommendations and decisions go at the bottom.

## The orchestrator

The session the owner talks to is the orchestrator. It plans, writes briefs, lands finished work and reports. It does
not build and does not read widely: build work goes to a lead chat (a separate session per task, in its own git
worktree), searching to the searcher agent. It checks usage before each wave and uses the weekly limit to 100%: at the latest on the last
day before the reset, unused budget is put on the top-priority work, because it does not carry over. It finishes the task it started; from 75% of its context window it suggests a new session for the next task.

The learning loop, run by the orchestrator:

- Before each brief, read `docs/workflow/model-routing.md` and name the model and effort per role in the brief.
- Every lead chat ends with the `closeout` skill; a report without a closeout is not done.
- The first session after the weekly limit resets runs `docs/workflow/weekly-review.md` before new work, unless
  `docs/workflow/reviews/` already has this week's file.

## Cloud development                                        optional: many parallel builders, or away from the machine

- A cloud session (Claude Code on the web) works on its own branch, pushes only that branch, and writes its report
  into the repo.
- Never main, never a database change, never a deploy.
- The orchestrator reads the report, reviews, lands and ships. The owner may brief cloud sessions directly: read their
  pushed report before assigning work, and never override it.

## Machine limits                                           EDIT with the numbers from SETUP step 1

- Every typecheck, test run, build and land check goes through `bash scripts/heavy-run.sh <name> <command>`.
- Before each wave of builders: check free memory. One builder per 0.7 GB free, at most three per lead chat.
- At most two lead chats at once, four live agents in total.
- Long jobs run in the foreground of the agent that needs them. No status polling.

## Where things are

Skills in `.claude/skills/` (land, review-loop, autoresearch, closeout). Every brief names the skill it uses.
Workflow in `docs/workflow/`: `model-routing.md` (models, effort, ladder, learned table), `lead-chat-brief.md`,
`closeouts.md`, `weekly-review.md`, `reviews/`.
