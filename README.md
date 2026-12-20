# Claude Orchestration Setup

**Never waste expensive Claude tokens again.**

Most of a Claude Code bill is not the code it writes. It is the context it re-reads: for every token our models
wrote, they re-read 256 to 376 tokens of context. This setup keeps contexts small and puts the writing on cheaper
models: one Opus orchestrator plans, parallel Sonnet builders build, fresh Opus reviewers check, and a weekly script
shows where every token went.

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

## Six weeks of our data

We build a full commerce app with one person on a laptop with about 6 GB of usable memory.

| Week from | Local commits | Cloud commits | Re-reads per local commit | Re-reads per written token |
|---|---|---|---|---|
| 11-03 | 94 | 0 | 45.0M | 308 |
| 11-10 | 138 | 0 | 55.1M | 256 |
| 11-17 | 511 | 0 | 25.4M | 376 |
| 11-24 | 206 | 0 | 32.9M | 328 |
| 12-01 | 251 | 0 | 15.4M | 304 |
| 12-08 | 94 | 364 | 32.7M | 276 |

Method: only the transcripts of the project's own folders; weeks from Tuesday 00:00 UTC; every model call counted
once; commits are non-merge commits on main by commit date, split local versus cloud. Cloud sessions leave no
transcript on the machine, so their tokens are not in the table.

- Re-reads per local commit fell **45.0M to 15.4M (-66%)** from the first week to the last fully local week (12-01).
- Re-reads per written token, which does not depend on commits, fell **308 to 276 (-10%)** over six weeks.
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
      │    ├── builder   Sonnet, medium effort (high when risky), in parallel, split by file set
      │    ├── searcher  Haiku, medium effort, reads code and docs, returns conclusions
      │    └── reviewer  Opus, high effort (xhigh for money and security), fresh context
      └── lead chat B    at most two at once
```

| Part | What it does |
|---|---|
| `agents/` | Builder (Sonnet, medium), searcher (Haiku, medium), reviewer (Opus, high) |
| `skills/` | Review loop with a stop rule, landing, measure-and-keep optimisation, closeout, setup |
| `template/AGENTS.md` | One short rule set that every session actually loads (via `CLAUDE.md`) |
| `template/scripts/heavy-run.sh` | Job queue: heavy jobs wait for a slot and enough free memory |
| `template/scripts/guard.sh` | Watches the machine with plain code, wakes the model only on a real alarm |
| `template/scripts/land-check.sh` | One check per landing, only the affected tests unless a risky path changed |
| `template/scripts/weekly-usage.mjs` | Tokens per week and model, re-reads per local and cloud commit, from your own transcripts |
| `template/docs/workflow/` | Lead-chat brief, weekly review prompt, closeouts |

## "Cheaper models just need ten tries"

Sometimes they do. A cheap model that needs ten rounds costs more than a strong one that gets it right once. So the
setup does not trust the cheap model; it checks it, and it keeps the data:

- **The thinking runs on Opus at high effort.** The orchestrator plans and briefs; an Opus reviewer with a fresh context
  checks every change before it lands. Only the writing runs on Sonnet.
- **The review loop has a stop rule.** No high finding and at most one medium, three rounds at most. Before that rule,
  our reviews ran 7 to 11 rounds.
- **A fix that fails review twice goes one step up a ladder:** Sonnet medium, Sonnet high, Opus high, and Fable high
  only for the hardest long-horizon work. The closeout records every step.
- **The setup learns from that.** Every closeout records the kind of task, the models, the review rounds and any
  escalation. The weekly review turns that into a starting level per kind of task
  ([`model-routing.md`](template/docs/workflow/model-routing.md)): a kind that keeps escalating starts on Opus, and one
  that has not escalated for three weeks starts one step lower again.
- **The defaults come from Anthropic's benchmarks,** with sources, in the same file: Sonnet 5.5 is close to Opus 5.5
  at coding for half the price, scores lower at max effort than at xhigh, and Fable 5.2 leads only on the hardest
  long tasks.

Keep your own data. Without closeouts and `weekly-usage.mjs`, you cannot tell whether a cheaper model saves tokens or
spends them twice.

## Updates

We review this setup every week from our own data and release an update when something measurably improves. Watch
the repo (Watch, Custom, Releases) to hear about them. See [CHANGELOG.md](CHANGELOG.md).

MIT licensed. Free to use, change and share.
