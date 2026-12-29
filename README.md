# Claude Orchestration Setup

**Never waste expensive Claude tokens again.**

Most of a Claude Code bill is not the code it writes. It is the context it re-reads: for every token our models
wrote, they used to re-read 256 to 376 tokens of context. In the week of 22 December it was 130. This setup keeps contexts small and lets
one Opus orchestrator pick the right model for each task: Sonnet for small, clear fixes, Opus for larger or risky work,
Haiku for searching. Fresh Opus reviewers check, and a weekly script shows where every token went.

## Install

In Claude Code (2.1.275 or later):

```
/plugin install orchestration-setup --marketplace lein-goedbloed/claude-orchestration-setup
```

Then, in your project, run `/orchestration-setup:setup`. It measures your machine, asks what your product is and
what must never break, and installs the rules and scripts in about an hour, mostly Claude working.

<details><summary>Older Claude Code, or without plugins</summary>

```
/plugin marketplace add lein-goedbloed/claude-orchestration-setup
/plugin install orchestration-setup@leinaisystems
```

Or download this repo next to your project, open Claude Code in your project and say: "Set this up following
`<path to this repo>/SETUP.md`. Measure my machine first."
</details>

## Start small: see where your tokens go

One file, no setup. It reads your own Claude Code transcripts and prints a table per week: tokens written, context
re-read, re-reads per written token, re-reads per commit, and the share per model.

```
curl -O https://raw.githubusercontent.com/lein-goedbloed/claude-orchestration-setup/main/template/scripts/weekly-usage.mjs
node weekly-usage.mjs <part-of-your-project-folder-name> 2
```

The `2` starts weeks on Tuesday, when the plan's weekly limit resets. Run it inside your git repo to get the commit
columns (local versus cloud commits). Read-only: it never prints message text.

## Which model for what

We gave Sonnet 5.6 and Opus 5.6 the same 20 tasks from our own codebase. Claude did not grade Claude: Google's Gemini Neon
graded the ten larger tasks, on high and xhigh effort, without model names. It picked Opus 10 out of 10 times.

| Kind of task | Model that builds | What we measured |
|---|---|---|
| Small, clear fix with a test | Sonnet, medium | Both solved 10 of 10. $0.30 against $0.67 per task |
| Larger task with several parts | Opus, medium | Neon's grade: 8.9 against 7.2 for Sonnet at medium, and 8.1 against 6.1 for Sonnet at xhigh. Opus cost less than $2 more per task, repairs included |
| Money, sign-in, customer data, migrations | Opus, medium, and a separate Opus reviewer | Our choice, not tested apart |

Our hidden tests could not tell the two models apart on the larger tasks. After that, in the last round, Neon still found 14 high-severity
problems in Sonnet's version and 4 in Opus's. So every builder here gets a separate reviewer. This is one codebase and
one run per task: a direction, not proof. All
numbers, the method and what went wrong: [docs/MODEL-TEST-2026-12.md](docs/MODEL-TEST-2026-12.md). Run the same test on your
own code with our brief: [docs/BLIND-REVIEW-BRIEF.md](docs/BLIND-REVIEW-BRIEF.md).

## What a heavy start cost us

Without a `tools:` list, a subagent inherits nearly all tools of your session, connected MCP servers included. It re-reads
their definitions on every call, whether it uses them or not. Our general-purpose agents started at 59K tokens before any
work. Our builder, with a short `tools:` list, starts at 21K. "Extra" below is everything above that 21K.

| Week (UTC) | General-purpose agents started | Extra tokens read | Cost of that extra | All those agents cost |
|---|---|---|---|---|
| 8 to 14 December | 159 of 164 agents | 442M | $83 | $571 |
| 15 to 21 December | 41 of 93 agents | 59M | $15 | $87 |
| 22 December to 23 December, 13:00 | 0 of 77 agents | 0 | $0 | $0 |

That is $98 in two weeks, 15% of what those agents cost, only for starting larger than our builder. These are API list
prices: on a subscription you do not get this bill, you reach your limit sooner. Do not read the drop in total cost as the
saving: the weeks held different work, and the last two rows include test runs. The table covers local transcripts only.

What changed: every agent has a name and a `tools:` list ([`agents/`](agents/)), a hook refuses general-purpose agents, and
full sessions load fewer unused tools and skills ([lean-start.md](template/docs/workflow/lean-start.md)). Our working
sessions on Opus started at 85K to 89K (the last four before the change) and now at 66K to 68K (the first four after it).

Does an agent stay smaller until the end?

- **Sonnet builders: yes, so far.** In runs of 10 to 24 calls the context ended at a median of 79K instead of 114K. Both
  kinds grew by about 55K, so the difference is the start. This rests on 9 new runs against 70 old ones, on different
  tasks; 28 builder runs from our own model test are left out (with them the median is 72K).
- **Haiku: too few new runs to say.**
- **Opus: no.** Builders ended about the same as before and reviewers higher, because they read more.

We have not proven a lower cost per finished task. In our [model test](docs/MODEL-TEST-2026-12.md) a full team cost three
times as much as one Opus builder on five larger tasks, for about the same grade. So the orchestrator now starts with the
smallest setup that fits: one builder, and more only when parts can run side by side or the work is risky.

Measure your own week, read-only:

```
curl -O https://raw.githubusercontent.com/lein-goedbloed/claude-orchestration-setup/main/template/scripts/start-cost.mjs
node start-cost.mjs 2026-12-08 2026-12-15
```

## Eight weeks of our data

We build a full commerce app with one person on a laptop with about 6 GB of usable memory.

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

Method: only the transcripts of the project's own folders; weeks from Tuesday 00:00 UTC; every model call counted
once; commits are non-merge commits on main by commit date, split local versus cloud. Cloud sessions leave no
transcript on the machine, so their tokens are not in the table.

- Re-reads per local commit fell **45.0M to 15.4M (-66%)** from the first week to the last fully local week (12-01).
- Re-reads per written token, which does not depend on commits, fell **308 to 130 (-58%)** over eight weeks. The last week
  has six days, and the newer models we use since 12-22 write more per call: that is part of the drop.
- No number per local commit from 12-15: another agent tool commits here too, and its tokens are not in these transcripts.
- The week from 12-08 is not comparable per commit. 364 of its 458 commits came from cloud sessions whose tokens are
  not visible locally. The local sessions mostly planned, reviewed and landed that work, so local cost per commit rose
  to 32.7M. That orchestration overhead is the next thing to cut.
- Test files on main across all runners: 897 on 11-03, 1,655 on 12-01, 2,128 on 12-15.
- Why v1.0 showed other numbers: it also counted the transcripts of a second project in the same folder filter (no
  commits there). Counted that way, the v1.0 figures come back exactly; the new method counts only the project whose
  commits it divides by.

Why each part exists, the weekly reviews that shaped it, and the mistakes we made: [docs/WHY.md](docs/WHY.md).

## What you get

```
you
 └── orchestrator        one chat, Opus, high effort. Plans, briefs, lands, reports. Never builds.
      ├── lead chat A    one separate session per task, in its own git worktree
      │    ├── builder   Sonnet medium for small, clear fixes; Opus medium for larger or risky work
      │    ├── searcher  Haiku, medium effort, reads code and docs, returns conclusions
      │    └── reviewer  Opus, high effort (xhigh for money and security), fresh context
      └── lead chat B    at most two at once
```

| Part | What it does |
|---|---|
| `agents/` | Builder (Sonnet, medium, or Opus when the brief says so), searcher and researcher (Haiku, medium), reviewer (Opus, high), each with only the tools it needs |
| `skills/` | Review loop with a stop rule, landing, measure-and-keep optimisation, closeout, setup |
| `template/AGENTS.md` | One short rule set that every session actually loads (via `CLAUDE.md`) |
| `template/scripts/heavy-run.sh` | Job queue: heavy jobs wait for a slot and enough free memory |
| `template/scripts/guard.sh` | Watches the machine with plain code, wakes the model only on a real alarm |
| `template/scripts/land-check.sh` | One check per landing, only the affected tests unless a risky path changed |
| `template/scripts/hooks/` | Agent allowlist (named agents only) and context guard (a suggestion from 75% of the window, never a block) |
| `template/scripts/session-start-check.mjs` | What a new session loads before any work, what of that you never use, and a warning when it grows |
| `template/scripts/start-cost.mjs` | What starting with too much context cost you, per kind of agent and model |
| `template/scripts/weekly-usage.mjs` | Tokens per week and model, re-reads per local and cloud commit, from your own transcripts |
| `template/docs/workflow/` | Lead-chat brief, weekly review prompt, closeouts |

## "Cheaper models just need ten tries"

Sometimes they do. A cheap model that needs ten rounds costs more than a strong one that gets it right once. So the
setup does not trust the cheap model; it checks it, and it keeps the data:

- **The thinking runs on Opus at high effort.** The orchestrator plans and briefs; an Opus reviewer with a fresh context
  checks every change before it lands. Sonnet only writes the small, clear fixes.
- **The review loop has a stop rule.** No high finding and at most one medium, three rounds at most. Before that rule,
  our reviews ran 7 to 11 rounds.
- **A fix that fails review twice goes one step up a ladder:** Sonnet medium, Opus medium, Opus xhigh, then the owner.
  The closeout records every step.
- **The defaults come from our own test and Anthropic's benchmarks,** with sources, in
  [`model-routing.md`](template/docs/workflow/model-routing.md). On FrontierCode 2.0, Sonnet 5.6 at medium scores 47%
  for $0.59 per run and Opus 5.6 at medium 56% for $1.35. Sonnet at xhigh costs
  more than Opus at medium there and scores lower. In our own test it cost less, also after repairs, and
  scored lower.
- **Your own data moves them from there.** That is the loop below.

### The loop: how the orchestrator learns which level each task needs

```
brief       the orchestrator reads model-routing.md and names model + effort per role
  ↓
task        builders build, a fresh reviewer checks; a fix that fails twice goes one step up
  ↓
closeout    kind of task · model + effort · review rounds · escalations · session id · "caused by"
  ↓
weekly      weekly-usage.mjs --session gives each task's tokens; later bug fixes count against
review      the level that built the bug
  ↓
routing     each kind of task starts on the cheapest level that has held up in your data
  ↺ next brief
```

A level fails for a kind of task when its work had to escalate, or when a later fix names it as the cause of a bug. A
kind with two failures in four weeks starts one step up; one with no failure for three weeks starts one step lower,
never below the default. Benchmarks are averages over other people's work; after a few weeks the table reflects yours.

The loop only learns what you write down. Skip the closeouts and the weekly review, and you are back to guessing
whether a cheaper model saves tokens or spends them twice.

## Updates

We review this setup every week from our own data and release an update when something measurably improves. Watch
the repo (Watch, Custom, Releases) to hear about them. See [CHANGELOG.md](CHANGELOG.md).

MIT licensed. Free to use, change and share.
