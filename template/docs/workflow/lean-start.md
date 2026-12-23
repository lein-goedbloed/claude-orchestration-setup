# Lean start: load only what you use

Every full session loads its tools, skills, agents and connector texts before it does any work, and re-reads them on
every model call. What you never use costs you on each of those calls.

Measured on 2026-12-22, the same scheduled task in new Claude desktop sessions on Haiku 5.5:

| Step | Tokens at the start |
|---|---|
| Before | 73,016 |
| The app's own skill bundle off | 69,179 |
| Unused tools denied, unused built-in skills hidden from the model | 56,687 |

That is 22% less at the start. In a long session the share is smaller, because the conversation itself grows. Other
setups will differ: measure yours.

Our working sessions on Opus started at 85K to 89K (the last four before the change) and at 66K to 68K (the first four
after it).

## Agents: the larger leak

A subagent without a `tools:` list inherits nearly all tools of the session. Ours started at 59K tokens, against 21K for
our builder with a short list, and most of our agents were of the first kind. In the week of 8 December the part above 21K
cost $83 of the $571 those agents used, at API list prices. Give every agent a `tools:` list, let
`scripts/hooks/agent-allowlist.mjs` refuse the rest, and check a week with
`node scripts/start-cost.mjs <from> <to>`.

## How to trim a full session

1. In a new session, run `node scripts/session-start-check.mjs --unused`. It lists the loaded tools with no use in
   the last 14 days, largest first, and the skills without a recorded use.
2. Show the owner the list and let him choose. Unused is not the same as unwanted: keep a browser tool that checks the
   screens, even if this fortnight did not need it.
3. Put the choice in `~/.claude/settings.json` (every project) or `.claude/settings.local.json` (this one):

```json
{
  "permissions": { "deny": ["Artifact", "mcp__claude-artifacts", "mcp__visualize", "ScheduleWakeup"] },
  "skillOverrides": { "steward": "user-invocable-only", "schedule": "user-invocable-only" },
  "enabledPlugins": { "anthropic-skills@inline": false }
}
```

   - A denied tool, or a whole server as `mcp__<server>`, is no longer loaded. The connector's instruction text still is;
     only disconnecting the connector removes that.
   - `user-invocable-only` hides a skill from the model; you can still type it. It does not work on plugin skills.
   - `anthropic-skills@inline` is the desktop app's own bundle (Word, PDF, browser guides and more), all or nothing.
     We found this switch by testing; the documentation does not name it.
4. Start another new session, measure again, and check that the total really went down. When we denied the artifacts
   connector, the app loaded its own larger artifact tool instead; only denying both helped.
5. Accept the result as the baseline: `node scripts/session-start-check.mjs --accept`.

## Keep it that way

Apps and accounts add skills by themselves. Schedule a fresh Haiku session every two weeks that runs
`node scripts/session-start-check.mjs`. It reports new skills, agents and connectors, and growth above 5,000 tokens. It
only reports; the owner decides.
