// What does a new desktop session load before it does any work? Compares it with the accepted baseline.
// Run inside a fresh session, so every check measures the same kind of session on the same model.
//   node session-start-check.mjs            compare this session with the baseline
//   node session-start-check.mjs --accept   make this session the new baseline (only after the owner's yes)
//   node session-start-check.mjs --unused   list what this session loads and nobody used in the last 14 days
//   node session-start-check.mjs <file>     use a given transcript instead of this session
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const LIMIT = 5000; // tokens above the baseline before it is worth a report
const home = os.homedir();
const baseFile = process.env.SESSION_START_BASELINE || path.join(home, '.claude', 'session-start-baseline.json');
const accept = process.argv.includes('--accept');
const given = process.argv.slice(2).find((a) => !a.startsWith('--'));

function ownTranscript() {
  const id = process.env.CLAUDE_CODE_SESSION_ID;
  const root = path.join(home, '.claude', 'projects');
  if (!id) return null;
  for (const dir of fs.readdirSync(root)) {
    const file = path.join(root, dir, `${id}.jsonl`);
    if (fs.existsSync(file)) return file;
  }
  return null;
}

const file = given || ownTranscript();
if (!file) {
  console.log('CANNOT MEASURE: the transcript of this session was not found.');
  process.exit(1);
}

const server = (name) => (name.startsWith('mcp__') ? name.split('__')[1] : null);
const now = { date: '', model: '', tokens: 0, skills: new Set(), agents: new Set(), connectors: new Set() };
const loaded = new Map(); // tool name -> characters in the first request
for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
  if (!line) continue;
  let o;
  try { o = JSON.parse(line); } catch { continue; }
  const a = o.attachment;
  if (a?.type === 'skill_listing') for (const n of a.names ?? []) now.skills.add(n);
  if (a?.type === 'agent_listing_delta') for (const n of a.addedTypes ?? []) now.agents.add(n);
  if (a?.type === 'deferred_tools_delta') for (const n of a.addedNames ?? []) if (server(n)) now.connectors.add(server(n));
  if (o.type === 'api-request-shape') {
    for (const t of o.shape?.tools ?? []) {
      if (!t.name) continue;
      if (server(t.name)) now.connectors.add(server(t.name));
      if (!now.tokens) loaded.set(t.name, JSON.stringify(t).length);
    }
  }
  const u = o.message?.usage;
  if (!now.tokens && u) {
    now.tokens = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
    now.model = o.message.model;
    now.date = (o.timestamp ?? '').slice(0, 10);
  }
}
if (!now.tokens || !now.skills.size) {
  console.log('CANNOT MEASURE: no starting size or no skills list in the transcript; its format may have changed.');
  process.exit(1);
}
for (const k of ['skills', 'agents', 'connectors']) now[k] = [...now[k]].sort();

if (process.argv.includes('--unused')) {
  const root = path.join(home, '.claude', 'projects');
  const since = Date.now() - 14 * 864e5;
  const uses = new Map();
  const count = (line) => {
    if (!line.includes('"tool_use"')) return;
    let o;
    try { o = JSON.parse(line); } catch { return; }
    if (o.type !== 'assistant' || !(Date.parse(o.timestamp) >= since) || !Array.isArray(o.message?.content)) return;
    for (const b of o.message.content) if (b.type === 'tool_use') uses.set(b.name, (uses.get(b.name) ?? 0) + 1);
  };
  const buf = Buffer.allocUnsafe(8 << 20);
  for (const e of fs.readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !e.name.endsWith('.jsonl')) continue;
    const f = path.join(e.parentPath, e.name);
    if (fs.statSync(f).mtimeMs < since) continue;
    const fd = fs.openSync(f, 'r');
    let rest = '';
    // latin1 keeps every byte, so a chunk may end anywhere; tool names are plain ASCII.
    for (let n = fs.readSync(fd, buf); n; n = fs.readSync(fd, buf)) {
      const lines = (rest + buf.toString('latin1', 0, n)).split('\n');
      rest = lines.pop();
      lines.forEach(count);
    }
    count(rest);
    fs.closeSync(fd);
  }
  const idle = [...loaded].filter(([n]) => !uses.get(n)).sort((a, b) => b[1] - a[1]);
  console.log(`Starts at ${now.tokens} tokens. Loaded tools: ${loaded.size}; not used in the last 14 days: ${idle.length}. Sizes in characters, about 3 per token.`);
  for (const [n, c] of idle) console.log(`${c}\t${n}`);
  let skillUse = {};
  try { skillUse = JSON.parse(fs.readFileSync(path.join(home, '.claude.json'), 'utf8')).skillUsage ?? {}; } catch { /* no usage kept */ }
  console.log(`Skills without a recorded use: ${now.skills.filter((n) => !skillUse[n]).join(', ') || 'none'}`);
  process.exit(0);
}

if (accept) {
  fs.writeFileSync(baseFile, JSON.stringify(now, null, 2) + '\n');
  console.log(`BASELINE SET: ${now.tokens} tokens, ${now.skills.length} skills, ${now.agents.length} agents, ${now.connectors.length} connectors (${now.model}).`);
  process.exit(0);
}
if (!fs.existsSync(baseFile)) {
  console.log(`NO BASELINE: this session starts at ${now.tokens} tokens on ${now.model}.\nskills: ${now.skills.join(', ')}\nagents: ${now.agents.join(', ')}\nconnectors: ${now.connectors.join(', ')}`);
  process.exit(1);
}

const base = JSON.parse(fs.readFileSync(baseFile, 'utf8'));
let used = {};
try { used = JSON.parse(fs.readFileSync(path.join(home, '.claude.json'), 'utf8')).skillUsage ?? {}; } catch { /* usage is extra */ }
const found = [];
if (now.model !== base.model) console.log(`NOTE: measured on ${now.model}, baseline on ${base.model}; the token difference is not a fair comparison.`);
for (const k of ['skills', 'agents', 'connectors']) {
  for (const n of now[k]) {
    if (base[k].includes(n)) continue;
    found.push(`new ${k.slice(0, -1)}: ${n}${k === 'skills' ? ` (recorded uses: ${used[n]?.usageCount ?? 0})` : ''}`);
  }
}
const diff = now.tokens - base.tokens;
if (diff > LIMIT) found.push(`start grew by ${diff} tokens`);
console.log(`${found.length ? 'CHANGED' : 'OK'}: starts at ${now.tokens} tokens, baseline ${base.tokens} (${base.date}).`);
for (const f of found) console.log(`- ${f}`);
