/**
 * brain-battle.templates.ts
 *
 * Brain Battle NEVER stores a question. Every question is generated from a
 * difficulty-parameterised template at the moment it is needed, using the
 * seeded session RNG. See ENDLESS-CONTENT.md 3.1 and GAMES.md 11.
 *
 * HARD RULES
 *  - No Math.random anywhere. All randomness comes from ctx.rng.
 *  - Division always yields integers. Never divide by zero.
 *  - |answer| <= 10000 so it stays readable.
 *  - Algebra has exactly one integer solution.
 *  - Distractors are plausible near-misses, never absurd.
 *  - Never claim any cognitive or medical benefit. This is a fun game.
 */

export type RNG = () => number;
export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type Category =
  | 'arithmetic'
  | 'sequence'
  | 'percentage'
  | 'oddOneOut'
  | 'wordProblem'
  | 'visualLogic';

export interface Question {
  /** Deterministic id derived from the rendered expression. */
  id: string;
  text: { en: string; hi: string };
  answer: number;
  choices: number[];
  category: Category;
  difficulty: Difficulty;
  /** Seconds allowed. Falls from 12s at d1 to 5s at d5. */
  timeLimitSec: number;
}

export interface Template {
  id: string;
  category: Category;
  minDifficulty: Difficulty;
  build: (rng: RNG, d: Difficulty) => RawQuestion;
}

interface RawQuestion {
  en: string;
  hi: string;
  answer: number;
  /** Optional custom distractors; otherwise generated numerically. */
  distractors?: number[];
}

// ------------------------------------------------------------------ helpers

const int = (rng: RNG, min: number, max: number): number =>
  min + Math.floor(rng() * (max - min + 1));

const pick = <T,>(rng: RNG, arr: readonly T[]): T => arr[int(rng, 0, arr.length - 1)] as T;

const shuffle = <T,>(rng: RNG, arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
};

/** Cheap stable hash so the same expression always yields the same id. */
const hashId = (text: string): string => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'bb-' + (h >>> 0).toString(36);
};

/** Scale an operand range with difficulty. */
const range = (d: Difficulty, base: number): number => Math.round(base * (1 + (d - 1) * 0.6));

// ------------------------------------------------------------------ templates

const T_ADD: Template = {
  id: 'arith-add',
  category: 'arithmetic',
  minDifficulty: 1,
  build: (rng, d) => {
    const max = range(d, 20);
    const a = int(rng, 2, max);
    const b = int(rng, 2, max);
    return { en: `${a} + ${b}`, hi: `${a} + ${b}`, answer: a + b };
  },
};

const T_SUB: Template = {
  id: 'arith-sub',
  category: 'arithmetic',
  minDifficulty: 1,
  build: (rng, d) => {
    const max = range(d, 20);
    const a = int(rng, 5, max);
    const b = int(rng, 2, a); // never negative
    return { en: `${a} - ${b}`, hi: `${a} - ${b}`, answer: a - b };
  },
};

const T_MUL: Template = {
  id: 'arith-mul',
  category: 'arithmetic',
  minDifficulty: 2,
  build: (rng, d) => {
    const max = d <= 2 ? 10 : d === 3 ? 15 : d === 4 ? 20 : 25;
    const a = int(rng, 2, max);
    const b = int(rng, 2, max);
    return { en: `${a} × ${b}`, hi: `${a} × ${b}`, answer: a * b };
  },
};

const T_DIV: Template = {
  id: 'arith-div',
  category: 'arithmetic',
  minDifficulty: 2,
  build: (rng, d) => {
    const max = d <= 2 ? 10 : d === 3 ? 12 : 20;
    const b = int(rng, 2, max);          // divisor, never zero
    const answer = int(rng, 2, max);
    const a = b * answer;                 // guarantees an integer result
    return { en: `${a} ÷ ${b}`, hi: `${a} ÷ ${b}`, answer };
  },
};

const T_ORDER: Template = {
  id: 'arith-order',
  category: 'arithmetic',
  minDifficulty: 3,
  build: (rng, d) => {
    const m = range(d, 8);
    const a = int(rng, 2, m);
    const b = int(rng, 2, m);
    const c = int(rng, 2, range(d, 20));
    const plus = rng() < 0.5;
    const answer = plus ? a * b + c : a * b - c;
    const op = plus ? '+' : '−';
    return { en: `${a} × ${b} ${op} ${c}`, hi: `${a} × ${b} ${op} ${c}`, answer };
  },
};

const T_SEQ_LINEAR: Template = {
  id: 'seq-linear',
  category: 'sequence',
  minDifficulty: 1,
  build: (rng, d) => {
    const step = int(rng, 2, range(d, 5));
    const start = int(rng, 1, range(d, 10));
    const terms = [0, 1, 2, 3].map((i) => start + i * step);
    const answer = start + 4 * step;
    const shown = terms.join(', ');
    return {
      en: `${shown}, ?`,
      hi: `${shown}, ?`,
      answer,
      distractors: [answer + step, answer - step, answer + 1],
    };
  },
};

const T_SEQ_QUAD: Template = {
  id: 'seq-quadratic',
  category: 'sequence',
  minDifficulty: 3,
  build: (rng, d) => {
    // differences grow linearly: 2, 6, 12, 20 -> n(n+1)
    const k = int(rng, 1, Math.max(1, Math.round(d / 2)));
    const terms = [1, 2, 3, 4].map((n) => k * n * (n + 1));
    const answer = k * 5 * 6;
    return {
      en: `${terms.join(', ')}, ?`,
      hi: `${terms.join(', ')}, ?`,
      answer,
      distractors: [answer + k * 2, answer - k * 6, answer + k * 10],
    };
  },
};

const T_SEQ_GEOM: Template = {
  id: 'seq-geometric',
  category: 'sequence',
  minDifficulty: 4,
  build: (rng) => {
    const r = pick(rng, [2, 3]);
    const start = int(rng, 1, 5);
    const terms = [0, 1, 2, 3].map((i) => start * r ** i);
    const answer = start * r ** 4;
    return {
      en: `${terms.join(', ')}, ?`,
      hi: `${terms.join(', ')}, ?`,
      answer,
      distractors: [answer + start * r ** 3, answer - start, answer * 2],
    };
  },
};

const T_PCT: Template = {
  id: 'pct-basic',
  category: 'percentage',
  minDifficulty: 2,
  build: (rng, d) => {
    const easy = [10, 20, 25, 50] as const;
    const hard = [5, 12.5, 15, 17.5, 30, 40, 60, 75] as const;
    const pct = d <= 2 ? pick(rng, easy) : pick(rng, [...easy, ...hard]);
    // choose a base that produces a clean integer
    const mult = int(rng, 1, range(d, 6));
    const base = Math.round((100 / pct) * mult * (pct % 1 === 0 ? 1 : 2));
    const answer = Math.round((base * pct) / 100);
    return {
      en: `${pct}% of ${base}`,
      hi: `${base} का ${pct}%`,
      answer,
      distractors: [answer * 2, Math.round(answer / 2), answer + 10],
    };
  },
};

const T_PCT_CHANGE: Template = {
  id: 'pct-change',
  category: 'percentage',
  minDifficulty: 4,
  build: (rng, d) => {
    const pct = pick(rng, [10, 20, 25, 50] as const);
    const base = int(rng, 2, range(d, 8)) * 20;
    const up = rng() < 0.5;
    const delta = Math.round((base * pct) / 100);
    const answer = up ? base + delta : base - delta;
    return {
      en: up ? `${base} increased by ${pct}%` : `${base} decreased by ${pct}%`,
      hi: up ? `${base} में ${pct}% बढ़ोतरी` : `${base} में ${pct}% कमी`,
      answer,
      distractors: [up ? base - delta : base + delta, base, delta],
    };
  },
};

const T_ALGEBRA: Template = {
  id: 'algebra-linear',
  category: 'wordProblem',
  minDifficulty: 3,
  build: (rng, d) => {
    const a = int(rng, 2, range(d, 5));
    const x = int(rng, 2, range(d, 10)); // the single integer solution
    const b = int(rng, 1, range(d, 15));
    const plus = rng() < 0.5;
    const rhs = plus ? a * x + b : a * x - b;
    const op = plus ? '+' : '−';
    return {
      en: `If ${a}x ${op} ${b} = ${rhs}, what is x?`,
      hi: `अगर ${a}x ${op} ${b} = ${rhs} है, तो x क्या है?`,
      answer: x,
      distractors: [x + 1, x - 1, x + a],
    };
  },
};

const T_WORD_RATE: Template = {
  id: 'word-rate',
  category: 'wordProblem',
  minDifficulty: 2,
  build: (rng, d) => {
    const per = int(rng, 2, range(d, 8));
    const units = int(rng, 3, range(d, 9));
    const answer = per * units;
    const item = pick(rng, [
      { en: 'roses', hi: 'गुलाब' },
      { en: 'chocolates', hi: 'चॉकलेट' },
      { en: 'cups of chai', hi: 'चाय के कप' },
      { en: 'photos', hi: 'फ़ोटो' },
    ] as const);
    return {
      en: `Each box holds ${per} ${item.en}. How many in ${units} boxes?`,
      hi: `हर डिब्बे में ${per} ${item.hi} हैं। ${units} डिब्बों में कितने?`,
      answer,
      distractors: [answer + per, answer - per, per + units],
    };
  },
};

const T_WORD_TWOSTEP: Template = {
  id: 'word-twostep',
  category: 'wordProblem',
  minDifficulty: 4,
  build: (rng, d) => {
    const price = int(rng, 3, range(d, 12)) * 5;
    const qty = int(rng, 2, 6);
    const paid = price * qty + int(rng, 1, 4) * 10;
    const answer = paid - price * qty;
    return {
      en: `You buy ${qty} gifts at ${price} each and pay ${paid}. What change do you get?`,
      hi: `${qty} गिफ़्ट ${price}-${price} के ख़रीदे और ${paid} दिए। कितने वापस मिलेंगे?`,
      answer,
      distractors: [answer + price, price * qty, paid - price],
    };
  },
};

const T_ODD_MULTIPLE: Template = {
  id: 'odd-multiple',
  category: 'oddOneOut',
  minDifficulty: 2,
  build: (rng) => {
    const base = pick(rng, [3, 4, 5, 6, 7] as const);
    const good = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3).map((n) => n * base);
    let odd = (good[0] ?? base) + 1;
    while (odd % base === 0) odd += 1;
    return {
      en: `Which does not belong: ${shuffle(rng, [...good, odd]).join(', ')}?`,
      hi: `कौन सा अलग है: ${[...good, odd].join(', ')}?`,
      answer: odd,
      distractors: good,
    };
  },
};

const T_ODD_SQUARE: Template = {
  id: 'odd-square',
  category: 'oddOneOut',
  minDifficulty: 4,
  build: (rng) => {
    const roots = shuffle(rng, [2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
    const good = roots.map((r) => r * r);
    let odd = (good[0] ?? 4) + 2;
    const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));
    while (isSquare(odd)) odd += 1;
    return {
      en: `Which is not a perfect square: ${[...good, odd].join(', ')}?`,
      hi: `कौन सा पूर्ण वर्ग नहीं है: ${[...good, odd].join(', ')}?`,
      answer: odd,
      distractors: good,
    };
  },
};

const T_VISUAL_COUNT: Template = {
  id: 'visual-count',
  category: 'visualLogic',
  minDifficulty: 1,
  build: (rng, d) => {
    const rows = int(rng, 2, Math.min(6, 2 + d));
    const cols = int(rng, 2, Math.min(6, 2 + d));
    const answer = rows * cols;
    return {
      en: `A grid has ${rows} rows and ${cols} columns. How many cells?`,
      hi: `एक ग्रिड में ${rows} लाइनें और ${cols} कॉलम हैं। कुल कितने ख़ाने?`,
      answer,
      distractors: [rows + cols, answer + rows, answer - cols],
    };
  },
};

export const TEMPLATES: readonly Template[] = [
  T_ADD, T_SUB, T_MUL, T_DIV, T_ORDER,
  T_SEQ_LINEAR, T_SEQ_QUAD, T_SEQ_GEOM,
  T_PCT, T_PCT_CHANGE,
  T_ALGEBRA, T_WORD_RATE, T_WORD_TWOSTEP,
  T_ODD_MULTIPLE, T_ODD_SQUARE,
  T_VISUAL_COUNT,
] as const;

// ------------------------------------------------------------------ generator

const TIME_BY_DIFFICULTY: Record<Difficulty, number> = { 1: 12, 2: 10, 3: 9, 4: 7, 5: 5 };

/** Build plausible near-miss distractors when a template does not supply them. */
function makeDistractors(rng: RNG, answer: number): number[] {
  const out = new Set<number>();
  const offsets = [1, -1, 2, -2, 10, -10];
  // Bounded: small answers (0, 1) cannot satisfy every offset, so never spin.
  for (let i = 0; i < 24 && out.size < 3; i++) {
    const off = pick(rng, offsets) * (1 + Math.floor(rng() * 2));
    const cand = answer + off;
    if (cand !== answer && cand >= 0 && Math.abs(cand) <= 10000) out.add(cand);
  }
  for (let offset = 1; out.size < 3 && offset <= 50; offset++) {
    if (answer + offset <= 10000) out.add(answer + offset);
  }
  return [...out];
}

/** Difficulty rises with the round index: round 1-3 -> d1, then every 3 rounds. */
export function difficultyForRound(round: number): Difficulty {
  return Math.min(5, 1 + Math.floor((round - 1) / 3)) as Difficulty;
}

/**
 * Generate one question.
 * `recentIds` is the rolling window (last 40) used to avoid duplicates;
 * we retry up to 8 times, then widen difficulty by one step.
 */
export function generateQuestion(
  rng: RNG,
  difficulty: Difficulty,
  recentIds: ReadonlySet<string> = new Set(),
): Question {
  const eligible = TEMPLATES.filter((t) => t.minDifficulty <= difficulty);
  const pool = eligible.length ? eligible : TEMPLATES;

  for (let attempt = 0; attempt < 8; attempt++) {
    const tpl = pick(rng, pool);
    const raw = tpl.build(rng, difficulty);

    if (!Number.isFinite(raw.answer)) continue;
    if (!Number.isInteger(raw.answer)) continue;
    if (Math.abs(raw.answer) > 10000) continue;

    const id = hashId(`${tpl.id}|${raw.en}`);
    if (recentIds.has(id) && attempt < 7) continue;

    const distractors = [
      ...new Set(
        (raw.distractors ?? makeDistractors(rng, raw.answer)).filter(
          (n) => n !== raw.answer && Number.isInteger(n) && Math.abs(n) <= 10000,
        ),
      ),
    ].slice(0, 3);

    // Top up deterministically. `offset` always advances, so this cannot spin.
    for (let offset = 1; distractors.length < 3; offset++) {
      const cand = raw.answer + offset;
      if (cand !== raw.answer && !distractors.includes(cand)) distractors.push(cand);
      const neg = raw.answer - offset;
      if (distractors.length < 3 && neg >= 0 && !distractors.includes(neg)) distractors.push(neg);
      if (offset > 50) break; // absolute guard
    }
    while (distractors.length < 3) distractors.push(raw.answer + 100 + distractors.length);

    return {
      id,
      text: { en: raw.en, hi: raw.hi },
      answer: raw.answer,
      choices: shuffle(rng, [raw.answer, ...distractors]),
      category: tpl.category,
      difficulty,
      timeLimitSec: TIME_BY_DIFFICULTY[difficulty],
    };
  }

  // Guaranteed fallback so the generator can never return nothing.
  const a = int(rng, 2, 20);
  const b = int(rng, 2, 20);
  const answer = a + b;
  return {
    id: hashId(`fallback|${a}+${b}`),
    text: { en: `${a} + ${b}`, hi: `${a} + ${b}` },
    answer,
    choices: shuffle(rng, [answer, answer + 1, answer - 1, answer + 10]),
    category: 'arithmetic',
    difficulty,
    timeLimitSec: TIME_BY_DIFFICULTY[difficulty],
  };
}

/** Scoring per GAMES.md 11. A wrong answer never subtracts points. */
export function scoreAnswer(opts: {
  correct: boolean;
  remainingMs: number;
  timeLimitSec: number;
  streak: number;
  comboActive: boolean;
}): { points: number; nextStreak: number; comboTriggered: boolean } {
  if (!opts.correct) return { points: 0, nextStreak: 0, comboTriggered: false };

  const base = 100;
  const speed = Math.round(50 * Math.max(0, opts.remainingMs / (opts.timeLimitSec * 1000)));
  const streakBonus = Math.min(100, opts.streak * 10);
  const raw = base + speed + streakBonus;
  const points = opts.comboActive ? Math.round(raw * 1.5) : raw;
  const nextStreak = opts.streak + 1;

  return { points, nextStreak, comboTriggered: nextStreak > 0 && nextStreak % 5 === 0 };
}
