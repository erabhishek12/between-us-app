/**
 * MusicPlayer.tsx — a floating control that only exists once music is loaded.
 *
 * Behaviour the user asked for:
 *   - nothing added yet  -> nothing on screen at all
 *   - music loaded       -> a small floating button appears on every page
 *   - button tapped      -> the full controller opens
 *
 * The <audio> element is mounted once here, above the router, so playback
 * continues while navigating between screens.
 */

import { useEffect, useRef, useState } from 'react';
import { useMusic, formatTime } from '@/services/music';
import { useLang } from '@/services/i18n';
import { Icon } from './Icon';
import styles from './MusicPlayer.module.css';
import { useBackLayer } from '@/native';

export function MusicHost() {
  const attach = useMusic((s) => s.attach);
  const ref = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (ref.current) attach(ref.current);
  }, [attach]);

  return (
    <>
      <audio ref={ref} hidden preload="metadata" />
      <MusicWidget />
    </>
  );
}

function MusicWidget() {
  const lang = useLang((s) => s.lang);
  const {
    tracks, index, playing, volume, loop, active, progress, duration,
    toggle, next, prev, select, remove, setVolume, toggleLoop, seek, addFiles, clear,
  } = useMusic();
  const [open, setOpen] = useState(false);
  useBackLayer(open, () => setOpen(false));
  const fileRef = useRef<HTMLInputElement>(null);

  // Nothing has been added: show nothing at all.
  if (!active) return null;

  const track = tracks[index];
  const pct = duration ? (progress / duration) * 100 : 0;

  return (
    <>
      {!open && (
        <button
          className={`${styles.fab} ${playing ? styles.fabPlaying : ''}`}
          onClick={() => setOpen(true)}
          aria-label={lang === 'en' ? 'Open music controls' : 'म्यूज़िक कंट्रोल खोलो'}
        >
          <span className={styles.bars} aria-hidden="true">
            <i /><i /><i />
          </span>
        </button>
      )}

      {open && (
        <>
          <div className={styles.scrim} onClick={() => setOpen(false)} />
          <div className={`${styles.panel} animPop`} role="dialog" aria-label="Music">
            <div className={styles.head}>
              <span className={styles.kicker}>
                {lang === 'en' ? 'Your music' : 'तुम्हारा म्यूज़िक'}
              </span>
              <button className={styles.iconBtn} onClick={() => setOpen(false)} aria-label="Close">
                <Icon name="ui-close" size={16} alt="" />
              </button>
            </div>

            <div className={styles.nowPlaying}>
              <span className={styles.title}>{track?.name ?? '—'}</span>
              <span className={styles.pos}>
                {formatTime(progress)} / {formatTime(duration || track?.duration || 0)}
              </span>
            </div>

            <input
              className={styles.seek}
              type="range"
              min={0}
              max={duration || track?.duration || 0}
              value={progress}
              step={0.5}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek"
              style={{ ['--pct' as string]: `${pct}%` }}
            />

            <div className={styles.transport}>
              <button className={styles.iconBtn} onClick={prev} aria-label="Previous">
                <Icon name="ui-back" size={20} alt="" />
              </button>
              <button className={styles.playBtn} onClick={toggle}
                aria-label={playing ? 'Pause' : 'Play'}>
                <Icon name={playing ? 'ui-pause' : 'ui-play'} size={24} alt="" />
              </button>
              <button className={styles.iconBtn} onClick={next} aria-label="Next">
                <Icon name="ui-forward" size={20} alt="" />
              </button>
              <button
                className={`${styles.iconBtn} ${loop ? styles.on : ''}`}
                onClick={toggleLoop}
                aria-label="Loop"
                aria-pressed={loop}
              >
                <Icon name="ui-refresh" size={18} alt="" />
              </button>
            </div>

            <div className={styles.volRow}>
              <Icon name={volume === 0 ? 'ui-sound-off' : 'ui-sound-on'} size={16} alt="" />
              <input
                className={styles.vol}
                type="range" min={0} max={1} step={0.01}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
              />
            </div>

            {tracks.length > 1 && (
              <ul className={styles.queue}>
                {tracks.map((t, i) => (
                  <li key={t.id} className={i === index ? styles.current : ''}>
                    <button className={styles.queueName} onClick={() => select(i)}>
                      {i === index && playing && <span className={styles.dot} />}
                      {t.name}
                    </button>
                    <button
                      className={styles.remove}
                      onClick={() => remove(t.id)}
                      aria-label={`Remove ${t.name}`}
                    >
                      <Icon name="ui-close" size={12} alt="" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <div className={styles.foot}>
              <button className={styles.addBtn} onClick={() => fileRef.current?.click()}>
                <Icon name="ui-plus" size={15} alt="" />
                {lang === 'en' ? 'Add songs' : 'गाने जोड़ो'}
              </button>
              <button className={styles.clearBtn} onClick={() => { clear(); setOpen(false); }}>
                {lang === 'en' ? 'Clear' : 'हटाओ'}
              </button>
            </div>

            <p className={styles.note}>
              {lang === 'en'
                ? 'Played from your device. Never uploaded, never stored.'
                : 'तुम्हारे फ़ोन से चल रहा है। न अपलोड, न कहीं सेव।'}
            </p>

            <input
              ref={fileRef} type="file" accept="audio/*" multiple hidden
              onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }}
            />
          </div>
        </>
      )}
    </>
  );
}

/** The entry point shown in Settings when no music has been added yet. */
export function MusicAdd() {
  const lang = useLang((s) => s.lang);
  const addFiles = useMusic((s) => s.addFiles);
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <button className={styles.addBtn} onClick={() => fileRef.current?.click()}>
        <Icon name="ui-plus" size={15} alt="" />
        {lang === 'en' ? 'Add music from this device' : 'इस फ़ोन से म्यूज़िक जोड़ो'}
      </button>
      <input
        ref={fileRef} type="file" accept="audio/*" multiple hidden
        onChange={(e) => { if (e.target.files) void addFiles(e.target.files); e.target.value = ''; }}
      />
    </>
  );
}
