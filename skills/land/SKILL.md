---
name: land
description: Land finished branches on main. Required for every branch that goes to main and every push.
---

1. Collect every branch that is ready. They land together on one check.
2. Merge them onto main. Resolve conflicts on the merged result.
3. Run `bash scripts/heavy-run.sh land bash scripts/land-check.sh` once. Use `--full` for releases and for changes to
   money, sign-in, migrations or the critical path (the script also switches to full by itself on those paths).
4. Checks that can only pass on main or in production (migrations against the live schema, deploy previews) report
   "n/a" in a worktree, never red. A red that is usually expected hides the red that matters.
5. Red: fix forward on main, or take the branch that caused it out and send it back. Never skip hooks.
6. Push when the owner asked. Report: the commit, what is live, what is not verified.
7. The runner exits non-zero while every test passed (vitest: an unhandled error traced to a file): the land check
   prints the runner's "Errors" line and the "This error originated in <file>" lines instead of a bare RED, reruns
   that file alone and serially once, and records `PASS (flaky: <file>)` when the rerun is clean. A file that fails
   alone is red.
