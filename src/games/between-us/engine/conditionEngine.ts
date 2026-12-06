/**
 * conditionEngine.ts — conditions are rare EVENTS, not cards in the deck.
 *
 * Hard constraints (BETWEEN-US.md section 7):
 *   - never before card 4 (minimum 3 normal cards first)
 *   - never consecutive (cooldown of at least 3 normal cards)
 *   - never at fixed intervals (probabilistic, not modular arithmetic)
 *   - never repeated within a session (drawn from a pool without replacement)
 *   - never a permanent sidebar (a HUD chip only while active)
 *   - maximum 3 per session
 *
 * The ramp makes a condition gradually more likely the longer it has been
 * absent, without ever becoming predictable. Expected spacing is 6-9 cards.
 */

import type { RNG } from '@/domain/rng';
import type { Card } from './registry';
import { registry } from './registry';

export const MIN_GAP = 3;
export const MAX_PER_SESSION = 3;
export const BASE_P = 0.10;
export const RAMP = 0.05;
export const CAP_P = 0.32;

export interface ActiveCondition {
  cardId: string;
  /** Cards remaining before it expires. */
  remaining: number;
}

export interface ConditionState {
  cardsSinceCondition: number;
  conditionsThisSession: number;
  /** Unused condition ids, shuffled. */
  pool: string[];
  used: string[];
  active: ActiveCondition | null;
}

export function createConditionState(pool: string[]): ConditionState {
  return {
    cardsSinceCondition: 0,
    conditionsThisSession: 0,
    pool,
    used: [],
    active: null,
  };
}

/** The roll. Pure — takes the RNG, returns a boolean, changes nothing. */
export function shouldTrigger(s: ConditionState, rnd: RNG): boolean {
  if (s.active !== null) return false;              // blocked while one is live
  if (s.pool.length === 0) return false;            // exhausted: disable silently
  if (s.conditionsThisSession >= MAX_PER_SESSION) return false;
  if (s.cardsSinceCondition < MIN_GAP) return false;

  const p = Math.min(CAP_P, BASE_P + (s.cardsSinceCondition - MIN_GAP) * RAMP);
  return rnd() < p;
}

export interface TriggerResult {
  card: Card;
  state: ConditionState;
}

/** Pull the next condition off the pool and activate it. */
export function trigger(s: ConditionState): TriggerResult | null {
  const [id, ...rest] = s.pool;
  if (!id) return null;
  const card = registry.get(id);
  if (!card) return null;

  return {
    card,
    state: {
      cardsSinceCondition: 0,
      conditionsThisSession: s.conditionsThisSession + 1,
      pool: rest,
      used: [...s.used, id],
      active: { cardId: id, remaining: card.appliesFor ?? 3 },
    },
  };
}

/**
 * Advance one card. Ticks the active condition down and clears it on expiry.
 * Returns the new state plus whether a condition just ended (for the chip fade).
 */
export function advance(s: ConditionState): { state: ConditionState; expired: boolean } {
  if (!s.active) {
    return {
      state: { ...s, cardsSinceCondition: s.cardsSinceCondition + 1 },
      expired: false,
    };
  }

  const remaining = s.active.remaining - 1;
  if (remaining <= 0) {
    return {
      state: { ...s, active: null, cardsSinceCondition: s.cardsSinceCondition + 1 },
      expired: true,
    };
  }

  return {
    state: {
      ...s,
      active: { ...s.active, remaining },
      cardsSinceCondition: s.cardsSinceCondition + 1,
    },
    expired: false,
  };
}

export function activeCard(s: ConditionState): Card | null {
  return s.active ? registry.get(s.active.cardId) ?? null : null;
}
