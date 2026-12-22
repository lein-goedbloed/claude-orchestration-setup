// Context guard: hand off at half the context window, the way the machine guard stops at low memory.
// UserPromptSubmit: a warning from CONTEXT_WARN (default 40%), a hand-off instruction from CONTEXT_HANDOFF (50%).
// PreToolUse on the Agent tool: past CONTEXT_HANDOFF, no new delegation until the session hands off (exit 2).
// Window size: CLAUDE_CONTEXT_WINDOW (default 400000). Fails open on bad input.
import { openSync, readSync, fstatSync, closeSync } from 'node:fs';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let input;
try { input = JSON.parse(raw); } catch { process.exit(0); }

const windowSize = Number(process.env.CLAUDE_CONTEXT_WINDOW || 400000);
const warnAt = Number(process.env.CONTEXT_WARN || 40);
const handoffAt = Number(process.env.CONTEXT_HANDOFF || 50);

let context = 0;
try {
  // Read only the tail: a long session's transcript runs to hundreds of MB.
  const fd = openSync(input.transcript_path, 'r');
  const size = fstatSync(fd).size;
  const len = Math.min(size, 4 << 20);
  const buf = Buffer.alloc(len);
  readSync(fd, buf, 0, len, size - len);
  closeSync(fd);
  const lines = buf.toString('utf8').trimEnd().split('\n');
  for (let k = lines.length - 1; k >= 0; k--) {
    const line = lines[k];
    if (!line.includes('"usage"') && !line.includes('"compact_boundary"')) continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    // Just compacted: every older number describes the context that is gone.
    if (o.type === 'system' && o.subtype === 'compact_boundary') process.exit(0);
    const u = o.message?.usage;
    if (!u) continue;
    context = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
    break;
  }
} catch { process.exit(0); }

const pct = Math.round((100 * context) / windowSize);
const handoff = `write the hand-off note (state, decisions, open items, next step) to docs/workflow/handover-<date>.md, ` +
  `then tell the user to continue in a new session. Only finish the step already in progress.`;

if (input.hook_event_name === 'PreToolUse') {
  if (pct < handoffAt) process.exit(0);
  process.stderr.write(`Context guard: this session is at ${pct}% of its window, past the ${handoffAt}% hand-off line. ` +
    `No new delegation: ${handoff}`);
  process.exit(2);
}
if (pct >= handoffAt) console.log(`CONTEXT GUARD: this session is at ${pct}% of its context window (${Math.round(context / 1000)}K tokens), past the ${handoffAt}% hand-off line. Before any new work, ${handoff}`);
else if (pct >= warnAt) console.log(`Context guard: this session is at ${pct}% of its context window. Plan the hand-off before ${handoffAt}%.`);
process.exit(0);
