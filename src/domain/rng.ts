/**
 * rng.ts — seeded randomness.
 *
 * No game may call Math.random(). Every random decision flows from the
 * session seed so that:
 *   - two devices with the same seed build an identical deck
 *   - a bug report can be replayed exactly
 *   - tests are deterministic
 */

export type RNG = () => number;

/** mulberry32 — small, fast, good enough, and identical across engines. */
export function mulberry32(seed: number): RNG {
  let s = seed | 0;
  return function next(): number {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeSeed(): number {
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    return crypto.getRandomValues(new Uint32Array(1))[0]!;
  }
  return Math.floor(Math.random() * 0xffffffff);
}

/**
 * Derive a seed from a room code (FNV-1a).
 *
 * Long distance needs both devices to build the SAME deck without sending it.
 * That requires a number both sides already agree on — and the only thing they
 * genuinely share is the six-character room code, because the host reads it
 * out and the guest types it in.
 *
 * Deriving from the code rather than rolling a random seed and transmitting it
 * removes a whole class of race: there is no window where one device has the
 * seed and the other does not, and a partner who drops and rejoins recomputes
 * the identical value instead of desyncing.
 *
 * This previously called makeSeed() independently on each device, which is
 * exactly why partners saw different cards.
 *
 * Not cryptographic and does not need to be — it decides card order, not
 * anything secret. FNV-1a is chosen for good avalanche on short ASCII inputs:
 * codes differing by one character produce unrelated seeds.
 */
export function seedFromRoom(code: string): number {
  let h = 2166136261;
  for (let i = 0; i < code.length; i++) {
    h ^= code.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function randInt(rng: RNG, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick<T>(rng: RNG, arr: readonly T[]): T {
  if (arr.length === 0) throw new Error('[rng] pick from empty array');
  return arr[Math.floor(rng() * arr.length)]!;
}

/** Seeded Fisher-Yates. Returns a new array; never mutates the input. */
export function shuffle<T>(arr: readonly T[], rng: RNG): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/**
 * Derive an INDEPENDENT generator from (seed, label, index).
 *
 * Why ctx.rng cannot be trusted across two devices
 * ------------------------------------------------
 * ctx.rng is a single mutable stream. Its output depends on HOW MANY TIMES it
 * has already been called, so two devices agree only if they consume exactly
 * the same number of values in exactly the same order — through every render,
 * every animation, every retry.
 *
 * They never do. One extra call on one device and the two diverge for the rest
 * of the session:
 *
 *     device A  shuffle -> dggdcafcaeef
 *     device B  one stray rng() first, then the same shuffle -> eegchdagdach
 *
 * That is the "different cards on each phone" bug, and it is why fixing it in
 * four games did not fix it everywhere: the remaining games still shared a
 * stream whose position nobody controls.
 *
 * This function has no position. The same (seed, label, index) always returns
 * the same generator, no matter what else happened, in what order, or how many
 * times a component re-rendered. Reconnecting mid-session lands on the same
 * value too.
 *
 *   const rng = derive(ctx.seed, 'deck', round);
 *
 * `label` namespaces one game's draws from another's, so Heart Match asking
 * for index 3 cannot collide with Love Dice asking for index 3.
 */
export function derive(seed: number, label: string, index = 0): RNG {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  for (let i = 0; i < label.length; i++) {
    h ^= label.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h = (h ^ Math.imul(index + 1, 0x85ebca6b)) >>> 0;
  return mulberry32(h);
}
