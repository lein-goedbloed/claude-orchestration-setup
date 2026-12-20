// weekly-usage.mjs: tokens per week and per model from your Claude Code transcripts. Read-only.
// Usage: node scripts/weekly-usage.mjs [project-filter] [week-start-day 0-6, default 1 = Monday]  (env: REF=main, CLOUD_COMMITTER)
// Run it inside your git repo to also get commits per week and re-reads per commit.
// Per task: add `--session <id>[,<id>...]` (the session ids from your closeouts) for each session's tokens, its
// subagents included.
import { createReadStream, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { homedir } from 'node:os';
import { createInterface } from 'node:readline';
import { execSync } from 'node:child_process';

const root = join(homedir(), '.claude', 'projects');
const args = process.argv.slice(2);
const si = args.indexOf('--session');
const wanted = si >= 0 ? new Set((args[si + 1] ?? '').split(',').filter(Boolean)) : null;
if (si >= 0) args.splice(si, 2);
const filter = (args[0] ?? '').toLowerCase();
const weekStartArg = Number(args[1] ?? 1);
const weekStart = Number.isInteger(weekStartArg) && weekStartArg >= 0 && weekStartArg <= 6 ? weekStartArg : 1;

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
const sessions = {}; // session id -> { calls, output, cacheWrite, cacheRead, byModel }
const seen = new Set(); // one model call = one message id + request id, across all files (resumed sessions copy lines)
for (const [file, project] of files) {
  const parts = relative(project, file).split(sep);
  const subagent = parts.length > 1; // subagent transcripts live in a session subfolder
  const session = parts[0].replace(/\.jsonl$/, '');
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
    if (wanted?.has(session)) {
      const t = (sessions[session] ??= { calls: 0, output: 0, cacheWrite: 0, cacheRead: 0, byModel: {} });
      t.calls += 1;
      t.output += u.output_tokens ?? 0;
      t.cacheWrite += u.cache_creation_input_tokens ?? 0;
      t.cacheRead += u.cache_read_input_tokens ?? 0;
      t.byModel[model] = (t.byModel[model] ?? 0) + (u.output_tokens ?? 0);
    }
  }
}

// Commits: non-merge commits reachable from REF (default HEAD), by commit date. Cloud sessions (Claude Code on the web)
// commit as CLOUD_COMMITTER and leave no transcript on this machine, so their tokens are not counted here: re-reads per
// commit divides by local commits only.
const ref = process.env.REF || 'HEAD';
const cloudCommitter = (process.env.CLOUD_COMMITTER || 'noreply@anthropic.com').toLowerCase();
const commits = {}; const cloudCommits = {};
try {
  for (const line of execSync(`git log ${ref} --no-merges --format=%cI%x09%ce`, { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n')) {
    const [d, email = ''] = line.split('\t');
    const wk = d && weekOf(d);
    if (!wk) continue;
    if (email.toLowerCase() === cloudCommitter) cloudCommits[wk] = (cloudCommits[wk] ?? 0) + 1;
    else commits[wk] = (commits[wk] ?? 0) + 1;
  }
} catch { /* not in a git repo: no commit columns */ }

const M = (n) => (n / 1e6).toFixed(1) + 'M';
console.log('| Week | Calls | Written (output) | Cache writes | Cache re-reads | Re-reads per written token | Local commits | Cloud commits | Re-reads per local commit | Subagent share | Written per model |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const wk of Object.keys(weeks).sort()) {
  const w = weeks[wk];
  const c = commits[wk] ?? 0;
  const models = Object.entries(w.byModel).sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k} ${Math.round((100 * v) / (w.output || 1))}%`).join(', ');
  console.log(`| ${wk} | ${w.calls} | ${M(w.output)} | ${M(w.cacheWrite)} | ${(w.cacheRead / 1e9).toFixed(2)}B | ` +
    `${Math.round(w.cacheRead / (w.output || 1))} | ${c || '-'} | ${cloudCommits[wk] || '-'} | ${c ? M(w.cacheRead / c) : '-'} | ` +
    `${Math.round((100 * w.subagentOutput) / (w.output || 1))}% | ${models} |`);
}
if (wanted) {
  console.log('\n| Session | Calls | Written (output) | Cache writes | Cache re-reads | Written per model |');
  console.log('|---|---|---|---|---|---|');
  for (const id of wanted) {
    const t = sessions[id];
    if (!t) { console.log(`| ${id} | not found | | | | |`); continue; }
    const models = Object.entries(t.byModel).sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k} ${Math.round((100 * v) / (t.output || 1))}%`).join(', ');
    console.log(`| ${id} | ${t.calls} | ${M(t.output)} | ${M(t.cacheWrite)} | ${M(t.cacheRead)} | ${models} |`);
  }
}
console.error(`${files.length} transcript files, ${seen.size} model calls`);
if (Object.keys(cloudCommits).length) console.error(`Cloud commits (committer ${cloudCommitter}) have no transcript here: their tokens are not in this table, and they are left out of re-reads per local commit.`);
if (!files.length) console.error(`No transcripts matched '${filter}' in ${root}. Use part of a folder name listed there; a new project has none yet.`);
