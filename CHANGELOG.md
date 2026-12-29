# Changelog

## v1.8.3 (2026-12-29)

1. Model test, correction: one hidden database test of round 2 failed on both versions because it looked in the wrong place, and
   was judged by hand. The page said "all passed". The conclusions do not change.
2. Model test: Opus once used a subagent, and the cost gap before and after repairs is written out.

## v1.8.2 (2026-12-29)

1. Model test: both repaired versions checked again with the same questions. After one repair round, Sonnet's version still had
   2 high-severity findings and Opus's had none.
2. Model test: who did what on which effort level, why Sonnet went to xhigh in round 2, and what was built in each round.

## v1.8.1 (2026-12-29)

1. The model test is complete: Sonnet's version of the last round also had its repair round. With repairs, Sonnet at xhigh
   cost $32.42 and Opus at medium $41.14 for the same five tasks.
2. The reviewer has a name: Google's Gemini Neon, on high and xhigh effort, graded the larger tasks without model names.
3. New `docs/BLIND-REVIEW-BRIEF.md`: the brief to run the same test on your own code.

## v1.8.0 (2026-12-29)

1. New default, from our own test on 20 tasks: Sonnet at medium builds small, clear fixes; Opus at medium builds larger
   tasks and risky work. Before, Sonnet built everything that was not risky. Results, method and limits:
   `docs/MODEL-TEST-2026-12.md`.
2. Smallest setup first: one builder and one reviewer, more builders only when the parts can really run side by side. A
   full team cost three times as much as one Opus builder on five larger tasks, for about the same grade.
3. README: which model for what, with the numbers.

## v1.7.0 (2026-12-23)

1. Lean start: `scripts/session-start-check.mjs` shows what a new session loads before any work and which of those tools
   you did not use in 14 days. `docs/workflow/lean-start.md` explains how to switch them off. Our desktop sessions went
   from 73,016 to 56,687 tokens at the start.
2. The same script compares each new session with an accepted baseline, for a fresh Haiku check every two weeks.
3. New `scripts/start-cost.mjs`: what starting with too much context cost you in any period, per kind of agent and model.
   In our week of 8 December: 159 general-purpose agents, 442M extra tokens read, $83 of the $571 they cost (API list
   prices). Since the change we start none.
4. README: these numbers, and what they do not prove: a lower cost per finished task, or smaller endings for Haiku and
   Opus agents.

## v1.6.1 (2026-12-22)

1. The context guard suggests, it no longer blocks. At 50% it stopped a session of ours that had only prepared its
   work, so the work was not done. Now: one suggestion from 75%, and a session finishes the task it started.
2. New rule in `model-routing.md`: a session that directs others leaves raw reading to the searcher. That reading, not
   the task, had filled the session.

## v1.6.0 (2026-12-22)

1. Defaults for Opus 5.6 and Sonnet 5.6, with the score and cost per run at every effort level:
   - risky builds go to Opus at medium instead of Sonnet at high;
   - the ladder is shorter: Sonnet medium, Opus medium, Opus xhigh, then the owner;
   - Fable 5.2 left the defaults: Opus 5.6 scores higher in every row of the launch table that shows both.
2. Correction: we wrote that Sonnet 5.5 was close to Opus 5.5 at coding. That compared high effort levels on older
   benchmarks. On FrontierCode 2.0 at medium, the level our builders used, it was 15% against 31%.
3. Fixed: right after a compaction the context guard still read the old, full context and blocked delegation.

## v1.5.0 (2026-12-22)

1. The context rules are enforced, not only written:
   - `scripts/hooks/agent-allowlist.mjs` refuses general-purpose and other unnamed agents, which start at about 60K
     tokens of context;
   - `scripts/hooks/context-guard.mjs` warns at 40% of the window, and from 50% asks for the hand-off note on every
     prompt and refuses new delegation.
2. The guard reads only the tail of the transcript: a long session's transcript reached 454 MB in our own use.
3. SETUP checks both hooks.

## v1.4.0 (2026-12-21)

1. Each agent gets only what it needs: every agent file has a `tools:` list (the builder had none), and a new
   `researcher` agent (Haiku, WebSearch and WebFetch) replaces general-purpose web research.
2. `model-routing.md`: what each role needs, the rule "directed work goes to a named agent", and our measurement: a
   general-purpose subagent starts at about 60K tokens of context, the `builder` with a tools list at 21K.

## v1.3.1 (2026-12-20)

- `model-routing.md`: what the sources say about orchestration. Fable 5.2 is measurably stronger with large agent
  teams (one 1,000-agent run: done in 30 hours, against 26% for Opus 5.5); no benchmark covers a small team, where Opus
  5.5 high stays the default.

## v1.3.0 (2026-12-20)

1. Effort per role, set explicitly: builder Sonnet medium (high when risky), searcher Haiku medium, reviewer Opus
   high (xhigh for money and security), orchestrator Opus high. Before, the agents ran at whatever the session's
   default was.
2. Escalation ladder: Sonnet medium, Sonnet high, Opus high, Fable high (hardest long-horizon work only).
3. `model-routing.md` holds the benchmark facts behind the defaults, each with its Anthropic source, checked
   2026-12-20.
4. Closeouts record effort per role, the session id and "caused by" (the task whose change caused the bug this task
   fixes). Kinds of task come from a fixed list in `model-routing.md`.
5. `weekly-usage.mjs --session <ids>` gives each closed task's tokens, subagents included.
6. Learned routing counts a level as failed when its work escalated or a later fix names it as the cause of a bug.
7. README: the learning loop, as one picture.
8. The loop is wired, not only described: AGENTS.md tells the orchestrator to read `model-routing.md` before each
   brief, to require a closeout from every lead chat and to run the weekly review after each reset. SETUP checks it.

## v1.2.0 (2026-12-20)

1. The orchestrator runs on Opus at high effort (README and SETUP said medium; we run high).
2. Escalation and learned routing: a fix that fails review twice goes one model up; closeouts record the kind of task,
   models, review rounds and escalations; the weekly review sets the starting model per kind of task in the new
   `template/docs/workflow/model-routing.md`, which every brief reads.
3. README: a section on the "cheaper models just need ten tries" objection.

## v1.1.0 (2026-12-15)

1. README data recounted with one method (project's own transcripts only, Tuesday weeks, every call once, local and
   cloud commits apart): six weeks, re-reads per local commit 45.0M to 15.4M. Explains why the v1.0 numbers differed.
   `weekly-usage.mjs` splits local and cloud commits (`REF`, `CLOUD_COMMITTER`).
2. Cloud development: rules in `SETUP.md` and `template/AGENTS.md`, and how to measure cloud weeks.
3. Guard probe in `SETUP.md`: prove the command guard blocks a marker command end to end in a throwaway folder.
4. Land check: when the runner exits non-zero while every test passed, it prints the error summary, reruns that file
   alone once and records `PASS (flaky: file)` if clean (`template/scripts/land-check.sh`, land skill).

## v1.0.1 (2026-12-07)

- Usage rule: use the weekly limit to 100%, at the latest on the last day before the reset (was: stop new work at
  98%). Unused budget does not carry over. In `template/AGENTS.md`, the lead-chat brief and `docs/WHY.md`.

## v1.0.0 (2026-12-07)

- Installable as a Claude Code plugin: `/plugin install orchestration-setup --marketplace LeinAISystems/claude-orchestration-setup`,
  then `/orchestration-setup:setup` in your project.
- Agents and skills moved to the plugin layout (`agents/`, `skills/`); the project files stay in `template/`.
- Land check finds its base (origin/main, else main) and turns red when the comparison fails.
- `weekly-usage.mjs` counts every model call once across transcript files (resumed sessions repeat calls) and says why
  when it finds no transcripts.
- Numbers recounted with every call counted once: context re-read per commit 45.9M to 17.6M over five weeks.
- Social preview image and plugin icon.

## 2026-12-07

First version, from five weekly reviews of our own setup.
