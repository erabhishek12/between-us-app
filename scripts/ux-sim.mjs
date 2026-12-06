/**
 * ux-sim — guards this round's fixes.
 *
 *   1. Games must name the players, never "Player A" / "Player B".
 *   2. Competitive games must end with a visible winner (name + photo).
 *   3. Long-press must not start a text selection, but inputs and the room
 *      code must stay selectable.
 *   4. Copying must not depend on navigator.clipboard, which does not exist
 *      over plain http.
 *   5. Stickers must be auto-detected, with category support.
 */
import fs from 'node:fs';

let pass = 0, fail = 0;
const ok = (n, c) => { if (c) { pass++; console.log(`PASS  ${n}`); } else { fail++; console.log(`FAIL  ${n}`); } };
const read = (p) => fs.readFileSync(p, 'utf8');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

console.log('\n=== 1. no hardcoded Player A / Player B ===\n');
const gameFiles = fs.readdirSync('src/games', { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== '_shared')
  .flatMap((d) => fs.readdirSync(`src/games/${d.name}`)
    .filter((f) => f.endsWith('.tsx'))
    .map((f) => `src/games/${d.name}/${f}`));

for (const f of gameFiles) {
  const src = strip(read(f));
  const bad = /`Player \$\{|'Player A'|"Player A"|खिलाड़ी \$\{/.test(src);
  if (bad) ok(`${f.split('/')[2]} names players instead of letters`, false);
}
ok('no game renders a literal "Player A/B" label',
   !gameFiles.some((f) => /`Player \$\{|खिलाड़ी \$\{/.test(strip(read(f)))));

console.log('\n=== 2. winner screen ===\n');
const wb = read('src/games/_shared/WinnerBanner.tsx');
ok('WinnerBanner exists', wb.length > 0);
ok('it shows the winner photo', /avatarSrc\(winnerProfile\)/.test(wb));
ok('it shows the winner name', /names\[winner\]/.test(wb));
ok('it plays a victory sound', /sound\.play\('victory'\)/.test(wb));
ok('it fires confetti pops', /confetti-pop/.test(wb));
ok('it celebrates only once', /played\.current/.test(wb));
ok('it handles a draw', /isDraw/.test(wb));

const sfx = read('src/services/sound.ts');
for (const id of ['victory', 'confetti-pop', 'good-game']) {
  ok(`sfx "${id}" is defined and typed`,
     new RegExp(`'${id}'`).test(sfx) && new RegExp(`'${id}':|\\b${id}:`).test(sfx));
}

for (const [g, file] of [
  ['tic-tac-toe', 'src/games/tic-tac-toe/TicTacToeGame.tsx'],
  ['brain-battle', 'src/games/brain-battle/BrainBattleGame.tsx'],
  ['connect-four', 'src/games/connect-four/ConnectFourGame.tsx'],
  ['dots-boxes', 'src/games/dots-boxes/DotsBoxesGame.tsx'],
]) {
  ok(`${g} uses WinnerBanner`, /WinnerBanner/.test(read(file)));
  ok(`${g} resolves real names`, /usePlayerNames|seats\.|names\./.test(read(file)));
}

const gh = read('src/screens/GameHost.tsx');
ok('SessionEnd shows a winner when seat scores exist', /hasSeatScores/.test(gh));
ok('SessionEnd shows solo points too', /sc\?\.\['you'\]/.test(gh));

console.log('\n=== 3. selection behaviour ===\n');
const base = read('src/styles/base.css');
ok('body disables text selection', /body\s*\{[\s\S]*?user-select:\s*none/.test(base));
ok('iOS callout is suppressed', /-webkit-touch-callout:\s*none/.test(base));
ok('inputs stay selectable', /input,[\s\S]{0,120}user-select:\s*text/.test(base));
ok('a .select-text opt-in exists', /\.select-text/.test(base));
ok('images cannot be dragged out', /-webkit-user-drag:\s*none/.test(base));
ok('room code opts back in', /select-text/.test(read('src/screens/Room.tsx')));

console.log('\n=== 4. copy works off https ===\n');
const clip = read('src/services/clipboard.ts');
ok('a copyText helper exists', /export async function copyText/.test(clip));
ok('it falls back to execCommand', /execCommand\('copy'\)/.test(clip));
ok('it reports success honestly', /return ok;/.test(clip));
for (const f of ['src/screens/Room.tsx', 'src/screens/Us.tsx']) {
  ok(`${f.split('/').pop()} uses copyText`, /copyText\(/.test(read(f)));
  ok(`${f.split('/').pop()} no longer calls clipboard directly`,
     !/navigator\.clipboard/.test(strip(read(f))));
}

console.log('\n=== 5. stickers auto-detect ===\n');
const plug = read('plugins/stickers-plugin.mjs');
ok('plugin regenerates on build', /buildStart\(\)/.test(plug));
ok('plugin watches the folder at dev time', /configureServer/.test(plug));
ok('plugin reloads the client on change', /full-reload/.test(plug));
ok('plugin avoids a write loop', /prev !== next/.test(plug));
ok('plugin reads categories from subfolders', /subdirs/.test(plug));
ok('vite.config registers the plugin', /stickersPlugin\(\)/.test(read('vite.config.ts')));

const dom = read('src/domain/stickers.ts');
ok('domain exposes categories', /STICKER_CATEGORIES/.test(dom));
ok('domain filters empty categories', /STICKERS\.some/.test(dom));
ok('domain can list one category', /export function stickersIn/.test(dom));

const gs = read('src/games/_shared/GameSocial.tsx');
ok('tray uses the shared picker', /StickerPicker/.test(gs));
const sp = read('src/components/StickerPicker.tsx');
ok('picker renders category tabs', /role="tab"/.test(sp));
ok('tabs hidden when only one category', /STICKER_CATEGORIES\.length > 1/.test(sp));
ok('chat uses the same picker', /StickerPicker/.test(read('src/screens/Chat.tsx')));
ok('tray no longer tells users to run a command',
   !/npm run stickers/.test(gs));

const css = read('src/components/stickerPicker.module.css');
for (const c of ['panel', 'tabs', 'tab', 'tabOn', 'grid', 'cell']) {
  ok(`picker css defines .${c}`, new RegExp(`\\.${c}\\b`).test(css));
}

console.log('\n' + '='.repeat(60));
console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} UX CHECKS PASS`);
console.log('='.repeat(60) + '\n');
process.exit(fail ? 1 : 0);
