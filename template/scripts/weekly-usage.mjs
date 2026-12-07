// weekly-usage.mjs: tokens per week and per model from your Claude Code transcripts. Read-only.
// Usage: node scripts/weekly-usage.mjs [project-filter] [week-start-day 0-6, default 1 = Monday]
// Run it inside your git repo to also get commits per week and re-reads per commit.
import { createReadStream, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { homedir } from 'node:os';
import { createInterface } from 'node:readline';
import { execSync } from 'node:child_process';

const root = join(homedir(), '.claude', 'projects');
const filter = (process.argv[2] ?? '').toLowerCase();
const weekStart = Number(process.argv[3] ?? 1);

function weekOf(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() - weekStart + 7) % 7));
  return d.toISOString().slice(0, 10);
}

const files = []; // [path, projectDir]
function walk(dir, project) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, project);
    else if (name.endsWith('.jsonl')) files.push([p, project]);
  }
}
for (const name of readdirSync(root)) {
  const p = join(root, name);
  if (name.toLowerCase().includes(filter) && statSync(p).isDirectory()) walk(p, p);
}

const weeks = {}; // week -> { calls, output, cacheWrite, cacheRead, byModel: {model: output}, subagentOutput }
const seen = new Set(); // one model call = one message id + request id, across all files (resumed sessions copy lines)
for (const [file, project] of files) {
  const subagent = relative(project, file).split(sep).length > 1; // subagent transcripts live in a session subfolder
  const rl = createInterface({ input: createReadStream(file, { encoding: 'utf8' }), crlfDelay: Infinity });
  for await (const line of rl) {
    if (!line.includes('"usage"')) continue;
    let o;
    try { o = JSON.parse(line); } catch { continue; }
    const m = o.message;
    if (!m?.usage || !m.model || m.model === '<synthetic>') continue;
    const id = `${m.id ?? ''}|${o.requestId ?? ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const wk = weekOf(o.timestamp);
    if (!wk) continue;
    const w = (weeks[wk] ??= { calls: 0, output: 0, cacheWrite: 0, cacheRead: 0, byModel: {}, subagentOutput: 0 });
    const u = m.usage;
    const model = m.model.replace(/^claude-/, '').replace(/-\d{8}$/, '');
    w.calls += 1;
    w.output += u.output_tokens ?? 0;
    w.cacheWrite += u.cache_creation_input_tokens ?? 0;
    w.cacheRead += u.cache_read_input_tokens ?? 0;
    w.byModel[model] = (w.byModel[model] ?? 0) + (u.output_tokens ?? 0);
    if (subagent) w.subagentOutput += u.output_tokens ?? 0;
  }
}

const commits = {};
try {
  for (const d of execSync('git log --no-merges --format=%cI', { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')) {
    const wk = d && weekOf(d);
    if (wk) commits[wk] = (commits[wk] ?? 0) + 1;
  }
} catch { /* not in a git repo: no commit columns */ }

const M = (n) => (n / 1e6).toFixed(1) + 'M';
console.log('| Week | Calls | Written (output) | Cache writes | Cache re-reads | Re-reads per written token | Commits | Re-reads per commit | Subagent share | Written per model |');
console.log('|---|---|---|---|---|---|---|---|---|---|');
for (const wk of Object.keys(weeks).sort()) {
  const w = weeks[wk];
  const c = commits[wk] ?? 0;
  const models = Object.entries(w.byModel).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${Math.round((100 * v) / (w.output || 1))}%`).join(', ');
  console.log(`| ${wk} | ${w.calls} | ${M(w.output)} | ${M(w.cacheWrite)} | ${(w.cacheRead / 1e9).toFixed(2)}B | ` +
    `${Math.round(w.cacheRead / (w.output || 1))} | ${c || '-'} | ${c ? M(w.cacheRead / c) : '-'} | ` +
    `${Math.round((100 * w.subagentOutput) / (w.output || 1))}% | ${models} |`);
}
console.error(`${files.length} transcript files, ${seen.size} model calls`);
if (!files.length) console.error(`No transcripts matched '${filter}' in ${root}. Use part of a folder name listed there; a new project has none yet.`);
