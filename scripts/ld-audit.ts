/**
 * ld-audit.ts — static audit of every long-distance game for the bug classes
 * that made them unplayable.
 *
 * The user's report: "all 17 games have some issues ... in draw game we are
 * unable to draw". Investigating draw-together found three distinct faults,
 * and the same shapes recur across the other games. Rather than fix one and
 * hope, this enumerates the shapes and checks all of them.
 *
 * BUG CLASSES
 *
 *  A. STALE CLOSURE IN A NETWORK HANDLER
 *     rt.on(...) / useSyncedGame's apply is registered once. Anything it
 *     reads from useState is frozen at first render. Draw Together evaluated
 *     `iDraw` (derived from `round`) inside onPointerDown, so after a remote
 *     round change the pen belonged to nobody.
 *     RULE: a handler that gates on turn/round/phase must read a ref.
 *
 *  B. ONE-SIDED START
 *     A "Start" button that only advances the tapper. The partner sits on the
 *     ready screen forever. Draw Together, and anything with a lobby step.
 *     RULE: emit before applying, and let either side press it.
 *
 *  C. HOST-ONLY ACTION WITH NO GUEST PATH
 *     Logic written as `if (isHost)` with no branch for the guest, so the
 *     guest can never trigger it.
 *
 *  D. DERIVED-FROM-STATE ROLE
 *     `const iDraw = isHost === (round % 2 === 1)` is fine for rendering but
 *     wrong inside an event handler unless mirrored to a ref.
 *
 * Run: npx tsx scripts/ld-audit.ts
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const GAMES_DIR = join(process.cwd(), 'src', 'games');

let problems = 0;
const note = (s: string) => console.log(`      ${s}`);

function fail(game: string, msg: string) {
  console.log(`FAIL  ${game}`);
  note(msg);
  problems++;
}

function pass(game: string, msg: string) {
  console.log(`PASS  ${game.padEnd(20)} ${msg}`);
}

/** Strip comments so prose describing a bug does not trip its own rule. */
function code(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\*.*$|\/\/.*$/gm, '');
}

const dirs = readdirSync(GAMES_DIR).filter(
  (d) => d !== '_shared' && statSync(join(GAMES_DIR, d)).isDirectory(),
);

console.log('\n=== LONG-DISTANCE GAME AUDIT ===\n');

interface Report {
  game: string;
  usesRealtime: boolean;
  gatesOnRole: boolean;
  hasRefMirror: boolean;
  startEmitsFirst: boolean | null;
}

const reports: Report[] = [];

for (const dir of dirs.sort()) {
  const files = readdirSync(join(GAMES_DIR, dir)).filter((f) => f.endsWith('.tsx'));
  if (!files.length) continue;

  const src = files
    .map((f) => readFileSync(join(GAMES_DIR, dir, f), 'utf8'))
    .join('\n');
  const body = code(src);

  /**
   * Eight games hold no sync code of their own: they render PromptGame or
   * SimultaneousReveal, and the sync lives in there. Reporting them as
   * "together-only" was wrong and hid them from this audit entirely, so
   * follow the delegation.
   */
  const delegatesTo: string[] = [];
  if (/<PromptGame\b/.test(body)) delegatesTo.push('PromptGame.tsx');
  if (/<SimultaneousReveal\b/.test(body)) delegatesTo.push('SimultaneousReveal.tsx');

  const shared = delegatesTo
    .map((f) => code(readFileSync(join(GAMES_DIR, '_shared', f), 'utf8')))
    .join('\n');
  const full = body + '\n' + shared;

  const usesRealtime =
    full.includes('useSyncedGame') || full.includes('ctx.realtime');
  if (!usesRealtime) {
    pass(dir, 'together-only, no sync to break');
    reports.push({ game: dir, usesRealtime: false, gatesOnRole: false, hasRefMirror: false, startEmitsFirst: null });
    continue;
  }

  // ---- A/D: does an event handler gate on a role derived from state? -------
  // Look for a guard inside an inline handler that references a turn-ish name.
  const roleNames = ['iDraw', 'isMyTurn', 'myTurn', 'turnRef', 'turn', 'round', 'phase'];
  const gatesOnRole = roleNames.some((n) =>
    new RegExp(`if\\s*\\(\\s*!?${n}\\b`).test(full) ||
    new RegExp(`${n}\\s*!==`).test(full),
  );

  // A ref mirror is the fix. Accept any *Ref.current guard.
  const hasRefMirror = /Ref\.current/.test(full);

  if (gatesOnRole && !hasRefMirror) {
    fail(dir, 'gates on a state-derived role with no ref mirror — a remote ' +
              'turn change will not reach the next pointer/tap (bug class A/D)');
  }

  // ---- B: a start button that does not tell the partner --------------------
  let startEmitsFirst: boolean | null = null;
  const startMatch = full.match(/onClick=\{\(\)\s*=>\s*\{([^}]*start[^}]*)\}/i);
  if (startMatch) {
    const inner = startMatch[1] ?? '';
    startEmitsFirst = /emit|dispatch/.test(inner);
    if (!startEmitsFirst) {
      fail(dir, 'a start/begin button applies locally without emitting — ' +
                'the partner stays on the ready screen (bug class B)');
    }
  }

  // ---- C: host-only branch with no guest path ------------------------------
  const hostOnly = /if\s*\(\s*isHost\s*\)/.test(full);
  const hasGuestPath = /isHost\s*\?|!isHost|else/.test(full);
  if (hostOnly && !hasGuestPath) {
    fail(dir, 'has an isHost-only branch with no guest path (bug class C)');
  }

  if (
    (!gatesOnRole || hasRefMirror) &&
    startEmitsFirst !== false &&
    !(hostOnly && !hasGuestPath)
  ) {
    const bits = [];
    if (delegatesTo.length) bits.push(`via ${delegatesTo[0]!.replace('.tsx','')}`);
    if (gatesOnRole) bits.push('role gated + ref mirrored');
    if (startEmitsFirst) bits.push('start emits');
    pass(dir, bits.join(', ') || 'synced');
  }

  reports.push({ game: dir, usesRealtime, gatesOnRole, hasRefMirror, startEmitsFirst });
}

// ---------------------------------------------------------------------------
console.log('\n=== SUMMARY ===');
const ld = reports.filter((r) => r.usesRealtime);
console.log(`  ${ld.length} long-distance games, ${reports.length - ld.length} together-only`);
console.log(`  ${ld.filter((r) => r.gatesOnRole).length} gate on a role`);
console.log(`  ${ld.filter((r) => r.gatesOnRole && r.hasRefMirror).length} of those mirror it to a ref`);

console.log('\n' + '='.repeat(60));
if (problems) {
  console.log(`${problems} PROBLEM(S) FOUND`);
  process.exit(1);
}
console.log('ALL LONG-DISTANCE GAMES PASS THE STRUCTURAL AUDIT');
console.log('='.repeat(60) + '\n');
