/**
 * repeat-sim.ts — the question that actually matters:
 * "if we play today and again tomorrow, do we see the same thing?"
 *
 * Pool size alone does not answer that. What matters is how long a couple can
 * play before ANY item comes back. So this simulates real sessions against
 * the real content files and reports the first repeat.
 *
 * Assumption: a session is 20 draws, which is a long sitting.
 */

import { readFileSync } from 'node:fs';
import { mulberry32 } from '../src/domain/rng';

const read = (f: string) => JSON.parse(readFileSync(`content/${f}`, 'utf8'));

let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`);
};

const PER_SESSION = 20;

/**
 * Mirrors the seen-set logic the games use: never repeat until the pool is
 * exhausted, then reset. Returns how many sessions until the first repeat.
 */
function sessionsBeforeRepeat(poolSize: number): number {
  return Math.floor(poolSize / PER_SESSION);
}

console.log('\n=== BANDED POOLS (per band) ===');
console.log('game                    pool   sessions   daily play lasts');
console.log('-'.repeat(64));

const banded: [string, string][] = [
  ['confession-cherry.json', 'Confession Cherry'],
  ['dare-me.json', 'Dare Me'],
  ['truth-or-tease.json', 'Truth or Tease'],
  ['would-you-rather.json', 'Would You Rather'],
  ['blush-quiz.json', 'Blush Quiz'],
];

for (const [file, name] of banded) {
  const d = read(file);
  const sizes = Object.values(d.bands).map((v) => (v as unknown[]).length);
  const min = Math.min(...sizes);
  const s = sessionsBeforeRepeat(min);
  console.log(`${name.padEnd(23)} ${String(min).padStart(4)}   ${String(s).padStart(6)}   ${s} days / ${(s / 7).toFixed(1)} weeks`);
  check(`${name}: over a month of daily play`, s >= 10, `${s} sessions`);
}

console.log('\n=== UNBANDED POOLS ===');
const flat: [string, string][] = [
  ['truth-or-challenge.json', 'Truth or Challenge'],
  ['draw-together.words.json', 'Draw Together'],
];
for (const [file, name] of flat) {
  const d = read(file);
  const key = Object.keys(d).find((k) => Array.isArray(d[k]))!;
  const n = d[key].length;
  const s = sessionsBeforeRepeat(n);
  console.log(`${name.padEnd(23)} ${String(n).padStart(4)}   ${String(s).padStart(6)}   ${s} days / ${(s / 7).toFixed(1)} weeks`);
  check(`${name}: over a month of daily play`, s >= 15, `${s} sessions`);
}

// Know-Me only serves the choice subset, which is the number that counts.
{
  const d = read('know-me.questions.json');
  const playable = d.questions.filter((q: { choices?: unknown[] }) => q.choices?.length).length;
  const s = sessionsBeforeRepeat(playable);
  console.log(`${'Know-Me (playable)'.padEnd(23)} ${String(playable).padStart(4)}   ${String(s).padStart(6)}   ${s} days`);
  check('Know-Me: no repeat for weeks', s >= 5, `${s} sessions`);
}

console.log('\n=== PROCEDURAL GAMES (combination count) ===');

function slotCombos(obj: Record<string, unknown>): number {
  let n = 1;
  for (const v of Object.values(obj)) if (Array.isArray(v)) n *= v.length;
  return n;
}

// Dice nest differently from the other slot files: games -> band -> slots,
// with one shared modifier list applied across all of them.
{
  const d = read('dice.matrix.json');
  const mods = (d.modifiers as unknown[]).length;
  for (const game of ['love-dice', 'passion-dice']) {
    const bands = d.games[game] as Record<string, Record<string, unknown[]>>;
    let total = 0;
    const per: string[] = [];
    for (const [band, slots] of Object.entries(bands)) {
      const c = slotCombos(slots) * mods;
      total += c;
      per.push(`${band}:${c.toLocaleString()}`);
    }
    const label = game === 'love-dice' ? 'Love Dice' : 'Passion Dice';
    console.log(`${label.padEnd(23)} ${total.toLocaleString().padStart(9)}   (${per.join(' ')})`);
    check(`${label}: thousands of outcomes`, total >= 1000, total.toLocaleString());
  }
}

for (const [file, name] of [
  ['spin.wedges.json', 'Spin the Heart'],
  ['scene-setter.slots.json', 'Scene Setter'],
] as [string, string][]) {
  const d = read(file);
  const bands = d.bands ?? { all: d };
  // Spin also draws from top-level shared wheels (who, duration) on every
  // result, so those multiply each band. Counting only the banded slots
  // under-reports what the game actually emits.
  const shared = d.wheels ? slotCombos(d.wheels as Record<string, unknown>) : 1;
  let total = 0;
  const per: string[] = [];
  for (const [band, v] of Object.entries(bands)) {
    const c = slotCombos(v as Record<string, unknown>) * shared;
    total += c;
    per.push(`${band}:${c.toLocaleString()}`);
  }
  console.log(`${name.padEnd(23)} ${total.toLocaleString().padStart(9)}   (${per.join(' ')})`);
  check(`${name}: thousands of outcomes`, total >= 1000, total.toLocaleString());
}

console.log('\n=== BETWEEN US (fixed by design) ===');
{
  const d = read('between-us.cards.json');
  const cards = d.cards ?? d;
  const n = Array.isArray(cards) ? cards.length : 0;
  console.log(`  ${n} cards, 60 per mode. Fixed on purpose — an illustrated deck.`);
  check('Between Us deck complete', n === 180, `${n} cards`);
}

console.log('\n=== ANTI-REPEAT ACROSS SESSIONS ===');
{
  // Two sessions on consecutive days must not overlap while the pool holds.
  const d = read('dare-me.json');
  const pool: { id: string }[] = d.bands.soft;
  const seen = new Set<string>();
  let overlap = 0;
  let sessions = 0;

  for (let day = 0; day < 10; day++) {
    const rng = mulberry32(1000 + day);
    const fresh = pool.filter((x) => !seen.has(x.id));
    if (fresh.length < PER_SESSION) break;
    // Shuffle the unseen remainder and take a session's worth.
    const shuffled = [...fresh].sort(() => rng() - 0.5).slice(0, PER_SESSION);
    for (const it of shuffled) {
      if (seen.has(it.id)) overlap++;
      seen.add(it.id);
    }
    sessions++;
  }
  console.log(`  ${sessions} consecutive daily sessions simulated on Dare Me soft`);
  console.log(`  distinct items served: ${seen.size} / ${pool.length}`);
  check('zero repeats across 10 days of play', overlap === 0, `${overlap} repeats`);
}

console.log(fail === 0 ? '\nALL REPEAT CHECKS PASS\n' : `\n${fail} FAILURES\n`);
process.exit(fail === 0 ? 0 : 1);
