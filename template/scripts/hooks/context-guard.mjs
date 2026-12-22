// Context guard: one suggestion when a session's context gets full. It never blocks: work that has started is finished.
// UserPromptSubmit, from CONTEXT_WARN (default 75%) of the window.
// Window size: CLAUDE_CONTEXT_WINDOW (default 400000). Fails open on bad input.
import { openSync, readSync, fstatSync, closeSync } from 'node:fs';

let raw = '';
for await (const chunk of process.stdin) raw += chunk;
let input;
try { input = JSON.parse(raw); } catch { process.exit(0); }

const windowSize = Number(process.env.CLAUDE_CONTEXT_WINDOW || 400000);
const warnAt = Number(process.env.CONTEXT_WARN || 75);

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
if (input.hook_event_name === 'UserPromptSubmit' && pct >= warnAt) {
  console.log(`Context note: this session is at ${pct}% of its context window (${Math.round(context / 1000)}K tokens). ` +
    'A suggestion, not a stop: finish the task this session is working on, delegation included. ' +
    'For a new, unrelated task, suggest a new session and offer a hand-off note.');
}
