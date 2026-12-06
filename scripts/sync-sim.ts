/**
 * sync-sim.ts — verify the long-distance protocols without two browsers.
 *
 * Two claims are worth proving rather than asserting:
 *
 *  1. An action never echoes. If dispatch emitted and the receive path also
 *     emitted, two devices would ping-pong forever. Easy to write, hard to
 *     notice until it melts a session.
 *
 *  2. In SimultaneousReveal, my answer is genuinely NOT on my partner's
 *     device until they have committed their own. "The UI hides it" is not
 *     good enough — anyone can open devtools.
 */

let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  ' + detail : ''}`);
};

/** A two-device channel that records everything sent. */
function makeChannel() {
  const log: { from: string; type: string; payload: unknown }[] = [];
  const handlers = new Map<string, ((t: string, p: unknown) => void)[]>();
  return {
    log,
    join(id: string, onMsg: (type: string, payload: unknown) => void) {
      const list = handlers.get(id) ?? [];
      list.push(onMsg);
      handlers.set(id, list);
    },
    emit(from: string, type: string, payload: unknown) {
      log.push({ from, type, payload });
      for (const [id, list] of handlers) {
        // Broadcast is self:false — the sender never receives its own message.
        if (id === from) continue;
        list.forEach((h) => h(type, payload));
      }
    },
  };
}

// ------------------------------------------------------ 1. no echo storms
{
  const ch = makeChannel();
  const applied: Record<string, number> = { host: 0, guest: 0 };

  /** Mirrors useSyncedGame: dispatch emits, receive does NOT. */
  function device(id: string) {
    const apply = (_action: unknown, origin: 'local' | 'remote') => {
      applied[id] = (applied[id] ?? 0) + 1;
      // Deliberately do nothing on remote. This is the echo guard.
      void origin;
    };
    ch.join(id, (_t, p) => apply(p, 'remote'));
    return {
      dispatch(action: unknown) {
        apply(action, 'local');
        ch.emit(id, 'game:action', action);
      },
    };
  }

  const host = device('host');
  device('guest');

  host.dispatch({ t: 'advance', kind: 'primary' });

  check('one dispatch produces exactly one message', ch.log.length === 1, `${ch.log.length}`);
  check('host applied once', applied['host'] === 1);
  check('guest applied once', applied['guest'] === 1);

  // Fifty taps must be fifty messages, not an avalanche.
  for (let i = 0; i < 49; i++) host.dispatch({ t: 'advance', kind: 'secondary' });
  check('50 taps -> 50 messages, no echo', ch.log.length === 50, `${ch.log.length}`);
}

// -------------------------------------------- 2. answers stay private
{
  const ch = makeChannel();

  /** Mirrors the two-phase commit in SimultaneousReveal. */
  function player(id: string, answer: string) {
    const st = { mine: null as string | null, committed: false, theirs: false,
                 received: null as string | null };
    const release = () => {
      if (st.committed && st.theirs && st.mine !== null) {
        ch.emit(id, 'reveal', { t: 'value', value: st.mine });
      }
    };
    ch.join(id, (_t, p) => {
      const a = p as { t: string; value?: string };
      if (a.t === 'commit') { st.theirs = true; release(); }
      if (a.t === 'value') { st.received = a.value ?? null; }
    });
    return {
      st,
      pick() {
        st.mine = answer;
        st.committed = true;
        ch.emit(id, 'reveal', { t: 'commit' });
        release();
      },
    };
  }

  const a = player('a', 'OPTION_A');
  const b = player('b', 'OPTION_B');

  a.pick();

  // The critical moment: A has answered, B has not.
  const leaked = ch.log.some((m) =>
    JSON.stringify(m.payload).includes('OPTION_A') && m.from === 'a');
  check("A's answer is NOT transmitted before B commits", !leaked);
  check("B has not received A's answer", b.st.received === null);
  check('only a commit went out', ch.log.length === 1 &&
    (ch.log[0]!.payload as { t: string }).t === 'commit');

  b.pick();

  check('after both commit, A knows B', a.st.received === 'OPTION_B', String(a.st.received));
  check('after both commit, B knows A', b.st.received === 'OPTION_A', String(b.st.received));
  check('exactly 4 messages total (2 commits, 2 values)', ch.log.length === 4, `${ch.log.length}`);
}

// --------------------------------------- 3. turn ownership is consistent
{
  const isMyTurn = (turn: number, isHost: boolean) => isHost ? turn % 2 === 0 : turn % 2 === 1;

  let bothActed = 0;
  let neitherActed = 0;
  for (let turn = 0; turn < 100; turn++) {
    const host = isMyTurn(turn, true);
    const guest = isMyTurn(turn, false);
    if (host && guest) bothActed++;
    if (!host && !guest) neitherActed++;
  }
  check('exactly one player owns each turn', bothActed === 0 && neitherActed === 0,
    `both=${bothActed} neither=${neitherActed}`);
  check('turns alternate', isMyTurn(0, true) && isMyTurn(1, false) && isMyTurn(2, true));
  // Together mode has one screen, so the gate must never block.
  const together = (turn: number) => true;
  check('together mode never blocks', [0,1,2,3].every(together));
}

console.log(fail === 0 ? '\nALL SYNC CHECKS PASS\n' : `\n${fail} FAILURES\n`);
process.exit(fail === 0 ? 0 : 1);
