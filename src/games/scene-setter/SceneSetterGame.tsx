import { useCallback, useRef, useState } from 'react';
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
import { BandSelect } from '@/games/_shared/BandSelect';
import type { Band, GameContext } from '@/games/_shared/GameModule';
import slots from '@content/scene-setter.slots.json';
import shared from '@/games/_shared/shared.module.css';
import styles from './scene.module.css';

interface Pair { id: string; a: { en: string; hi: string }; b: { en: string; hi: string } }
interface Entry { id: string; en: string; hi: string }

type SceneAction = { t: 'band'; band: Band | null } | { t: 'next' };

export function SceneSetterGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [band, setBand] = useState<Band | null>(null);
  const [scene, setScene] = useState<{ pair: Pair; place: Entry; opener: Entry; swap: boolean } | null>(null);
  const [count, setCount] = useState(0);

  const bands = slots.bands as Record<string, { rolePairs: Pair[]; places: Entry[]; openers: Entry[] }>;
  const data = band ? bands[band] : undefined;
  /** Draw counter. A ref, because setCount is async and two quick taps
   *  would otherwise derive the same generator twice. */
  const sceneNoRef = useRef(0);

  /** Scenes are generated from the shared seed, so only the tap syncs. */
  const sync = useSyncedGame<SceneAction>(ctx, (action) => {
    if (action.t === 'band') { setBand(action.band); setScene(null); setCount(0); }
    else if (action.t === 'next') nextScene();
  }, 'scene');

  const nextScene = useCallback(() => {
    if (!data) return;
    sound.unlock();
    sound.play('card-draw');
    // Independent generator per scene. ctx.rng is positional and cannot be
    // relied on across two devices — see derive() in domain/rng.ts.
    const sceneNo = ++sceneNoRef.current;
    const r = derive(ctx.seed, 'scene', sceneNo);
    setScene({
      pair: data.rolePairs[randInt(r, 0, data.rolePairs.length - 1)]!,
      place: data.places[randInt(r, 0, data.places.length - 1)]!,
      opener: data.openers[randInt(r, 0, data.openers.length - 1)]!,
      swap: r() < 0.5,
    });
    setCount((c) => c + 1);
  }, [data, ctx]);

  if (!band) {
    return <BandSelect onPick={(b) => sync.dispatch({ t: 'band', band: b })} />;
  }
  if (!data) return null;

  const roleA = scene ? (scene.swap ? scene.pair.b : scene.pair.a) : null;
  const roleB = scene ? (scene.swap ? scene.pair.a : scene.pair.b) : null;

  return (
    <div className={shared.frame} data-band={band}>
      <div className={shared.topline}>
        <button className={styles.bandBtn} onClick={() => sync.dispatch({ t: 'band', band: null })}>
          <Icon name={`em-${band}`} size={18} alt="" />
        </button>
        <span className={shared.kicker}>
          {lang === 'en' ? `${count} scenes` : `${count} सीन`}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <ReactionTray />
      </div>

      <div className={shared.arena}>
        {scene && roleA && roleB ? (
          <div className={`${styles.scene} animDraw`} key={scene.pair.id + count}>
            <T as="span" className={styles.placeTag} value={scene.place} />

            <div className={styles.roles}>
              <div className={`${styles.role} ${styles.roleA}`}>
                <span className={styles.roleWho}>A</span>
                <T as="span" className={styles.roleText} value={roleA} />
              </div>
              <div className={`${styles.role} ${styles.roleB}`}>
                <span className={styles.roleWho}>B</span>
                <T as="span" className={styles.roleText} value={roleB} />
              </div>
            </div>

            <T as="p" className={styles.opener} value={scene.opener} />
            <span className={shared.kicker}>
              {lang === 'en' ? 'no timer — play it out' : 'कोई टाइमर नहीं — जी भर के खेलो'}
            </span>
          </div>
        ) : (
          <div className={shared.centered}>
            <Icon name="ic-truthdare" size={60} alt="" />
            <p className={shared.muted}>
              {lang === 'en'
                ? 'A place, two roles, and a first line. Stay in character.'
                : 'एक जगह, दो किरदार, और पहली लाइन। किरदार में रहो।'}
            </p>
          </div>
        )}
      </div>

      <div className={shared.actions}>
        <Button full onClick={() => sync.dispatch({ t: 'next' })}>
          {scene
            ? lang === 'en' ? 'New scene' : 'नया सीन'
            : lang === 'en' ? 'Draw a scene' : 'सीन निकालो'}
        </Button>
      </div>
    </div>
  );
}

export default {
  id: 'scene-setter',
  name: { en: 'Scene Setter', hi: 'सीन सेटर' },
  icon: 'ic-truthdare',
  supportedModes: ['together', 'long-distance'] as const,
  bands: ['soft', 'sensual', 'wild'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: SceneSetterGame,
};
