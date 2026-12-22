// PreToolUse hook for the Agent tool: directed work goes only to named agents with their own tools list.
// A general-purpose agent gets every tool definition (all MCP servers, plugin skills) and starts at about 60K tokens
// of context; a named agent with a tools list starts at about 20K. Fails open on bad input; blocks with exit 2.
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let input;
try { input = JSON.parse(raw); } catch { process.exit(0); }

const names = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3)) : []);
const named = [...names(join(input.cwd ?? process.cwd(), '.claude', 'agents')), ...names(join(homedir(), '.claude', 'agents'))];
if (!named.length) process.exit(0); // no named agents set up: nothing to enforce

// Built-in agents that are already lean, plus any extra from AGENT_ALLOW_EXTRA (comma-separated).
const allowed = new Set([...named, 'web-fetch', 'claude-code-guide', ...(process.env.AGENT_ALLOW_EXTRA ?? '').split(',').filter(Boolean)]);
const type = input.tool_input?.subagent_type || 'general-purpose';
if (allowed.has(type) || type.includes(':')) process.exit(0); // plugin agents (name:agent) bring their own tools list

process.stderr.write(`Blocked: "${type}" gets every tool and starts at about 60K tokens of context. ` +
  `Use a named agent (${[...allowed].join(', ')}) and pass model or effort to it if you need another level.`);
process.exit(2);
