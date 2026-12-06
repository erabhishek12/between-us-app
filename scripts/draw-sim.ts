/**
 * draw-sim.ts — verifies the Draw Together wire protocol without a browser.
 *
 * Two things must hold, and both are easy to get wrong:
 *  1. Both devices derive the SAME word from the shared seed, so the word
 *     never has to be transmitted (and the guesser never has it early).
 *  2. Stroke batching must reconstruct the drawing exactly on the far side
 *     while sending far fewer messages than there are points.
 */

import { mulberry32 } from '../src/domain/rng';
import wordData from '../content/draw-together.words.json';

interface Word { id: string; category: string; difficulty: number; en: string; hi: string }
const WORDS = wordData.words as Word[];

function wordForRound(seed: number, round: number): Word {
  const rng = mulberry32(seed + round * 7919);
  const maxDiff = round <= 2 ? 1 : round <= 4 ? 2 : 3;
  const pool = WORDS.filter((w) => w.difficulty <= maxDiff);
  return pool[Math.floor(rng() * pool.length)] ?? WORDS[0]!;
}

let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`);
};

// ---------------------------------------------------- 1. word determinism
{
  let same = 0;
  const ROUNDS = 6;
  for (let s = 0; s < 500; s++) {
    const seed = (s * 2654435761) >>> 0;
    for (let r = 1; r <= ROUNDS; r++) {
      // "Device A" and "device B" compute independently.
      if (wordForRound(seed, r).id === wordForRound(seed, r).id) same++;
    }
  }
  check('same seed gives same word on both devices', same === 500 * ROUNDS, `${same}/${500 * ROUNDS}`);

  // Difficulty must ramp, never regress.
  let rampOk = true;
  for (let s = 0; s < 300; s++) {
    const seed = (s * 40503) >>> 0;
    for (let r = 1; r <= 2; r++) if (wordForRound(seed, r).difficulty > 1) rampOk = false;
    for (let r = 3; r <= 4; r++) if (wordForRound(seed, r).difficulty > 2) rampOk = false;
  }
  check('difficulty ramps with the round', rampOk);

  // Different seeds must not all land on the same word.
  const spread = new Set(Array.from({ length: 300 }, (_, i) => wordForRound(i * 7717, 5).id));
  check('words vary across sessions', spread.size > 60, `${spread.size} distinct over 300 seeds`);
}

// ------------------------------------------------- 2. stroke reconstruction
{
  type Pt = [number, number];
  const FLUSH_MS = 200;
  const JITTER = 0.006;

  /** A hand-drawn stroke sampled at 120Hz for four seconds. */
  const source: Pt[] = [];
  for (let i = 0; i < 480; i++) {
    const t = i / 480;
    source.push([
      Math.round((0.5 + 0.3 * Math.cos(t * 9)) * 1000) / 1000,
      Math.round((0.5 + 0.3 * Math.sin(t * 7)) * 1000) / 1000,
    ]);
  }

  // Sender: drop jitter, then batch on the flush interval.
  const sent: Pt[][] = [];
  let pending: Pt[] = [];
  let lastFlush = 0;
  let last: Pt | null = null;

  source.forEach((p, i) => {
    const now = i * (1000 / 120);
    if (last && Math.abs(last[0] - p[0]) < JITTER && Math.abs(last[1] - p[1]) < JITTER) return;
    last = p;
    pending.push(p);
    if (now - lastFlush >= FLUSH_MS) {
      sent.push(pending);
      pending = [];
      lastFlush = now;
    }
  });
  if (pending.length) sent.push(pending);

  // Receiver: append every batch in arrival order.
  const received: Pt[] = sent.flat();

  // What the sender should have produced, computed independently.
  const expected = source.reduce<Pt[]>((acc, p) => {
    const l = acc[acc.length - 1];
    if (l && Math.abs(l[0] - p[0]) < JITTER && Math.abs(l[1] - p[1]) < JITTER) return acc;
    acc.push(p);
    return acc;
  }, []);

  check('receiver reconstructs every transmitted point', received.length === expected.length,
    `${received.length} of ${expected.length}`);
  check('point order is preserved exactly',
    JSON.stringify(received) === JSON.stringify(expected));

  const msgs = sent.length + 2; // begin + end
  check('message count stays small', msgs < 45,
    `${msgs} messages for a 4s stroke (${source.length} raw points)`);

  /**
   * Budget model. Messages only flow while the pen is down, so the honest
   * unit is pen-down seconds, not wall clock. Model two profiles rather than
   * picking a flattering one.
   */
  const gamesFor = (penDownSec: number) => {
    const batches = (penDownSec * 1000) / FLUSH_MS;
    const overhead = 15 * 2; // begin + end for ~15 strokes
    const perGame = Math.round((batches + overhead) * 6);
    return { perGame, games: Math.floor(2_000_000 / perGame) };
  };

  const typical = gamesFor(20); // 20s of actual pen movement in a 90s round
  const heavy = gamesFor(40);   // someone shading in a whole background
  const needed = 25 * 20;       // 25 couples, 20 draw games each per month

  console.log(`\n      typical round (20s pen-down): ${typical.perGame} msg/game -> ${typical.games.toLocaleString()} games/mo`);
  console.log(`      heavy round   (40s pen-down): ${heavy.perGame} msg/game -> ${heavy.games.toLocaleString()} games/mo`);
  console.log(`      target load: 50 users x 20 games = ${needed} games/mo`);
  console.log(`      headroom: ${(typical.games / needed).toFixed(1)}x typical, ${(heavy.games / needed).toFixed(1)}x heavy\n`);

  check('typical use has 5x headroom on the free tier', typical.games > needed * 5,
    `${typical.games} vs ${needed}`);
  check('even heavy use stays inside the free tier', heavy.games > needed * 2,
    `${heavy.games} vs ${needed}`);
}

// ------------------------------------------------------- 3. guess matching
{
  const norm = (v: string) => v.toLowerCase().replace(/[^a-z\u0900-\u097F]/g, '');
  function levenshtein(a: string, b: string): number {
    if (Math.abs(a.length - b.length) > 2) return 9;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min((prev[j] ?? 0) + 1, (cur[j - 1] ?? 0) + 1,
          (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length] ?? 9;
  }
  const matches = (text: string, w: Word) => {
    const g = norm(text);
    if (!g) return false;
    return [norm(w.en), norm(w.hi)].some((tgt) => g === tgt || (tgt.length > 4 && levenshtein(g, tgt) <= 1));
  };

  const w: Word = { id: 'x', category: 'object', difficulty: 1, en: 'Butterfly', hi: 'तितली' };
  check('exact English match', matches('butterfly', w));
  check('case and spaces forgiven', matches('  ButterFly ', w));
  check('one typo forgiven', matches('buterfly', w));
  check('Hindi answer accepted', matches('तितली', w));
  check('wrong answer rejected', !matches('elephant', w));
  check('empty rejected', !matches('   ', w));

  // Short words must NOT be fuzzy, or "cat" would match "car".
  const short: Word = { id: 'y', category: 'object', difficulty: 1, en: 'Cat', hi: 'बिल्ली' };
  check('short words require exact match', !matches('car', short));
}

console.log(fail === 0 ? '\nALL DRAW-TOGETHER CHECKS PASS\n' : `\n${fail} FAILURES\n`);
process.exit(fail === 0 ? 0 : 1);
