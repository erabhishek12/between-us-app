import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ReactionTray } from '@/components/ReactionTray';
import { LangToggle } from '@/components/LangToggle';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { LinkPill } from '@/games/_shared/LinkPill';
import { T } from '@/components/T';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { randInt, derive } from '@/domain/rng';
import { buildActionLine } from '@/domain/sentence';
import { BandSelect } from '@/games/_shared/BandSelect';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import wedges from '@content/spin.wedges.json';
import shared from '@/games/_shared/shared.module.css';
import styles from './spin.module.css';

interface Entry { id: string; en: string; hi: string }

const SPIN_MS = 2600;

type SpinAction = { t: 'band'; band: Band | null } | { t: 'spin' };

export function SpinTheHeartGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [band, setBand] = useState<Band | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [angle, setAngle] = useState(0);
  const [result, setResult] = useState<{ who: Entry; action: Entry; place: Entry; dur: Entry } | null>(null);
  const [count, setCount] = useState(0);
  const timers = useRef<number[]>([]);

  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);

  const wheels = wedges.wheels as { who: Entry[]; duration: Entry[] };
  const bands = wedges.bands as Record<string, { actions: Entry[]; places: Entry[] }>;
  const data = band ? bands[band] : undefined;
  /** Draw counter. A ref, because setCount is async and two quick taps
   *  would otherwise derive the same generator twice. */
  const spinNoRef = useRef(0);

  /** Only the trigger travels; the wedge comes from the shared seed. */
  const sync = useSyncedGame<SpinAction>(ctx, (action) => {
    if (action.t === 'band') { setBand(action.band); setResult(null); setCount(0); }
    else if (action.t === 'spin') spin();
  }, 'spin');

  const spin = useCallback(() => {
    if (!data || spinning) return;
    setSpinning(true);
    setResult(null);
    sound.unlock();
    sound.play('card-shuffle');
    ctx.haptics.impact();

    /*
     * An independent generator per spin, keyed by a ref counter.
     * ctx.rng is positional — its value depends on the call count, which two
     * devices never match. See derive() in domain/rng.ts.
     */
    const spinNo = ++spinNoRef.current;
    const r = derive(ctx.seed, 'spin', spinNo);

    const wi = randInt(r, 0, wheels.who.length - 1);
    const ai = randInt(r, 0, data.actions.length - 1);
    const pi = randInt(r, 0, data.places.length - 1);
    const di = randInt(r, 0, wheels.duration.length - 1);

    // Land the pointer on the action wedge, after several full turns.
    const seg = 360 / data.actions.length;
    setAngle((a) => a + 360 * 5 + (360 - ai * seg - seg / 2) - (a % 360));

    timers.current.push(window.setTimeout(() => {
      setSpinning(false);
      setResult({
        who: wheels.who[wi]!,
        action: data.actions[ai]!,
        place: data.places[pi]!,
        dur: wheels.duration[di]!,
      });
      ctx.players.swapTurn();   // round signal for the host
      setCount((c) => c + 1);
      sound.play('card-reveal');
      ctx.haptics.tap();
    }, SPIN_MS));
  }, [data, spinning, ctx, wheels]);

  if (!band) return <BandSelect onPick={(b) => sync.dispatch({ t: 'band', band: b })} />;
  if (!data) return null;

  /*
   * buildActionLine, not string concatenation.
   *
   * The pools write every target as "their X" / "उनके X". When the wheel
   * lands on "They do this to you" the raw concatenation still said
   * "their cheek", which is the wrong person in both languages. The builder
   * flips the possessive to match the actor and punctuates once.
   */
  const line = result
    ? buildActionLine({
        who: result.who,
        action: result.action,
        target: result.place,
        duration: result.dur,
      })
    : null;

  const seg = 360 / data.actions.length;

  return (
    <div className={shared.frame} data-band={band}>
      <div className={shared.topline}>
        <button className={styles.bandBtn} onClick={() => sync.dispatch({ t: 'band', band: null })}>
          <Icon name={`em-${band}`} size={18} alt="" />
        </button>
        <span className={shared.kicker}>
          {lang === 'en' ? `${count} spins` : `${count} स्पिन`}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <ReactionTray />
      </div>

      <div className={shared.arena}>
        <div className={styles.area}>
          <div className={styles.wheelWrap}>
            <div className={styles.pointer} aria-hidden="true" />
            <div
              className={styles.wheel}
              style={{
                transform: `rotate(${angle}deg)`,
                transitionDuration: `${SPIN_MS}ms`,
              }}
            >
              {data.actions.map((a, i) => (
                <div
                  key={a.id}
                  className={styles.wedge}
                  style={{
                    transform: `rotate(${i * seg}deg)`,
                    // conic slice via clip-path on a square
                    background: i % 2 === 0
                      ? 'linear-gradient(90deg, var(--accent), var(--accent-2))'
                      : 'linear-gradient(90deg, var(--pink-200), var(--pink-300))',
                    clipPath: `polygon(50% 50%, 100% ${50 - Math.tan((seg * Math.PI) / 360) * 50}%, 100% ${50 + Math.tan((seg * Math.PI) / 360) * 50}%)`,
                  }}
                />
              ))}
              <div className={styles.hub}>
                <Icon name="mark" size={40} alt="" />
              </div>
            </div>
          </div>

          {line && !spinning && (
            <div className={`${styles.result} animPop`}>
              <T as="p" className={shared.promptText} value={line} />
            </div>
          )}
          {!line && !spinning && (
            <p className={shared.muted}>
              {lang === 'en' ? 'Three wheels, one instruction.' : 'तीन पहिए, एक निर्देश।'}
            </p>
          )}
        </div>
      </div>

      <div className={shared.actions}>
        <Button full onClick={() => { if (!spinning) sync.dispatch({ t: 'spin' }); }} disabled={spinning}>
          {spinning
            ? lang === 'en' ? 'Spinning' : 'घूम रहा है'
            : result
              ? lang === 'en' ? 'Spin again' : 'फिर घुमाओ'
              : lang === 'en' ? 'Spin' : 'घुमाओ'}
        </Button>
      </div>
    </div>
  );
}

export default {
  id: 'spin-the-heart',
  name: { en: 'Spin the Heart', hi: 'स्पिन द हार्ट' },
  icon: 'ic-roulette',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: SpinTheHeartGame,
};
