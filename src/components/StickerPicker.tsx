/**
 * StickerPicker — the tabbed sticker grid, shared by chat and by games.
 *
 * The in-game tray already had tabs; chat needed the same thing. Rather than
 * copy that markup into Chat.tsx (where it would immediately drift), the
 * grid lives here once and both callers render it.
 *
 * Categories come from the folder layout and are generated automatically by
 * plugins/stickers-plugin.mjs:
 *
 *   public/assets/stickers/           -> "Stickers"
 *   public/assets/stickers/romantic/  -> "Romantic"
 */

import { useState } from 'react';
import {
  STICKER_CATEGORIES,
  stickersIn,
  stickerLabel,
  HAS_STICKERS,
} from '@/domain/stickers';
import { Sticker } from './Sticker';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import styles from './stickerPicker.module.css';

interface Props {
  onPick: (stickerId: string) => void;
  /** Rendered size of each tile. Chat uses larger tiles than the game tray. */
  size?: number;
}

export function StickerPicker({ onPick, size = 56 }: Props) {
  const lang = useLang((s) => s.lang);
  const [cat, setCat] = useState<string>(() => STICKER_CATEGORIES[0]?.id ?? 'all');

  if (!HAS_STICKERS) {
    return (
      <div className={styles.empty}>
        <p>
          {lang === 'en'
            ? 'No stickers yet. Drop image files into public/assets/stickers — they appear automatically.'
            : 'अभी कोई स्टिकर नहीं। public/assets/stickers में फ़ाइलें डाल दो — अपने आप आ जाएँगे।'}
        </p>
      </div>
    );
  }

  const items = stickersIn(cat);

  return (
    <div className={styles.panel}>
      {/* Tabs only when there is more than one folder — otherwise the row is
          pure noise. */}
      {STICKER_CATEGORIES.length > 1 && (
        <div className={styles.tabs} role="tablist">
          {STICKER_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={cat === c.id}
              className={`${styles.tab} ${cat === c.id ? styles.tabOn : ''}`}
              onClick={() => {
                setCat(c.id);
                sound.play('ui-tap');
              }}
            >
              {lang === 'hi' ? c.hi : c.en}
            </button>
          ))}
        </div>
      )}

      <div
        className={styles.grid}
        style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${size}px, 1fr))` }}
      >
        {items.map((s) => {
          const label = stickerLabel(s.id, lang === 'hi' ? 'hi' : 'en');
          return (
            <button
              key={s.id}
              type="button"
              className={styles.cell}
              onClick={() => onPick(s.id)}
              aria-label={label}
              title={label}
            >
              {/* Sticker picks the right element per format — .webm needs a
                  <video> and .tgs needs a Lottie renderer, and both show
                  nothing at all inside an <img>. */}
              <Sticker id={s.id} size={size} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
