# Why it works

## What you pay for

Every turn, a model re-reads its whole context. Over six weeks of our own transcripts, models re-read 256 to 376
tokens of cached context for every token they wrote (130 in the week of 22 December), with a 97 to 99% cache hit rate. The cache works; the cost is
how big the context is on every turn. So the setup does three things:

1. **Keeps contexts small.** Builders get a short, complete brief instead of a long conversation. A session
   finishes its task; the next unrelated task gets a new session. Searches come back as conclusions, not file dumps.
2. **Gives each task the right model.** Sonnet builds small, clear fixes, Opus builds larger and risky work, Haiku
   searches. Opus plans and reviews. Why: [our model test](MODEL-TEST-2026-12.md).
3. **Stops waking models for nothing.** Code watches the machine and the jobs; a model is only called when a
   judgement is needed.

## Why each part exists

| Part | Without it |
|---|---|
| One loaded rules file | Sessions work without your rules, and you do not notice |
| Fixed model per role | The expensive model ends up writing most of the code |
| Lead chats | Every task's reading lands in the orchestrator's context, which it re-reads on every turn |
| Job queue | Parallel agents run the machine out of memory; tests time out; the machine freezes |
| Alarm-only guard | A model checking in every few minutes burns the week on "all fine" |
| Review loop with a stop rule | Reviews run 7 to 11 rounds, or a single reviewer misses what a fresh one sees |
| One land check per landing | The full suite runs on every round and eats the machine |
| Floor-first optimisation | Rounds keep changes that do not beat the real minimum |
| Closeouts | Open ends get lost when a session is archived |
| Weekly measurement | You optimise on feeling; the weekly usage percentage cannot be compared week to week |

## How we got here

We review the setup from our own data every week: measure, find the single biggest leak, change one thing, measure
again. Five reviews in five weeks, each one found something new:

1. **Usage.** 68 top-model agents on one audit used about two thirds of that model's week, and nothing came back.
   Now: waves of about 10 cheaper agents, usage checked first. We also found the rules file was never loaded.
2. **Memory.** Five building sessions left 0 GB free; a full test run took 83 minutes instead of 24. Then the machine
   froze with nine sessions and sixteen reviewers open, and ten agents were lost. Now: the queue and agent limits.
3. **Routing and reviews.** The weekly limit ran dry mid-round, and reviews ran 7 to 11 rounds. Now: fixed models per
   role and a review loop with a stop rule.
4. **Shipping and the machine.** A 25-minute test run blocked a small release; a Windows service leaked 8.7 GB. Now:
   skills, the job queue with a memory gate, the guard.
5. **Data.** Opus wrote half of all tokens because subagents could not start subagents in our setup; the orchestrator
   woke up dozens of times a day for nothing; the full land check took 47 minutes and 44% of machine time. Now: lead
   chats, the alarm-only guard, one affected-only land check per landing.

| Week from | Local commits | Cloud commits | Re-reads per local commit | Re-reads per written token |
|---|---|---|---|---|
| 11-03 | 94 | 0 | 45.0M | 308 |
| 11-10 | 138 | 0 | 55.1M | 256 |
| 11-17 | 511 | 0 | 25.4M | 376 |
| 11-24 | 206 | 0 | 32.9M | 328 |
| 12-01 | 251 | 0 | 15.4M | 304 |
| 12-08 | 94 | 364 | 32.7M | 276 |
| 12-15 | 103 | 0 | - | 243 |
| 12-22 (to 12-27) | 123 | 0 | - | 130 |

Method and reading: see the README. Cloud sessions leave no local transcript, so judge cloud weeks by re-reads per
written token. About one commit in nine is a fix, and that share has not gone down: most fixes come from review
rounds, before release.

## Mistakes we made, so you can skip them

| What we did | What it cost | What we do now |
|---|---|---|
| 68 top-model agents at once on one audit | Two thirds of that model's week, nothing usable back | Waves of about 10 cheaper agents, usage checked first; the same audit then cost about 1% per wave |
| Rules file not imported | Weeks of sessions without the rules | Step 1, and ask the session to quote a rule |
| Nine sessions plus sixteen reviewers at once | Machine freeze, ten agents lost | Step 4 and the agent limits |
| Reviews with no stop rule | 7 to 11 rounds per change | Stop rule, three rounds at most |
| Opus subagents told to use Sonnet (nesting was off for us) | Opus built everything itself | Lead chats (Step 3) |
| A model checking in every few minutes | Dozens of turns a day on a 300k context, no decision in any | Alarm-only guard (Step 5) |
| Full test suite on every round | 47 minutes a run, 44% of all machine time, 10 of 15 runs red | One check per landing, affected-only, nightly full |
| Orchestrator compacted at 92% | Every late turn re-read a huge context | Hand off at about half |

---

## Our numbers, as a reference

| | Ours |
|---|---|
| Machine | Laptop, about 6 GB usable memory, 4 cores |
| Builders | One per 0.7 GB free, three per lead chat at most |
| Lead chats | Two at once; four live agents in total |
| Queue | One slot; a job starts at 0.7 GB free |
| Guard | Alarm under 0.3 GB free twice in a row |
| Review loop | Stop at no high and at most one medium; three rounds at most |
| Orchestrator | Opus, high effort |
| Effort | Builder Sonnet medium for small, clear fixes, Opus medium for larger or risky work, searcher Haiku medium, reviewer Opus high (xhigh for money and security) |
| Escalation | A fix that fails review twice goes one step up the ladder; the weekly review sets the starting level per kind of task |
| Orchestrator hand-off | Between tasks, suggested from 75% of the context window |
| Usage | The weekly limit is used to 100%, at the latest on the last day before the reset |
| Eight weeks | Re-reads per local commit 45.0M to 15.4M (-66%, to the last fully local week); per written token 308 to 130 (-58%); test files 897 to 2,128 |

Start with these, then let your weekly review move them.
