/**
 * Render every game module server-side through Vite to catch runtime errors
 * that a 200 response cannot: bad imports, top-level throws, undefined
 * constants, malformed content JSON.
 */
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
});

const mods = [
  'src/games/between-us/BetweenUsGame.tsx',
  'src/games/tic-tac-toe/TicTacToeGame.tsx',
  'src/games/connect-four/ConnectFourGame.tsx',
  'src/games/what-was-there/WhatWasThereGame.tsx',
  'src/games/catch-the-feels/CatchTheFeelsGame.tsx',
  'src/games/dots-boxes/DotsBoxesGame.tsx',
  'src/games/heart-match/HeartMatchGame.tsx',
  'src/games/couple-puzzle/CouplePuzzleGame.tsx',
  'src/games/love-dice/DiceGame.tsx',
  'src/games/spin-the-heart/SpinTheHeartGame.tsx',
  'src/games/_shared/PromptGame.tsx',
  'src/games/_shared/GameSocial.tsx',
  'src/games/_shared/usePlayerNames.ts',
  'src/games/_shared/useGameChannel.ts',
  'src/domain/sentence.ts',
  'src/domain/catchItems.ts',
  'src/domain/stickers.ts',
  'src/services/couple.ts',
  'src/components/GuideDiagram.tsx',
  'src/components/UpdatePrompt.tsx',
  'src/components/Icon.tsx',
  'src/screens/Tour.tsx',
];

let pass = 0, fail = 0;
for (const m of mods) {
  try {
    const mod = await server.ssrLoadModule('/' + m);
    const exportCount = Object.keys(mod).length;
    if (exportCount === 0) throw new Error('no exports');
    pass++;
    console.log(`PASS  ${m}  (${exportCount} export${exportCount > 1 ? 's' : ''})`);
  } catch (e) {
    fail++;
    console.log(`FAIL  ${m}`);
    console.log(`      ${String(e.message).split('\n')[0].slice(0, 130)}`);
  }
}

await server.close();
console.log('\n' + '='.repeat(60));
console.log(fail === 0 ? `ALL ${pass} MODULES LOAD CLEANLY` : `${fail} FAILED, ${pass} passed`);
console.log('='.repeat(60) + '\n');
process.exit(fail ? 1 : 0);
