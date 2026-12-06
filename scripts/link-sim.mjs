/**
 * link-sim — guards the "stuck on connecting/waiting" class of bug.
 *
 * Three real faults shipped here, all invisible to tsc and to every other
 * sim in the suite:
 *
 *   1. onPresence() did not replay its cached value, so a subscriber that
 *      arrived after the single presence 'sync' never heard anything.
 *   2. The CHANNEL_ERROR / TIMED_OUT branches of subscribe() cleared the
 *      join timeout without settling the promise, so join() hung forever
 *      and no error ever surfaced.
 *   3. `connected` was read from a getter on a referentially stable object,
 *      so nothing re-rendered when the socket opened.
 *
 * These are all "the code is correct but never runs again" bugs, which is
 * exactly what a type checker cannot see.
 */
import fs from 'node:fs';

let pass = 0, fail = 0;
const ok = (name, cond) => {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name}`); }
};

const rt = fs.readFileSync('src/services/realtime.ts', 'utf8');
const ugr = fs.readFileSync('src/screens/useGameRoom.ts', 'utf8');
const usg = fs.readFileSync('src/games/_shared/useSyncedGame.ts', 'utf8');
const gm = fs.readFileSync('src/games/_shared/GameModule.ts', 'utf8');

console.log('\n=== 1. presence replays to late subscribers ===\n');
const onPres = rt.slice(rt.indexOf('onPresence(handler'), rt.indexOf('onPresence(handler') + 400);
ok('onPresence fires the handler immediately', /handler\(this\.partnerPresent\)/.test(onPres));
ok('presence sync caches into partnerPresent', /this\.partnerPresent = others\.length > 0/.test(rt));

console.log('\n=== 2. join() always settles ===\n');
const subBlock = rt.slice(rt.indexOf('await new Promise<void>'), rt.indexOf('this.channel = channel;'));
ok('a single-shot settle guard exists', /let settled = false/.test(subBlock));
for (const state of ['CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED']) {
  const i = subBlock.indexOf(state);
  ok(`${state} settles the promise`, i > -1 && /finish\(/.test(subBlock.slice(i, i + 420)));
}
ok('SUBSCRIBED settles the promise',
   /SUBSCRIBED[\s\S]{0,600}?finish\(\)/.test(subBlock));
ok('the timeout itself settles rather than only clearing',
   /setTimeout\(\s*\(\)\s*=>\s*\n?\s*finish\(/.test(subBlock));
ok('CHANNEL_ERROR surfaces the underlying reason',
   /err\?\.message/.test(subBlock));

console.log('\n=== 3. link state is event-driven, not sampled ===\n');
ok('RealtimeLike declares onLink', /onLink\(/.test(gm));
ok('useGameRoom implements onLink', /onLink\(handler\)/.test(ugr));
ok('onLink replays current state on subscribe',
   /onLink\(handler\)[\s\S]{0,400}?handler\(\{/.test(ugr));
ok('status changes notify subscribers', /onStatus\([\s\S]{0,200}?notifyLink\(\)/.test(ugr));
ok('presence changes notify subscribers', /onPresence\([\s\S]{0,200}?notifyLink\(\)/.test(ugr));
ok('link subscribers are cleared with the room', /linkSubs\.current\.clear\(\)/.test(ugr));

ok('useSyncedGame subscribes via onLink', /rt\.onLink\(setLink\)/.test(usg));
ok('connected comes from state, not a getter read',
   /connected: link\.status === 'open'/.test(usg) && !/connected: rt\?\.status/.test(usg));
ok('partnerOnline comes from the same state',
   /partnerOnline: link\.partnerOnline/.test(usg));

console.log('\n=== 4. no silent-getter regressions ===\n');
ok('useSyncedGame no longer polls presence every second',
   !/setInterval\([^)]*rt\.partnerOnline[^)]*,\s*1000\)/.test(usg));

console.log('\n=== 5. StrictMode double-mount safety ===\n');
ok('RealtimeRoom has a disposed flag', /private disposed = false/.test(rt));
ok('dispose() sets it', /dispose\(\): void \{\s*\n\s*this\.disposed = true/.test(rt));
const joinBody = rt.slice(rt.indexOf('async join('), rt.indexOf('emit(type: string'));
ok('join() aborts after the getSupabase await',
   /await getSupabase\(\);[\s\S]{0,900}?if \(this\.disposed\) return;/.test(joinBody));
ok('join() re-checks before creating the channel',
   (joinBody.match(/if \(this\.disposed\) return;/g) || []).length >= 2);
ok('join() will not resurrect a disposed room at the tail',
   /if \(this\.disposed\) \{[\s\S]{0,240}?removeChannel\(channel\)/.test(joinBody));
ok('join() clears a cached channel for the same topic first',
   /getChannels\(\)[\s\S]{0,400}?removeChannel\(existing\)/.test(joinBody));

console.log('\n=== 6. dev server config is machine-neutral ===\n');
// Strip comments first: the explanatory comment about the old bug quotes
// the very pattern being tested, which produced a false failure.
const vcRaw = fs.readFileSync('vite.config.ts', 'utf8');
const vc = vcRaw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
ok('HMR clientPort is not hardcoded to 443',
   !/hmr:\s*\{\s*clientPort:\s*443\s*\}/.test(vc));
ok('HMR override is opt-in via env', /VITE_HMR_PORT/.test(vc));
ok('manualChunks uses the portable function form',
   /manualChunks\(id: string\)/.test(vc));
ok('no __dirname (breaks the native config loader)', !/__dirname/.test(vc));

console.log('\n' + '='.repeat(60));
console.log(fail ? `${fail} FAILED, ${pass} passed` : `ALL ${pass} LINK CHECKS PASS`);
console.log('='.repeat(60) + '\n');
process.exit(fail ? 1 : 0);
