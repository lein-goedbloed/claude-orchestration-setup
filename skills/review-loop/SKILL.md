---
name: review-loop
description: Build a feature, then independent review rounds until it holds. Required for features and for anything touching money, sign-in, data isolation or the critical path; not for copy and small UI changes.
---

1. Build. Builders build all of it. Machine checks before any review: typecheck, lint, the tests of the touched
   files.
2. Round 1: two `reviewer` agents in parallel with narrow lenses. A: correctness, data, security. B: critical path,
   AGENTS.md rules, user experience, tests that really assert. Give each the diff and the requirement only.
3. Verify every finding at the source. Only verified findings count.
4. Fix verified high and medium findings on the reviewer's plan, by a builder. Check the fix against the plan.
   Machine checks again. Lows: fix when cheap, else list them. A fix that fails review twice goes one level up the
   ladder in `docs/workflow/model-routing.md`; write it in the closeout.
5. Next round: one fresh reviewer on the whole change plus the fix diff.
6. Stop when a round finds no verified high and at most one verified medium (fix that one, no new round).
   Cap: three rounds. Whatever is still open goes to the owner as a decision.
7. The full test suite runs once, at landing (the land skill), never per round.
