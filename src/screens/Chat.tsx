/**
 * Chat.tsx — realtime messages between the two of you, and the miss button.
 *
 * The miss button is the point of this screen as much as the typing is. It
 * sends a message with no text: the other phone vibrates and shows a nudge
 * card. There is nothing to compose, which is exactly why it gets used.
 *
 * Rate limiting is deliberate. A button that buzzes someone else's phone
 * needs a cooldown or it becomes a weapon, so it locks for 30 seconds after
 * each send and says so.
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { useChat } from '@/services/chat';
import { useProfile, avatarSrc } from '@/services/profile';
import { StickerPicker } from '@/components/StickerPicker';
import { Sticker } from '@/components/Sticker';
import { ChatImage } from '@/components/ChatImage';
import styles from './Chat.module.css';

const NUDGE_COOLDOWN_MS = 30_000;

export function Chat() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const { messages, connected, error, connect, send, sendSticker, sendImage, nudge, markRead,
    deleteForEveryone } = useChat();
  const { me, partner, load, loadPartner } = useProfile();

  const [draft, setDraft] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [showStickers, setShowStickers] = useState(false);
  /** Message the user long-pressed, offered for unsending. */
  const [actionOn, setActionOn] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void connect();
    void load();
    void loadPartner();
    // Opening the screen IS reading them.
    void markRead();
  }, [connect, load, loadPartner, markRead]);

  // Stick to the bottom as messages arrive.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  // Cooldown ticker.
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(id);
  }, [cooldown]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    sound.play('ui-tap');
    void send(text);
  };

  /*
   * Long-press to unsend.
   *
   * A visible delete button on every bubble would clutter the log, and this
   * matches what people already expect from other chat apps. 480ms is the
   * usual threshold — shorter and a slow tap triggers it by accident.
   */
  const pressTimer = useRef<number | null>(null);
  const startPress = (m: { id: string; mine: boolean; deleted?: boolean; pending?: boolean }) => {
    // Only your own, not twice, and not while it is still sending — an
    // optimistic `tmp-...` id has no server row to withdraw.
    if (!m.mine || m.deleted || m.pending) return;
    pressTimer.current = window.setTimeout(() => setActionOn(m.id), 480);
  };
  const endPress = () => {
    if (pressTimer.current !== null) {
      window.clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };
  // A stray timer firing after unmount would setState on a dead component.
  useEffect(() => endPress, []);

  const pickSticker = (id: string) => {
    setShowStickers(false);
    sound.play('reaction');
    void sendSticker(id);
  };

  /*
   * Image send. The file input is reset afterwards so choosing the SAME
   * photo twice in a row still fires a change event — otherwise the second
   * attempt silently does nothing.
   */
  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    sound.play('ui-tap');
    // The caption is whatever is already typed, so a photo can carry a line.
    const cap = draft.trim();
    setDraft('');
    void sendImage(file, cap || undefined);
  };

  const doNudge = () => {
    if (cooldown > 0) return;
    sound.play('card-draw');
    setCooldown(NUDGE_COOLDOWN_MS / 1000);
    void nudge();
  };

  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      hour: '2-digit', minute: '2-digit',
    });

  return (
    <div className={styles.page}>
      {/* ------------------------------------------------------- header */}
      <header className={styles.head}>
        <button className={styles.back} onClick={() => nav(-1)} aria-label="Back">
          <Icon name="ui-back" size={20} alt="" />
        </button>
        <img className={styles.headPic} src={avatarSrc(partner)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        <div className={styles.headText}>
          <b>{partner?.displayName ?? (lang === 'en' ? 'Them' : 'वो')}</b>
          <small className={connected ? styles.online : styles.offline}>
            {connected
              ? lang === 'en' ? 'Connected' : 'जुड़े हुए'
              : lang === 'en' ? 'Connecting...' : 'जुड़ रहे हैं...'}
          </small>
        </div>
      </header>

      {/* ------------------------------------------------------ messages */}
      <div className={styles.log}>
        {messages.length === 0 && (
          <div className={styles.empty}>
            <Icon name="ui-memories" size={54} alt="" />
            <p>
              {lang === 'en'
                ? 'Nothing here yet. Say something, or just press the button below.'
                : 'अभी कुछ नहीं। कुछ लिखो, या नीचे वाला बटन दबा दो।'}
            </p>
          </div>
        )}

        {messages.map((m) =>
          /* A sticker is rendered bare — no bubble, no background. A
             chat bubble wrapped around a transparent PNG looks wrong and
             halves the sticker's visual size. */
          m.kind === 'sticker' ? (
            <div
              key={m.id}
              className={`${styles.row} ${m.mine ? styles.rowMine : ''}`}
            >
              {!m.mine && (
                <img
                  className={styles.bubblePic}
                  src={avatarSrc(partner)}
                  alt=""
                  onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                />
              )}
              <span
                className={styles.stickerMsg}
                onPointerDown={() => startPress(m)}
                onPointerUp={endPress}
                onPointerLeave={endPress}
              >
                {m.deleted ? (
                  <span className={`${styles.bubble} ${styles.tombstone}`}>
                    {lang === 'en' ? 'This sticker was deleted' : 'ये स्टिकर हटा दिया गया'}
                  </span>
                ) : (
                  <Sticker id={m.body ?? ''} size={104} />
                )}
                <small className={styles.stampBare}>
                  {time(m.createdAt)}
                  {m.pending && ' · ' + (lang === 'en' ? 'sending' : 'भेज रहे')}
                </small>
              </span>
              {m.mine && (
                <img
                  className={styles.bubblePic}
                  src={avatarSrc(me)}
                  alt=""
                  onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                />
              )}
            </div>
          ) : m.kind === 'image' ? (
            <div
              key={m.id}
              className={`${styles.row} ${m.mine ? styles.rowMine : ''}`}
            >
              {!m.mine && (
                <img
                  className={styles.bubblePic}
                  src={avatarSrc(partner)}
                  alt=""
                  onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                />
              )}
              <span
                className={`${styles.bubble} ${styles.photoBubble} ${
                  m.mine ? styles.mine : styles.theirs
                }`}
                onPointerDown={() => startPress(m)}
                onPointerUp={endPress}
                onPointerLeave={endPress}
              >
                {m.deleted ? (
                  <span className={styles.tombstone}>
                    {lang === 'en' ? 'This photo was deleted' : 'ये फ़ोटो हटा दी गई'}
                  </span>
                ) : (
                  <ChatImage
                    path={m.body}
                    localUrl={m.localUrl}
                    uploading={m.uploading}
                    caption={m.caption}
                  />
                )}
                <small className={styles.stamp}>{time(m.createdAt)}</small>
              </span>
              {m.mine && (
                <img
                  className={styles.bubblePic}
                  src={avatarSrc(me)}
                  alt=""
                  onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
                />
              )}
            </div>
          ) : m.kind === 'nudge' ? (
            <div key={m.id} className={styles.nudgeRow}>
              <span className={styles.nudgeCard}>
                <Icon name="rx-heart" size={20} alt="" />
                {m.mine
                  ? lang === 'en' ? 'You said you miss them' : 'तुमने कहा कि याद आ रही है'
                  : lang === 'en' ? 'They miss you' : 'उन्हें तुम्हारी याद आ रही है'}
                <small>{time(m.createdAt)}</small>
              </span>
            </div>
          ) : (
            <div
              key={m.id}
              className={`${styles.row} ${m.mine ? styles.rowMine : ''}`}
            >
              {!m.mine && <img className={styles.bubblePic} src={avatarSrc(partner)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />}
              <span
                className={`${styles.bubble} ${m.mine ? styles.mine : styles.theirs} ${
                  m.deleted ? styles.tombstone : ''
                }`}
                onPointerDown={() => startPress(m)}
                onPointerUp={endPress}
                onPointerLeave={endPress}
                onContextMenu={(e) => { if (m.mine && !m.deleted) e.preventDefault(); }}
              >
                {m.deleted
                  ? lang === 'en' ? 'This message was deleted' : 'ये मैसेज हटा दिया गया'
                  : m.body}
                <small className={styles.stamp}>
                  {time(m.createdAt)}
                  {m.pending && ' · ' + (lang === 'en' ? 'sending' : 'भेज रहे')}
                </small>
              </span>
              {m.mine && <img className={styles.bubblePic} src={avatarSrc(me)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      {error && <p className={styles.err}>{error}</p>}

      {/* Unsend sheet, opened by a long press on your own message. */}
      {actionOn && (
        <div
          className={styles.actionScrim}
          role="dialog"
          aria-modal="true"
          onClick={() => setActionOn(null)}
        >
          <div className={styles.actionCard} onClick={(e) => e.stopPropagation()}>
            <p className={styles.actionNote}>
              {lang === 'en'
                ? 'Remove this for both of you?'
                : 'दोनों के लिए हटा दें?'}
            </p>
            <button
              type="button"
              className={styles.actionDanger}
              onClick={() => {
                const id = actionOn;
                setActionOn(null);
                sound.play('ui-tap');
                void deleteForEveryone(id);
              }}
            >
              {lang === 'en' ? 'Delete for everyone' : 'सबके लिए हटाओ'}
            </button>
            <button
              type="button"
              className={styles.actionCancel}
              onClick={() => setActionOn(null)}
            >
              {lang === 'en' ? 'Cancel' : 'रहने दो'}
            </button>
          </div>
        </div>
      )}

      {/* Sticker picker sits ABOVE the composer so the keyboard and the
          grid never fight for the same space. */}
      {showStickers && (
        <div className={styles.stickerDock}>
          <StickerPicker onPick={pickSticker} size={62} />
        </div>
      )}

      {/* ------------------------------------------------------ composer */}
      <form className={styles.composer} onSubmit={submit}>
        {/* Hidden input; the visible button triggers it. `capture` is
            deliberately omitted so the user gets gallery AND camera. */}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className={styles.hiddenFile}
          onChange={onFile}
        />
        <button
          type="button"
          className={styles.missBtn}
          onClick={doNudge}
          disabled={cooldown > 0}
          aria-label={lang === 'en' ? 'Send a miss you' : 'याद आ रही है भेजो'}
        >
          <Icon name="rx-heart" size={22} alt="" />
          {cooldown > 0 && <span className={styles.cool}>{cooldown}</span>}
        </button>

        <button
          type="button"
          className={`${styles.iconBtn} ${showStickers ? styles.iconOn : ''}`}
          onClick={() => { setShowStickers((v) => !v); sound.play('ui-tap'); }}
          aria-label={lang === 'en' ? 'Stickers' : 'स्टिकर'}
        >
          <Icon name="ui-chat" size={20} alt="" />
        </button>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={() => fileRef.current?.click()}
          aria-label={lang === 'en' ? 'Send a photo' : 'फ़ोटो भेजो'}
        >
          <Icon name="ui-camera" size={20} alt="" />
        </button>

        <input
          className={styles.input}
          value={draft}
          onChange={(e) => setDraft(e.target.value.slice(0, 1000))}
          onFocus={() => setShowStickers(false)}
          placeholder={lang === 'en' ? 'Write something...' : 'कुछ लिखो...'}
          autoComplete="off"
        />

        <button
          type="submit"
          className={styles.sendBtn}
          disabled={!draft.trim()}
          aria-label={lang === 'en' ? 'Send' : 'भेजो'}
        >
          <Icon name="ui-forward" size={20} alt="" />
        </button>
      </form>

      <p className={styles.note}>
        {lang === 'en'
          ? 'Messages stay on your phone. The server deletes everything after 7 days — save any photo you want to keep.'
          : 'मैसेज तुम्हारे फ़ोन पर रहते हैं। सर्वर 7 दिन बाद सब मिटा देता है — फ़ोटो रखनी हो तो सेव कर लो।'}
      </p>
    </div>
  );
}
