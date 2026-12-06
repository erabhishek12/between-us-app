import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { ReactionTray } from '@/components/ReactionTray';
import { LangToggle } from '@/components/LangToggle';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { LinkPill } from '@/games/_shared/LinkPill';
import { T } from '@/components/T';
import { useLang, t } from '@/services/i18n';
import { sound } from '@/services/sound';
import { mulberry32, makeSeed } from '@/domain/rng';
import { assets } from '@/domain/assets';
import { storage } from '@/services/storage';
import type { GameContext } from '@/games/_shared/GameModule';
import { PlayingCard } from './components/PlayingCard';
import { Timer } from './components/Timer';
import { registry, type Card, type Mode } from './engine/registry';
import {
  createDeck, drawCard, limitToLength, preloadTargets, DeckExhausted, type DeckState,
} from './engine/deck';
import {
  createConditionState, shouldTrigger, trigger, advance, activeCard,
  type ConditionState,
} from './engine/conditionEngine';
import ui from '@content/ui-copy.json';
import styles from './BetweenUsGame.module.css';
import './components/animations.css';

/**
 * The state machine. Transitions are the only way to change phase, and every
 * animated phase is self-terminating so a dropped transitionend cannot hang
 * the game. See STATE-MACHINE.md.
 */
type Phase =
  | 'MODE_SELECT'
  | 'DECK_INTRO'
  | 'SHUFFLING'
  | 'READY'
  | 'DRAWING'
  | 'FLIPPING'
  | 'CHALLENGE_ACTIVE'
  | 'EXITING'
  | 'CONDITION_REVEAL'
  | 'PAUSED'
  | 'SESSION_COMPLETE';

const DUR = {
  shuffle: 1500,
  draw: 900,
  flip: 850,
  exit: 520,
} as const;

const MODES: { id: Mode; en: string; hi: string; age: number; desc: { en: string; hi: string } }[] = [
  { id: 'soft', en: 'Soft Romance', hi: 'सॉफ्ट रोमांस', age: 15,
    desc: { en: 'Gentle and affectionate', hi: 'नरम और प्यार भरा' } },
  { id: 'sensual', en: 'Sensual Passion', hi: 'सेंसुअल पैशन', age: 18,
    desc: { en: 'Clothes come off', hi: 'कपड़े उतरते हैं' } },
  { id: 'wild', en: 'Wild Intimacy', hi: 'वाइल्ड इंटिमेसी', age: 21,
    desc: { en: 'Nothing held back', hi: 'कुछ छुपा नहीं' } },
];

const LENGTHS = [10, 20, 30, 50] as const;
const AGE_KEY = 'age-declarations';

interface AgeDecl { soft: boolean; sensual: boolean; wild: boolean }

type BUAction =
  | { t: 'mode'; mode: Mode }
  | { t: 'draw' }
  | { t: 'finish'; passed: boolean };

export function BetweenUsGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const copy = ui as any;

  const [phase, setPhase] = useState<Phase>('MODE_SELECT');
  const [mode, setMode] = useState<Mode | null>(null);
  const [deck, setDeck] = useState<DeckState | null>(null);
  const [cond, setCond] = useState<ConditionState | null>(null);
  const [current, setCurrent] = useState<Card | null>(null);
  const [exitKind, setExitKind] = useState<'complete' | 'pass'>('complete');
  const [revealed, setRevealed] = useState<Card | null>(null);
  const [total, setTotal] = useState(20);
  const [played, setPlayed] = useState(0);
  const [passed, setPassed] = useState(0);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [gate, setGate] = useState<Mode | null>(null);
  const [conditionEnded, setConditionEnded] = useState(false);

  const startedAt = useRef(Date.now());
  const rngRef = useRef(mulberry32(makeSeed()));
  const timers = useRef<number[]>([]);

  const [decl, setDecl] = useState<AgeDecl>(() =>
    storage.get<AgeDecl>(AGE_KEY, { soft: false, sensual: false, wild: false }),
  );

  /** Every timeout is tracked so unmount leaves nothing behind. */
  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  }, []);

  useEffect(() => () => {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
  }, []);

  const activeCondition = cond ? activeCard(cond) : null;
  const busy = phase === 'SHUFFLING' || phase === 'DRAWING' || phase === 'FLIPPING' || phase === 'EXITING';

  // ------------------------------------------------------------- age gating
  const chooseMode = (m: Mode) => {
    sound.unlock();
    sound.play('ui-tap');
    if (!decl[m]) { setGate(m); return; }
    setMode(m);
    setPhase('DECK_INTRO');
  };

  const acceptGate = (m: Mode) => {
    // Declaring a higher tier clears every lower one.
    const next: AgeDecl = { ...decl, soft: true };
    if (m === 'sensual' || m === 'wild') next.sensual = true;
    if (m === 'wild') next.wild = true;
    setDecl(next);
    storage.set(AGE_KEY, next);
    setGate(null);
    applyMode(m);
  };

  const applyMode = (m: Mode) => {
    setGate(null);
    setMode(m);
    setPhase('DECK_INTRO');
    sound.play('card-complete');
  };

  // --------------------------------------------------------------- session
  const begin = useCallback((length: number) => {
    if (!mode) return;
    /**
     * In long distance the seed MUST come from the room, not from makeSeed().
     * A locally rolled seed would give each device a different pile, and the
     * two partners would silently play different cards all session.
     */
    const seed = ctx.mode === 'long-distance' ? ctx.seed : makeSeed();
    const rng = mulberry32(seed);
    rngRef.current = rng;
    const d = createDeck(mode, seed, rng);
    const limited = { ...d, drawPile: limitToLength(d.drawPile, length) };
    setDeck(limited);
    setCond(createConditionState(limited.conditionPool));
    setTotal(limited.drawPile.length);
    setPlayed(0);
    setPassed(0);
    setTurn(0);
    startedAt.current = Date.now();

    setPhase('SHUFFLING');
    sound.play('card-shuffle');
    later(() => setPhase('READY'), DUR.shuffle);
  }, [mode, later, ctx.mode, ctx.seed]);

  /**
   * Long distance.
   *
   * The pile is built from the shared seed, so both devices hold the same
   * deck in the same order. Only three intents travel: mode chosen, card
   * drawn, card finished. The card itself is never sent — each side pulls the
   * next one locally and they cannot diverge.
   */
  const sync = useSyncedGame<BUAction>(ctx, (action) => {
    if (action.t === 'mode') applyMode(action.mode);
    else if (action.t === 'draw') doDraw();
    else if (action.t === 'finish') finishCard(action.passed);
  }, 'betweenus');

  // Real seat names, so the turn bar means something to two people in
  // different cities. Seat A is the host, matching isHost everywhere else.
  const names = usePlayerNames(sync.isHost, sync.isRemote);

  const doDraw = useCallback(() => {
    if (!deck || busy) return;
    try {
      const { card, state } = drawCard(deck);
      setDeck(state);
      setCurrent(card);
      setPhase('DRAWING');
      sound.play('card-draw');
      ctx.haptics.tap();

      // Preload the next couple of images while this one travels.
      preloadTargets(state, 3).forEach((n) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = assets.card(n);
      });

      later(() => {
        setPhase('FLIPPING');
        sound.play('card-flip');
        later(() => {
          setPhase('CHALLENGE_ACTIVE');
          sound.play('card-reveal');
        }, DUR.flip);
      }, DUR.draw);
    } catch (err) {
      if (err instanceof DeckExhausted) {
        setPhase('SESSION_COMPLETE');
        sound.play('session-complete');
      } else throw err;
    }
  }, [deck, busy, ctx, later]);

  const finishCard = useCallback((didPass: boolean) => {
    if (!cond || busy) return;
    setExitKind(didPass ? 'pass' : 'complete');
    setPhase('EXITING');
    sound.play(didPass ? 'card-pass' : 'card-complete');
    ctx.haptics.tap();

    later(() => {
      setPlayed((n) => n + 1);
      if (didPass) setPassed((n) => n + 1);
      setTurn((tn) => (tn === 0 ? 1 : 0));
      setCurrent(null);

      if (shouldTrigger(cond, rngRef.current)) {
        const r = trigger(cond);
        if (r) {
          setCond(r.state);
          setRevealed(r.card);
          setPhase('CONDITION_REVEAL');
          sound.play('condition');
          return;
        }
      }

      const { state, expired } = advance(cond);
      setCond(state);
      if (expired) {
        setConditionEnded(true);
        later(() => setConditionEnded(false), 400);
      }

      if (!deck || deck.drawPile.length === 0) {
        setPhase('SESSION_COMPLETE');
        sound.play('session-complete');
      } else {
        setPhase('READY');
      }
    }, DUR.exit);
  }, [cond, deck, busy, ctx, later]);

  const acknowledgeCondition = useCallback(() => {
    setRevealed(null);
    sound.play('ui-tap');
    if (!deck || deck.drawPile.length === 0) {
      setPhase('SESSION_COMPLETE');
      sound.play('session-complete');
    } else setPhase('READY');
  }, [deck]);

  const restart = () => {
    setPhase('MODE_SELECT');
    setMode(null);
    setDeck(null);
    setCond(null);
    setCurrent(null);
  };

  const progress = useMemo(() => (total ? Math.min(1, played / total) : 0), [played, total]);

  // ---------------------------------------------------------------- keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (phase === 'READY' || phase === 'CHALLENGE_ACTIVE')) {
        setPhase('PAUSED');
      } else if (e.key === ' ' && phase === 'READY') {
        e.preventDefault();
        doDraw();
      } else if (phase === 'CHALLENGE_ACTIVE') {
        if (e.key === 'Enter') finishCard(false);
        if (e.key === 'Backspace') finishCard(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, doDraw, finishCard]);

  // ============================================================ MODE SELECT
  if (phase === 'MODE_SELECT') {
    return (
      <div className={styles.centered}>
        <h2>{lang === 'en' ? 'Choose a level' : 'लेवल चुनो'}</h2>
        <div className={styles.modeList}>
          {MODES.map((m, i) => (
            <button
              key={m.id}
              className={`${styles.modeCard} animDeckIntro`}
              style={{ animationDelay: `${i * 90}ms` }}
              data-band={m.id}
              onClick={() => chooseMode(m.id)}
            >
              <Icon name={`em-${m.id}`} size={44} alt="" />
              <span className={styles.modeName}>{lang === 'en' ? m.en : m.hi}</span>
              <span className={styles.modeDesc}>{t(m.desc, lang)}</span>
              <span className={styles.modeAge}>
                {decl[m.id] ? `${m.age}+` : <Icon name="ui-lock" size={13} alt={`${m.age} plus`} />}
              </span>
            </button>
          ))}
        </div>

        {gate && <AgeGate mode={gate} lang={lang} copy={copy}
          onAccept={() => acceptGate(gate)} onCancel={() => setGate(null)} />}
      </div>
    );
  }

  // ============================================================= DECK INTRO
  if (phase === 'DECK_INTRO' && mode) {
    const meta = MODES.find((m) => m.id === mode)!;
    return (
      <div className={`${styles.centered} animDeckIntro`} data-band={mode}>
        <Icon name={`em-${mode}`} size={64} alt="" />
        <h2>{lang === 'en' ? meta.en : meta.hi}</h2>
        <p className={styles.muted}>{t(copy.bandSheet.descriptions[mode], lang)}</p>
        <p className={styles.kicker}>{t(copy.session.chooseLength, lang)}</p>
        <div className={styles.lengthRow}>
          {LENGTHS.map((n) => (
            <Button key={n} variant="secondary" onClick={() => begin(n)}>{n}</Button>
          ))}
        </div>
        <Button variant="ghost" onClick={restart}>{t(copy.controls.back, lang)}</Button>
      </div>
    );
  }

  // ======================================================= CONDITION REVEAL
  if (phase === 'CONDITION_REVEAL' && revealed) {
    return (
      <div className={styles.centered} data-band={mode ?? 'soft'}>
        <div className={styles.conditionPanel}>
          <Icon name={`em-${mode}`} size={56} alt="" />
          <span className={styles.conditionKicker}>
            {lang === 'en' ? 'A rule for the next few cards' : 'अगले कुछ कार्ड के लिए नियम'}
          </span>
          <h3>{revealed.title}</h3>
          <T as="p" className={styles.conditionText} value={revealed.prompt} />
          <Button full onClick={acknowledgeCondition}>{t(copy.bandSheet.gotIt, lang)}</Button>
        </div>
      </div>
    );
  }

  // ================================================================= PAUSED
  if (phase === 'PAUSED') {
    return (
      <div className={styles.centered} data-band={mode ?? 'soft'}>
        <div className={`${styles.conditionPanel} animPop`}>
          <Icon name="ui-pause" size={48} alt="" />
          <h3>{lang === 'en' ? 'Paused' : 'रुका हुआ'}</h3>
          <Button full onClick={() => setPhase(current ? 'CHALLENGE_ACTIVE' : 'READY')}>
            {t(copy.controls.resume, lang)}
          </Button>
          <Button full variant="secondary" onClick={() => begin(total)}>
            {t(copy.controls.restart, lang)}
          </Button>
          <Button full variant="ghost" onClick={restart}>{t(copy.controls.exit, lang)}</Button>
        </div>
      </div>
    );
  }

  // ======================================================= SESSION COMPLETE
  if (phase === 'SESSION_COMPLETE') {
    const mins = Math.max(1, Math.round((Date.now() - startedAt.current) / 60000));
    return (
      <div className={styles.centered} data-band={mode ?? 'soft'}>
        <div className={`${styles.summaryPanel} animPop`}>
          <Icon name="em-rings" size={64} alt="" />
          <h2>{t(copy.session.summaryTitle, lang)}</h2>
          <div className={styles.stats}>
            <Stat label={t(copy.session.summaryCards, lang)} value={String(played)} />
            <Stat label={t(copy.session.summaryTime, lang)} value={`${mins}m`} />
            <Stat label={t(copy.session.summaryPassed, lang)} value={String(passed)} />
          </div>
          <Button full onClick={() => begin(total)}>{t(copy.controls.playAgain, lang)}</Button>
          <Button full variant="ghost" onClick={restart}>
            {lang === 'en' ? 'Change level' : 'लेवल बदलो'}
          </Button>
        </div>
      </div>
    );
  }

  // ================================================================== TABLE
  const showCard = current !== null && phase !== 'DRAWING';
  const flipped = phase === 'CHALLENGE_ACTIVE' || phase === 'EXITING';

  return (
    <div className={styles.table} data-band={mode ?? 'soft'}>
      <div className={styles.hud}>
        <button className={styles.hudBtn} onClick={() => setPhase('PAUSED')} aria-label="Pause">
          <Icon name="ui-pause" size={18} alt="" />
        </button>

        <div className={styles.progressWrap}>
          <span className={styles.progressText}>
            {String(played).padStart(2, '0')} / {total}
          </span>
          <div className={styles.rail}>
            <div className={styles.railFill} style={{ transform: `scaleX(${progress})` }} />
          </div>
        </div>

        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        {activeCondition && (
          <span
            className={`${styles.chip} ${conditionEnded ? styles.chipOut : ''}`}
            title={activeCondition.prompt[lang]}
          >
            {activeCondition.title}
            <span className={styles.chipCount}>{cond?.active?.remaining}</span>
          </span>
        )}
      </div>

      <div className={styles.turnBar}>
        <span className={`${styles.turnPill} ${turn === 0 ? styles.turnOn : ''}`}>
          {names.a}
        </span>
        <span className={styles.turnHint}>
          {lang === 'en' ? 'flips — partner performs' : 'पलटेगा — दूसरा करेगा'}
        </span>
        <span className={`${styles.turnPill} ${turn === 1 ? styles.turnOn : ''}`}>
          {names.b}
        </span>
      </div>

      <div className={styles.stage}>
        {showCard && current ? (
          <div
            className={
              phase === 'EXITING'
                ? exitKind === 'complete' ? 'animComplete' : 'animPass'
                : 'animDraw'
            }
            style={{ width: '100%', height: '100%' }}
          >
            <PlayingCard card={current} flipped={flipped} />
          </div>
        ) : (
          <div
            className={`${styles.deckRest} ${phase === 'SHUFFLING' ? 'shuffling' : ''}`}
            onClick={phase === 'READY' ? doDraw : undefined}
            role={phase === 'READY' ? 'button' : undefined}
            tabIndex={phase === 'READY' ? 0 : -1}
            aria-label={phase === 'READY' ? 'Draw a card' : undefined}
          >
            <div className={`${styles.deckLayer} layer1`} />
            <div className={`${styles.deckLayer} layer2`} />
            <div className={`${styles.deckLayer} layer3`}>
              <Icon name={`em-${mode}`} size={56} alt="" />
            </div>
          </div>
        )}
      </div>

      <div className={styles.controls}>
        {phase === 'CHALLENGE_ACTIVE' && current?.durationSec && (
          <Timer seconds={current.durationSec} />
        )}
        {phase === 'READY' || phase === 'SHUFFLING' ? (
          <Button full onClick={() => sync.dispatch({ t: 'draw' })} disabled={phase !== 'READY'}>
            {phase === 'SHUFFLING'
              ? lang === 'en' ? 'Shuffling' : 'फेंट रहे हैं'
              : t(copy.controls.draw, lang)}
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={() => sync.dispatch({ t: 'finish', passed: true })} disabled={busy}>
              {t(copy.controls.pass, lang)}
            </Button>
            <Button onClick={() => sync.dispatch({ t: 'finish', passed: false })} disabled={busy}>
              {t(copy.controls.complete, lang)}
            </Button>
          </>
        )}
        <ReactionTray />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- age gate

function AgeGate({
  mode, lang, copy, onAccept, onCancel,
}: {
  mode: Mode; lang: 'en' | 'hi'; copy: any;
  onAccept: () => void; onCancel: () => void;
}) {
  const g = copy.ageGates[mode];
  return (
    <div className={styles.gateBackdrop} role="dialog" aria-modal="true">
      <div className={`${styles.gateSheet} animPop`} data-band={mode}>
        <Icon name={g.emblem} size={52} alt="" />
        <h3>{t(g.title, lang)}</h3>
        {(g.body as { en: string; hi: string }[]).map((b, i) => (
          <p key={i} className={styles.gateBody}>{t(b, lang)}</p>
        ))}
        {g.bullets && (
          <ul className={styles.gateList}>
            {(g.bullets as { en: string; hi: string }[]).map((b, i) => (
              <li key={i}>{t(b, lang)}</li>
            ))}
          </ul>
        )}
        {g.footer && <p className={styles.gateFooter}>{t(g.footer, lang)}</p>}
        <div className={styles.gateActions}>
          {/* Focus starts on the secondary action for the adult tiers. */}
          <Button variant="ghost" onClick={onCancel} autoFocus={mode !== 'soft'}>
            {t(g.secondary, lang)}
          </Button>
          <Button onClick={onAccept} autoFocus={mode === 'soft'}>
            {t(g.primary, lang)}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

export default {
  id: 'between-us',
  name: { en: 'Between Us', hi: 'बिटवीन अस' },
  icon: 'ic-cards',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const,
  maxPlayers: 2 as const,
  View: BetweenUsGame,
};

export { registry };
