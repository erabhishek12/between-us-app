import { useState } from 'react';
import { assets } from '@/domain/assets';
import { sound } from '@/services/sound';
import styles from './ReactionTray.module.css';
import { vibrate } from '@/native';

/** The fixed set of eight. These are generated PNGs, never emoji characters. */
export const REACTIONS = [
  'rx-heart', 'rx-flame', 'rx-sparkle', 'rx-kiss',
  'rx-note', 'rx-drop', 'rx-bolt', 'rx-flower',
] as const;

export type ReactionId = (typeof REACTIONS)[number];

interface Flying {
  key: number;
  id: ReactionId;
  x: number;
}

interface Props {
  onSend?: (id: ReactionId) => void;
  /** Rate limit: reactions per ten seconds. */
  limit?: number;
}

export function ReactionTray({ onSend, limit = 6 }: Props) {
  const [flying, setFlying] = useState<Flying[]>([]);
  const [recent, setRecent] = useState<number[]>([]);
  const [open, setOpen] = useState(false);

  const send = (id: ReactionId) => {
    const now = Date.now();
    const window = recent.filter((t) => now - t < 10_000);
    if (window.length >= limit) return;
    setRecent([...window, now]);

    const key = now + Math.random();
    setFlying((f) => [...f, { key, id, x: 20 + Math.random() * 60 }]);
    window.length; // keep lint quiet about unused
    setTimeout(() => setFlying((f) => f.filter((x) => x.key !== key)), 1400);

    sound.play('reaction');
    vibrate(10);
    onSend?.(id);
  };

  return (
    <>
      <div className={styles.flyLayer} aria-hidden="true">
        {flying.map((f) => (
          <img
            key={f.key}
            src={assets.ui(f.id)}
            alt=""
            className={`${styles.fly} animFloat`}
            style={{ left: `${f.x}%` }} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        ))}
      </div>

      <div className={styles.tray}>
        {!open ? (
          <button
            className={styles.toggle}
            onClick={() => { sound.play('ui-tap'); setOpen(true); }}
            aria-label="Open reactions"
          >
            <img src={assets.ui('rx-heart')} alt="" width={24} height={24} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
          </button>
        ) : (
          <div className={`${styles.row} animPop`}>
            {REACTIONS.map((id) => (
              <button key={id} className={styles.reaction} onClick={() => send(id)} aria-label={id}>
                <img src={assets.ui(id)} alt="" width={30} height={30} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
              </button>
            ))}
            <button className={styles.close} onClick={() => setOpen(false)} aria-label="Close reactions">
              <img src={assets.ui('ui-close')} alt="" width={18} height={18} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
