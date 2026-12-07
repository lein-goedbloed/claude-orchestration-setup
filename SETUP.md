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
4. Memory one test run holds (free memory before and during).
5. The user's usage limits: ask them to run `/usage` and tell you the weekly percentage and reset time.

Derive the limits:

- `MIN_FREE_GB` for the queue: the memory one heavy job holds, plus 0.3, rounded up to 0.1. Ours: 0.7.
- Builders per wave: free memory under normal load divided by 0.7 GB, at most three.
- Slots: 1. Raise later only if the weekly review shows memory to spare.

## 2. Ask the user (one message)

- What the product is, in one paragraph, and who the owner is.
- The hard limits: what must never happen (data crossing accounts, secrets in logs, ...).
- The critical path: what must never break silently.
- The risky paths for the land check: folders for money, sign-in, migrations, the critical path.
- How work lands: straight on main or through pull requests; who pushes.

## 3. Install

Copy everything from this repo's `template/` folder into the project root, keeping the folder structure. Then:

1. `AGENTS.md`: fill every line marked `EDIT` from steps 1 and 2, then delete the `EDIT` markers. Keep the file under
   about 8 KB. Do not add rules a linter, test or hook already enforces.
2. `CLAUDE.md`: if one existed, keep it and add the `@AGENTS.md` import line.
3. `.claude/settings.json`: merge the `permissions.deny` list into an existing file. On Windows, add `PowerShell(...)`
   equivalents for the same commands (Bash rules do not cover the PowerShell tool). Add the user's own dangerous
   commands (database resets, production deploys).
4. `scripts/land-check.sh`: set `RISKY` to the risky paths, and replace the typecheck, lint and test commands with the
   project's own. Keep the logic: affected-only by default, full with `--full` or a risky path.
5. `scripts/heavy-run.sh`: set the `MIN_FREE_GB` default. Create `~/.agent-ops/slots` containing `1`.
6. The user's settings file `~/.claude/settings.json`: add `"cleanupPeriodDays": 365` (merge, do not overwrite), so
   transcripts are kept long enough to measure. Show the user the change first.
7. `.gitignore`: add `.claude/worktrees/` and `.claude/settings.local.json`.

## 4. Verify

Each check must pass; report the result of every one.

1. Start a new session and ask it to quote the second hard limit from AGENTS.md word for word. It must.
2. `bash scripts/heavy-run.sh smoke true` exits 0, and `~/.agent-ops/heavy-run.log` has a start and an end line.
3. `bash scripts/land-check.sh` runs (on a branch with one changed file) and prints GREEN or a clear RED.
4. `node scripts/weekly-usage.mjs <part of the project folder name under ~/.claude/projects>` prints a table with at
   least one week.
5. Ask a builder subagent to start a searcher subagent, then check the transcript: note whether nesting works on
   this version. Tell the user; it does not change the setup (lead chats work either way).
6. Run `sleep 5` as a background command: note whether the session is told when it exits. If not, tell the user the
   guard must be checked by hand after an alert.

## 5. Hand over

Tell the user, in under 15 lines:

- What was installed and the limits you set (with the measurements behind them).
- How to work from now on: talk to one chat (the orchestrator, Opus, `/effort medium`); for each task it writes a
  brief from `docs/workflow/lead-chat-brief.md`; start a lead chat per task with `claude --worktree <task>` and paste
  the brief (or let the orchestrator start it, if your app allows that).
- Start the guard in the orchestrator: `bash scripts/guard.sh` as a background command.
- Once a week: paste `docs/workflow/weekly-review.md` into the orchestrator.
- Any check from step 4 that did not pass.
