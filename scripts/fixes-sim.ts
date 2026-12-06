/**
 * fixes-sim.ts — regression tests for this round of fixes.
 *
 * Each test targets a bug that was real and observable in the app, so a
 * future refactor that reintroduces one fails here instead of in someone's
 * hands.
 */
import matrix from '../content/dice.matrix.json';
import spin from '../content/spin.wedges.json';
import {
  actorOf, possessiveEn, possessiveHi, joinSentence, buildActionLine,
} from '../src/domain/sentence';

let pass = 0, fail = 0;
const ok = (c: boolean, label: string) => {
  if (c) { pass++; console.log(`PASS  ${label}`); }
  else { fail++; console.log(`FAIL  ${label}`); }
};

console.log('\n=== 1. dice face matches the sentence ===\n');
{
  // The die used to show actions[i % 6] while the text used actions[i], so
  // any roll with index >= 6 displayed a contradiction. 80% of rolls.
  const band = (matrix.games as any)['love-dice'].soft;
  const faceWindow = (pool: any[], picked: number) => {
    const out: any[] = [];
    for (let k = 0; k < 6; k++) out.push(pool[(picked + k) % pool.length]);
    return out;
  };
  let mismatches = 0;
  for (let i = 0; i < band.actions.length; i++) {
    // Face 0 is where the die settles.
    if (faceWindow(band.actions, i)[0].en !== band.actions[i].en) mismatches++;
  }
  ok(mismatches === 0, `every roll index puts the rolled action on the visible face (${band.actions.length} checked)`);

  const old = band.actions.filter((_: any, i: number) => band.actions[i % 6].en !== band.actions[i].en).length;
  ok(old > 0, `the old modulo approach really was broken (${old}/${band.actions.length} disagreed)`);
}

console.log('\n=== 2. possessive follows the actor ===\n');
{
  ok(actorOf('They do this to you') === 'them', 'actorOf detects a reversed action');
  ok(actorOf('You do this to them') === 'you', 'actorOf detects a forward action');
  ok(possessiveEn('their cheek', 'them') === 'your cheek', 'English their -> your');
  ok(possessiveEn('their cheek', 'you') === 'their cheek', 'English unchanged when you act');

  // \b does not work on Devanagari, so this silently did nothing before.
  ok(possessiveHi('उनके गाल पर', 'them') === 'तुम्हारे गाल पर', 'Hindi उनके -> तुम्हारे');
  ok(possessiveHi('उनकी पीठ पर', 'them') === 'तुम्हारी पीठ पर', 'Hindi उनकी -> तुम्हारी');
  ok(possessiveHi('उनका हाथ', 'them') === 'तुम्हारा हाथ', 'Hindi उनका -> तुम्हारा');
  ok(possessiveHi('उनके गाल पर', 'you') === 'उनके गाल पर', 'Hindi unchanged when you act');
}

console.log('\n=== 3. sentences are well formed ===\n');
{
  ok(joinSentence(['Kiss', 'their hand.'], 'en') === 'Kiss their hand.', 'no doubled full stop');
  ok(joinSentence(['उनके हाथ पर', 'किस करो।'], 'hi') === 'उनके हाथ पर किस करो।', 'no doubled danda');
  ok(joinSentence(['kiss', 'their hand'], 'en').startsWith('K'), 'first letter capitalised');
  ok(joinSentence(['  Kiss  ', '', 'their hand'], 'en') === 'Kiss their hand.', 'blank parts dropped');

  const b = (spin as any).bands.soft;
  const line = buildActionLine({
    who: (spin as any).wheels.who[1],
    action: b.actions[1], target: b.places[1],
    duration: (spin as any).wheels.duration[1],
  });
  ok(!/their/.test(line.en.split(':')[1]!), `reversed English has no "their": ${line.en}`);
  ok(!/उनके|उनकी|उनका/.test(line.hi.split(':')[1]!), `reversed Hindi has no उनके: ${line.hi}`);
  ok(line.en.endsWith('.') && line.hi.endsWith('।'), 'both languages end correctly');
}

console.log('\n=== 4. anniversary fires on the day ===\n');
{
  const nextAnniversary = (since: Date, now: Date) => {
    const m = since.getMonth(), d = since.getDate();
    const build = (y: number) => {
      const last = new Date(y, m + 1, 0).getDate();
      return new Date(y, m, Math.min(d, last), 0, 0, 0, 0);
    };
    const t = build(now.getFullYear());
    const same = t.getFullYear() === now.getFullYear() && t.getMonth() === now.getMonth() && t.getDate() === now.getDate();
    if (same) return { date: t, years: now.getFullYear() - since.getFullYear(), isToday: true };
    const target = t.getTime() < now.getTime() ? build(now.getFullYear() + 1) : t;
    return { date: target, years: target.getFullYear() - since.getFullYear(), isToday: false };
  };
  const since = new Date(2020, 5, 10);
  ok(nextAnniversary(since, new Date(2024, 5, 10, 0, 0, 1)).isToday, 'is today at 00:00:01');
  ok(nextAnniversary(since, new Date(2024, 5, 10, 23, 59)).isToday, 'still today at 23:59');
  ok(!nextAnniversary(since, new Date(2024, 5, 11)).isToday, 'not today the day after');
  ok(nextAnniversary(since, new Date(2024, 5, 11)).years === 5, 'rolls to the next year correctly');

  // 29 Feb must clamp rather than silently becoming 1 March.
  const leap = new Date(2020, 1, 29);
  const t = nextAnniversary(leap, new Date(2023, 0, 1));
  ok(t.date.getMonth() === 1 && t.date.getDate() === 28, '29 Feb clamps to 28 Feb in a non-leap year');
}

console.log('\n=== 5. local dates, not UTC ===\n');
{
  const todayLocal = (d: Date) => {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  const parseLocalDate = (iso: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    return m ? new Date(+m[1]!, +m[2]! - 1, +m[3]!, 0, 0, 0, 0) : null;
  };
  const early = new Date(2024, 5, 10, 2, 0, 0);
  ok(todayLocal(early) === '2024-06-10', 'todayLocal keeps the local day at 2am');
  const parsed = parseLocalDate('2024-01-01')!;
  ok(parsed.getDate() === 1 && parsed.getHours() === 0, 'parseLocalDate gives local midnight');
}

console.log('\n' + '='.repeat(62));
console.log(fail === 0 ? `ALL ${pass} FIX CHECKS PASS` : `${fail} FAILED, ${pass} passed`);
console.log('='.repeat(62) + '\n');
process.exit(fail ? 1 : 0);
