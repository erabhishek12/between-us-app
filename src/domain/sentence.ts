/**
 * sentence.ts — assembling procedural prompts into real sentences.
 *
 * THE PROBLEM
 * -----------
 * Games like Spin the Heart and the dice build a line by concatenating parts
 * from separate pools. The target pool is written from one point of view —
 * "their cheek", "उनके गाल पर" — but the actor is chosen independently. So
 * when the wheel landed on "They do this to you" the sentence still read
 * "Hug tightly their cheek", which is wrong in both languages and is exactly
 * the "sentence is not meaningful" complaint.
 *
 * Concatenation also produced things like
 *     "Compliment their back with your eyes closed."
 * because a modifier written for one action was appended to another.
 *
 * WHAT THIS DOES
 * --------------
 * Rewrites the possessive to match the actor, capitalises, and punctuates
 * once. It is deliberately small and rule-based: the content stays in JSON,
 * this only repairs the seams between the pieces.
 */

export type Actor = 'you' | 'them' | 'both' | 'other';

/**
 * Which way the action runs.
 *
 * The `who` wheel has ten entries and only two of them flip the direction.
 * Anything else ("winner decides", "your choice") leaves the target as
 * written, because the pair resolves it between themselves.
 */
export function actorOf(whoEn: string): Actor {
  const s = whoEn.toLowerCase();
  if (s.startsWith('you do this')) return 'you';
  if (s.startsWith('they do this')) return 'them';
  if (s.startsWith('both')) return 'both';
  return 'other';
}

/**
 * Swap the English possessive so it matches who is acting.
 *
 * Pools are authored as "their X". If THEY are acting on YOU it has to
 * become "your X".
 */
export function possessiveEn(target: string, actor: Actor): string {
  if (actor !== 'them') return target;
  return target
    .replace(/\btheir\b/g, 'your')
    .replace(/\bthem\b/g, 'you')
    .replace(/\bthey\b/g, 'you');
}

/**
 * The same for Hindi.
 *
 * उनके / उनकी / उनका all mean "their" and each has to become the matching
 * तुम्हारे / तुम्हारी / तुम्हारा. Gender and case are carried by the ending,
 * so the endings must be mapped individually rather than with one rule.
 */
export function possessiveHi(target: string, actor: Actor): string {
  if (actor !== 'them') return target;

  /*
   * No \b here — that was a real bug.
   *
   * \b is defined against [A-Za-z0-9_]. Every Devanagari codepoint counts as
   * a non-word character to it, so /\bउनके\b/ can never match anything and
   * the whole Hindi rewrite silently did nothing while the English half
   * worked. The result was a line that said "your cheek" in English and
   * "their cheek" in Hindi.
   *
   * Whitespace or string edge is the correct boundary for Devanagari.
   */
  const swap = (src: string, from: string, to: string) =>
    src.replace(new RegExp(`(^|\\s)${from}(?=\\s|$|[,.।!?])`, 'g'), `$1${to}`);

  let out = target;
  out = swap(out, 'उनके', 'तुम्हारे');
  out = swap(out, 'उनकी', 'तुम्हारी');
  out = swap(out, 'उनका', 'तुम्हारा');
  out = swap(out, 'उन्हें', 'तुम्हें');
  out = swap(out, 'उनको', 'तुमको');
  return out;
}

/** Uppercase the first letter without disturbing the rest. */
function capitalise(s: string): string {
  return s.length ? s[0]!.toUpperCase() + s.slice(1) : s;
}

/**
 * Join parts into one clean sentence.
 *
 * Empty parts are dropped, whitespace is collapsed, and terminal punctuation
 * is applied once. Previously each game appended its own "." or "।", so a
 * part that already ended in one produced ".." or "।।".
 */
export function joinSentence(parts: (string | null | undefined)[], lang: 'en' | 'hi'): string {
  const body = parts
    .map((p) => (p ?? '').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?।])/g, '$1');

  if (!body) return '';

  const stop = lang === 'hi' ? '।' : '.';
  const cleaned = body.replace(/[.।]+$/, '');
  return capitalise(cleaned) + stop;
}

/**
 * Build one procedural line: actor, action, target, duration.
 *
 * The actor is rendered as its own clause followed by a colon, because
 * folding it into the sentence ("You kiss their hand") reads worse in Hindi
 * than keeping the instruction separate.
 */
export function buildActionLine(
  opts: {
    who?: { en: string; hi: string } | null;
    action: { en: string; hi: string };
    target?: { en: string; hi: string } | null;
    duration?: { en: string; hi: string } | null;
  },
): { en: string; hi: string } {
  const actor = opts.who ? actorOf(opts.who.en) : 'other';

  const targetEn = opts.target ? possessiveEn(opts.target.en, actor) : null;
  const targetHi = opts.target ? possessiveHi(opts.target.hi, actor) : null;

  // English: verb, target, duration.
  const en = joinSentence([opts.action.en, targetEn, opts.duration?.en], 'en');
  // Hindi puts the object before the verb, which is why the order differs.
  const hi = joinSentence([targetHi, opts.action.hi, opts.duration?.hi], 'hi');

  return {
    en: opts.who ? `${opts.who.en}: ${en}` : en,
    hi: opts.who ? `${opts.who.hi}: ${hi}` : hi,
  };
}
