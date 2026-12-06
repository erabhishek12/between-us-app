/**
 * budget.mjs — enforce the bundle budgets from PERFORMANCE.md.
 *
 * Walks the real module graph starting at the entry in dist/index.html, so
 * dynamically imported chunks (games, Supabase) are correctly excluded from
 * the initial-load figure instead of being guessed at by filename.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const DIST = 'dist';
const kb = (b) => b / 1024;
const gz = (p) => kb(gzipSync(readFileSync(p)).length);

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const entry = html.match(/assets\/index-[\w-]+\.js/)?.[0];
if (!entry) { console.error('no entry found'); process.exit(1); }

// Static imports only: follow `from "./chunk.js"` in the entry.
const seen = new Set();
const walk = (rel) => {
  if (seen.has(rel)) return;
  seen.add(rel);
  const src = readFileSync(join(DIST, rel), 'utf8');
  for (const m of src.matchAll(/from"\.\/([\w.-]+\.js)"/g)) walk('assets/' + m[1]);
  for (const m of src.matchAll(/import"\.\/([\w.-]+\.js)"/g)) walk('assets/' + m[1]);
};
walk(entry);

const cssLinks = [...html.matchAll(/assets\/[\w-]+\.css/g)].map((m) => m[0]);
const initialJs = [...seen].reduce((t, f) => t + gz(join(DIST, f)), 0);
const initialCss = cssLinks.reduce((t, f) => t + gz(join(DIST, f)), 0);

const all = readdirSync(join(DIST, 'assets'));
const chunkGz = (name) => gz(join(DIST, 'assets', name));
const betweenUs = all.filter((f) => f.startsWith('BetweenUs')).reduce((t, f) => t + chunkGz(f), 0);
const gameChunks = all
  .filter((f) => f.endsWith('.js') && /Game-/.test(f) && !f.startsWith('BetweenUs'))
  .map((f) => [f, chunkGz(f)]);
const biggest = gameChunks.sort((a, b) => b[1] - a[1])[0] ?? ['none', 0];

const rows = [
  ['Initial JS (entry + static deps)', initialJs, 180],
  ['Initial CSS', initialCss, 24],
  ['Between Us module', betweenUs, 120],
  [`Largest other game (${biggest[0].split('-')[0]})`, biggest[1], 60],
];

let failed = false;
console.log('\nBUNDLE BUDGETS (gzip)\n' + '-'.repeat(58));
for (const [label, val, limit] of rows) {
  const ok = val <= limit;
  if (!ok) failed = true;
  console.log(`${label.padEnd(38)}${val.toFixed(1).padStart(7)} / ${String(limit).padStart(3)} KB  ${ok ? 'PASS' : 'OVER'}`);
}
console.log('-'.repeat(58));
console.log(`initial chunks: ${seen.size}  ·  total chunks: ${all.filter(f => f.endsWith('.js')).length}`);
/**
 * The env URL string and our own `createClient` call site are expected in the
 * entry. What must NOT be there is the library itself, so look for internals
 * that only exist inside @supabase/supabase-js.
 */
const supabaseEager = [...seen].some((f) => {
  const src = readFileSync(join(DIST, f), 'utf8');
  return /GoTrueClient|PostgrestClient|RealtimeClient|SupabaseAuthClient/.test(src);
});
console.log(`supabase library in initial graph: ${supabaseEager ? 'YES — problem' : 'no, lazy as intended'}`);
console.log(`entry size: ${gz(join(DIST, entry)).toFixed(1)} KB gzip\n`);
process.exit(failed ? 1 : 0);
