Weekly workflow review.
1. Run `node scripts/weekly-usage.mjs <project> 1` and read `~/.agent-ops/heavy-run.log` for this week:
   jobs, failed jobs, failed under load, land check minutes.
2. Count this week's out-of-memory errors and API errors in the transcripts, and machine freezes.
3. Compare with last week's file in docs/workflow/reviews/.
4. Find the single biggest leak: the thing that cost the most tokens, minutes or failures. Verify it in the data.
5. Read this week's closeouts: review rounds and escalations per kind of task. Update the learned table in
   `docs/workflow/model-routing.md` by its rule, with the closeouts as evidence.
6. Propose one change (a rule, a script, a habit) and what number it should move.
7. Write docs/workflow/reviews/<date>.md: the table, the leak, the change, the number to watch.
