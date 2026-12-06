/**
 * game-audit.mts — import every game THROUGH VITE and inspect what it exports.
 *
 * Why through Vite
 * ----------------
 * A plain `tsx` import cannot evaluate these modules: they import CSS, which
 * Node has no loader for. Stubbing CSS with a custom resolver is fragile and
 * did not take. Vite already knows how to transform every import in this
 * project, so running its SSR module runner is both simpler and closer to
 * what the browser actually does — the same alias config, the same
 * transforms, the same content JSON.
 *
 * What this catches that nothing else does
 * ----------------------------------------
 * Every other check verifies a proxy. tsc checks types. The route check asks
 * an SPA that returns 200 for any path. The chunk check looks for files.
 * None of them EXECUTE a game module.
 *
 * So a game could be registered, typed, chunked and routable while its
 * default export is missing a field GameHost reads, and the suite would stay
 * green. That is the exact shape of every bug reported in this project: the
 * layer being verified was not the layer that was broken.
 *
 * Run: npx vite-node scripts/game-audit.mts
 *   (or: node --import tsx scripts/run-game-audit.mts)
 */

import { createServer } from 'vite';
import { readFileSync } from 'node:fs';

interface Meta {
  id: string;
  name: { en: string; hi: string };
  icon: string;
  supportedModes: readonly string[];
  bands?: readonly string[];
  minPlayers: number;
  maxPlayers: number;
  View: unknown;
}

let failures = 0;
const fail = (m: string) => { console.log(`FAIL  ${m}`); failures++; };
const pass = (m: string) => console.log(`PASS  ${m}`);

const BANDS = ['soft', 'sensual', 'wild'];
const MODES = ['together', 'long-distance'];

async function main() {
  const reg = readFileSync('src/games/registry.ts', 'utf8');
  const ids = [...new Set([...reg.matchAll(/id:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]!))].sort();
  const loaders = Object.fromEntries(
    [...reg.matchAll(/'([a-z0-9-]+)':\s*\(\)\s*=>\s*import\('([^']+)'\)/g)].map((m) => [m[1]!, m[2]!]),
  );

  const server = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
    logLevel: 'error',
  });

  console.log(`\n=== IMPORTING ALL ${ids.length} GAMES THROUGH VITE ===\n`);

  const metas: Meta[] = [];

  for (const id of ids) {
    const rel = loaders[id];
    if (!rel) { fail(`${id}: no loader entry in gameLoaders`); continue; }

    const spec = '/src/games/' + rel.replace(/^\.\//, '');
    let mod: { default?: unknown };
    try {
      mod = await server.ssrLoadModule(spec) as { default?: unknown };
    } catch (e) {
      fail(`${id}: module threw on import — ${(e instanceof Error ? e.message : String(e)).split('\n')[0]}`);
      continue;
    }

    const d = mod.default as Meta | undefined;
    if (!d) { fail(`${id}: no default export — GameHost would render nothing`); continue; }

    const p: string[] = [];
    if (d.id !== id) p.push(`default.id '${d.id}' != registry '${id}'`);
    if (!d.name?.en) p.push('name.en missing');
    if (!d.name?.hi) p.push('name.hi missing — the Hindi UI would show a blank title');
    if (!d.icon) p.push('icon missing');
    if (typeof d.View !== 'function') p.push('View is not a component');
    if (!Array.isArray(d.supportedModes) || !d.supportedModes.length) p.push('supportedModes empty');
    else for (const m of d.supportedModes) if (!MODES.includes(m)) p.push(`unknown mode '${m}'`);
    if (d.bands) for (const b of d.bands) if (!BANDS.includes(b)) p.push(`unknown band '${b}'`);
    if (d.minPlayers !== 2 || d.maxPlayers !== 2) p.push(`players ${d.minPlayers}-${d.maxPlayers}, expected 2-2`);

    if (p.length) fail(`${id}: ${p.join('; ')}`);
    else {
      metas.push(d);
      pass(`${id.padEnd(20)} ${d.supportedModes.join('+').padEnd(26)}${d.bands ? d.bands.length + ' bands' : '—'}`);
    }
  }

  await server.close();

  console.log('\n=== CROSS-CHECKS ===\n');

  const dup = (xs: string[]) => xs.filter((v, i, a) => a.indexOf(v) !== i);

  const dupIds = dup(metas.map((m) => m.id));
  dupIds.length ? fail(`duplicate ids: ${dupIds.join(', ')}`) : pass('all ids unique');

  const dupNames = dup(metas.map((m) => m.name.en));
  dupNames.length ? fail(`duplicate names: ${dupNames.join(', ')}`) : pass('all English names unique');

  const noHi = metas.filter((m) => m.name.hi === m.name.en);
  noHi.length
    ? fail(`identical en/hi names: ${noHi.map((m) => m.id).join(', ')}`)
    : pass('every game has a real Hindi name');

  const ld = metas.filter((m) => m.supportedModes.includes('long-distance'));
  const banded = metas.filter((m) => m.bands?.length);
  console.log(`      ${ld.length}/${metas.length} playable long distance`);
  console.log(`      ${banded.length}/${metas.length} have heat bands`);

  console.log('\n' + '='.repeat(62));
  if (failures) {
    console.log(`${failures} PROBLEM(S) FOUND`);
    process.exit(1);
  }
  console.log(`ALL ${metas.length} GAMES EXPORT A VALID, COMPLETE MODULE`);
  console.log('='.repeat(62) + '\n');
}

void main();
