/**
 * deck.ts — Between Us deck construction and draw.
 *
 * THE PROGRESSION RULE (user decision, supersedes the flat shuffle in CARD-SYSTEM.md):
 *   Cards are shuffled WITHIN a base, but the bases stay in order.
 *   Base 1 (cards 1-10) plays out in random order, then Base 2, and so on.
 *   Heat builds naturally, every session feels different, and a Base 5 card can
 *   never turn up as the opening move.
 *
 * Conditions are NOT in the draw pile. They live in a separate pool and are
 * injected by the condition engine. See conditionEngine.ts.
 */

import { shuffle, type RNG } from '@/domain/rng';
import type { Card, Mode } from './registry';
import { registry } from './registry';

export interface DeckState {
  mode: Mode;
  /** Card ids, index 0 = top. Base-ordered, shuffled within each base. */
  drawPile: string[];
  discardPile: string[];
  currentCard: string | null;
  /** Unused condition ids, shuffled. Never mixed into drawPile. */
  conditionPool: string[];
  usedConditions: string[];
  seed: number;
}

/**
 * Build the draw pile: five bases of ten, each internally shuffled,
 * concatenated in base order.
 */
export function buildDrawPile(mode: Mode, rng: RNG): string[] {
  const challenges = registry.byMode(mode).filter((c) => c.type === 'challenge');

  const byBase = new Map<number, Card[]>();
  for (const card of challenges) {
    const list = byBase.get(card.base);
    if (list) list.push(card);
    else byBase.set(card.base, [card]);
  }

  const bases = [...byBase.keys()].sort((a, b) => a - b);
  const pile: string[] = [];
  for (const base of bases) {
    const cards = byBase.get(base)!;
    for (const c of shuffle(cards, rng)) pile.push(c.id);
  }
  return pile;
}

export function createDeck(mode: Mode, seed: number, rng: RNG): DeckState {
  const conditions = registry.byMode(mode).filter((c) => c.type === 'condition');
  return {
    mode,
    drawPile: buildDrawPile(mode, rng),
    discardPile: [],
    currentCard: null,
    conditionPool: shuffle(conditions.map((c) => c.id), rng),
    usedConditions: [],
    seed,
  };
}

/** Trim the pile to a chosen session length, keeping whole bases in order. */
export function limitToLength(pile: string[], length: number): string[] {
  return length >= pile.length ? pile : pile.slice(0, length);
}

export class DeckExhausted extends Error {
  constructor() {
    super('Draw pile is empty');
    this.name = 'DeckExhausted';
  }
}

export interface DrawOutcome {
  card: Card;
  state: DeckState;
}

/**
 * Draw the top card. The pile is never reshuffled when it empties — the
 * session simply ends. A card is never drawn twice in one session.
 */
export function drawCard(state: DeckState): DrawOutcome {
  const [topId, ...rest] = state.drawPile;
  if (!topId) throw new DeckExhausted();

  const card = registry.get(topId);
  if (!card) throw new Error(`[deck] unknown card id: ${topId}`);

  return {
    card,
    state: {
      ...state,
      drawPile: rest,
      discardPile: state.currentCard
        ? [state.currentCard, ...state.discardPile]
        : state.discardPile,
      currentCard: topId,
    },
  };
}

/** Which base the next card belongs to — used to pace conditions by heat. */
export function nextBase(state: DeckState): number | null {
  const nextId = state.drawPile[0];
  if (!nextId) return null;
  return registry.get(nextId)?.base ?? null;
}

/** Preload window: the current card plus a couple ahead. Never a whole mode. */
export function preloadTargets(state: DeckState, count = 3): number[] {
  return state.drawPile
    .slice(0, count)
    .map((id) => registry.get(id)?.cardNumber)
    .filter((n): n is number => typeof n === 'number');
}
