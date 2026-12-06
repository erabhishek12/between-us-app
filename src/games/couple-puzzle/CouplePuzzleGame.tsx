import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLang } from '@/services/i18n';
import { useSyncedGame } from '@/games/_shared/useSyncedGame';
import { LinkPill } from '@/games/_shared/LinkPill';
import { sound } from '@/services/sound';
import { shuffle, derive } from '@/domain/rng';
import { uploadImage, signedUrl } from '@/services/upload';
import type { GameContext } from '@/games/_shared/GameModule';
import shared from '@/games/_shared/shared.module.css';
import styles from './puzzle.module.css';

/**
 * A puzzle is { sourceImage, gridSize, seed } — unbounded by construction.
 * It becomes personal the moment the couple uses their own photo.
 */

const GRIDS = [
  { n: 3, en: 'Easy', hi: 'आसान' },
  { n: 4, en: 'Medium', hi: 'मध्यम' },
  { n: 5, en: 'Hard', hi: 'मुश्किल' },
  { n: 6, en: 'Brutal', hi: 'कड़ा' },
] as const;

/**
 * The default puzzle picture.
 *
 * This used to point at Between Us card art (`assets.card(12)`), but those 180
 * files are supplied by hand and are not in the repo — so the board rendered
 * as blank tiles on a fresh install. A puzzle you cannot see is a puzzle you
 * cannot solve, which is exactly how it looked.
 *
 * This image ships with the app. It is deliberately busy edge to edge: a
 * jigsaw is only solvable if every region looks different from every other
 * one, so large flat areas are the enemy.
 */
const DEFAULT_IMAGE = '/assets/puzzle/default-1.webp';

/**
 * Built-in pictures.
 *
 * Before this there was exactly one, so every puzzle looked the same until
 * you uploaded a photo. These ship with the app and need no network.
 */
const SCENES: { id: string; src: string; en: string; hi: string }[] = [
  { id: 'default-1', src: DEFAULT_IMAGE, en: 'Hearts', hi: 'दिल' },
  { id: 'scene-1', src: '/assets/puzzle/scene-1.webp', en: 'Rainy cafe', hi: 'बारिश वाला कैफ़े' },
  { id: 'scene-2', src: '/assets/puzzle/scene-2.webp', en: 'Blossom picnic', hi: 'फूलों वाली पिकनिक' },
  { id: 'scene-3', src: '/assets/puzzle/scene-3.webp', en: 'Star gazing', hi: 'तारों वाली रात' },
  { id: 'scene-4', src: '/assets/puzzle/scene-4.webp', en: 'Cosy corner', hi: 'आरामदेह कोना' },
];

interface Piece {
  /** Where this piece belongs. */
  home: number;
  /** Where it currently sits. */
  at: number;
}

type PuzzleAction =
  | { t: 'tap'; slot: number }
  | { t: 'begin'; n: number }
  | { t: 'exit' }
  /** Storage path of a shared photo. Only the path travels, never the bytes. */
  | { t: 'photo'; path: string };

export function CouplePuzzleGame({ ctx }: { ctx: GameContext }) {
  const lang = useLang((s) => s.lang);
  const [grid, setGrid] = useState<number | null>(null);
  const [src, setSrc] = useState<string>(DEFAULT_IMAGE);
  const [pieces, setPieces] = useState<Piece[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [done, setDone] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const objectUrl = useRef<string | null>(null);
  const [sharing, setSharing] = useState(false);
  /** Brief on-board celebration between the last swap and the summary. */
  const [solvedFlash, setSolvedFlash] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  /** The post-solve celebration timer, cleared on unmount. */
  const winTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    if (winTimer.current) window.clearTimeout(winTimer.current);
  }, []);

  useEffect(() => {
    if (!grid || done) return;
    const id = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - startRef.current) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [grid, done]);

  const begin = (n: number) => {
    sound.unlock();
    const count = n * n;
    // Independent generator, keyed by the grid size, so both devices scramble
    // the SAME board. ctx.rng is positional and drifts between devices.
    const order = shuffle([...Array(count).keys()], derive(ctx.seed, 'puzzle', n));
    setPieces(order.map((home, at) => ({ home, at })));
    setGrid(n);
    setMoves(0);
    setDone(false);
    setElapsed(0);
    setSelected(null);
    startRef.current = Date.now();
  };

  /**
   * Pick a photo.
   *
   * Offline this stays a local object URL and never leaves the device.
   *
   * In long distance it MUST be shared, otherwise the partner solves a
   * different picture while the moves stay in sync — which is worse than not
   * offering the feature. So the image is compressed and uploaded, and only
   * the storage path is broadcast.
   *
   * The upload lands in the `drawings` bucket under a puzzle/ prefix, which
   * the hourly cron deletes after 24 hours. A shared photo is the most
   * private thing this app ever transmits and it should not outlive the game.
   *
   * The local preview appears immediately either way; the upload is never in
   * the critical path.
   */
  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(file);
    setSrc(objectUrl.current);
    sound.play('ui-tap');

    if (!sync.isRemote) return;

    setSharing(true);
    setShareNote(null);
    try {
      const room = new URLSearchParams(window.location.search).get('room') ?? 'solo';
      const res = await uploadImage('drawings', file, `puzzle/${room}`);
      sync.dispatch({ t: 'photo', path: res.path });
      setShareNote(lang === 'en' ? 'Shared with them' : 'उन्हें भेज दी');
    } catch {
      // The game still works — both sides just see their own picture.
      setShareNote(lang === 'en'
        ? 'Could not share it. You will each see your own photo.'
        : 'भेज नहीं पाए। दोनों को अपनी-अपनी फ़ोटो दिखेगी।');
    } finally {
      setSharing(false);
    }
  };

  /** Partner shared a photo: fetch a signed URL and swap the board image. */
  const applyRemotePhoto = useCallback(async (path: string) => {
    const url = await signedUrl('drawings', path, 7200);
    if (!url) return;
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
    setSrc(url);
    setShareNote(lang === 'en' ? 'Using their photo' : 'उनकी फ़ोटो लगी है');
  }, [lang]);

  /** Tap one piece, tap another, they swap. Works on touch without drag. */
  /**
   * Long distance.
   *
   * The shuffle is seeded per room so both devices hold the same scrambled
   * board. Taps are the only thing sent, and either partner may tap — solving
   * a puzzle together works better without turn taking.
   *
   * The photo IS shared in long distance — see pickPhoto. Only the storage
   * path crosses the wire, and the file self-destructs after 24 hours.
   */
  const sync = useSyncedGame<PuzzleAction>(ctx, (action) => {
    if (action.t === 'tap') applyTap(action.slot);
    else if (action.t === 'begin') begin(action.n);
    else if (action.t === 'exit') setGrid(null);
    else if (action.t === 'photo') void applyRemotePhoto(action.path);
  }, 'puzzle');

  const applyTap = useCallback((slot: number) => {
    if (done) return;
    if (selected === null) {
      setSelected(slot);
      sound.play('ui-tap');
      return;
    }
    if (selected === slot) {
      setSelected(null);
      return;
    }

    // Compute the next board OUTSIDE the updater. A setState updater can run
    // twice (StrictMode, concurrent rendering), and scheduling the win timer
    // from inside it fired the completion sound twice.
    const next = pieces.map((p) =>
      p.at === selected ? { ...p, at: slot } : p.at === slot ? { ...p, at: selected } : p,
    );
    setPieces(next);
    setSelected(null);
    setMoves((m) => m + 1);
    sound.play('match');
    ctx.haptics.tap();

    if (next.every((p) => p.home === p.at)) {
      // Show the win state on the board FIRST — every tile snaps to its
      // correct-position highlight — then move to the summary. Cutting
      // straight to a stats card threw away the one moment the player
      // actually wanted to see.
      setSolvedFlash(true);
      sound.play('card-complete');
      ctx.haptics.impact();

      /*
       * Report the session.
       *
       * ctx.finish() is what drives the shared summary card, the progress
       * page and the streak. No game was calling it — the host defined it
       * and every one of the 17 ignored it, so solving a puzzle recorded
       * nothing anywhere.
       *
       * The board keeps its own celebration first; finish() is called with
       * the real move count and elapsed time so the summary is accurate.
       */
      const durationMs = Date.now() - startRef.current;
      const solvedMoves = moves + 1;   // this swap is not in state yet

      // Tracked so leaving during the 900ms celebration cannot fire
      // setState (and record a session) after unmount.
      winTimer.current = window.setTimeout(() => {
        setDone(true);
        setSolvedFlash(false);
        sound.play('session-complete');
        ctx.finish({
          gameId: 'couple-puzzle',
          rounds: solvedMoves,
          durationMs,
        });
      }, 900);
    }
  }, [selected, done, ctx, pieces, moves]);

  // ------------------------------------------------------------------ setup
  if (!grid) {
    return (
      <div className={shared.centered}>
        <Icon name="ic-puzzle" size={64} alt="" />
        <h2>{lang === 'en' ? 'Couple Puzzle' : 'कपल पज़ल'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'Use one of your own photos to make it personal. It never leaves this device.'
            : 'अपनी कोई फ़ोटो लो तो और मज़ा आएगा। वो इस फ़ोन से कहीं नहीं जाती।'}
        </p>

        {/* Pick a built-in picture. The chosen one is broadcast in long
            distance so both partners solve the same image. */}
        <div className={styles.scenes}>
          {SCENES.map((sc) => (
            <button
              key={sc.id}
              className={styles.sceneBtn}
              data-on={src === sc.src}
              onClick={() => { setSrc(sc.src); setShareNote(null); sound.play('ui-tap'); }}
              aria-label={lang === 'en' ? sc.en : sc.hi}
              title={lang === 'en' ? sc.en : sc.hi}
            >
              <img src={sc.src} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </button>
          ))}
        </div>

        <div className={styles.previewWrap}>
          <img className={styles.preview} src={src} alt="" onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.opacity = '0.25';
          }} />
          <button className={styles.pickBtn} onClick={() => fileRef.current?.click()}
            disabled={sharing}>
            <Icon name="ui-camera" size={18} alt="" />
            {sharing
              ? lang === 'en' ? 'Sharing...' : 'भेज रहे हैं...'
              : lang === 'en' ? 'Use my photo' : 'मेरी फ़ोटो'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" hidden
            onChange={(e) => void pickPhoto(e)} />
        </div>

        {sync.isRemote && (
          <p className={styles.shareNote}>
            {shareNote ?? (lang === 'en'
              ? 'Your photo is shared with them for this game, then deleted after a day.'
              : 'तुम्हारी फ़ोटो इस खेल के लिए उन्हें जाएगी, फिर एक दिन बाद हट जाएगी।')}
          </p>
        )}

        <div className={styles.gridRow}>
          {GRIDS.map((g) => (
            <Button key={g.n} variant="secondary" size="sm" onClick={() => sync.dispatch({ t: 'begin', n: g.n })}>
              {g.n}x{g.n}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------- done
  if (done) {
    return (
      <div className={shared.centered}>
        <div className={`${styles.finish} animPop`}>
          <img className={styles.finishImg} src={src} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
          <h2>{lang === 'en' ? 'Solved together' : 'साथ में हल किया'}</h2>
          <p className={shared.muted}>
            {lang === 'en'
              ? `${grid}x${grid} — that is ${grid * grid} pieces back in place.`
              : `${grid}x${grid} — यानी ${grid * grid} टुकड़े वापस अपनी जगह।`}
          </p>
          <div className={styles.statRow}>
            <div className={styles.stat}>
              <span className={styles.statV}>{moves}</span>
              <span className={shared.kicker}>{lang === 'en' ? 'Moves' : 'चालें'}</span>
            </div>
            <div className={styles.stat}>
              <span className={styles.statV}>
                {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
              </span>
              <span className={shared.kicker}>{lang === 'en' ? 'Time' : 'समय'}</span>
            </div>
          </div>
          <Button full onClick={() => sync.dispatch({ t: 'begin', n: grid })}>{lang === 'en' ? 'Again' : 'फिर से'}</Button>
          <Button full variant="ghost" onClick={() => sync.dispatch({ t: 'exit' })}>
            {lang === 'en' ? 'Change photo or size' : 'फ़ोटो या साइज़ बदलो'}
          </Button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ board
  const bySlot = new Map(pieces.map((p) => [p.at, p]));
  const correctCount = pieces.reduce((n, p) => n + (p.home === p.at ? 1 : 0), 0);

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        {sync.isRemote && <LinkPill online={sync.partnerOnline} />}
        <span className={shared.kicker}>{lang === 'en' ? `${moves} moves` : `${moves} चालें`}</span>
        <span className={shared.kicker}>
          {/* Live "how close am I" readout. Without it the only feedback was
              the faint green edge on a correct tile, which is easy to miss. */}
          {correctCount}/{grid * grid}
        </span>
        <span className={shared.kicker}>
          {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
        </span>
      </div>

      <div className={shared.arena}>
        <div
          className={`${styles.board} ${solvedFlash ? styles.boardSolved : ''}`}
          style={{ gridTemplateColumns: `repeat(${grid}, 1fr)` }}
        >
          {Array.from({ length: grid * grid }, (_, slot) => {
            const piece = bySlot.get(slot);
            if (!piece) return <div key={slot} />;
            const row = Math.floor(piece.home / grid);
            const col = piece.home % grid;
            const correct = piece.home === piece.at;
            return (
              <button
                key={slot}
                className={`${styles.piece} ${selected === slot ? styles.picked : ''} ${correct ? styles.correct : ''}`}
                onClick={() => sync.dispatch({ t: 'tap', slot })}
                style={{
                  backgroundImage: `url(${src})`,
                  backgroundSize: `${grid * 100}% ${grid * 100}%`,
                  backgroundPosition: `${(col / (grid - 1)) * 100}% ${(row / (grid - 1)) * 100}%`,
                }}
                aria-label={`Piece ${piece.home + 1}`}
              />
            );
          })}
        </div>
      </div>

      <div className={shared.actions}>
        <Button variant="ghost" onClick={() => sync.dispatch({ t: 'exit' })}>
          {lang === 'en' ? 'Quit' : 'छोड़ो'}
        </Button>
        <Button variant="secondary" onClick={() => sync.dispatch({ t: 'begin', n: grid })}>
          {lang === 'en' ? 'Shuffle' : 'फेंटो'}
        </Button>
      </div>
    </div>
  );
}

export default {
  id: 'couple-puzzle',
  name: { en: 'Couple Puzzle', hi: 'कपल पज़ल' },
  icon: 'ic-puzzle',
  supportedModes: ['together', 'long-distance'] as const,
  minPlayers: 2 as const, maxPlayers: 2 as const,
  View: CouplePuzzleGame,
};
