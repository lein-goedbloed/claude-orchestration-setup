# Claude Orchestration Setup

**Never waste expensive Claude tokens again.**

Most of a Claude Code bill is not the code it writes. It is the context it re-reads: for every token our models
wrote, they re-read 225 to 376 tokens of context. This setup keeps contexts small and puts the writing on cheaper
models: one Opus orchestrator plans, parallel Sonnet builders build, fresh Opus reviewers check, and a weekly script
shows where every token went.

## Install

In Claude Code (2.1.275 or later):

```
/plugin install orchestration-setup --marketplace LeinAISystems/claude-orchestration-setup
```

Then, in your project, run `/orchestration-setup:setup`. It measures your machine, asks what your product is and
what must never break, and installs the rules and scripts in about an hour, mostly Claude working.

<details><summary>Older Claude Code, or without plugins</summary>

```
/plugin marketplace add LeinAISystems/claude-orchestration-setup
/plugin install orchestration-setup@leinaisystems
```

Or download this repo next to your project, open Claude Code in your project and say: "Set this up following
`<path to this repo>/SETUP.md`. Measure my machine first."
</details>

## Start small: see where your tokens go

One file, no setup. It reads your own Claude Code transcripts and prints a table per week: tokens written, context
re-read, re-reads per written token, re-reads per commit, and the share per model.

```
curl -O https://raw.githubusercontent.com/LeinAISystems/claude-orchestration-setup/main/template/scripts/weekly-usage.mjs
node weekly-usage.mjs <part-of-your-project-folder-name>
```

Run it inside your git repo to get the commit columns. Read-only: it never prints message text.

## Five weeks of our data

We build a full commerce app with one person on a laptop with about 6 GB of usable memory.

| Week | Commits on main | Context re-read per commit | Re-reads per written token |
|---|---|---|---|
| 1 | 94 | 45.9M | 296 |
| 2 | 138 | 55.1M | 256 |
| 3 | 511 | 25.4M | 376 |
| 4 | 206 | 33.2M | 326 |
| 5 | 246 | 17.6M | 225 |

- Context re-read per commit: **45.9M to 17.6M (-62%)** from week one to week five. Commits are a rough unit (a week of
  many small commits looks cheaper), but the direction holds.
- Test files: 821 to 1,402. One machine freeze, in week three. None since.
- Every model call counted once, even when resumed sessions repeat it in several transcript files.

Why each part exists, the five weekly reviews that shaped it, and the mistakes we made: [docs/WHY.md](docs/WHY.md).

## What you get

```
you
 └── orchestrator        one chat, Opus, medium effort. Plans, briefs, lands, reports. Never builds.
      ├── lead chat A    one separate session per task, in its own git worktree
      │    ├── builder   Sonnet, several in parallel, split by file set
      │    ├── searcher  Haiku, reads code and docs, returns conclusions
      │    └── reviewer  Opus, fresh context, reviews the change cold
      └── lead chat B    at most two at once
```

| Part | What it does |
|---|---|
| `agents/` | Builder (Sonnet), searcher (Haiku), reviewer (Opus) |
| `skills/` | Review loop with a stop rule, landing, measure-and-keep optimisation, closeout, setup |
| `template/AGENTS.md` | One short rule set that every session actually loads (via `CLAUDE.md`) |
| `template/scripts/heavy-run.sh` | Job queue: heavy jobs wait for a slot and enough free memory |
| `template/scripts/guard.sh` | Watches the machine with plain code, wakes the model only on a real alarm |
| `template/scripts/land-check.sh` | One check per landing, only the affected tests unless a risky path changed |
| `template/scripts/weekly-usage.mjs` | Tokens per week and model, re-reads per commit, from your own transcripts |
| `template/docs/workflow/` | Lead-chat brief, weekly review prompt, closeouts |

## Updates

We review this setup every week from our own data and release an update when something measurably improves. Watch
the repo (Watch, Custom, Releases) to hear about them. See [CHANGELOG.md](CHANGELOG.md).

MIT licensed. Free to use, change and share.
