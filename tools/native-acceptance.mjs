#!/usr/bin/env node
/**
 * native-acceptance.mjs — mechanical checks for the criteria that CAN be
 * verified without a phone. Each check prints PASS/FAIL with evidence.
 *
 * Anything needing a real device (splash timing, keyboard, rotation) is
 * reported as MANUAL so it is never mistaken for verified.
 *
 * Usage: node tools/native-acceptance.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

let pass = 0, fail = 0;
const results = [];
const ok = (name, cond, evidence = '') => {
  if (cond) { pass++; results.push(`PASS  ${name}${evidence ? ' — ' + evidence : ''}`); }
  else { fail++; results.push(`FAIL  ${name}${evidence ? ' — ' + evidence : ''}`); }
};
const manual = (name) => results.push(`MANUAL ${name} — needs a physical device`);

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const srcFiles = walk('src');
const cssFiles = srcFiles.filter((f) => f.endsWith('.css'));
const tsFiles = srcFiles.filter((f) => /\.(ts|tsx)$/.test(f));
const read = (f) => fs.readFileSync(f, 'utf8');

/* ---------------------------------------------------- 1. viewport lock */
const html = read('index.html');
const vp = (html.match(/<meta name="viewport" content="([^"]+)"/) || [])[1] || '';
ok('C6a viewport locks zoom', /user-scalable=no/.test(vp) && /maximum-scale=1/.test(vp), vp.slice(0, 90));
ok('C6b viewport-fit=cover present', /viewport-fit=cover/.test(vp));

/* ------------------------------------------------- 2. hover scoping */
const GUARD = '@media (hover: hover) and (pointer: fine)';
let unscoped = 0, scoped = 0;
for (const f of cssFiles) {
  const src = read(f);
  const stack = [];
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '{') {
      let j = i - 1;
      while (j >= 0 && !'{};'.includes(src[j])) j--;
      const h = src.slice(j + 1, i).trim();
      const parentKf = stack.length && stack[stack.length - 1].kf;
      stack.push({ h, kf: parentKf || /^@(?:-\w+-)?keyframes\b/.test(h) });
    } else if (c === '}') stack.pop();
    else if (src.startsWith(':hover', i)) {
      const guarded = stack.some((s) => s.h.includes('hover: hover'));
      const inKf = stack.some((s) => s.kf);
      let a = i; while (a > 0 && !'{};'.includes(src[a])) a--;
      let b = i; while (b < src.length && !'{}'.includes(src[b])) b++;
      const header = src.slice(a + 1, b).trim();
      const mixed = /:(active|focus|focus-visible|focus-within|checked)\b|\.is-[\w-]+|\[data-state/.test(header);
      if (inKf || guarded || mixed) scoped++; else unscoped++;
      i += 5;
    }
  }
}
ok('C5/C6c every :hover is pointer-qualified', unscoped === 0, `${scoped} scoped, ${unscoped} unscoped`);

/* -------------------------------------------- 3. no native dialogs */
const dialogHits = tsFiles.filter((f) => /(^|[^.\w])(alert|confirm|prompt)\s*\(/.test(read(f)));
ok('C5b no alert/confirm/prompt', dialogHits.length === 0, dialogHits.join(', '));

/* ------------------------------------- 4. svh/dvh always has a fallback */
let orphanViewportUnits = [];
for (const f of cssFiles) {
  const lines = read(f).split('\n');
  lines.forEach((l, i) => {
    if (/(100svh|100dvh)/.test(l)) {
      const prev = (lines[i - 1] || '') + (lines[i - 2] || '');
      const sameLine = /100vh/.test(l);
      if (!/100vh/.test(prev) && !sameLine) orphanViewportUnits.push(`${f}:${i + 1}`);
    }
  });
}
ok('C6d svh/dvh has a 100vh fallback', orphanViewportUnits.length === 0, orphanViewportUnits.join(', ') || 'all covered');

/* ------------------------------ 5. status-bar colour == app surface */
const tokens = read('src/styles/tokens.css');
const lightTop = (tokens.match(/--surface-top:\s*(#[0-9a-fA-F]{6})/) || [])[1];
const darkBlock = tokens.slice(tokens.indexOf(":root[data-theme='dark']"));
const darkTop = (darkBlock.match(/--surface-top:\s*(#[0-9a-fA-F]{6})/) || [])[1];
const lightGrad = (tokens.match(/--screen-bg: linear-gradient\(180deg,\s*(#[0-9a-fA-F]{6})/) || [])[1];
ok('C2 light --surface-top == gradient stop 1', !!lightTop && lightTop === lightGrad, `${lightTop} vs ${lightGrad}`);
const darkGrad = (darkBlock.match(/--screen-bg: linear-gradient\(180deg,\s*(#[0-9a-fA-F]{6})/) || [])[1];
ok('C2 dark  --surface-top == gradient stop 1', !!darkTop && darkTop === darkGrad, `${darkTop} vs ${darkGrad}`);
const htmlTheme = (html.match(/dark \? '(#[0-9A-Fa-f]{6})' : '(#[0-9A-Fa-f]{6})'/) || []);
ok('C2 index.html pre-paint theme colours match tokens',
   htmlTheme[1]?.toLowerCase() === darkTop?.toLowerCase() && htmlTheme[2]?.toLowerCase() === lightTop?.toLowerCase(),
   `${htmlTheme[1]} / ${htmlTheme[2]}`);

/* --------------------------- 6. all vibration funnels through native */
const strayVibrate = tsFiles.filter(
  (f) => !f.endsWith('native.ts') && /navigator\.vibrate\s*\(/.test(read(f))
);
ok('haptics funnelled through src/native.ts', strayVibrate.length === 0, strayVibrate.join(', ') || 'no strays');

/* ------------------------------------ 7. service worker off in native */
const viteCfg = read('vite.config.ts');
ok('SW disabled for native builds', /injectRegister:\s*isNativeBuild/.test(viteCfg));
// Only meaningful when dist/ was produced by `npm run build:native`; a plain
// `npm run build` legitimately registers the worker, and that is the PWA.
const nativeBuilt = fs.existsSync('.capacitor-build') || process.env['CHECK_NATIVE_DIST'] === '1';
const distJs = fs.existsSync('dist/assets')
  ? fs.readdirSync('dist/assets').filter((f) => f.endsWith('.js') && f.startsWith('index')).map((f) => read(path.join('dist/assets', f))).join('')
  : '';
if (nativeBuilt) {
  ok('no SW registration in the native bundle', !/navigator\.serviceWorker\.register|\/sw\.js/.test(distJs));
} else {
  results.push('SKIP  native-bundle SW check — run `npm run build:native` first');
}

/* ----------------------------------- 8. fixed backgrounds not on touch */
/** Strip /* ... *\/ so a commented-out declaration is never mistaken for one. */
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

const fixedAttach = cssFiles.filter((f) => /background-attachment:\s*fixed/.test(stripComments(read(f))));
const guardedFixed = fixedAttach.every((f) => {
  const lines = stripComments(read(f)).split('\n');
  let depth = 0;
  /** Depth of the *contents* of each open guard block. */
  const guards = [];
  let bad = false;
  for (const l of lines) {
    const opens = (l.match(/\{/g) || []).length;
    const closes = (l.match(/\}/g) || []).length;
    depth += opens - closes;
    while (guards.length && depth < guards[guards.length - 1]) guards.pop();
    if (l.includes(GUARD) && opens > 0) guards.push(depth);
    if (/background-attachment:\s*fixed/.test(l)) {
      if (!guards.includes(depth)) bad = true;
    }
  }
  return !bad;
});
ok('C6e no unguarded background-attachment:fixed', guardedFixed, fixedAttach.join(', '));

/* ------------------------------------------ 9. back-layer coverage */
const backLayerUsers = tsFiles.filter((f) => /useBackLayer|pushLayer/.test(read(f)));
ok('C4 back-layer stack is wired', backLayerUsers.length >= 6, `${backLayerUsers.length} components`);

/* ------------------------------------------------ 10. text selection */
const baseCss = read('src/styles/base.css');
ok('C5c chrome text unselectable', /-webkit-user-select:\s*none/.test(baseCss) || /user-select:\s*none/.test(baseCss));
ok('C5d inputs stay selectable', /input[\s\S]{0,200}user-select:\s*text/.test(baseCss));

/* ----------------------------------------------------------- manual */
manual('C1 cold start < 2.5 s');
manual('C2 zero white flash between splash and app');
manual('C3 system bars match in both themes');
manual('C4 back gesture on every screen; modal closes first');
manual('C7 ≤100 ms tap feedback + haptic');
manual('C8 airplane mode');
manual('C9 keyboard never covers input');
manual('C10 rotation/background keeps state');
manual('C11 signed APK installs and updates');
manual('C12 file pick/save/share/login/deep-link matrix');

/* ------------------------------------------------------------ report */
console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed, ${results.length - pass - fail} manual.`);
process.exit(fail ? 1 : 0);
