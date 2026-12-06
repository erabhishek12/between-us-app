#!/usr/bin/env node
/**
 * merge-titles.mjs — merges your hand-curated titles into the parsed card JSON.
 * Run once. Outputs src/content/between-us.cards.json with YOUR titles and the
 * bilingual prompts/performers from CARD-TASKS.md.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const CARD_TITLES = process.env.CARD_TITLES ?? '/home/user/uploads/between-us.cards.json';
const GENERATED = '/home/user/between-us/src/content/between-us.cards.json';
const OUT = GENERATED;

const titles = JSON.parse(readFileSync(CARD_TITLES));
const genes = JSON.parse(readFileSync(GENERATED));

if (titles.length !== 180 || genes.length !== 180) {
  throw new Error(`Expected 180 on both sides, got titles=${titles.length}, genes=${genes.length}`);
}

const merged = genes.map(base => {
  const over = titles.find(t => t.id === base.id);
  if (!over) return base;
  return { ...base, title: over.title };
});

writeFileSync(OUT, JSON.stringify(merged, null, 2) + '\n');

// Sanity — validate the schema the registry uses at runtime.
const REQUIRED = ['id', 'mode', 'type', 'index', 'cardNumber', 'asset', 'title', 'prompt', 'promptHi', 'performer', 'intensity'];
let bad = 0;
for (const c of merged) {
  for (const k of REQUIRED) if (!(k in c)) { bad++; console.error(c.id, 'missing', k); }
}
const he = merged.filter(c => c.performer === 'he').length;
const she = merged.filter(c => c.performer === 'she').length;
const both = merged.filter(c => c.performer === 'both').length;
console.log(`[merge] OK — 180 cards in ${OUT}`);
console.log(`[merge] missing fields: ${bad}`);
console.log(`[merge] performer split: ${he} [HE] / ${she} [SHE] / ${both} [BOTH]`);
