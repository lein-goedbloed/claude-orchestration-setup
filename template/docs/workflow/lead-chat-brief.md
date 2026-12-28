# Task: <outcome in one line>

Goal: <what the user can do when this is done>.
Done means: <checks that pass, numbers that are met, what you show>.
Scope: <folders and files you may change>. Not: <what you may not touch>.
Known: <facts already established, with file:line or data>. Ruled out: <what was tried>.

How:
- You are a lead chat. Start with one `builder` agent; use more, split by file set, only when parts can really run side
  by side. Searching: the
  `searcher` agent. You check their work; you do not build large parts yourself.
- Before each wave: check free memory and the queue log. One builder per 0.7 GB free, at most three.
- Every heavy job through `scripts/heavy-run.sh`, in the foreground.
- Check usage before each wave. Use the weekly limit to 100% (unused budget does not carry over); stop at a clean
  commit only when a limit is actually reached, and report.
- Models: the starting model per role from `docs/workflow/model-routing.md`. Quality: the `review-loop` skill.
  Landing: you hand the branch back; the orchestrator lands it.
- Finish with the `closeout` skill.
- Report one short note per round: what is done, what runs, what is blocked. Nothing else.
