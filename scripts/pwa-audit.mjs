/**
 * pwa-audit.mjs — checks the PWA update pipeline can actually work.
 *
 * Every one of these has a specific failure it prevents. They run against
 * the BUILT output, because the whole point is what ships.
 */
import { readFileSync, existsSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (c, l) => { if (c) { pass++; console.log(`PASS  ${l}`); } else { fail++; console.log(`FAIL  ${l}`); } };

if (!existsSync('dist/sw.js')) {
  console.error('\n  No dist/. Run `npm run build` first.\n');
  process.exit(1);
}

const sw = readFileSync('dist/sw.js', 'utf8');
const html = readFileSync('dist/index.html', 'utf8');
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8'));
const cfg = readFileSync('vite.config.ts', 'utf8');

console.log('\n=== service worker ===\n');

// If skipWaiting runs on install, the new build activates before the user
// ever sees the prompt — the update card becomes decorative.
const gated = /addEventListener\("message"[\s\S]{0,120}SKIP_WAITING[\s\S]{0,60}skipWaiting\(\)/.test(sw);
ok(gated, 'skipWaiting is gated behind a SKIP_WAITING message, not called on install');

const bareSkip = /(^|[;{)])\s*self\.skipWaiting\(\)/m.test(sw.replace(/addEventListener\("message"[\s\S]{0,200}?\}\)/, ''));
ok(!bareSkip, 'no unconditional skipWaiting outside the listener');

ok(sw.includes('clientsClaim()'), 'clientsClaim present so the new worker controls the page immediately');
ok(/cleanupOutdatedCaches|cleanupOutdated/.test(sw), 'outdated precaches are cleaned on activate');
ok(sw.includes('precacheAndRoute') || sw.includes('precache'), 'precache manifest is wired');

console.log('\n=== registration ===\n');
ok(cfg.includes("registerType: 'prompt'"), "registerType is 'prompt', so updates never reload without consent");
ok(!html.includes('registerSW.js'), 'no auto-injected registerSW script (the app registers itself)');

const bundles = readFileSync('dist/index.html', 'utf8').match(/assets\/[\w.-]+\.js/g) ?? [];
ok(bundles.length > 0, 'index.html references hashed bundles');

console.log('\n=== caching rules ===\n');
const rule = (src) => vercel.headers.find((h) => h.source === src);
const cc = (h) => h?.headers.find((x) => x.key === 'Cache-Control')?.value ?? '';

// A cached index.html points at old hashed bundles and hides the new sw.js.
// This is THE way a PWA gets permanently stuck on an old version.
const htmlRule = vercel.headers.find((h) => /html/.test(h.source));
ok(!!htmlRule && /max-age=0|no-cache|must-revalidate/.test(cc(htmlRule)),
   'HTML must revalidate, so a new build is always discoverable');

ok(/max-age=0|must-revalidate/.test(cc(rule('/sw.js'))), 'sw.js is not cached');
ok(/max-age=0|must-revalidate/.test(cc(rule('/manifest.webmanifest'))), 'manifest is not cached');
ok(/immutable/.test(cc(rule('/assets/(.*)\\.(js|css)'))), 'hashed assets are cached hard');

console.log('\n=== API safety ===\n');
// Serving a cached auth token or note list is a correctness bug.
ok(/NetworkOnly/.test(cfg), 'a NetworkOnly rule exists for API traffic');
const lines = cfg.split('\n');
const signedAt = lines.findIndex((l) => l.includes('object') && l.includes('sign'));
// The catch-all is the supabase urlPattern that is NOT the signed-storage one.
const catchAllAt = lines.findIndex((l, i) =>
  i !== signedAt && l.includes('urlPattern') && l.includes('supabase'));

ok(signedAt > 0 && catchAllAt > signedAt,
   'the signed-storage rule comes BEFORE the catch-all, or user photos would never cache');

// Workbox takes the FIRST matching route, so the catch-all must be the one
// that ends up NetworkOnly.
const afterCatchAll = lines.slice(catchAllAt, catchAllAt + 4).join(' ');
ok(/NetworkOnly/.test(afterCatchAll),
   'the catch-all Supabase rule is NetworkOnly, so auth and DB are never served stale');

console.log('\n=== installability ===\n');
const man = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'));
ok(man.display === 'standalone', 'display is standalone');
ok(man.start_url === '/', 'start_url is set');
ok(man.icons.some((i) => i.sizes === '192x192'), '192 icon present (Bubblewrap requires it)');
ok(man.icons.some((i) => i.sizes === '512x512'), '512 icon present (Play requires it)');
ok(man.icons.some((i) => i.purpose === 'maskable'), 'a maskable icon exists');

console.log('\n' + '='.repeat(60));
console.log(fail === 0 ? `ALL ${pass} PWA CHECKS PASS` : `${fail} FAILED, ${pass} passed`);
console.log('='.repeat(60) + '\n');
process.exit(fail ? 1 : 0);
