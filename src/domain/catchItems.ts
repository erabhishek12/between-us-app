/**
 * catchItems.ts — the shared sprite set for the arcade games.
 *
 * Used by Catch the Feels (falling objects) and What Was There? (recall).
 * One list, so a sprite added here appears in both.
 *
 * Files live in public/assets/catch/ as <id>.png with transparency.
 */

export interface CatchItem {
  id: string;
  /** Points when caught. Rarer items are worth more. */
  value: number;
  /** How often it appears, relative to the others. */
  weight: number;
  en: string;
  hi: string;
}

export const CATCH_ITEMS: readonly CatchItem[] = [
  { id: 'rose',   value: 10, weight: 5, en: 'Rose',      hi: 'गुलाब' },
  { id: 'gift',   value: 15, weight: 4, en: 'Gift',      hi: 'तोहफ़ा' },
  { id: 'star',   value: 25, weight: 2, en: 'Star',      hi: 'सितारा' },
  { id: 'berry',  value: 10, weight: 5, en: 'Strawberry', hi: 'स्ट्रॉबेरी' },
  { id: 'lolly',  value: 15, weight: 4, en: 'Lollipop',  hi: 'लॉलीपॉप' },
  { id: 'cake',   value: 20, weight: 3, en: 'Cupcake',   hi: 'कपकेक' },
  { id: 'letter', value: 30, weight: 2, en: 'Love note', hi: 'चिट्ठी' },
] as const;

/** The bomb is deliberately NOT in CATCH_ITEMS — it is a hazard, not a prize. */
export const BOMB_ID = 'bomb';

export function catchSrc(id: string): string {
  return `/assets/catch/${id}.png`;
}

const byId = new Map(CATCH_ITEMS.map((i) => [i.id, i]));

export function catchItem(id: string): CatchItem | undefined {
  return byId.get(id);
}

/**
 * Pick an item by weight from a seeded generator.
 *
 * Weighted rather than uniform so a 30-point love note stays a small event
 * instead of arriving as often as a rose.
 */
export function weightedPick(r: () => number): CatchItem {
  const total = CATCH_ITEMS.reduce((n, i) => n + i.weight, 0);
  let t = r() * total;
  for (const item of CATCH_ITEMS) {
    t -= item.weight;
    if (t <= 0) return item;
  }
  return CATCH_ITEMS[0]!;
}
