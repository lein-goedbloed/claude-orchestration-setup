// What did starting with too much context cost you? Reads your own Claude Code transcripts; prints no message text.
//   node start-cost.mjs 2026-12-08 2026-12-15 [part-of-project-folder-name]
// Per kind of agent and model: runs, context at the start and the end, calls, cost, and the cost of the extra start.
// Extra start = everything above LEAN (default 21000 tokens, where our builder with a `tools:` list starts), paid again
// on every call: at the cache-read price when it was cached, otherwise at that call's own price. Full sessions are
// compared with LEAN_SESSION (default 68000, where our full sessions start now). Dates are UTC, the end date not included.
// Costs are API list prices, checked 2026-12-23 at platform.claude.com/docs/en/about-claude/pricing. On a
// subscription you do not pay this amount; it shows how much of your usage went there.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const [fromArg, toArg, only = ''] = process.argv.slice(2);
const from = Date.parse(fromArg);
const to = Date.parse(toArg);
if (!(from < to)) {
  console.error('Usage: node start-cost.mjs <from yyyy-mm-dd> <to yyyy-mm-dd> [part-of-project-folder-name]');
  process.exit(1);
}
const LEAN = Number(process.env.LEAN || 21000);
const LEAN_SESSION = Number(process.env.LEAN_SESSION || 68000);
if (!Number.isFinite(LEAN) || !Number.isFinite(LEAN_SESSION)) {
  console.error('LEAN and LEAN_SESSION must be a number of tokens, for example LEAN=21000');
  process.exit(1);
}
// USD per million tokens: input, output, cache read, 5-minute cache write, 1-hour cache write.
const PRICES = {
  fable: [8, 40, 0.2, 10, 16],
  opus: [4, 20, 0.2, 5, 8],
  sonnet: [2, 10, 0.1, 2.5, 4],
  haiku: [0.1, 0.5, 0.01, 0.125, 0.2], // five times as much for prompts over 100,000 tokens
};
const PRICED = /(fable-5-2|opus-5-[56]|sonnet-5-[56]|haiku-5-5)/; // the versions these prices are for
const unpriced = new Set();
const root = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects');

if (!fs.existsSync(root)) {
  console.error(`No transcripts found: ${root} does not exist`);
  process.exit(1);
}

function readCalls(file) {
  const calls = new Map(); // one entry per model call: a call is written on several lines, the last one is complete
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(1 << 24); // in blocks: a transcript can be larger than the longest possible string
  let rest = '';
  const take = (line) => {
    if (!line.includes('"usage"')) return;
    let o;
    try { o = JSON.parse(line); } catch { return; }
    const m = o.message;
    const family = Object.keys(PRICES).find((k) => m?.model?.includes(k));
    if (o.type !== 'assistant' || !m?.usage || !family) return;
    calls.set(m.id, { family, model: m.model, usage: m.usage, time: Date.parse(o.timestamp) });
  };
  for (let n; (n = fs.readSync(fd, buf, 0, buf.length)) > 0;) {
    const lines = (rest + buf.toString('latin1', 0, n)).split('\n');
    rest = lines.pop();
    lines.forEach(take);
  }
  take(rest);
  fs.closeSync(fd);
  return calls;
}

const files = fs.readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile() && e.name.endsWith('.jsonl'))
  .map((e) => path.join(e.parentPath ?? e.path, e.name))
  .filter((f) => path.relative(root, f).split(path.sep)[0].includes(only) && fs.statSync(f).mtimeMs >= from)
  .sort((a, b) => fs.statSync(a).birthtimeMs - fs.statSync(b).birthtimeMs);

const seen = new Set(); // a resumed or forked session copies earlier calls into its own file: count each call once
const rows = {};
for (const file of files) {
  const agent = file.split(path.sep).includes('subagents');
  let kind = 'full session';
  if (agent) {
    kind = 'agent, kind unknown';
    try { kind = JSON.parse(fs.readFileSync(file.replace(/\.jsonl$/, '.meta.json'), 'utf8')).agentType || kind; } catch { /* no meta file */ }
  }
  const all = readCalls(file);
  if (!all.size) continue;
  const [firstId, first] = [...all][0]; // in a resumed session this is the original start, copied from the old file
  const resumed = seen.has(firstId);
  const own = [...all].filter(([id]) => !seen.has(id) && seen.add(id)).map(([, c]) => c);
  if (!own.length) continue;
  const size = ({ usage: u }) => (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
  const start = size(first);
  // A fork takes over the whole conversation on purpose, so its large start is not counted as extra.
  const extra = kind === 'fork' ? 0 : Math.max(0, start - (agent ? LEAN : LEAN_SESSION));
  const inside = own.filter((c) => c.time >= from && c.time < to);
  if (!inside.length) continue;
  const used = {}; // a session can switch models: name the one it used most
  for (const c of inside) used[c.family] = (used[c.family] ?? 0) + 1;
  const family = Object.keys(used).sort((a, b) => used[b] - used[a])[0];
  const row = (rows[`${kind} | ${family}`] ??= { starts: [], ends: [], heavy: 0, calls: 0, cost: 0, extraTokens: 0, extraCost: 0 });
  if (!resumed && first.time >= from && first.time < to) {
    row.starts.push(start);
    row.ends.push(size(own.at(-1)));
    if (extra > 0) row.heavy += 1;
  }
  for (const c of inside) {
    const u = c.usage;
    if (!PRICED.test(c.model)) unpriced.add(c.model);
    const factor = c.family === 'haiku' && size(c) > 100000 ? 5 : 1;
    const [input, output, read, write5m, write1h] = PRICES[c.family].map((p) => (p * factor) / 1e6);
    const hour = u.cache_creation?.ephemeral_1h_input_tokens ?? 0;
    const five = (u.cache_creation_input_tokens ?? 0) - hour;
    const cached = u.cache_read_input_tokens ?? 0;
    const fresh = (u.input_tokens ?? 0) * input + five * write5m + hour * write1h;
    row.calls += 1;
    row.cost += fresh + cached * read + (u.output_tokens ?? 0) * output;
    // Tools and system text come first in the prompt, so the cached part covers the extra start first.
    const cold = Math.max(0, extra - cached);
    row.extraTokens += extra;
    row.extraCost += (extra - cold) * read + (cold ? (cold * fresh) / (size(c) - cached) : 0);
  }
}

if (!Object.keys(rows).length) {
  console.log('No model calls found in this period. Check the dates and the project filter.');
  process.exit(0);
}
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const k = (n) => `${Math.round(n / 1000)}K`;
const total = { cost: 0, extraCost: 0, extraTokens: 0 };
console.log(`${fromArg} to ${toArg} (UTC), API list prices`);
console.log('kind | model | started | median start | median end | started above lean | calls | cost | extra tokens read | cost of the extra start');
for (const [name, r] of Object.entries(rows).sort((a, b) => b[1].cost - a[1].cost)) {
  console.log([name, r.starts.length, k(median(r.starts)), k(median(r.ends)), r.heavy, r.calls, `$${r.cost.toFixed(2)}`, `${(r.extraTokens / 1e6).toFixed(1)}M`, `$${r.extraCost.toFixed(2)}`].join(' | '));
  for (const key of Object.keys(total)) total[key] += r[key];
}
const share = total.cost ? Math.round((100 * total.extraCost) / total.cost) : 0;
console.log(`Total $${total.cost.toFixed(2)}; extra start: ${(total.extraTokens / 1e6).toFixed(1)}M tokens, $${total.extraCost.toFixed(2)} (${share}%)`);
if (unpriced.size) console.log(`Note: priced as the newest version of their family, so their cost is off: ${[...unpriced].join(', ')}`);
