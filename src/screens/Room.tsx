import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLang, t } from '@/services/i18n';
import { sound } from '@/services/sound';
import { copyText } from '@/services/clipboard';
import { seedFromRoom } from '@/domain/rng';
import { isBackendConfigured } from '@/services/backendStatus';
import { RealtimeRoom, makeRoomCode, type Status } from '@/services/realtime';
import { gameById, GAMES } from '@/games/registry';
import ui from '@content/ui-copy.json';
import styles from './Room.module.css';

/**
 * The long-distance lobby. Creates or joins a room, shows presence, then
 * hands the seed to the game so both devices build identical content.
 */
export function Room() {
  const { roomCode } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const lang = useLang((s) => s.lang);
  const copy = ui as any;

  const pickedGame = params.get('game') ?? 'between-us';

  const roomRef = useRef<RealtimeRoom | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [partnerOnline, setPartnerOnline] = useState(false);
  const [code, setCode] = useState(roomCode ?? '');
  const [error, setError] = useState<string | null>(null);
  const [joinInput, setJoinInput] = useState('');
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);

  /**
   * Track which side of the connection this device is, so the play URL can
   * carry it. Without it GameHost read host=false on BOTH devices, both
   * players became 'b', and turn-based games let both sides act at once.
   */
  const [isHost, setIsHost] = useState(false);
  /**
   * The game the HOST opened, learned from presence after joining.
   *
   * A joiner types a six character code and nothing else. Before this, they
   * also had to pick the same game from a dropdown, and if they picked wrong
   * the two of them sat in one room playing different games with no warning.
   * The code alone is now enough.
   */
  const [hostGame, setHostGame] = useState<string | null>(null);

  /**
   * The seed is DERIVED FROM THE ROOM CODE, never rolled locally.
   *
   * Both devices know the code — the host reads it out, the guest types it in
   * — so both compute the same seed with nothing sent over the wire. This used
   * to call makeSeed() on each device independently, which meant the host and
   * the guest built completely different decks: the reported "different cards
   * on each phone" bug.
   */
  const seed = useMemo(() => (code ? seedFromRoom(code) : 0), [code]);

  useEffect(() => () => { roomRef.current?.dispose(); }, []);

  const connect = async (theCode: string, isHost: boolean) => {
    setError(null);
    const room = new RealtimeRoom();
    roomRef.current = room;
    room.onStatus(setStatus);
    room.onPresence((online) => {
      setPartnerOnline(online);
      if (online) sound.play('match');
    });
    // Guests adopt whatever the host opened.
    room.onHostGame((id) => { if (!isHost) setHostGame(id); });
    try {
      // Derive from the code we are about to join, not from `seed`, which is
      // still the previous render's value at this point.
      await room.join(theCode, { gameId: pickedGame, seed: seedFromRoom(theCode), isHost });
      setCode(theCode);
      setIsHost(isHost);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  if (!isBackendConfigured) {
    return (
      <div className={styles.page}>
        <Icon name="ui-wifi-off" size={56} alt="" />
        <h2>{t(copy.errors.offline.title, lang)}</h2>
        <p className={styles.muted}>
          {lang === 'en'
            ? 'Long distance needs the backend configured. Together Mode works offline right now.'
            : 'दूर वाले मोड के लिए बैकएंड चाहिए। साथ वाला मोड अभी भी चलता है।'}
        </p>
        <Button onClick={() => nav('/play')}>{t(copy.controls.back, lang)}</Button>
      </div>
    );
  }

  /**
   * The game actually being played.
   *
   * Host: whatever it picked. Guest: whatever presence reported. Until the
   * host's presence arrives the guest genuinely does not know, so it waits
   * rather than guessing at a default and launching the wrong game.
   */
  const effectiveGame = isHost ? pickedGame : hostGame;
  const effectiveMeta = effectiveGame ? gameById(effectiveGame) : null;
  const playUrl = effectiveGame
    ? `/play/${effectiveGame}?mode=ld&seed=${seed}&room=${code}&host=${isHost ? '1' : '0'}`
    : null;

  /**
   * The guest is carried into the host's game automatically.
   *
   * Both devices must arrive together, so this waits for presence to confirm
   * the host is actually there. Without that check a guest who joined first
   * would launch into an empty room.
   */
  useEffect(() => {
    if (isHost || !playUrl || !partnerOnline || status !== 'open') return;
    const id = window.setTimeout(() => nav(playUrl), 700);
    return () => window.clearTimeout(id);
  }, [isHost, playUrl, partnerOnline, status, nav]);

  // ------------------------------------------------------------- connected
  if (status === 'open') {
    return (
      <div className={styles.page}>
        <div className={styles.codeCard}>
          <span className={styles.kicker}>{lang === 'en' ? 'Room code' : 'कमरे का कोड'}</span>
          <button
            className={styles.code}
            onClick={() => {
              // Report the real outcome: navigator.clipboard does not exist
              // over plain http, which is how a phone reaches a dev server.
              void copyText(code).then((ok) => {
                setCopied(ok ? 'yes' : 'no');
                window.setTimeout(() => setCopied(null), 1800);
              });
              sound.play('ui-tap');
            }}
          >
            <span className="select-text">{code}</span>
            <Icon name="ui-copy" size={16} alt="" />
          </button>
          {copied === 'yes' && (
            <span className={styles.copied}>
              {lang === 'en' ? 'Copied' : 'कॉपी हो गया'}
            </span>
          )}
          {copied === 'no' && (
            <span className={styles.copied}>
              {lang === 'en' ? 'Press and hold the code to copy' : 'कोड दबाकर रखें और कॉपी करें'}
            </span>
          )}
        </div>

        <div className={`${styles.presence} ${partnerOnline ? styles.online : ''}`}>
          <span className={styles.dot} />
          {partnerOnline
            ? lang === 'en' ? 'Partner connected' : 'पार्टनर जुड़ गया'
            : lang === 'en' ? 'Waiting for your partner' : 'पार्टनर का इंतज़ार'}
        </div>

        <p className={styles.muted}>
          {effectiveMeta
            ? lang === 'en'
              ? `Playing ${effectiveMeta.name.en}`
              : `${effectiveMeta.name.hi} खेल रहे हैं`
            : lang === 'en'
              ? 'Waiting to see which game they picked...'
              : 'देख रहे हैं उन्होंने कौन सा खेल चुना...'}
        </p>

        {!isHost && effectiveMeta && (
          <p className={styles.muted}>
            {lang === 'en'
              ? 'They chose the game. Taking you there.'
              : 'खेल उन्होंने चुना है। तुम्हें वहीं ले जा रहे हैं।'}
          </p>
        )}

        <Button
          full
          disabled={!partnerOnline || !playUrl}
          onClick={() => playUrl && nav(playUrl)}
        >
          {!partnerOnline
            ? lang === 'en' ? 'Waiting...' : 'इंतज़ार...'
            : !playUrl
              ? lang === 'en' ? 'Getting the game...' : 'खेल पता कर रहे हैं...'
              : lang === 'en' ? 'Start together' : 'साथ शुरू करो'}
        </Button>
        <Button full variant="ghost" onClick={() => { roomRef.current?.dispose(); nav('/play'); }}>
          {t(copy.controls.exit, lang)}
        </Button>
      </div>
    );
  }

  if (status === 'connecting') {
    return (
      <div className={styles.page}>
        <div className={styles.spinner} />
        <p className={styles.muted}>{t(copy.errors.reconnecting.title, lang)}</p>
      </div>
    );
  }

  // ----------------------------------------------------------------- lobby
  return (
    <div className={styles.page}>
      <Icon name="ui-link" size={56} alt="" />
      <h2>{t(copy.modes.longDistance, lang)}</h2>
      <p className={styles.muted}>{t(copy.modes.longDistanceHint, lang)}</p>

      {/* Only the person CREATING the room picks a game. Whoever joins gets
          carried into it, so showing them a picker was misleading. */}
      <div className={styles.gamePick}>
        <span className={styles.kicker}>
          {lang === 'en' ? 'Game (for the room you create)' : 'खेल (जो कमरा तुम बनाओगे)'}
        </span>
        <select
          className={styles.select}
          value={pickedGame}
          onChange={(e) => nav(`/join?game=${e.target.value}`, { replace: true })}
        >
          {GAMES.filter((g) => g.supportedModes.includes('long-distance')).map((g) => (
            <option key={g.id} value={g.id}>{lang === 'en' ? g.name.en : g.name.hi}</option>
          ))}
        </select>
      </div>

      <Button full onClick={() => void connect(makeRoomCode(), true)}>
        {lang === 'en' ? 'Create a room' : 'कमरा बनाओ'}
      </Button>

      <div className={styles.divider}>{lang === 'en' ? 'or' : 'या'}</div>

      <div className={styles.joinRow}>
        <input
          className={styles.input}
          value={joinInput}
          onChange={(e) => setJoinInput(e.target.value.toUpperCase().slice(0, 6))}
          placeholder={lang === 'en' ? 'Enter their code' : 'उनका कोड डालो'}
          maxLength={6}
          autoCapitalize="characters"
        />
        <Button
          disabled={joinInput.length !== 6}
          onClick={() => void connect(joinInput, false)}
        >
          {lang === 'en' ? 'Join' : 'जुड़ो'}
        </Button>
      </div>

      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}
