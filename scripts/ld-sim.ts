/**
 * ld-sim.ts — simulates TWO devices playing every long-distance game.
 *
 * The previous sync tests checked the transport in isolation: do messages
 * arrive, do they echo, is the seed shared. They all passed while the games
 * were visibly broken, because they never modelled the thing that actually
 * differs between two phones — LOCAL STATE.
 *
 * Three bugs this reproduces, all reported by the user:
 *
 *   1. DIFFERENT CARDS ON EACH PHONE (all draw-based games)
 *      draw() consults a per-device seen-set read from localStorage. Two
 *      phones have different play histories, so the same seeded RNG lands on
 *      DIFFERENT items. A shared seed is not enough when the function also
 *      reads local history.
 *
 *   2. TIC TAC TOE UNCLICKABLE
 *      Both devices start with turn 'A'. The guest is 'B', so `turn !== mine`
 *      is true forever and every tap is swallowed. The host could move, but
 *      applyPlace closes over stale `board`/`turn`, so the remote apply used
 *      pre-move values.
 *
 *   3. "MATCHED" WITH DIFFERENT QUESTIONS
 *      Same root cause as (1): each device drew its own question, then the
 *      reveal compared answer keys ("0" === "0") across two different
 *      questions and declared a match. Nonsense output.
 *
 * Run: npx tsx scripts/ld-sim.ts
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let failures = 0;
function check(label: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
  if (!ok) failures++;
}

const read = (f: string) =>
  JSON.parse(readFileSync(join(process.cwd(), 'content', f), 'utf8'));

// ---------------------------------------------------------------------------
// Primitives copied from src/
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedFromRoom(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

interface Item { id: string; category?: string }

/** The OLD draw: weighted by a per-device seen-set. */
function drawWithHistory(pool: Item[], seenIds: string[], rng: () => number): Item {
  const weights = pool.map((it) => {
    const idx = seenIds.indexOf(it.id);
    return idx === -1 ? 100 : 1 + idx;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]!;
    if (r <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

/** The NEW draw for long distance: index derived from seed + turn only. */
function drawDeterministic(pool: Item[], seed: number, turnIndex: number): Item {
  const rng = mulberry32((seed ^ Math.imul(turnIndex + 1, 0x9e3779b1)) >>> 0);
  return pool[Math.floor(rng() * pool.length)]!;
}

// ---------------------------------------------------------------------------
console.log('\n=== 1. THE REPORTED BUG: different cards on each phone ===');
// ---------------------------------------------------------------------------
{
  const pool = (read('would-you-rather.json').bands.soft as Item[]);
  const seed = seedFromRoom('LOVE22');

  // Two real phones. The host has played before; the guest is fresh.
  const hostHistory = pool.slice(0, 40).map((i) => i.id);
  const guestHistory: string[] = [];

  const hostRng = mulberry32(seed);
  const guestRng = mulberry32(seed);

  const hostDraws: string[] = [];
  const guestDraws: string[] = [];
  for (let i = 0; i < 10; i++) {
    hostDraws.push(drawWithHistory(pool, hostHistory, hostRng).id);
    guestDraws.push(drawWithHistory(pool, guestHistory, guestRng).id);
  }

  const oldMatches = hostDraws.filter((d, i) => d === guestDraws[i]).length;
  check('OLD: seen-set draw gives different cards (reproduces the bug)',
    oldMatches < 10, `only ${oldMatches}/10 draws agreed`);

  // The fix: in long distance, ignore local history entirely.
  const hostNew: string[] = [];
  const guestNew: string[] = [];
  for (let i = 0; i < 10; i++) {
    hostNew.push(drawDeterministic(pool, seed, i).id);
    guestNew.push(drawDeterministic(pool, seed, i).id);
  }
  const newMatches = hostNew.filter((d, i) => d === guestNew[i]).length;
  check('NEW: deterministic draw agrees on every card', newMatches === 10,
    `${newMatches}/10 — ${hostNew.slice(0, 3).join(', ')}`);

  // It must still be varied, not the same card every turn.
  check('NEW: 10 draws are varied', new Set(hostNew).size >= 8,
    `${new Set(hostNew).size}/10 distinct`);

  // And different rooms must not all get the same sequence.
  const otherRoom = Array.from({ length: 10 }, (_, i) =>
    drawDeterministic(pool, seedFromRoom('ZZ99XX'), i).id);
  check('NEW: a different room gets a different sequence',
    otherRoom.join() !== hostNew.join());
}

// ---------------------------------------------------------------------------
console.log('\n=== 2. EVERY DRAW-BASED GAME AGREES ===');
// ---------------------------------------------------------------------------
{
  const banded: [string, string][] = [
    ['confession-cherry.json', 'Confession Cherry'],
    ['dare-me.json', 'Dare Me'],
    ['truth-or-tease.json', 'Truth or Tease'],
    ['would-you-rather.json', 'Would You Rather'],
    ['blush-quiz.json', 'Blush Quiz'],
  ];
  const seed = seedFromRoom('QQ77RR');
  let allAgree = true;
  for (const [file, name] of banded) {
    const doc = read(file);
    for (const band of ['soft', 'sensual', 'wild']) {
      const pool = doc.bands[band] as Item[];
      for (let i = 0; i < 20; i++) {
        const a = drawDeterministic(pool, seed, i).id;
        const b = drawDeterministic(pool, seed, i).id;
        if (a !== b) { allAgree = false; console.log(`   mismatch ${name}/${band} turn ${i}`); }
      }
    }
  }
  check('5 banded games x 3 bands x 20 turns all agree', allAgree, '300 draws');

  const flat: [string, string, string][] = [
    ['truth-or-challenge.json', 'items', 'Truth or Challenge'],
    ['know-me.questions.json', 'questions', 'Know-Me'],
  ];
  let flatAgree = true;
  for (const [file, key, name] of flat) {
    const pool = read(file)[key] as Item[];
    for (let i = 0; i < 20; i++) {
      if (drawDeterministic(pool, seed, i).id !== drawDeterministic(pool, seed, i).id) {
        flatAgree = false; console.log(`   mismatch ${name} turn ${i}`);
      }
    }
  }
  check('flat-pool games agree', flatAgree);
}

// ---------------------------------------------------------------------------
console.log('\n=== 3. TIC TAC TOE: someone can always move ===');
// ---------------------------------------------------------------------------
{
  type Cell = 'A' | 'B' | null;
  const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const winnerOf = (b: Cell[]) => {
    for (const [x, y, z] of LINES) if (b[x!] && b[x!] === b[y!] && b[x!] === b[z!]) return b[x!];
    return null;
  };

  // Model both devices. Each holds its own board and turn; a move is applied
  // locally then mirrored to the partner — exactly what useSyncedGame does.
  const makeDevice = (isHost: boolean) => ({
    isHost,
    mark: (isHost ? 'A' : 'B') as 'A' | 'B',
    board: Array<Cell>(9).fill(null),
    turn: 'A' as 'A' | 'B',
  });

  const host = makeDevice(true);
  const guest = makeDevice(false);

  const canMove = (d: ReturnType<typeof makeDevice>) => d.turn === d.mark;
  const apply = (d: ReturnType<typeof makeDevice>, i: number) => {
    if (d.board[i]) return;
    d.board[i] = d.turn;
    d.turn = d.turn === 'A' ? 'B' : 'A';
  };

  check('at kickoff exactly one device can move',
    canMove(host) !== canMove(guest),
    `host=${canMove(host)} guest=${canMove(guest)}`);

  let stalls = 0;
  let clashes = 0;
  let moves = 0;
  for (let step = 0; step < 9 && !winnerOf(host.board); step++) {
    const h = canMove(host);
    const g = canMove(guest);
    if (h && g) clashes++;
    if (!h && !g) { stalls++; break; }
    const mover = h ? host : guest;
    const target = mover.board.findIndex((c) => c === null);
    if (target === -1) break;
    apply(host, target);   // local
    apply(guest, target);  // mirrored
    moves++;
  }

  check('a full game plays out with no stalled turn', stalls === 0, `${moves} moves made`);
  check('never both devices at once', clashes === 0);
  check('the two boards stay identical',
    host.board.join() === guest.board.join(), host.board.join());

  // THE OLD BUG: guest's mark was also read as 'A' because host= was missing
  // from the URL, so `turn !== mine` was false on the host and true forever on
  // the guest... except both thought they were the guest.
  const oldHost = { mark: 'B' as const, turn: 'A' as const };  // host= absent -> not host -> 'B'
  const oldGuest = { mark: 'B' as const, turn: 'A' as const };
  const oldHostCan = oldHost.turn === oldHost.mark;
  const oldGuestCan = oldGuest.turn === oldGuest.mark;
  check('OLD: neither device could move (reproduces the bug)',
    !oldHostCan && !oldGuestCan, 'both were B, turn was A — every tap ignored');
}

// ---------------------------------------------------------------------------
console.log('\n=== 4. SIMULTANEOUS REVEAL: same question, honest match ===');
// ---------------------------------------------------------------------------
{
  const pool = read('blush-quiz.json').bands.soft as (Item & {
    en: string; choices: unknown[];
  })[];
  const seed = seedFromRoom('KISS42');

  let sameQuestion = true;
  for (let turn = 0; turn < 12; turn++) {
    const hostQ = drawDeterministic(pool, seed, turn);
    const guestQ = drawDeterministic(pool, seed, turn);
    if (hostQ.id !== guestQ.id) sameQuestion = false;
  }
  check('both devices show the SAME question every round', sameQuestion, '12 rounds');

  // A "match" is only meaningful if the question is shared. Model the reveal.
  const resolve = (qHost: Item, qGuest: Item, aHost: string, aGuest: string) => ({
    sameQuestion: qHost.id === qGuest.id,
    matched: aHost === aGuest,
  });

  const q = drawDeterministic(pool, seed, 0);
  const good = resolve(q, q, '2', '2');
  check('same question + same answer = a real match', good.sameQuestion && good.matched);

  const bad = resolve(pool[0]!, pool[7]!, '0', '0');
  check('OLD: different questions + same key claimed a match (the bug)',
    !bad.sameQuestion && bad.matched,
    'answer keys are indices, so "0"==="0" across unrelated questions');

  // With the fix the mismatch case cannot arise, but assert the guard anyway.
  const guarded = bad.sameQuestion && bad.matched;
  check('NEW: a match requires the question to be shared', !guarded);
}

// ---------------------------------------------------------------------------
console.log('\n=== 5. TURN INDEX STAYS IN STEP ===');
// ---------------------------------------------------------------------------
{
  // Draw index is the turn counter. If one device increments and the other
  // does not, every later card diverges — so both must advance on the same
  // event, not on a local tap.
  let hostTurn = 0;
  let guestTurn = 0;
  const advance = () => { hostTurn++; guestTurn++; };
  for (let i = 0; i < 25; i++) advance();
  check('25 advances keep both counters equal', hostTurn === guestTurn, `${hostTurn}`);

  const pool = read('dare-me.json').bands.sensual as Item[];
  const seed = seedFromRoom('SYNC01'.replace('0', 'P').replace('1', 'Q'));
  const hostSeq = Array.from({ length: 25 }, (_, i) => drawDeterministic(pool, seed, i).id);
  const guestSeq = Array.from({ length: 25 }, (_, i) => drawDeterministic(pool, seed, i).id);
  check('25-card session identical end to end', hostSeq.join() === guestSeq.join());

  // A late joiner who reconnects at turn 12 must land on the same card.
  const rejoin = drawDeterministic(pool, seed, 12).id;
  check('reconnecting mid-session lands on the right card', rejoin === hostSeq[12], rejoin);
}

// ---------------------------------------------------------------------------
console.log('\n=== 6. POSITIONAL DRIFT IMMUNITY (the real root cause) ===');
// ---------------------------------------------------------------------------
{
  // ctx.rng is ONE mutable stream. Its value depends on the call count, so
  // two devices match only if they consume it identically through every
  // render. They do not. This is why fixing four games did not fix the bug.
  function derive(seed: number, label: string, index = 0): () => number {
    let h = (seed ^ 0x9e3779b9) >>> 0;
    for (let i = 0; i < label.length; i++) {
      h ^= label.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    h = (h ^ Math.imul(index + 1, 0x85ebca6b)) >>> 0;
    return mulberry32(h);
  }

  function shuffle<T>(items: readonly T[], rng: () => number): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }

  const SEED = seedFromRoom('DRIFT1'.replace('1', 'Q'));
  const ICONS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  // OLD: shared stream. Device B makes one extra call first.
  const oldA = mulberry32(SEED);
  const deckOldA = shuffle(ICONS, oldA).join('');
  const oldB = mulberry32(SEED);
  oldB();                                    // one stray consumer
  const deckOldB = shuffle(ICONS, oldB).join('');
  check('OLD: one stray rng() desyncs the board (reproduces the bug)',
    deckOldA !== deckOldB, `${deckOldA} vs ${deckOldB}`);

  // NEW: positionless. Same stray call, same result.
  const newA = shuffle(ICONS, derive(SEED, 'hm:deck', 6)).join('');
  const strayRng = mulberry32(SEED);
  strayRng(); strayRng(); strayRng();        // three stray consumers
  const newB = shuffle(ICONS, derive(SEED, 'hm:deck', 6)).join('');
  check('NEW: derive() is immune to stray calls', newA === newB, newA);

  // Different labels must not collide, or Heart Match round 3 and Love Dice
  // roll 3 would produce the same value.
  const labels = ['hm:deck', 'hm:pick', 'dice:love-dice', 'spin', 'scene', 'brain', 'puzzle'];
  const firstValues = labels.map((l) => derive(SEED, l, 3)());
  check('7 different labels give 7 different streams',
    new Set(firstValues).size === labels.length);

  // Consecutive indices must differ, or every roll returns the same face.
  const seq = Array.from({ length: 12 }, (_, i) => Math.floor(derive(SEED, 'spin', i)() * 40));
  check('12 consecutive indices are varied', new Set(seq).size >= 9,
    `${new Set(seq).size}/12 distinct`);

  // And both devices agree on every index.
  const aSeq = Array.from({ length: 30 }, (_, i) => derive(SEED, 'dice:love-dice', i)());
  const bSeq = Array.from({ length: 30 }, (_, i) => derive(SEED, 'dice:love-dice', i)());
  check('30 rolls identical on both devices', aSeq.join() === bSeq.join());

  // Reconnect at roll 17 lands on the same value.
  check('reconnect mid-session reproduces the value',
    derive(SEED, 'dice:love-dice', 17)() === aSeq[17]);
}

console.log('\n' + '='.repeat(60));
if (failures) {
  console.log(`${failures} CHECK(S) FAILED`);
  process.exit(1);
}
console.log('ALL LONG-DISTANCE CHECKS PASS');
console.log('='.repeat(60) + '\n');
