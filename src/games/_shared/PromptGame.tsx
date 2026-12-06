/**
 * PromptGame.tsx — the shared engine behind every draw-a-prompt game.
 *
 * Confession Cherry, Dare Me, Truth or Tease, Truth or Challenge and the
 * dice/wheel games all reduce to: pick a band, draw an item through the
 * seen-set, show it, let both partners act, advance the turn.
 *
 * Writing this once means the repeat-avoidance rules are enforced identically
 * everywhere instead of being reimplemented (and subtly broken) per game.
 */

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ReactionTray } from '@/components/ReactionTray';
import { LangToggle } from '@/components/LangToggle';
import { T } from '@/components/T';
import { derive } from '@/domain/rng';
import { useLang, t } from '@/services/i18n';
import { sound } from '@/services/sound';
import { storage } from '@/services/storage';
import {
  createDrawSession, createSeenState, draw, drawShared, seenStorageKey,
  type DrawSession, type SeenState,
} from '@/domain/seenSet';
import type { Band, Bilingual, GameContext } from './GameModule';
import { BandSelect } from './BandSelect';
import { useSyncedGame, isMyTurn } from './useSyncedGame';
import { LinkPill } from './LinkPill';
import { usePlayerNames } from './usePlayerNames';
import ui from '@content/ui-copy.json';
import shared from './shared.module.css';
import styles from './promptGame.module.css';

export interface PromptItem {
  id: string;
  category?: string;
  en: string;
  hi: string;
  /** Truth/tease, truth/challenge, done-it/never... shown as a tag. */
  kind?: string;
  durationSec?: number;
}

/** Everything that crosses the wire in a prompt game. */
type PromptAction =
  | { t: 'band'; band: Band }
  | { t: 'advance'; kind: 'primary' | 'secondary' };

export interface PromptGameConfig {
  gameId: string;
  icon: string;
  title: Bilingual;
  /** Items per band. Games without bands pass a single 'soft' key. */
  pools: Partial<Record<Band, PromptItem[]>>;
  banded: boolean;
  /** Two buttons under the card. Left is always the free/neutral one. */
  actions?: {
    secondary: Bilingual;
    primary: Bilingual;
  };
  /** Optional label above the prompt, e.g. who performs. */
  turnHint?: Bilingual;
  /** Called when the primary action is used — for scoring games. */
  onPrimary?: () => void;
}

export function PromptGame({ ctx, config }: { ctx: GameContext; config: PromptGameConfig }) {
  const lang = useLang((s) => s.lang);
  /*
   * Together mode gets its own generator, seeded from ctx.seed once.
   * Long distance never reaches here — it uses drawShared/derive, which
   * are positionless. Keeping ONE source per game means no future edit
   * can accidentally point the synced path at a positional stream.
   */
  const localRng = useMemo(() => derive(ctx.seed, 'local'), [ctx.seed]);
  const copy = ui as any;

  const [band, setBand] = useState<Band | null>(config.banded ? null : 'soft');
  const [item, setItem] = useState<PromptItem | null>(null);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [count, setCount] = useState(0);
  const [exiting, setExiting] = useState<'primary' | 'secondary' | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const seenRef = useRef<SeenState | null>(null);
  const sessionRef = useRef<DrawSession>(createDrawSession());
  const timers = useRef<number[]>([]);

  /**
   * Long distance.
   *
   * Only two things need to cross the wire: which band we picked, and the
   * fact that a card was resolved. The card itself never travels — both
   * devices draw from the same pool with the same seeded RNG and the same
   * seen-set, so they land on the same item independently.
   */
  const sync = useSyncedGame<PromptAction>(ctx, (action, origin) => {
    if (action.t === 'band') {
      applyBand(action.band, origin);
    } else if (action.t === 'advance') {
      applyAdvance(action.kind, origin);
    }
  }, `prompt:${config.gameId}`);

  // Real names for the two seats. Bare 'A' and 'B' were meaningless when
  // joining by room code — neither player knew which letter they were.
  const seats = usePlayerNames(sync.isHost, sync.isRemote);

  useEffect(() => () => { timers.current.forEach(window.clearTimeout); }, []);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const pool = band ? config.pools[band] ?? [] : [];

  const nextItem = useCallback((turnIndex: number) => {
    if (!band || pool.length === 0) return;

    /**
     * LONG DISTANCE takes a completely different path.
     *
     * draw() weights by a seen-set loaded from THIS phone's localStorage, so
     * two phones with different play histories land on different cards even
     * from an identical seed. That is exactly what the user saw: partners in
     * one room reading different prompts.
     *
     * drawShared() takes only (seed, turnIndex) — two values both devices
     * provably agree on — so the pair cannot diverge, and a reconnect at
     * turn 12 still lands on card 12.
     */
    if (ctx.mode === 'long-distance') {
      setItem(drawShared(pool, ctx.seed, turnIndex) as PromptItem);
      return;
    }

    if (!seenRef.current) {
      const key = seenStorageKey(config.gameId, band);
      seenRef.current = storage.get<SeenState>(key, createSeenState(config.gameId, band));
    }
    const res = draw(pool, seenRef.current, sessionRef.current, localRng);
    seenRef.current = res.state;
    sessionRef.current = res.session;
    storage.set(seenStorageKey(config.gameId, band), res.state);

    setItem(res.item);
    if (res.justExhausted) {
      setNotice(t(copy.empty.poolExhausted.body, lang));
      later(() => setNotice(null), 3200);
    }
  }, [band, pool, config.gameId, localRng, ctx.mode, ctx.seed, lang, copy]);

  /** Band change, from either device. */
  const applyBand = (b: Band, _origin: 'local' | 'remote') => {
    setBand(b);
    seenRef.current = null;
    sessionRef.current = createDrawSession();
    setCount(0);
    setTurn(0);
    setItem(null);
  };

  const startBand = (b: Band) => sync.dispatch({ t: 'band', band: b });

  useEffect(() => {
    if (band && !item && pool.length) nextItem(count);
  }, [band, item, pool.length, nextItem, count]);

  /** Card resolved, from either device. Both run the identical animation. */
  const applyAdvance = (kind: 'primary' | 'secondary', _origin: 'local' | 'remote') => {
    setExiting((cur) => cur ?? kind);
    sound.play(kind === 'primary' ? 'card-complete' : 'card-pass');
    ctx.haptics.tap();
    if (kind === 'primary') config.onPrimary?.();

    later(() => {
      setExiting(null);
      setCount((c) => c + 1);
      setTurn((tn) => (tn === 0 ? 1 : 0));
      setItem(null);
      // Tells the host a round completed. These games are endless and never
      // call finish(), so this is the only round signal it can observe.
      ctx.players.swapTurn();
    }, 380);
  };

  const advance = (kind: 'primary' | 'secondary') => {
    if (exiting) return;
    // In long distance only the player whose turn it is may resolve the card,
    // otherwise both devices advance twice and the pools desynchronise.
    if (sync.isRemote && !isMyTurn(count, sync.isHost, true)) return;
    sync.dispatch({ t: 'advance', kind });
  };

  if (config.banded && !band) {
    return <BandSelect onPick={startBand} />;
  }

  if (!item) {
    return (
      <div className={shared.centered}>
        <Icon name={config.icon} size={56} alt="" />
        <p className={shared.muted}>
          {pool.length === 0
            ? lang === 'en' ? 'No content for this level yet.' : 'इस लेवल का कंटेंट अभी नहीं है।'
            : '...'}
        </p>
        {config.banded && (
          <Button variant="ghost" onClick={() => setBand(null)}>
            {t(copy.controls.back, lang)}
          </Button>
        )}
      </div>
    );
  }

  const actions = config.actions ?? {
    secondary: copy.controls.pass,
    primary: copy.controls.done,
  };

  return (
    <div className={shared.frame} data-band={band ?? 'soft'}>
      <div className={shared.topline}>
        {config.banded ? (
          <button className={styles.bandBtn} onClick={() => setBand(null)}>
            <Icon name={`em-${band}`} size={18} alt="" />
          </button>
        ) : (
          <Icon name={config.icon} size={22} alt="" />
        )}
        <span className={shared.kicker}>
          {lang === 'en' ? `${count} played` : `${count} खेले`}
        </span>
        <LangToggle compact />
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <ReactionTray />
      </div>

      <div className={styles.turnRow}>
        <span className={`${styles.turnPill} ${turn === 0 ? styles.turnOn : ''}`}>{seats.a}</span>
        <span className={shared.kicker}>
          {config.turnHint
            ? t(config.turnHint, lang)
            : lang === 'en' ? 'reads it out' : 'पढ़कर सुनाए'}
        </span>
        <span className={`${styles.turnPill} ${turn === 1 ? styles.turnOn : ''}`}>{seats.b}</span>
      </div>

      <div className={shared.arena}>
        <div
          key={item.id}
          className={`${shared.promptCard} ${
            exiting === 'primary' ? 'animComplete' : exiting === 'secondary' ? 'animPass' : 'animDraw'
          }`}
        >
          {item.kind && <span className={shared.tag}>{item.kind}</span>}
          <T as="p" className={shared.promptText} value={{ en: item.en, hi: item.hi }} />
          {item.durationSec && (
            <span className={styles.duration}>
              {item.durationSec >= 60
                ? `${Math.round(item.durationSec / 60)} min`
                : `${item.durationSec}s`}
            </span>
          )}
        </div>
      </div>

      {notice && <div className={`${styles.notice} animPop`}>{notice}</div>}

      <div className={shared.actions}>
        <Button variant="secondary" onClick={() => advance('secondary')} disabled={Boolean(exiting)}>
          {t(actions.secondary, lang)}
        </Button>
        <Button onClick={() => advance('primary')} disabled={Boolean(exiting)}>
          {t(actions.primary, lang)}
        </Button>
      </div>
    </div>
  );
}
