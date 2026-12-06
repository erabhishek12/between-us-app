/**
 * DiceGame.tsx — shared by Love Dice and Passion Dice.
 *
 * A roll is the cross product of two dice plus an optional modifier, never a
 * lookup in a list. 12 actions x 12 targets x 9 modifier states = 1,296 rolls
 * per band, so the pair can never exhaust it.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ReactionTray } from '@/components/ReactionTray';
import { LangToggle } from '@/components/LangToggle';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { LinkPill } from '@/games/_shared/LinkPill';
import { T } from '@/components/T';
import { useLang } from '@/services/i18n';
import { usePlayerNames } from '@/games/_shared/usePlayerNames';
import { sound } from '@/services/sound';
import { randInt, derive } from '@/domain/rng';
import { buildActionLine } from '@/domain/sentence';
import { BandSelect } from '@/games/_shared/BandSelect';
import { Dice } from '@/games/_shared/Dice';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import matrix from '@content/dice.matrix.json';
import shared from '@/games/_shared/shared.module.css';
import styles from './dice.module.css';

interface Entry { id: string; en: string; hi: string }

/** The face both dice settle on. The rolled entry is placed here, so the
 *  die and the sentence below it always show the same thing. */
const ROLLED_FACE = 0;

interface Props {
  ctx: GameContext;
  gameId: 'love-dice' | 'passion-dice';
}

type DiceAction =
  | { t: 'band'; band: Band | null }
  | { t: 'roll' }
  | { t: 'next' };

export function DiceGame({ ctx, gameId }: Props) {
  const lang = useLang((s) => s.lang);
  const [band, setBand] = useState<Band | null>(null);
  const [rolling, setRolling] = useState(false);
  const [roll, setRoll] = useState<{ a: Entry; b: Entry; mod: Entry | null } | null>(null);
  const [faces, setFaces] = useState({ a: 0, b: 0 });
  const [turn, setTurn] = useState<0 | 1>(0);
  const [count, setCount] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);

  const games = matrix.games as Record<string, Record<string, { actions: Entry[]; targets: Entry[] }>>;
  const mods = matrix.modifiers as Entry[];
  const bandData = band ? games[gameId]?.[band] : undefined;
  /** Roll counter. A ref, because setCount is async and two quick rolls
   *  would otherwise derive the same generator twice. */
  const rollNoRef = useRef(0);
  /** Pool indices of the current roll, so the dice faces can show the
   *  entry that was actually rolled rather than an unrelated one. */
  const lastIdx = useRef({ a: 0, b: 0 });

  /**
   * Long distance.
   *
   * The dice outcome is drawn from ctx.rng, which is seeded identically on
   * both devices, so the two screens land on the same faces without the
   * result ever being transmitted. Only the trigger crosses the wire.
   */
  const sync = useSyncedGame<DiceAction>(ctx, (action) => {
    if (action.t === 'band') applyBand(action.band);
    else if (action.t === 'roll') doRoll();
    else if (action.t === 'next') applyNext();
  }, 'dice');

  // Real names for the two seats. Bare 'A' and 'B' were meaningless when
  // joining by room code — neither player knew which letter they were.
  const seats = usePlayerNames(sync.isHost, sync.isRemote);

  const doRoll = useCallback(() => {
    if (!bandData || rolling) return;
    setRolling(true);
    sound.unlock();
    sound.play('dice-roll');
    ctx.haptics.impact();

    /*
     * One independent generator per roll, keyed by a COUNTER HELD IN A REF.
     *
     * ctx.rng is a single mutable stream: its next value depends on how many
     * times it has already been called. Two devices only match if they
     * consume it identically through every render and animation, which they
     * do not. One stray call and the pair rolls different dice forever.
     *
     * rollNo comes from a ref, not from `count`, because setCount is async —
     * two rolls in quick succession would otherwise reuse the same index.
     */
    const rollNo = ++rollNoRef.current;
    const r = derive(ctx.seed, `dice:${gameId}`, rollNo);

    const ai = randInt(r, 0, bandData.actions.length - 1);
    const bi = randInt(r, 0, bandData.targets.length - 1);
    // A modifier appears roughly one roll in three.
    const useMod = r() < 0.34;
    const mi = randInt(r, 0, mods.length - 1);

    lastIdx.current = { a: ai, b: bi };
    // Both dice settle on ROLLED_FACE, where the rolled entry is placed.
    setFaces({ a: ROLLED_FACE, b: ROLLED_FACE });

    timers.current.push(window.setTimeout(() => {
      setRolling(false);
      setRoll({
        a: bandData.actions[ai]!,
        b: bandData.targets[bi]!,
        mod: useMod ? mods[mi]! : null,
      });
      setCount((c) => c + 1);
      ctx.players.swapTurn();     // round signal for the endless host timer
      sound.play('card-reveal');
    }, 1400));
  }, [bandData, rolling, ctx, mods, gameId]);

  const applyNext = () => {
    setTurn((t) => (t === 0 ? 1 : 0));
    setRoll(null);
    sound.play('ui-tap');
  };

  const applyBand = (b: Band | null) => {
    setBand(b);
    setRoll(null);
    setCount(0);
    // Both devices restart the roll sequence together.
    rollNoRef.current = 0;
  };

  const nextTurn = () => sync.dispatch({ t: 'next' });
  const rollNow = () => { if (!rolling) sync.dispatch({ t: 'roll' }); };

  if (!band) return <BandSelect onPick={(b) => sync.dispatch({ t: 'band', band: b })} />;
  if (!bandData) return null;

  /*
   * The six labels on each die MUST include the one that was actually rolled.
   *
   * The old code showed `actions.slice(0, 6)` and lit face `ai % 6`, while
   * the sentence below used `actions[ai]`. With 30 actions per band those
   * two only agree when ai < 6 — so 80% of rolls displayed a die reading
   * one thing and a line of text saying another. That is the confusion.
   *
   * Now the rolled entry is placed at a known face and the other five are
   * filled around it, so the die and the sentence can never disagree.
   */
  const faceWindow = (pool: Entry[], picked: number): Entry[] => {
    // Index 0 of this array is ROLLED_FACE, which is where the die stops,
    // so the picked entry goes first and the rest fill the remaining faces.
    const out: Entry[] = [];
    for (let k = 0; k < 6; k++) out.push(pool[(picked + k) % pool.length]!);
    return out;
  };

  const aPool = roll ? faceWindow(bandData.actions, lastIdx.current.a) : bandData.actions.slice(0, 6);
  const bPool = roll ? faceWindow(bandData.targets, lastIdx.current.b) : bandData.targets.slice(0, 6);
  const aLabels = aPool.map((e) => (lang === 'en' ? e.en : e.hi));
  const bLabels = bPool.map((e) => (lang === 'en' ? e.en : e.hi));

  /*
   * Assembled through the shared builder so spacing, capitalisation and the
   * final stop are handled in one place. Concatenation here produced double
   * punctuation whenever a modifier already ended in a full stop.
   */
  const line = roll
    ? buildActionLine({
        action: roll.a,
        target: roll.b,
        ...(roll.mod ? { duration: roll.mod } : {}),
      })
    : null;

  return (
    <div className={shared.frame} data-band={band}>
      <div className={shared.topline}>
        <button className={styles.bandBtn} onClick={() => sync.dispatch({ t: 'band', band: null })}>
          <Icon name={`em-${band}`} size={18} alt="" />
        </button>
        <span className={shared.kicker}>
          {lang === 'en' ? `${count} rolls` : `${count} रोल`}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <ReactionTray />
      </div>

      <div className={styles.turnRow}>
        <span className={`${styles.turnPill} ${turn === 0 ? styles.turnOn : ''}`}>{seats.a}</span>
        <span className={shared.kicker}>
          {lang === 'en' ? 'rolls and performs' : 'रोल करे और करे'}
        </span>
        <span className={`${styles.turnPill} ${turn === 1 ? styles.turnOn : ''}`}>{seats.b}</span>
      </div>

      <div className={shared.arena}>
        <div className={styles.diceArea}>
          <div className={styles.dicePair}>
            <Dice face={faces.a} labels={aLabels} rolling={rolling} tone="a" />
            <Dice face={faces.b} labels={bLabels} rolling={rolling} tone="b" />
          </div>

          {line && !rolling && (
            <div className={`${styles.result} animPop`}>
              <T as="p" className={shared.promptText} value={line} />
              {roll?.mod && (
                <span className={styles.modTag}>
                  {lang === 'en' ? roll.mod.en : roll.mod.hi}
                </span>
              )}
            </div>
          )}

          {!line && !rolling && (
            <p className={shared.muted}>
              {lang === 'en' ? 'Tap Roll to begin.' : 'शुरू करने के लिए Roll दबाओ।'}
            </p>
          )}
        </div>
      </div>

      <div className={shared.actions}>
        {roll && !rolling ? (
          <>
            <Button variant="secondary" onClick={nextTurn}>
              {lang === 'en' ? 'Swap turn' : 'बारी बदलो'}
            </Button>
            <Button onClick={rollNow}>{lang === 'en' ? 'Roll again' : 'फिर रोल'}</Button>
          </>
        ) : (
          <Button full onClick={rollNow} disabled={rolling}>
            {rolling
              ? lang === 'en' ? 'Rolling' : 'घूम रहे हैं'
              : lang === 'en' ? 'Roll' : 'रोल करो'}
          </Button>
        )}
      </div>
    </div>
  );
}

export function LoveDiceGame({ ctx }: { ctx: GameContext }) {
  return <DiceGame ctx={ctx} gameId="love-dice" />;
}

export function PassionDiceGame({ ctx }: { ctx: GameContext }) {
  return <DiceGame ctx={ctx} gameId="passion-dice" />;
}

export default {
  id: 'love-dice',
  name: { en: 'Love Dice', hi: 'लव डाइस' },
  icon: 'ic-dice',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: LoveDiceGame,
};
