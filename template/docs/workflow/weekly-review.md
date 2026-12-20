Weekly workflow review.
1. Run `node scripts/weekly-usage.mjs <project> <reset day: 0 Sunday to 6 Saturday>` and read `~/.agent-ops/heavy-run.log` for this week:
   jobs, failed jobs, failed under load, land check minutes.
2. Count this week's out-of-memory errors and API errors in the transcripts, and machine freezes.
3. Compare with last week's file in docs/workflow/reviews/.
4. Find the single biggest leak: the thing that cost the most tokens, minutes or failures. Verify it in the data.
5. Read this week's closeouts. Run `node scripts/weekly-usage.mjs <project> <reset day> --session <their session ids>` for the
   tokens of each task. Per kind of task and level, count review rounds, escalations, tokens, and the bugs that later
   closeouts name in "Caused by". Update the learned table in `docs/workflow/model-routing.md` by its rule, with the
   closeouts as evidence.
6. Propose one change (a rule, a script, a habit) and what number it should move.
7. Write docs/workflow/reviews/<date>.md: the table, the leak, the change, the number to watch.
