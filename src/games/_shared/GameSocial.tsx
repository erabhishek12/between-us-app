/**
 * GameSocial.tsx — the in-game reaction + message layer.
 *
 * One component, mounted by every game, that provides:
 *   - an animated sticker tray (GIF or PNG), sent live to the partner
 *   - a quick message box usable without leaving the game
 *   - floating bubbles for whatever the partner sends back
 *
 * Reactions used to animate only on the sender's own screen because no game
 * passed an onSend handler to ReactionTray. Everything here goes over the
 * wire.
 */

import { useEffect, useRef, useState } from 'react';
import { useGameChannel } from './useGameChannel';
import { Icon } from '@/components/Icon';
import { HAS_STICKERS } from '@/domain/stickers';
import { Sticker } from '@/components/Sticker';
import { StickerPicker } from '@/components/StickerPicker';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import type { GameContext } from './GameModule';
import styles from './gameSocial.module.css';
import { vibrate } from '@/native';

interface Props {
  ctx: GameContext;
  /** Partner's display name, for the incoming bubble label. */
  partnerName?: string;
}

/** Canned lines, so a reply costs one tap instead of typing mid-game. */
const QUICK = [
  { en: 'Your turn', hi: 'तुम्हारी बारी' },
  { en: 'Nice one', hi: 'वाह' },
  { en: 'Waiting', hi: 'इंतज़ार है' },
  { en: 'One minute', hi: 'एक मिनट' },
] as const;

export function GameSocial({ ctx, partnerName }: Props) {
  const lang = useLang((s) => s.lang);
  const { reactions, messages, sendReaction, sendMessage, isRemote } = useGameChannel(ctx);

  const [tray, setTray] = useState(false);
  const [composer, setComposer] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (composer) inputRef.current?.focus();
  }, [composer]);

  const fire = (id: string) => {
    sound.play('reaction');
    vibrate(10);
    sendReaction(id);
    setTray(false);
  };

  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    sendMessage(text);
    setDraft('');
    setComposer(false);
    sound.play('ui-tap');
  };

  return (
    <>
      {/* Floating stickers. Pointer-events off so they never block a tap on
          the game underneath. */}
      <div className={styles.flyLayer} aria-hidden="true">
        {reactions.map((r) => (
          <span
            key={r.key}
            className={styles.fly}
            data-from={r.from}
            /* Offset derived from the key rather than a random call: a
               random value re-rolled on every render, so the sticker jumped
               sideways mid-flight. Game code must also stay deterministic. */
            style={{ left: `${(r.from === 'me' ? 62 : 12) + ((r.key * 37) % 22)}%` }}
          >
            <Sticker id={r.id} size={54} />
          </span>
        ))}
      </div>

      {/* Incoming and outgoing message bubbles. */}
      <div className={styles.msgLayer}>
        {messages.map((m) => (
          <div key={m.key} className={styles.bubble} data-from={m.from}>
            {m.from === 'them' && partnerName && (
              <span className={styles.who}>{partnerName}</span>
            )}
            <span className={styles.text}>{m.text}</span>
          </div>
        ))}
      </div>

      <div className={styles.dock}>
        {tray && !HAS_STICKERS && (
          <div className={styles.composer}>
            <p className={styles.localNote}>
              {lang === 'en'
                ? 'No stickers yet. Drop image files into public/assets/stickers — they appear automatically.'
                : 'अभी कोई स्टिकर नहीं। public/assets/stickers में फ़ाइलें डाल दो — अपने आप आ जाएँगे।'}
            </p>
          </div>
        )}

        {tray && HAS_STICKERS && (
          <div className={styles.stickerDock}>
            <StickerPicker onPick={fire} size={46} />
          </div>
        )}

        {composer && (
          <div className={styles.composer}>
            <div className={styles.quickRow}>
              {QUICK.map((q) => (
                <button
                  key={q.en}
                  className={styles.quick}
                  onClick={() => { sendMessage(lang === 'hi' ? q.hi : q.en); setComposer(false); }}
                >
                  {lang === 'hi' ? q.hi : q.en}
                </button>
              ))}
            </div>
            <div className={styles.inputRow}>
              <input
                ref={inputRef}
                className={styles.input}
                value={draft}
                maxLength={140}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
                placeholder={lang === 'en' ? 'Say something' : 'कुछ कहो'}
                aria-label={lang === 'en' ? 'Message' : 'संदेश'}
              />
              <button className={styles.send} onClick={submit} aria-label="Send">
                <Icon name="ui-send" size={20} alt="" />
              </button>
            </div>
          </div>
        )}

        <div className={styles.buttons}>
          <button
            className={styles.fab}
            data-on={tray}
            onClick={() => { setTray((v) => !v); setComposer(false); sound.play('ui-tap'); }}
            aria-label={lang === 'en' ? 'Reactions' : 'रिएक्शन'}
          >
            <Icon name="rx-heart" size={26} alt="" />
          </button>

          <button
            className={styles.fab}
            data-on={composer}
            onClick={() => { setComposer((v) => !v); setTray(false); sound.play('ui-tap'); }}
            aria-label={lang === 'en' ? 'Message' : 'संदेश'}
          >
            <Icon name="ui-chat" size={24} alt="" />
          </button>
        </div>

        {/* In together mode both players share one screen, so there is no
            partner to send to. Saying so beats a button that does nothing. */}
        {!isRemote && (tray || composer) && (
          <p className={styles.localNote}>
            {lang === 'en'
              ? 'Same screen — your partner is right here.'
              : 'एक ही स्क्रीन है — पार्टनर यहीं हैं।'}
          </p>
        )}
      </div>
    </>
  );
}
