import { mulberry32, shuffle } from '@/domain/rng';
import { registry } from '@/games/between-us/engine/registry';
import { buildDrawPile } from '@/games/between-us/engine/deck';
import { createConditionState, shouldTrigger, trigger, advance, MAX_PER_SESSION } from '@/games/between-us/engine/conditionEngine';

// ---- condition pacing: 200 simulated 20-card sessions ----
let violBefore4 = 0, violConsecutive = 0, violRepeat = 0, violMax = 0;
const counts: number[] = [];

for (let s = 0; s < 200; s++) {
  const rng = mulberry32(1000 + s);
  const conds = registry.byMode('sensual').filter(c => c.type === 'condition').map(c => c.id);
  let cs = createConditionState(shuffle(conds, rng));
  const firedAt: number[] = [];
  const firedIds: string[] = [];

  for (let card = 1; card <= 20; card++) {
    if (shouldTrigger(cs, rng)) {
      const r = trigger(cs);
      if (r) { cs = r.state; firedAt.push(card); firedIds.push(r.card.id); }
    } else {
      cs = advance(cs).state;
    }
  }
  if (firedAt.some(c => c < 4)) violBefore4++;
  for (let i = 1; i < firedAt.length; i++) if (firedAt[i]! - firedAt[i-1]! < 3) violConsecutive++;
  if (new Set(firedIds).size !== firedIds.length) violRepeat++;
  if (firedAt.length > MAX_PER_SESSION) violMax++;
  counts.push(firedAt.length);
}
const mean = counts.reduce((a,b)=>a+b,0)/counts.length;
console.log('=== CONDITION PACING (200 x 20-card sessions) ===');
console.log('  before card 4      :', violBefore4, violBefore4===0?'PASS':'FAIL');
console.log('  consecutive        :', violConsecutive, violConsecutive===0?'PASS':'FAIL');
console.log('  repeated in session:', violRepeat, violRepeat===0?'PASS':'FAIL');
console.log('  over max (3)       :', violMax, violMax===0?'PASS':'FAIL');
console.log('  mean per session   :', mean.toFixed(2), (mean>=1.5&&mean<=2.5)?'PASS (1.5-2.5)':'CHECK');

// ---- base progression ----
console.log('\n=== BASE PROGRESSION ===');
let ordered = true, allShuffled = 0;
for (let s = 0; s < 50; s++) {
  const rng = mulberry32(7000 + s);
  const pile = buildDrawPile('soft', rng);
  const bases = pile.map(id => registry.get(id)!.base);
  for (let i = 1; i < bases.length; i++) if (bases[i]! < bases[i-1]!) ordered = false;
  const firstTen = pile.slice(0,10).join();
  const natural = registry.byMode('soft').filter(c=>c.base===1).map(c=>c.id).join();
  if (firstTen !== natural) allShuffled++;
}
console.log('  bases never go backwards :', ordered ? 'PASS' : 'FAIL');
console.log('  base 1 shuffled          :', allShuffled + '/50 sessions differ from natural order');

const rng2 = mulberry32(42);
const p = buildDrawPile('soft', rng2);
console.log('  pile length              :', p.length, p.length===50?'PASS':'FAIL');
console.log('  first 10 (all base 1)    :', p.slice(0,10).map(id=>registry.get(id)!.base).join(','));
console.log('  sample order             :', p.slice(0,5).join(' '));

// determinism
const a = buildDrawPile('wild', mulberry32(99)).join();
const b = buildDrawPile('wild', mulberry32(99)).join();
console.log('  same seed -> same pile   :', a===b ? 'PASS' : 'FAIL');
