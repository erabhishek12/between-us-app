/**
 * registry.ts — the frozen 180-card lookup.
 *
 * Built once at module load from content/between-us.cards.json and never
 * mutated. Validation runs in development and fails loudly.
 */

import raw from '@content/between-us.cards.json';
import type { Bilingual } from '@/games/_shared/GameModule';

export type Mode = 'soft' | 'sensual' | 'wild';
export type CardType = 'challenge' | 'condition';
export type Performer = 'he' | 'she' | 'both';

export interface Card {
  id: string;
  mode: Mode;
  type: CardType;
  index: number;
  cardNumber: number;
  asset: string;
  base: number;
  baseTitle: string;
  performer: Performer;
  title: string;
  prompt: Bilingual;
  intensity: 1 | 2 | 3;
  appliesFor?: number;
  durationSec?: number;
}

const cards = raw as unknown as Card[];
const byId = new Map<string, Card>(cards.map((c) => [c.id, c]));

export const registry = {
  all(): readonly Card[] {
    return cards;
  },
  get(id: string): Card | undefined {
    return byId.get(id);
  },
  byMode(mode: Mode): Card[] {
    return cards.filter((c) => c.mode === mode);
  },
  byBase(mode: Mode, base: number): Card[] {
    return cards.filter((c) => c.mode === mode && c.base === base);
  },
  /** Bases present in a mode, in order. */
  bases(mode: Mode): number[] {
    return [...new Set(this.byMode(mode).map((c) => c.base))].sort((a, b) => a - b);
  },
} as const;

Object.freeze(cards);

/** Development-only integrity check. Silent in production. */
export function validateRegistry(): string[] {
  const errs: string[] = [];
  const OFFSET: Record<Mode, number> = { soft: 0, sensual: 60, wild: 120 };

  if (cards.length !== 180) errs.push(`expected 180 cards, found ${cards.length}`);

  const nums = new Set<number>();
  const assets = new Set<string>();
  for (const c of cards) {
    if (nums.has(c.cardNumber)) errs.push(`${c.id}: duplicate cardNumber ${c.cardNumber}`);
    nums.add(c.cardNumber);
    if (assets.has(c.asset)) errs.push(`${c.id}: duplicate asset ${c.asset}`);
    assets.add(c.asset);

    if (c.cardNumber !== OFFSET[c.mode] + c.index) errs.push(`${c.id}: cardNumber mismatch`);
    const expected = c.cardNumber < 100
      ? `card-${String(c.cardNumber).padStart(2, '0')}`
      : `card-${c.cardNumber}`;
    if (c.asset !== expected) errs.push(`${c.id}: asset should be ${expected}`);
    if (!c.prompt?.en || !c.prompt?.hi) errs.push(`${c.id}: missing prompt text`);
  }

  for (const mode of ['soft', 'sensual', 'wild'] as const) {
    const m = registry.byMode(mode);
    if (m.length !== 60) errs.push(`${mode}: expected 60, found ${m.length}`);
    if (m.filter((c) => c.type === 'challenge').length !== 50) errs.push(`${mode}: not 50 challenges`);
    if (m.filter((c) => c.type === 'condition').length !== 10) errs.push(`${mode}: not 10 conditions`);
  }
  return errs;
}

// Guarded so the module also loads outside Vite (node scripts, tests).
const isDev = typeof import.meta.env !== 'undefined' && import.meta.env.DEV;

if (isDev) {
  const errs = validateRegistry();
  if (errs.length) {
    console.error('[Between Us] CARD REGISTRY VALIDATION FAILED');
    errs.slice(0, 20).forEach((e) => console.error('  ' + e));
  } else {
    console.info('[Between Us] 180/180 cards OK');
  }
}
