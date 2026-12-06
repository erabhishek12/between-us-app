/**
 * progress-sim.ts — verify streak maths and surprise weighting headlessly.
 *
 * Streaks are easy to get subtly wrong (off-by-one at midnight, a lapse
 * wiping history), and a "random" picker that keeps returning the same game
 * is worse than no picker at all. Both are checked here.
 */

const DAY = 86_400_000;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`);
};

function dayIndex(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return Math.floor(d.getTime() / DAY);
}

/** Mirror of computeStats' streak logic. */
function streakOf(daysAgo: number[]): { streak: number; longest: number } {
  const today = dayIndex(Date.now());
  const days = new Set(daysAgo.map((n) => today - n));

  let streak = 0;
  let cursor = days.has(today) ? today : today - 1;
  if (days.has(cursor)) {
    while (days.has(cursor)) { streak++; cursor--; }
  }

  const sorted = [...days].sort((a, b) => a - b);
  let longest = 0, run = 0, prev: number | null = null;
  for (const d of sorted) {
    run = prev !== null && d === prev + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = d;
  }
  return { streak, longest: Math.max(longest, streak) };
}

console.log('\n--- streaks ---');
check('played today only', streakOf([0]).streak === 1);
check('three days including today', streakOf([0, 1, 2]).streak === 3);
check('yesterday but not today still counts',
  streakOf([1, 2, 3]).streak === 3, '(morning grace)');
check('gap breaks the current streak', streakOf([0, 1, 3, 4]).streak === 2);
check('nothing played', streakOf([]).streak === 0);
check('only long ago', streakOf([10, 11, 12]).streak === 0);

// The product rule: a lapse must never erase the best run.
const lapsed = streakOf([0, 5, 6, 7, 8, 9]);
check('longest survives a lapse', lapsed.longest === 5,
  `current=${lapsed.streak} longest=${lapsed.longest}`);
check('longest >= current always',
  [[0], [0,1,2], [1,2], [0,4,5,6]].every((d) => {
    const r = streakOf(d); return r.longest >= r.streak;
  }));

console.log('\n--- surprise weighting ---');
// Same weighting as surprisePick, over a fake library.
const games = ['a','b','c','d','e','f','g','h'];
const counts = new Map([['a', 40], ['b', 30], ['c', 5]]);  // d..h never played
const lastAt = new Map([['a', Date.now()], ['b', Date.now() - 2*DAY], ['c', Date.now() - 20*DAY]]);

function pick(): string {
  const now = Date.now();
  const weighted = games.map((g) => {
    const played = counts.get(g) ?? 0;
    let w = played === 0 ? 8 : 1;
    const last = lastAt.get(g);
    w += last ? Math.min(4, (now - last) / DAY / 3) : 4;
    return { g, w };
  });
  const total = weighted.reduce((t, x) => t + x.w, 0);
  let r = Math.random() * total;
  for (const x of weighted) { r -= x.w; if (r <= 0) return x.g; }
  return games[0]!;
}

const N = 20000;
const tally = new Map<string, number>();
for (let i = 0; i < N; i++) {
  const g = pick();
  tally.set(g, (tally.get(g) ?? 0) + 1);
}
const pct = (g: string) => ((tally.get(g) ?? 0) / N) * 100;

const neverPlayed = ['d','e','f','g','h'].reduce((t, g) => t + pct(g), 0);
console.log(`  never-played share: ${neverPlayed.toFixed(1)}%`);
console.log(`  a (played today, 40x): ${pct('a').toFixed(1)}%`);
console.log(`  c (played 20 days ago): ${pct('c').toFixed(1)}%`);

check('unplayed games dominate', neverPlayed > 70, `${neverPlayed.toFixed(1)}%`);
check('the most-played game is rarest', pct('a') < pct('b') && pct('a') < pct('c'));
check('stale beats fresh', pct('c') > pct('b'));
check('every game is reachable', games.every((g) => (tally.get(g) ?? 0) > 0));

console.log(fail === 0 ? '\nALL PROGRESS CHECKS PASS\n' : `\n${fail} FAILURES\n`);
process.exit(fail === 0 ? 0 : 1);
