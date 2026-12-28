# SETUP: instructions for the agent

You are setting up this orchestrator setup in the user's project. Work through the steps in order. Measure what you
can; ask the user only what you cannot measure or derive, all questions at once. Never overwrite an existing file
without showing the user what changes: merge instead (an existing `CLAUDE.md` keeps its content and gains the
import line).

## 1. Measure

Find and write down:

1. Free memory, idle. Linux `free -g`; macOS `vm_stat`; Windows PowerShell
   `(Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1MB`.
2. The project's typecheck, lint and test commands (package.json, Makefile, pyproject, CI config).
3. How long the full test suite takes, and whether it passes twice in a row without a change. If it is flaky, report
   that to the user before anything else: every later step assumes tests that hold.
4. Memory one test run holds: free memory before, and the lowest value while it runs (sample free memory once a
   second during the run). If the run is too short to measure, use the default below.
5. The user's usage limits: ask them to run `/usage` and tell you the weekly percentage and reset time.

Derive the limits:

- `MIN_FREE_GB` for the queue: the memory one heavy job holds, plus 0.3, rounded up to 0.1. Default 0.7.
  If idle free memory is already below it, the queue waits forever: tell the user (close apps, or lower the value),
  never leave it unmeasured.
- Builders per wave: free memory under normal load divided by 0.7 GB, at most three.
- Slots: 1. Raise later only if the weekly review shows memory to spare.

## 2. Ask the user (one message)

- What the product is, in one paragraph, and who the owner is.
- The hard limits: what must never happen (data crossing accounts, secrets in logs, ...).
- The critical path: what must never break silently.
- The risky paths for the land check: folders for money, sign-in, migrations, the critical path.
- How work lands: straight on main or through pull requests; who pushes.

## 3. Install

Copy the template into the project root, including the dot folders:
`cp -r <this repo>/template/. <project>/` (never `template/*`, which skips `.claude/`).

If the user installed this as a plugin, the agents and skills come with the plugin: skip the next two lines.
Otherwise (a downloaded copy), also copy them into the project:
`mkdir -p <project>/.claude/agents <project>/.claude/skills && cp <this repo>/agents/*.md <project>/.claude/agents/`
and `cp -r <this repo>/skills/{review-loop,land,autoresearch,closeout} <project>/.claude/skills/` (not `setup`).

Then:

1. `AGENTS.md`: fill every line marked `EDIT` from steps 1 and 2, then delete the `EDIT` markers. Keep the file under
   about 8 KB. Do not add rules a linter, test or hook already enforces.
2. `CLAUDE.md`: if one existed, keep it and add the `@AGENTS.md` import line.
3. `.claude/settings.json`: merge the `permissions.deny` list into an existing file. On Windows, add a
   `PowerShell(...)` rule for each command, for example `"PowerShell(git push --force*)"` (Bash rules do not cover the
   PowerShell tool). Add the user's own dangerous commands (database resets, production deploys). Then prove the guard
   fires: see Guard probe in step 4.
4. `scripts/land-check.sh`: edit only the block marked EDIT at the top: `RISKY` and the commands (leave one
   empty to skip it; `RERUN_ONE` reruns one test file alone). Keep the logic below it.
5. `scripts/heavy-run.sh`: set the default in the line `MIN="${MIN_FREE_GB:-0.7}"`. Then
   `mkdir -p ~/.agent-ops && echo 1 > ~/.agent-ops/slots` (the folder moves if `AGENT_OPS` is set).
6. The user's settings file `~/.claude/settings.json`: add `"cleanupPeriodDays": 365` (merge, do not overwrite), so
   transcripts are kept long enough to measure. Show the user the change first.
7. `.gitignore` (create it if missing): add `.claude/worktrees/` and `.claude/settings.local.json`.

## 4. Verify

Each check must pass; report the result of every one.

1. Start a new session and ask it to quote the second hard limit from AGENTS.md word for word. It must.
2. `bash scripts/heavy-run.sh smoke true` exits 0, and `~/.agent-ops/heavy-run.log` has a start and an end line.
3. Commit the setup, make a branch with one changed file and commit it, then run `bash scripts/land-check.sh`. It
   prints GREEN or a clear RED, and names the base it compared with (`origin/main`, or `main` without a remote).
4. `node scripts/weekly-usage.mjs <filter>`, run inside the project. The filter is part of a folder name under
   `~/.claude/projects`; without one it reads every project and can take minutes. A brand new project has no
   transcripts yet: the script says so, which is fine. Commits per week come from the repo you run it in.
5. From the main session, ask a builder subagent to start a searcher subagent, then check the transcript: note
   whether nesting works on this version. If you cannot run this (you are a subagent yourself), write "not
   testable here". Either way the setup does not change: lead chats work with or without nesting.
6. Guard probe. A guard that was never seen blocking is not a guard: a hook that cannot start (wrong path, wrong
   working directory) fails open without a word. In a throwaway folder (never the project), install the same kind of
   guard you just set up with a harmless rule: a hook (or deny rule) that blocks any command containing a marker such
   as `GUARDPROBE-7391`. Start a session there and ask the agent to run `echo GUARDPROBE-7391`. It must be blocked.
   If it runs, fix the hook path and working directory before going on. Delete the folder afterwards.
7. Hook check: start a general-purpose subagent; the agent allowlist must refuse it and name the allowed agents. Then
   pipe `{"hook_event_name":"UserPromptSubmit","transcript_path":"<this session's .jsonl>"}` into
   `node scripts/hooks/context-guard.mjs` with `CONTEXT_WARN=0`: it must print the context share.
8. Loop check: ask the new session which model and effort a small fix, a larger task and a risky build get, and what the escalation ladder is. It
   must answer from `docs/workflow/model-routing.md`, and `docs/workflow/closeouts.md` must exist.
9. Run `sleep 5` as a background command: note whether the session is told when it exits. If not, tell the user the
   guard must be checked by hand after an alert.
10. Lean start: follow `docs/workflow/lean-start.md`. Show the owner the unused list and switch off only what they choose.
    With older transcripts on the machine, also run `node scripts/start-cost.mjs <from> <to>` over the last full week and
    show the owner what general-purpose agents cost.
    Report the tokens at the start before and after, both measured in a new session.

## Cloud development (optional)

Use it when many builders should run in parallel, or when you work away from the machine (Claude Code on the web).

- A cloud session works on its own branch, pushes only that branch, and writes its report into the repo.
- Never main, never a database change, never a deploy.
- The local orchestrator reads the report, reviews, lands and ships.
- The owner may brief cloud sessions directly, so the orchestrator reads their pushed report before assigning work and
  never overrides it.
- Measurement: cloud commits show up in git, not in local transcripts. Run `node scripts/weekly-usage.mjs <filter> 2`
  (Tuesday weeks) inside the repo: it splits local and cloud commits (env `CLOUD_COMMITTER`, default
  `noreply@anthropic.com`; `REF`, default HEAD). Judge cloud weeks by re-reads per written token, not per commit.

## 5. Hand over

Tell the user, in under 15 lines:

- What was installed and the limits you set (with the measurements behind them).
- How to work from now on: talk to one chat (the orchestrator, Opus, `/effort high`); for each task it writes a
  brief from `docs/workflow/lead-chat-brief.md`; start a lead chat per task with `claude --worktree <task>` and paste
  the brief (or let the orchestrator start it, if your app allows that).
- Start the guard in the orchestrator: `bash scripts/guard.sh` as a background command.
- Once a week: the first session after the weekly limit resets runs the weekly review by itself (AGENTS.md). Offer
  to schedule it as well, if the app has scheduled tasks.
- Any check from step 4 that did not pass.
