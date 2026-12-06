import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { GuideDiagram, type DiagramKind } from '@/components/GuideDiagram';
import { GameSocial } from '@/games/_shared/GameSocial';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { Button } from '@/components/Button';
import { gameById } from '@/games/registry';
import { useLang, t } from '@/services/i18n';
import { makeSeed, mulberry32, seedFromRoom } from '@/domain/rng';
import { sound } from '@/services/sound';
import { storage } from '@/services/storage';
import { useAuth } from '@/services/auth';
import { useGameRoom } from './useGameRoom';
import type { SessionSummary } from '@/games/_shared/GameModule';
import type { GameContext } from '@/games/_shared/GameModule';
import guides from '@content/game-guides.json';
import styles from './GameHost.module.css';
import { WinnerBanner } from '@/games/_shared/WinnerBanner';
import { tap, impact, useBackLayer } from '@/native';

interface Guide {
  gameId: string;
  /** Optional per-step picture showing WHICH control to press. */
  steps: { en: string; hi: string; diagram?: string; label?: { en: string; hi: string } }[];
}

/** Lazy views. Nothing here lands in the initial bundle. */
const VIEWS: Record<string, ReturnType<typeof lazy>> = {
  'between-us': lazy(() => import('@/games/between-us/BetweenUsGame').then((m) => ({ default: m.BetweenUsGame }))),
  'tic-tac-toe': lazy(() => import('@/games/tic-tac-toe/TicTacToeGame').then((m) => ({ default: m.TicTacToeGame }))),
  'connect-four': lazy(() => import('@/games/connect-four/ConnectFourGame').then((m) => ({ default: m.ConnectFourGame }))),
  'what-was-there': lazy(() => import('@/games/what-was-there/WhatWasThereGame').then((m) => ({ default: m.WhatWasThereGame }))),
  'catch-the-feels': lazy(() => import('@/games/catch-the-feels/CatchTheFeelsGame').then((m) => ({ default: m.CatchTheFeelsGame }))),
  'dots-boxes': lazy(() => import('@/games/dots-boxes/DotsBoxesGame').then((m) => ({ default: m.DotsBoxesGame }))),
  'heart-match': lazy(() => import('@/games/heart-match/HeartMatchGame').then((m) => ({ default: m.HeartMatchGame }))),
  'brain-battle': lazy(() => import('@/games/brain-battle/BrainBattleGame').then((m) => ({ default: m.BrainBattleGame }))),
  'confession-cherry': lazy(() => import('@/games/confession-cherry/ConfessionCherryGame').then((m) => ({ default: m.ConfessionCherryGame }))),
  'dare-me': lazy(() => import('@/games/dare-me/DareMeGame').then((m) => ({ default: m.DareMeGame }))),
  'truth-or-tease': lazy(() => import('@/games/truth-or-tease/TruthOrTeaseGame').then((m) => ({ default: m.TruthOrTeaseGame }))),
  'truth-or-challenge': lazy(() => import('@/games/truth-or-challenge/TruthOrChallengeGame').then((m) => ({ default: m.TruthOrChallengeGame }))),
  'love-dice': lazy(() => import('@/games/love-dice/DiceGame').then((m) => ({ default: m.LoveDiceGame }))),
  'passion-dice': lazy(() => import('@/games/love-dice/DiceGame').then((m) => ({ default: m.PassionDiceGame }))),
  'spin-the-heart': lazy(() => import('@/games/spin-the-heart/SpinTheHeartGame').then((m) => ({ default: m.SpinTheHeartGame }))),
  'scene-setter': lazy(() => import('@/games/scene-setter/SceneSetterGame').then((m) => ({ default: m.SceneSetterGame }))),
  'would-you-rather': lazy(() => import('@/games/would-you-rather/WouldYouRatherGame').then((m) => ({ default: m.WouldYouRatherGame }))),
  'blush-quiz': lazy(() => import('@/games/blush-quiz/BlushQuizGame').then((m) => ({ default: m.BlushQuizGame }))),
  'know-me': lazy(() => import('@/games/know-me/KnowMeGame').then((m) => ({ default: m.KnowMeGame }))),
  'couple-puzzle': lazy(() => import('@/games/couple-puzzle/CouplePuzzleGame').then((m) => ({ default: m.CouplePuzzleGame }))),
  'draw-together': lazy(() => import('@/games/draw-together/DrawTogetherGame').then((m) => ({ default: m.DrawTogetherGame }))),
};

export function GameHost() {
  const { gameId = '' } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const isLongDistance = params.get('mode') === 'ld';
  const sharedSeed = params.get('seed');
  const roomCode = params.get('room');
  const isHost = params.get('host') === '1';
  /** Surprise pick and deep links can preselect a heat band. */
  const bandParam = params.get('band');
  const band = bandParam === 'soft' || bandParam === 'sensual' || bandParam === 'wild'
    ? bandParam
    : null;

  /**
   * The seed must be stable across renders, and in long distance it must be
   * IDENTICAL on both devices — that is what lets each side generate the same
   * content without sending a byte of it.
   *
   * Order of preference:
   *   1. The room code. Both devices share it by construction, so deriving
   *      from it cannot disagree. This is the authority in long distance.
   *   2. An explicit ?seed=, for together mode deep links and replays.
   *   3. A fresh random seed, for a plain solo session.
   *
   * The room code wins over ?seed= deliberately. A hand-edited, stale, or
   * truncated seed in a shared link would silently desync the pair, and a
   * silent desync is the worst failure this app can have — both players think
   * they are in the same game while looking at different cards.
   */
  const seed = useMemo(() => {
    if (isLongDistance && roomCode) return seedFromRoom(roomCode);
    if (sharedSeed) {
      const n = Number(sharedSeed);
      if (Number.isFinite(n)) return n >>> 0;
    }
    return makeSeed();
  }, [isLongDistance, roomCode, sharedSeed]);

  const room = useGameRoom(isLongDistance ? roomCode : null, gameId, seed, isHost);
  const lang = useLang((s) => s.lang);
  const game = gameById(gameId);
  const guide = (guides.guides as Guide[]).find((g) => g.gameId === gameId);
  const View = VIEWS[gameId];
  const guideKey = `guide-seen:${gameId}`;
  const [showGuide, setShowGuide] = useState(() => !storage.get(guideKey, false));
  // Back closes the how-to-play sheet first; only then does it leave the game.
  useBackLayer(showGuide, () => setShowGuide(false));
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  /** When this screen opened, for the duration of an endless session. */
  const openedAtRef = useRef(Date.now());
  /** Rounds seen, counted from the actions a game dispatches. */
  const roundsRef = useRef(0);
  /** Set once a session has been recorded, so leaving cannot double count. */
  const finishedRef = useRef(false);

  /**
   * Together mode: `realtime` is absent by construction, not by a flag.
   * There is literally no socket object to call. In long-distance the shared
   * seed comes from the room so both devices generate identical content.
   */
  /**
   * ONE generator per seed, held across renders.
   *
   * `ctx` is a useMemo, and anything in its dependency list that changes will
   * rebuild it. If `rng` were created inline there, a rebuild would hand the
   * game a brand new generator positioned back at its first value — so Love
   * Dice would roll the same face forever, and two devices that re-rendered at
   * different times would diverge even with an identical seed.
   *
   * The ref keeps the stream advancing. It is rebuilt only when the seed
   * genuinely changes, which is what starting a different session means.
   */
  const rngRef = useRef<{ seed: number; rng: ReturnType<typeof mulberry32> } | null>(null);
  if (!rngRef.current || rngRef.current.seed !== seed) {
    rngRef.current = { seed, rng: mulberry32(seed) };
  }
  const rng = rngRef.current.rng;

  /*
   * Real display names for the two seats.
   *
   * ctx.players used to hand every game the literal strings 'A' and 'B',
   * which is why turn indicators read "A" / "B" even in a room where two
   * named people were playing. Neither player could tell which they were.
   */
  const seats = usePlayerNames(isHost, isLongDistance);

  const ctx = useMemo<GameContext>(() => {
    const base: GameContext = {
      mode: isLongDistance ? 'long-distance' : 'together',
      ...(band ? { band } : {}),
      lang,
      rng,
      seed,
      sound: { play: (id: string) => sound.play(id) },
      haptics: {
        tap: () => tap(),
        impact: () => impact(),
      },
      storage: {
        get: (k, f) => storage.get(k, f),
        set: (k, v) => storage.set(k, v),
        remove: (k) => storage.remove(k),
      },
      players: {
        me: () => ({ id: isHost ? 'a' : 'b', name: seats.mine }),
        partner: () => ({ id: isHost ? 'b' : 'a', name: seats.them }),
        whoseTurn: () => 'me',
        // Counts rounds for endless games. They call this when a turn
        // passes, which is the only round signal the host can observe.
        swapTurn: () => { roundsRef.current += 1; },
      },
      /**
       * A game calls this when the session is genuinely over. The host owns
       * the summary screen so all 17 games get the same ending for free, and
       * the result is recorded locally (plus the DB when signed in).
       */
      finish: (result: SessionSummary) => {
        if (finishedRef.current) return;   // a game calling finish twice
        finishedRef.current = true;
        setSummary(result);
        sound.play('session-complete');
        recordSession(result);
      },
    };
    // In together mode the property is never assigned, so games cannot reach
    // for a socket that should not exist.
    if (room) base.realtime = room.realtime;
    return base;
    // seats.mine/them are in the deps because the profile names arrive
    // asynchronously — without them ctx keeps the first-render placeholders
    // ('You' / 'Partner') for the whole session.
  }, [lang, isLongDistance, seed, isHost, band, room?.realtime, rng, seats.mine, seats.them]);

  if (!game) {
    return (
      <div className={styles.host}>
        <p>{lang === 'en' ? 'That game does not exist.' : 'ऐसा कोई खेल नहीं है।'}</p>
        <Button onClick={() => nav('/play')}>{lang === 'en' ? 'Back' : 'वापस'}</Button>
      </div>
    );
  }

  const dismissGuide = () => {
    storage.set(guideKey, true);
    setShowGuide(false);
  };

  /*
   * Leaving is the end of the session for a game with no natural finish.
   *
   * The prompt decks, dice, spin and scene setter are endless by design, so
   * they never call ctx.finish — which meant a whole evening of play
   * recorded nothing on the progress page and never counted for a streak.
   *
   * Guarded three ways so this cannot double count:
   *   - a game that already called finish() has `summary` set
   *   - finishedRef flips on the first record
   *   - a session under 20 seconds is a misfire, not a session
   */
  const leaveAndRecord = () => {
    const elapsed = Date.now() - openedAtRef.current;
    if (!summary && !finishedRef.current && elapsed > 20_000) {
      finishedRef.current = true;
      recordSession({
        gameId,
        rounds: roundsRef.current,
        durationMs: elapsed,
      });
    }
    nav('/play');
  };

  return (
    <div className={`no-scroll-root ${styles.host}`}>
      <header className={styles.bar}>
        <button className={styles.iconBtn} onClick={leaveAndRecord} aria-label="Back">
          <Icon name="ui-back" size={22} alt="" />
        </button>
        <span className={styles.title}>{t(game.name, lang)}</span>
        <span className={styles.spacer} />
        {isLongDistance && (
          <span
            className={`${styles.link} ${room?.partnerOnline ? styles.linkOn : ''}`}
            title={room?.error ?? room?.status ?? 'offline'}
          >
            <i />
            {room?.partnerOnline
              ? lang === 'en' ? 'Linked' : 'जुड़े'
              : room?.status === 'open'
                ? lang === 'en' ? 'Waiting' : 'इंतज़ार'
                : lang === 'en' ? 'Connecting' : 'जुड़ रहे'}
          </span>
        )}
        {guide && (
          <button className={styles.iconBtn} onClick={() => setShowGuide(true)} aria-label="How to play">
            <Icon name="ui-info" size={22} alt="" />
          </button>
        )}
      </header>

      <div className={styles.body}>
        {summary ? (
          <SessionEnd
            summary={summary}
            lang={lang}
            onAgain={() => { setSummary(null); nav(0); }}
            onLeave={() => nav('/play')}
            seats={{ a: seats.a, b: seats.b }}
            isHost={isHost}
            isRemote={isLongDistance}
            haptics={ctx.haptics}
          />
        ) : View ? (
          <Suspense fallback={<div className={styles.loading}>...</div>}>
            <View ctx={ctx} />
            {/* Reactions and live messages for EVERY game. Mounted at the
                host so no game can be missed, and so a game does not need
                to know the transport exists. */}
            <GameSocial ctx={ctx} partnerName={seats.them} />
          </Suspense>
        ) : (
          <div className="no-scroll-stage">
            <div className={styles.panel}>
              <Icon name={game.icon} size={72} alt="" />
              <h3>{t(game.name, lang)}</h3>
              <p className={styles.status}>
                {lang === 'en'
                  ? 'Content is ready. This game is being built next.'
                  : 'कंटेंट तैयार है। ये खेल अभी बन रहा है।'}
              </p>
            </div>
          </div>
        )}
      </div>

      {showGuide && guide && (
        <div className={styles.guideBackdrop} role="dialog" aria-modal="true">
          <div className={styles.guideSheet}>
            <Icon name={game.icon} size={56} alt="" />
            <h3>{t(game.name, lang)}</h3>
            <ol className={styles.steps}>
              {guide.steps.map((s, i) => (
                <li key={i} data-has-art={s.diagram ? 'true' : undefined}>
                  <span className={styles.num}>{i + 1}</span>
                  <div className={styles.stepBody}>
                    <span>{t(s, lang)}</span>
                    {/* A picture of the screen with the control ringed. Text
                        alone left people hunting for the button. */}
                    {s.diagram && (
                      <GuideDiagram
                        kind={s.diagram as DiagramKind}
                        step={i + 1}
                        {...(s.label ? { label: s.label } : {})}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <Button full onClick={dismissGuide}>
              {lang === 'en' ? 'Got it' : 'समझ गया'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Record a finished session. Local first so it works signed out; the DB row
 * is a bonus that silently no-ops when there is no session or no schema.
 */
function recordSession(result: SessionSummary): void {
  // Stamp the time on write. Streaks are computed from this and a summary
  // with no timestamp is invisible to them.
  const entry = { ...result, at: Date.now() };
  const log = storage.get<(SessionSummary & { at?: number })[]>('session-log', []);
  storage.set('session-log', [entry, ...log].slice(0, 200));

  void (async () => {
    try {
      // auth is in the entry chunk already (main.tsx and App.tsx import it
      // statically), so importing it dynamically here split nothing and
      // only triggered an INEFFECTIVE_DYNAMIC_IMPORT warning.
      const me = useAuth.getState().user;
      if (!me) return;
      const { getSupabase } = await import('@/services/supabase');
      const sb = await getSupabase();
      if (!sb) return;
      await sb.from('game_sessions').insert({
        user_id: me.id,
        couple_id: useAuth.getState().couple?.id ?? null,
        game_id: result.gameId,
        state: 'completed',
        progress_current: result.rounds,
        duration_ms: result.durationMs,
        ended_at: new Date().toISOString(),
      });
    } catch {
      // Offline, unmigrated, or signed out. The local log already has it.
    }
  })();
}

function SessionEnd({
  summary, lang, onAgain, onLeave, seats, isHost, isRemote, haptics,
}: {
  summary: SessionSummary;
  lang: 'en' | 'hi';
  onAgain: () => void;
  onLeave: () => void;
  seats: { a: string; b: string };
  isHost: boolean;
  isRemote: boolean;
  haptics: { tap(): void; impact(): void };
}) {
  const mins = Math.floor(summary.durationMs / 60000);
  const secs = Math.floor((summary.durationMs % 60000) / 1000);

  /*
   * Competitive games record an A/B score, but this panel used to ignore
   * `summary.scores` completely — so a game you had just won ended on a
   * generic "That was a good one" and you never found out who took it.
   * When a two-seat score is present, show the real result screen instead.
   */
  const sc = summary.scores;
  const hasSeatScores =
    !!sc && typeof sc['A'] === 'number' && typeof sc['B'] === 'number';

  if (hasSeatScores) {
    const a = sc['A'] as number;
    const b = sc['B'] as number;
    return (
      <WinnerBanner
        winner={a === b ? null : a > b ? 'a' : 'b'}
        meSeat={isHost ? 'a' : 'b'}
        names={seats}
        score={{ a, b }}
        subtitle={lang === 'en' ? 'Final score' : 'आख़िरी स्कोर'}
        onRestart={onAgain}
        onExit={onLeave}
        isRemote={isRemote}
        haptics={haptics}
      />
    );
  }

  return (
    <div className="no-scroll-stage">
      <div className={`${styles.panel} animPop`}>
        <Icon name="rx-sparkle" size={80} alt="" />
        <h3>{lang === 'en' ? 'That was a good one' : 'मज़ा आ गया'}</h3>

        <div className={styles.summaryRow}>
          <span>
            <b>{summary.rounds}</b>
            {lang === 'en' ? 'rounds' : 'राउंड'}
          </span>
          <span>
            <b>{mins > 0 ? `${mins}m ${secs}s` : `${secs}s`}</b>
            {lang === 'en' ? 'played' : 'खेले'}
          </span>
          {summary.passed !== undefined && summary.passed > 0 && (
            <span>
              <b>{summary.passed}</b>
              {lang === 'en' ? 'passed' : 'पास'}
            </span>
          )}
        </div>

        {typeof sc?.['you'] === 'number' && (
          <div className={styles.summaryRow}>
            <span>
              <b>{sc['you']}</b>
              {lang === 'en' ? 'points' : 'अंक'}
            </span>
          </div>
        )}

        {summary.passed !== undefined && summary.passed > 0 && (
          <p className={styles.status}>
            {lang === 'en'
              ? 'Passing is part of the game. No score lost.'
              : 'पास करना भी खेल का हिस्सा है। कोई नुक़सान नहीं।'}
          </p>
        )}

        <div className={styles.endActions}>
          <Button onClick={onAgain}>{lang === 'en' ? 'Again' : 'फिर से'}</Button>
          <Button variant="secondary" onClick={onLeave}>
            {lang === 'en' ? 'Pick another' : 'दूसरा चुनो'}
          </Button>
        </div>
      </div>
    </div>
  );
}
