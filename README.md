# Claude Code orchestrator setup

One chat you talk to. A team of cheaper agents that builds. A laptop that never freezes. Measured every week.

This is the setup we use to build a full commerce app with one person: inbox, catalog, warehouse, shipping labels,
payments, webshop. It runs on a laptop with about 6 GB of usable memory.

## Install

1. Download this repo, next to your project.
2. Open Claude Code in **your project** and say:

   > Set up the orchestrator setup from `<path to this repo>`, following its SETUP.md. Measure my machine first. Ask me
   > only what you cannot measure or derive.

3. Answer its few questions (what your product is, what must never break). About an hour, mostly Claude working.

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

| File | What it does |
|---|---|
| `CLAUDE.md`, `AGENTS.md` | One short rule set that every session actually loads |
| `.claude/agents/` | Builder (Sonnet), searcher (Haiku), reviewer (Opus) |
| `.claude/skills/` | Review loop with a stop rule, landing, measure-and-keep optimisation, closeout |
| `scripts/heavy-run.sh` | Job queue: heavy jobs wait for a slot and enough free memory |
| `scripts/guard.sh` | Watches the machine with plain code, wakes the model only on a real alarm |
| `scripts/land-check.sh` | One check per landing, only the affected tests unless a risky path changed |
| `scripts/weekly-usage.mjs` | Tokens per week and model, re-reads per commit, from your own transcripts |
| `docs/workflow/` | Lead-chat brief, weekly review prompt, closeouts |

## Five weeks of our data

- 1,192 commits on main.
- Context re-read per commit: 45.9M in week one, 24.0M in week five.
- Test files: 821 to 1,402.
- One machine freeze, in week three. None since.

The biggest lesson: you pay for re-reading, not writing. For every token a model writes, it re-reads 240 to 350
tokens of context. Small contexts and cheaper builders are where the saving is. Why each part exists, the mistakes we
made and our reference numbers: [docs/WHY.md](docs/WHY.md).

## Updates

We review this setup every week from our own data and update this repo when something measurably improves. See
[CHANGELOG.md](CHANGELOG.md).
