# Model routing

The orchestrator reads this file before every brief and names the model and effort for each role in it. The weekly
review changes it from your closeouts, so the setup learns which level each kind of task really needs. Defaults come
from the benchmarks below. Your own data overrides them.

## Defaults

| Role | Model | Effort | Set in |
|---|---|---|---|
| Orchestrator | Opus 5.5 | high | `/effort high` in the orchestrator chat |
| Builder | Sonnet 5.5 | medium | `agents/builder.md` |
| Builder, risky (money, sign-in, data isolation, migrations, critical path) | Sonnet 5.5 | high | the brief says so; the lead chat starts the builder with the Agent tool's `effort: high`, which overrides the agent file |
| Searcher | Haiku 5.5 | medium | `agents/searcher.md` |
| Reviewer | Opus 5.5 | high | `agents/reviewer.md` |
| Reviewer, money, security, data isolation | Opus 5.5 | xhigh | the brief says so; start the reviewer with the Agent tool's `effort: xhigh` |

The orchestrator: no benchmark measures a small team (one orchestrator, a few lead chats and builders). For large
agent teams, Fable 5.2 is measurably stronger (see the benchmarks below), so Fable 5.2 high is the orchestrator for
work that runs dozens of agents over days. For a small team, Opus 5.5 high is the default; the closeouts show when it
is not enough.

Never `max` for builders: Anthropic reports that Sonnet 5.5 scores lower at max than at xhigh. The environment variable
`CLAUDE_CODE_EFFORT_LEVEL` overrides the agent files: leave it unset.

## Context: each agent gets only what it needs

Every model call re-reads the agent's whole context, so what an agent starts with is paid on every call. An agent
started without a `tools:` list (a general-purpose agent) gets every tool definition: all MCP servers, every built-in
tool, plugin skills. A named agent with a `tools:` list gets only those.

| Role | Needs | Gets (agent file) |
|---|---|---|
| Searcher | the question | `searcher`: Read, Grep, Glob |
| Researcher | the question | `researcher`: WebSearch, WebFetch |
| Builder | the rules and the brief; it reads the code it needs itself | `builder`: Read, Grep, Glob, Edit, Write, Bash |
| Reviewer | the diff and the requirement, never the builder's reasoning | `reviewer`: Read, Grep, Glob, Bash |
| Lead chat | the whole task: brief, design, review results | a session |
| Orchestrator | a map of the project (architecture, board, closeouts), not raw code | a session |

Rules, enforced by two hooks in `.claude/settings.json`:

- Directed work goes to a named agent, never to a general-purpose one. `scripts/hooks/agent-allowlist.mjs` refuses
  any other agent type (the built-in web-fetch, claude-code-guide and plugin agents are allowed).
- A session hands off at half its context window. `scripts/hooks/context-guard.mjs` warns from 40%, and from 50% it
  asks for the hand-off note on every prompt and refuses new delegation. Set `CLAUDE_CONTEXT_WINDOW` if your window
  is not 400K.
- The brief carries what is known and what was ruled out, so nothing is found twice.
- Searches stay narrow. Haiku 5.5 costs 5x per call once a prompt passes 100K tokens, so split a big search into
  small ones.

What we measured in our own transcripts (4 weeks, Opus/Sonnet/Haiku 5.x):

| Agent | Runs | Median context at the start | Mean context per call | Calls over 100K |
|---|---|---|---|---|
| general-purpose, Sonnet | 518 | 60K | 188K | 84% |
| general-purpose, Opus | 455 | 61K | 172K | 85% |
| general-purpose, Haiku | 46 | 60K | 107K | 39% |
| `builder` (tools list), Sonnet | 45 | 21K | 52K | 9% |
| built-in web-fetch, Haiku | 19 | 5K | 31K | 4% |

A named agent starts at about a third of a general-purpose one. Most of our subagent work still ran general-purpose:
that is the leak this section closes.

## Escalation ladder

A fix that fails review twice goes one step up. Never skip a step; write every step and its reason in the closeout.

1. Sonnet 5.5, medium
2. Sonnet 5.5, high
3. Opus 5.5, high
4. Fable 5.2, high: only for the hardest long-horizon work (architecture across many systems, a problem steps 1 to 3
   could not solve)

A task still open after the review loop's three rounds goes to the owner, not further up.

## Why these defaults: the benchmarks (checked 2026-12-20)

| Fact | Source |
|---|---|
| Sonnet 5.5 is close to Opus 5.5 at coding for half the price per token: Terminal-Bench 4.0 70.6% vs 66.4%, CursorBench 4.0 55.5% vs 57.8% | [Sonnet 5.5](https://www.anthropic.com/news/claude-sonnet-5-5), [Opus 5.5](https://www.anthropic.com/news/claude-opus-5-5) |
| Sonnet 5.5 in agentic coding: "start with `medium` for well-specified tasks and move to `high` for harder or longer ones"; xhigh or max only where your evals show a gain | [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) |
| Sonnet 5.5 scores lower at max effort than at xhigh | [Sonnet 5.5](https://www.anthropic.com/news/claude-sonnet-5-5) |
| Opus 5.5 at its default (medium) scores 54.6% on FrontierCode 1.1 for about a fifth of the cost per task of the strongest rival at max; on CursorBench 4.0 medium scores 52.5% against 57.8% in the launch table, so effort matters more on some kinds of task | [Opus 5.5](https://www.anthropic.com/news/claude-opus-5-5) |
| Fable 5.2 leads on the hardest long tasks: FrontierSWE v2 69.9% vs Opus 5.5 62.3%, Terminal-Bench-Science 74.6% vs 58.7%; at medium it matches Opus 5.5's top WANDR score for about 40% of the cost per task | [Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2) |
| Orchestrating large teams: in one run per model with about 1,000 agents, Fable 5.2 fully formalized a theorem in 30 hours; Opus 5.5 with the same setup completed 26% in 18 hours. A single run, not a benchmark | [Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2) |
| Agentic search (WANDR, Perplexity's benchmark of agents on large data-collection tasks): Fable 5.2 82.1%, Opus 5.5 72.3% | [Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2) |
| No published benchmark compares Opus 5.5 and Fable 5.2 as the orchestrator of a small team | checked on the four launch pages and the effort docs, 2026-12-20 |
| Haiku 5.5 is weak at agent work (Terminal-Bench 4.0 39.2%), and "more likely to skip a search, stop early, or skip a check at `low`" | [Haiku 5.5](https://www.anthropic.com/news/claude-haiku-5-5), [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) |
| Default effort in the API: Fable 5.2 high, Opus 5.5 medium, Sonnet 5.5 high, Haiku 5.5 medium. In Claude Code, Sonnet 5.5 defaults to medium | [Models](https://platform.claude.com/docs/en/models/overview), [Sonnet 5.5](https://www.anthropic.com/news/claude-sonnet-5-5) |
| Prices per 1M tokens, input / output: Fable 5.2 $8 / $40, Opus 5.5 $4 / $20, Sonnet 5.5 $2 / $10, Haiku 5.5 $0.10 / $0.50 (prompts up to 100K tokens; over that $0.50 / $2.50) | [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |

Benchmarks are averages over other people's tasks: they set the starting point, not the answer for your project.
Check this table again when a new model comes out.

## Kinds of task

Closeouts use only these words, so the weekly review can count them. Add a kind here before you use it.

`ui`, `feature`, `bug-fix`, `data-migration`, `integration`, `security-money`, `performance`, `docs`, `tooling`

## Starting levels by kind of task (learned)

The weekly review fills this table from the closeouts. A level fails for a kind of task when its work escalated, or
when a later bug fix names it as the cause. A kind with two failures in the last four weeks starts one step up the
ladder. A kind with no failure for three weeks starts one step lower again, never below the default. So each kind
starts on the cheapest level that has held up in your own data; cheap is the default, and only data moves it up.

| Kind of task | Builder starts on (ladder step 1 to 4) | Since | Evidence (closeouts) |
|---|---|---|---|
