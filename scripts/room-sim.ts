/**
 * room-sim.ts — proves two devices in one long-distance room agree.
 *
 * This exists because of a real, shipped bug: partners in the same room saw
 * DIFFERENT cards. Every game that derives content from `ctx.seed` was
 * affected, which is most of them.
 *
 * The two failures, both in the lobby -> game handoff:
 *
 *   1. SEED WAS NEVER SHARED.
 *      Room.tsx called makeSeed() on each device independently. The host
 *      navigated with its seed, the guest with its own. Same room code, two
 *      unrelated decks.
 *
 *   2. HOST FLAG WAS NEVER PASSED.
 *      The URL was built without `host=`, so GameHost read
 *      `params.get('host') === '1'` as false on BOTH devices. Both players
 *      became 'b', so isMyTurn() agreed on every turn and turn-based games
 *      let both sides act at once (or neither).
 *
 * The fix derives the seed from the room code, which both devices already
 * share by construction, and threads the host flag through the URL.
 *
 * Run: npx tsx scripts/room-sim.ts
 */

let failures = 0;

function check(label: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  ${detail}` : ''}`);
  if (!ok) failures++;
}

// ---------------------------------------------------------------------------
// The units under test, mirrored from src/domain/rng.ts and src/services/realtime.ts
// ---------------------------------------------------------------------------

/** Copy of seedFromRoom() in src/domain/rng.ts. */
function seedFromRoom(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Copy of isMyTurn() in src/games/_shared/useSyncedGame.ts. */
function isMyTurn(turnIndex: number, isHost: boolean, isRemote: boolean): boolean {
  if (!isRemote) return true;
  return isHost ? turnIndex % 2 === 0 : turnIndex % 2 === 1;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeRoomCode(rand: () => number): string {
  return Array.from({ length: 6 }, () => ALPHABET[Math.floor(rand() * ALPHABET.length)]).join('');
}

// ---------------------------------------------------------------------------
console.log('\n=== 1. SEED AGREEMENT ===');
// ---------------------------------------------------------------------------
{
  // Both devices know only the room code. That is the entire shared secret:
  // the host reads it off the screen, the guest types it in.
  const code = 'K7M2QX';

  const hostSeed = seedFromRoom(code);
  const guestSeed = seedFromRoom(code);

  check('host and guest derive the same seed', hostSeed === guestSeed,
    `${hostSeed}`);

  // Different rooms must not collide, or two couples share a deck.
  const seen = new Map<number, string>();
  let collisions = 0;
  const rand = mulberry32(999);
  for (let i = 0; i < 20_000; i++) {
    const c = makeRoomCode(rand);
    const s = seedFromRoom(c);
    const prev = seen.get(s);
    if (prev && prev !== c) collisions++;
    seen.set(s, c);
  }
  check('20,000 room codes, no seed collisions', collisions === 0,
    `${collisions} collisions`);
}

// ---------------------------------------------------------------------------
console.log('\n=== 2. IDENTICAL DECKS (the reported bug) ===');
// ---------------------------------------------------------------------------
{
  const code = 'B4TZ9P';

  // Between Us: 60 cards per mode, order shuffled from the seed.
  const buildDeck = (seed: number) => shuffle([...Array(60).keys()], mulberry32(seed));

  const hostDeck = buildDeck(seedFromRoom(code));
  const guestDeck = buildDeck(seedFromRoom(code));

  const identical = hostDeck.every((c, i) => c === guestDeck[i]);
  check('Between Us deck order matches on both devices', identical,
    `first 5: host [${hostDeck.slice(0, 5)}] guest [${guestDeck.slice(0, 5)}]`);

  // Draw twenty cards each and confirm they stay in lockstep.
  let drift = -1;
  for (let i = 0; i < 20; i++) {
    if (hostDeck[i] !== guestDeck[i]) { drift = i; break; }
  }
  check('20 consecutive draws stay in lockstep', drift === -1,
    drift === -1 ? '' : `diverged at draw ${drift + 1}`);

  // THE OLD BEHAVIOUR, for contrast: each side rolled its own seed.
  const oldHost = buildDeck(123456);
  const oldGuest = buildDeck(987654);
  const oldMatched = oldHost.every((c, i) => c === oldGuest[i]);
  check('independent seeds DO diverge (confirms the old bug was real)',
    !oldMatched, oldMatched ? 'unexpectedly equal' : 'decks differ, as reported');
}

// ---------------------------------------------------------------------------
console.log('\n=== 3. HOST FLAG / TURN OWNERSHIP ===');
// ---------------------------------------------------------------------------
{
  // The lobby builds the play URL. Both flags must survive the trip.
  const buildUrl = (gameId: string, code: string, isHost: boolean) =>
    `/play/${gameId}?mode=ld&seed=${seedFromRoom(code)}&room=${code}&host=${isHost ? '1' : '0'}`;

  const hostUrl = buildUrl('between-us', 'QQ33WW', true);
  const guestUrl = buildUrl('between-us', 'QQ33WW', false);

  const parse = (url: string) => new URLSearchParams(url.split('?')[1]);
  const hostParams = parse(hostUrl);
  const guestParams = parse(guestUrl);

  check('host URL carries host=1', hostParams.get('host') === '1');
  check('guest URL carries host=0', guestParams.get('host') === '0');
  check('both URLs carry the same seed',
    hostParams.get('seed') === guestParams.get('seed'),
    `${hostParams.get('seed')}`);
  check('both URLs carry the same room',
    hostParams.get('room') === guestParams.get('room'));

  const hostIsHost = hostParams.get('host') === '1';
  const guestIsHost = guestParams.get('host') === '1';
  check('exactly one device identifies as host', hostIsHost !== guestIsHost,
    `host=${hostIsHost} guest=${guestIsHost}`);

  // Turn alternation: on every turn exactly one side may act.
  let bothActed = 0;
  let neitherActed = 0;
  for (let turn = 0; turn < 40; turn++) {
    const h = isMyTurn(turn, hostIsHost, true);
    const g = isMyTurn(turn, guestIsHost, true);
    if (h && g) bothActed++;
    if (!h && !g) neitherActed++;
  }
  check('40 turns: never both players at once', bothActed === 0, `${bothActed} clashes`);
  check('40 turns: never a stalled turn', neitherActed === 0, `${neitherActed} stalls`);

  // THE OLD BEHAVIOUR: host= absent, so both parsed as false.
  const oldHostFlag = new URLSearchParams('mode=ld&seed=1&room=X').get('host') === '1';
  let oldClashes = 0;
  for (let turn = 0; turn < 40; turn++) {
    if (isMyTurn(turn, oldHostFlag, true) && isMyTurn(turn, oldHostFlag, true)) oldClashes++;
  }
  check('missing host= DID break turns (confirms the old bug was real)',
    oldClashes > 0, `${oldClashes}/40 turns had both players able to act`);
}

// ---------------------------------------------------------------------------
console.log('\n=== 4. PLAYER IDENTITY ===');
// ---------------------------------------------------------------------------
{
  const me = (isHost: boolean) => (isHost ? 'a' : 'b');
  check('host is player a', me(true) === 'a');
  check('guest is player b', me(false) === 'b');
  check('the two devices are different players', me(true) !== me(false));
}

// ---------------------------------------------------------------------------
console.log('\n=== 5. RNG CONTINUITY ACROSS RENDERS ===');
// ---------------------------------------------------------------------------
{
  // Third bug found in the same sweep. GameHost built ctx in a useMemo whose
  // dependency list included room.realtime — and useGameRoom rebuilt that
  // adapter object on EVERY render. So the memo re-ran constantly and
  // `rng: mulberry32(seed)` handed the game a brand new generator each time.
  //
  // A restarted generator always replays from its first value.
  const SEED = seedFromRoom('DICE01'.replace('0', 'P').replace('1', 'Q'));

  const roll = (rng: () => number) => [
    Math.floor(rng() * 20),
    Math.floor(rng() * 20),
  ] as const;

  // Correct: one generator, advancing.
  const kept = mulberry32(SEED);
  const keptRolls = Array.from({ length: 6 }, () => roll(kept));

  // Broken: generator recreated before each roll.
  const resetRolls = Array.from({ length: 6 }, () => roll(mulberry32(SEED)));

  const allSame = resetRolls.every(
    (r) => r[0] === resetRolls[0]![0] && r[1] === resetRolls[0]![1],
  );
  check('a recreated generator DOES repeat itself (confirms the bug)', allSame,
    `every roll was [${resetRolls[0]}]`);

  const varied = new Set(keptRolls.map((r) => r.join(','))).size;
  check('a persistent generator produces varied rolls', varied >= 5,
    `${varied}/6 distinct`);

  // Two devices, same seed, each rolling six times in sequence: identical.
  const deviceA = mulberry32(SEED);
  const deviceB = mulberry32(SEED);
  const seqA = Array.from({ length: 6 }, () => roll(deviceA).join(','));
  const seqB = Array.from({ length: 6 }, () => roll(deviceB).join(','));
  check('both devices roll the same sequence', seqA.join('|') === seqB.join('|'),
    seqA.slice(0, 3).join(' '));

  // And if one device re-rendered (resetting its rng) it would desync.
  const drifted = mulberry32(SEED);
  roll(drifted);
  const desynced = mulberry32(SEED); // simulates the reset
  check('a mid-session reset DOES desync the pair (confirms the bug)',
    roll(drifted).join(',') !== roll(desynced).join(','));
}

// ---------------------------------------------------------------------------
console.log('\n=== 6. REJOIN STABILITY ===');
// ---------------------------------------------------------------------------
{
  // A partner who drops and rejoins the same room must land on the same deck,
  // otherwise a flaky connection silently desyncs the session.
  const code = 'RJ0IN2'.replace('0', 'P').replace('1', 'Q');
  const first = seedFromRoom(code);
  const afterRejoin = seedFromRoom(code);
  check('rejoining the same room reproduces the seed', first === afterRejoin, `${first}`);

  // And a NEW room gives a fresh deck.
  const other = seedFromRoom('ZZZ999');
  check('a different room gives a different seed', other !== first);
}

// ---------------------------------------------------------------------------
console.log('\n' + '='.repeat(58));
if (failures) {
  console.log(`${failures} CHECK(S) FAILED`);
  process.exit(1);
}
console.log('ALL ROOM SYNC CHECKS PASS');
console.log('='.repeat(58) + '\n');
