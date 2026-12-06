/**
 * seenSet.ts — the repeat-avoidance system.
 *
 * Depth alone is not enough. A truly random draw from 600 items repeats one
 * inside thirty draws, and the couple notices that single repeat far more than
 * the 570 they have not seen. This is the part the player actually feels.
 *
 * Rules (ENDLESS-CONTENT.md section 4):
 *  - never draw with Math.random
 *  - no item may reappear within 25 draws in a session
 *  - no category may repeat more than twice consecutively
 *  - on exhaustion, clear seenIds but hold back the last 60
 *  - say so once, quietly, and never nag again
 */

import { mulberry32, type RNG } from './rng';

export const MIN_GAP = 25;
export const RECENT_TAIL = 60;
export const MAX_CATEGORY_RUN = 2;

export interface Drawable {
  id: string;
  category?: string;
}

export interface SeenState {
  gameId: string;
  band: string;
  /** Oldest first. */
  seenIds: string[];
  /** Held back after a reset so the first item is never last night's. */
  recentTail: string[];
  exhaustedAt: number | null;
  /** Announced once, then never again. */
  exhaustionNotified: boolean;
}

export function createSeenState(gameId: string, band: string): SeenState {
  return {
    gameId,
    band,
    seenIds: [],
    recentTail: [],
    exhaustedAt: null,
    exhaustionNotified: false,
  };
}

export const seenStorageKey = (gameId: string, band: string): string =>
  `bu:v1:seen:${gameId}:${band}`;

/** Session-local guards that must not survive a reload. */
export interface DrawSession {
  /** Ids drawn in this session, newest last. Enforces the 25-draw gap. */
  window: string[];
  /** Categories drawn in this session, newest last. */
  categoryRun: string[];
}

export function createDrawSession(): DrawSession {
  return { window: [], categoryRun: [] };
}

export interface DrawResult<T> {
  item: T;
  state: SeenState;
  session: DrawSession;
  /** True exactly once, when the pool has just been exhausted and reset. */
  justExhausted: boolean;
}

/**
 * Freshness weighting: never-seen items are strongly preferred, and among
 * already-seen items the least recently seen wins.
 */
function freshness(item: Drawable, state: SeenState): number {
  const idx = state.seenIds.indexOf(item.id);
  if (idx === -1) return 100;
  return 1 + idx; // seen long ago scores higher than seen recently
}

function categoryBlocked(item: Drawable, session: DrawSession): boolean {
  if (!item.category) return false;
  const run = session.categoryRun;
  if (run.length < MAX_CATEGORY_RUN) return false;
  return run
    .slice(-MAX_CATEGORY_RUN)
    .every((c) => c === item.category);
}

/**
 * Draw one item.
 * Falls back progressively rather than ever throwing: a game must not be able
 * to deadlock because every candidate happened to be filtered out.
 */
export function draw<T extends Drawable>(
  pool: readonly T[],
  state: SeenState,
  session: DrawSession,
  rng: RNG,
): DrawResult<T> {
  if (pool.length === 0) throw new Error('[seenSet] empty pool');

  let working = state;
  let justExhausted = false;

  // 1. Everything not yet seen, minus the held-back tail.
  let candidates = pool.filter(
    (i) => !working.seenIds.includes(i.id) && !working.recentTail.includes(i.id),
  );

  // 2. Pool exhausted -> reset, keep the last RECENT_TAIL back.
  if (candidates.length === 0) {
    const tail = working.seenIds.slice(-RECENT_TAIL);
    working = {
      ...working,
      seenIds: [],
      recentTail: tail,
      exhaustedAt: Date.now(),
    };
    justExhausted = !working.exhaustionNotified;
    candidates = pool.filter((i) => !tail.includes(i.id));
    // Pool smaller than the tail: allow everything rather than deadlock.
    if (candidates.length === 0) candidates = [...pool];
  }

  // 3. Session guards — drop these before failing, never fail because of them.
  const recentWindow = session.window.slice(-MIN_GAP);
  const strict = candidates.filter(
    (i) => !recentWindow.includes(i.id) && !categoryBlocked(i, session),
  );
  const relaxed = strict.length ? strict : candidates.filter((i) => !recentWindow.includes(i.id));
  const finalPool = relaxed.length ? relaxed : candidates;

  // 4. Weighted pick using the seeded RNG.
  const weights = finalPool.map((i) => freshness(i, working));
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  let chosen = finalPool[finalPool.length - 1]!;
  for (let i = 0; i < finalPool.length; i++) {
    roll -= weights[i]!;
    if (roll <= 0) {
      chosen = finalPool[i]!;
      break;
    }
  }

  const nextState: SeenState = {
    ...working,
    seenIds: [...working.seenIds, chosen.id],
    exhaustionNotified: working.exhaustionNotified || justExhausted,
  };

  const nextSession: DrawSession = {
    window: [...session.window, chosen.id].slice(-MIN_GAP * 2),
    categoryRun: chosen.category
      ? [...session.categoryRun, chosen.category].slice(-MAX_CATEGORY_RUN * 2)
      : session.categoryRun,
  };

  return { item: chosen, state: nextState, session: nextSession, justExhausted };
}

/**
 * Draw for LONG DISTANCE. Deterministic from (seed, turnIndex) alone.
 *
 * Why draw() cannot be used across two devices
 * --------------------------------------------
 * draw() weights candidates by `state.seenIds`, which is read from
 * localStorage and is therefore a record of THAT PHONE's history. Two phones
 * have different histories, so the same seeded RNG walks a different weight
 * table and lands on a different item.
 *
 * That is the bug the user hit: partners in one room saw different cards, and
 * in Blush Quiz they were told they "matched" while looking at two unrelated
 * questions — because the reveal compares answer INDICES, and "2" equals "2"
 * whatever the question was.
 *
 * A shared seed is not sufficient when the function also reads local state.
 * The only inputs allowed here are ones both devices provably agree on:
 *
 *   seed       derived from the room code, identical by construction
 *   turnIndex  a counter both sides advance on the same synced action
 *   pool       the same JSON, shipped in the same build
 *
 * The trade
 * ---------
 * We lose the seen-set's repeat avoidance, so we rebuild it from the same
 * two inputs: a Fisher-Yates shuffle of the WHOLE pool, seeded once, then
 * read positionally. That gives a guaranteed no-repeat run of the entire
 * pool — strictly better than weighting — while staying reproducible on both
 * devices and on a reconnect. Turn 12 is card 12 of the shuffle, forever.
 *
 * Together mode keeps using draw(): one device, one history, and the
 * freshness weighting there is genuinely better than a fixed permutation.
 */
export function drawShared<T extends Drawable>(
  pool: readonly T[],
  seed: number,
  turnIndex: number,
): T {
  if (pool.length === 0) throw new Error('[seenSet] empty pool');

  // One shuffle per (seed, cycle). Walking off the end starts a new cycle
  // with a different permutation, so a long session never replays the same
  // order it just finished.
  const cycle = Math.floor(turnIndex / pool.length);
  const offset = turnIndex % pool.length;

  const rng = mulberry32((seed ^ Math.imul(cycle + 1, 0x9e3779b1)) >>> 0);
  const order = [...pool];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order[offset]!;
}
