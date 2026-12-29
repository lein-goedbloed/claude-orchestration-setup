# Model routing

The orchestrator reads this file before every brief and names the model and effort for each role in it. The weekly
review changes it from your closeouts, so the setup learns which level each kind of task really needs. Defaults come
from our own test and the benchmarks below. Your own data overrides them.

## Defaults

| Role | Model | Effort | Set in |
|---|---|---|---|
| Orchestrator | Opus 5.6 | high | `/effort high` in the orchestrator chat |
| Builder, small and clear: one place, the wanted result is known, a test checks it | Sonnet 5.6 | medium | `agents/builder.md` |
| Builder, larger (several parts, or the approach is still open) or risky (money, sign-in, data isolation, migrations, critical path) | Opus 5.6 | medium | the brief says so; the lead chat starts the builder with the Agent tool's `model: opus` and `effort: medium`, which override the agent file |
| Searcher | Haiku 5.5 | medium | `agents/searcher.md` |
| Reviewer | Opus 5.6 | high | `agents/reviewer.md` |
| Reviewer, money, security, data isolation | Opus 5.6 | xhigh | the brief says so; start the reviewer with the Agent tool's `effort: xhigh` |

In doubt between small and larger: take larger.

Why (our own test on 20 tasks, December 2026, one run per task, a direction and not proof; the larger tasks graded blind by
Gemini Neon on high and xhigh effort):

| Tasks | Sonnet 5.6 | Opus 5.6, medium |
|---|---|---|
| 10 small fixes with a clear brief | medium: 10 of 10 solved, $0.30 per task | 10 of 10 solved, $0.67 per task |
| 5 larger tasks | medium: blind grade 7.2, $13.53 with one repair round | 8.9, $22.95, no repair round |
| 5 other larger tasks | xhigh: blind grade 6.1, $32.42 with one repair round | 8.1, $41.14 with one repair round |

Both models passed the hidden tests on the larger tasks; only the review showed the difference. So a green test is no
reason to skip the reviewer. Method and limits: `docs/MODEL-TEST-2026-12.md` in the setup repo. The benchmark points the
same way: on FrontierCode 2.0 Opus at medium scores 56% for $1.35 per run, Sonnet at xhigh 52% for $1.61.

**Smallest setup first.** One builder and one reviewer is the default. Start more builders only when the parts can really
run side by side. On five larger tasks a full team cost three times as much as one Opus builder, for about the same grade.

No published benchmark measures reviewing, or orchestrating a small team, per effort level. High and xhigh for those
two roles are our choice, not a benchmark result; your closeouts test them.

Fable 5.2 is no longer in the defaults: Opus 5.6 scores higher in every row of the launch table that shows both,
at a lower price. The one case left for Fable is a team of hundreds of agents over days, where the only published run
compared it with the older Opus 5.5.

Never `max` for builders: on FrontierCode 2.0 neither model scores higher at max than at xhigh, for 2 to 4 times the
cost. The environment variable `CLAUDE_CODE_EFFORT_LEVEL` overrides the agent files: leave it unset.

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

Rules, supported by two hooks in `.claude/settings.json`:

- Directed work goes to a named agent, never to a general-purpose one. `scripts/hooks/agent-allowlist.mjs` refuses
  any other agent type (the built-in web-fetch, claude-code-guide and plugin agents are allowed).
- A session finishes the task it started. From 75% of the window `scripts/hooks/context-guard.mjs` suggests a new
  session for the next unrelated task; it never blocks. Set `CLAUDE_CONTEXT_WINDOW` if your window is not 400K.
- A session that directs others leaves raw reading (commits, logs, long files) to the searcher and takes back only the
  conclusion. One of our sessions read 100K tokens of commits and logs in three minutes, before its first builder.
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

A named agent starts at about a third of a general-purpose one. In the week of 8 December, 159 of our 164 agents were
general-purpose; since the allowlist hook, none. `node scripts/start-cost.mjs <from> <to>` shows what that extra start
costs in your own transcripts.

## Escalation ladder

A fix that fails review twice goes one step up. Never skip a step; write every step and its reason in the closeout.

1. Sonnet 5.6, medium
2. Opus 5.6, medium
3. Opus 5.6, xhigh: only for a problem step 2 could not solve. The gain is small (57.6% against 56%, for 2.3 times the
   cost), so check first whether the brief is wrong

Sonnet at high is not a step: 49.5% for $0.96, while Opus at medium scores 56% for $1.35.

A task still open after the review loop's three rounds goes to the owner, not further up.

## Why these defaults: the benchmarks (checked 2026-12-22)

FrontierCode 2.0 (agentic coding), score and cost per run at each effort level:

| Model | low | medium | high | xhigh | max |
|---|---|---|---|---|---|
| Opus 5.6 | 56.2%, $1.28 | 56.0%, $1.35 | 55.7%, $1.82 | 57.6%, $3.12 | 56.0%, $12.68 |
| Sonnet 5.6 | 42.1%, $0.48 | 46.6%, $0.59 | 49.5%, $0.96 | 52.1%, $1.61 | 52.1%, $3.80 |
| Opus 5.5 | 14.7%, $0.75 | 31.4%, $1.70 | 36.3%, $2.43 | 44.7%, $5.19 | 47.3%, $12.92 |
| Sonnet 5.5 | 9.7%, $0.28 | 15.0%, $0.37 | 22.9%, $0.78 | 36.6%, $2.31 | 42.2%, $14.51 |
| Fable 5.2 | 35.3%, $2.10 | 38.8%, $2.49 | 46.3%, $6.75 | 50.2%, $14.25 | 48.2%, $44.78 |

Source: the chart on Anthropic's [Opus 5.6 and Sonnet 5.6 page](https://www.anthropic.com/news/claude-opus-5-6). We read the points from the chart's drawing
coordinates, so they are approximate. Where the page prints a value (Sonnet 5.6 at low and medium, Opus 5.6 at medium,
the xhigh scores), our reading matches it.

| Fact | Source |
|---|---|
| At each model's highest reported effort, Opus 5.6 / Sonnet 5.6 / Fable 5.2: FrontierCode 2.0 57.6% / 52.1% / 50.2%, Terminal-Bench 4.1 73.0% / 67.9% / 68.0%, Terminal-Bench-Science 0.1 79.3% / 74.9% / 74.6% | [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/news/claude-opus-5-6) |
| Sonnet 5.6 is not ahead everywhere: on Terminal-Bench 4.1 it scores 67.9%, Sonnet 5.5 68.8% | [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/news/claude-opus-5-6) |
| Sonnet 5.6 "pulls more tools into its context and costs around 10% more at default levels in Claude Code" than Sonnet 5.5, one more reason for a short `tools:` list | [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/news/claude-opus-5-6) |
| Effort: "Start with `medium`, the default" for both. On Sonnet 5.6, `low` "checks its work less", and `max` "can use many more tokens for no gain". For both: "Retest your effort level" when you come from 5.5 | [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) |
| Reviewing: one security company's test found 75.4% of known vulnerabilities with Opus 5.6 against 46% with Opus 5.5, with more false positives. So the reviewer must verify each finding at the source | customer quote on [Opus 5.6 and Sonnet 5.6](https://www.anthropic.com/news/claude-opus-5-6) |
| Large teams: in one run per model with about 1,000 agents, Fable 5.2 fully formalized a theorem in 30 hours; Opus 5.5 completed 26% in 18 hours. A single run, and none is published for Opus 5.6 | [Fable 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2) |
| Haiku 5.5 is weak at agent work (Terminal-Bench 4.0 39.2%), and "more likely to skip a search, stop early, or skip a check at `low`" | [Haiku 5.5](https://www.anthropic.com/news/claude-haiku-5-5), [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) |
| Prices per 1M tokens, input / output: Fable 5.2 $8 / $40, Opus 5.6 $4 / $20, Sonnet 5.6 $2 / $10 (both unchanged from 5.5), Haiku 5.5 $0.10 / $0.50 (prompts up to 100K tokens; over that $0.50 / $2.50) | [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |

Benchmarks are averages over other people's tasks: they set the starting point, not the answer for your project.
Check this table again when a new model comes out.

## Kinds of task

Closeouts use only these words, so the weekly review can count them. Add a kind here before you use it.

`ui`, `feature`, `bug-fix`, `data-migration`, `integration`, `security-money`, `performance`, `docs`, `tooling`

## Starting levels by kind of task (learned)

The weekly review fills this table from the closeouts. A level fails for a kind of task when its work escalated, or
when a later bug fix names it as the cause. A kind with two failures in the last four weeks starts one step up the
ladder. A kind with no failure for three weeks starts one step lower again, never below the default. So each kind
starts on the cheapest level that has held up in your own data. The default is the one for its size and risk above.

| Kind of task | Builder starts on (ladder step 1 to 3) | Since | Evidence (closeouts) |
|---|---|---|---|
