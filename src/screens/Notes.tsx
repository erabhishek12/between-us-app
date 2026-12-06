/**
 * Notes.tsx — Love Notes.
 *
 * A place to leave each other words. Three things make it more than a text
 * box: a mood on every note, pinning, and notes that can be sealed until a
 * future date.
 */

import { useEffect, useMemo, useState } from 'react';
import { useNotes, MOODS, untilLabel, type NoteMood, type Note } from '@/services/notes';
import { useLang } from '@/services/i18n';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { sound } from '@/services/sound';
import styles from './Notes.module.css';
import { useBackLayer } from '@/native';

export function Notes() {
  const lang = useLang((s) => s.lang);
  const { notes, ready, load, add, remove, togglePin, markRead, visible, sealed } = useNotes();
  const [composing, setComposing] = useState(false);
  const [body, setBody] = useState('');
  const [mood, setMood] = useState<NoteMood>('love');
  const [sealDate, setSealDate] = useState('');
  const [filter, setFilter] = useState<NoteMood | 'all'>('all');
  const [open, setOpen] = useState<Note | null>(null);
  useBackLayer(open !== null, () => setOpen(null));

  useEffect(() => { if (!ready) load(); }, [ready, load]);

  const shown = useMemo(() => {
    const v = visible();
    return filter === 'all' ? v : v.filter((n) => n.mood === filter);
  }, [notes, filter]); // eslint-disable-line react-hooks/exhaustive-deps

  const waiting = useMemo(() => sealed(), [notes]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = () => {
    if (!body.trim()) return;
    const openAt = sealDate ? new Date(sealDate + 'T09:00').getTime() : undefined;
    add({ body, mood, ...(openAt ? { openAt } : {}) });
    sound.play('card-place');
    setBody(''); setSealDate(''); setComposing(false);
  };

  return (
    <div className={styles.wrap}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>{lang === 'en' ? 'Love Notes' : 'लव नोट्स'}</h2>
          <p className={styles.sub}>
            {lang === 'en'
              ? 'Words you leave for each other.'
              : 'एक दूसरे के लिए छोड़े गए शब्द।'}
          </p>
        </div>
        {!composing && (
          <button className={styles.newBtn} onClick={() => { setComposing(true); sound.play('ui-tap'); }}>
            <Icon name="ui-plus" size={18} alt="" />
            {lang === 'en' ? 'Write' : 'लिखो'}
          </button>
        )}
      </header>

      {composing && (
        <div className={`${styles.composer} animPop`}>
          <textarea
            className={styles.input}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={lang === 'en'
              ? 'Say the thing you keep not saying...'
              : 'जो कहते-कहते रह जाते हो, वो लिखो...'}
            rows={5}
            maxLength={2000}
            autoFocus
          />

          <div className={styles.moodRow}>
            {MOODS.map((m) => (
              <button
                key={m.id}
                className={`${styles.moodChip} ${mood === m.id ? styles.moodOn : ''}`}
                onClick={() => { setMood(m.id); sound.play('ui-tap'); }}
              >
                <Icon name={m.icon} size={16} alt="" />
                {lang === 'en' ? m.en : m.hi}
              </button>
            ))}
          </div>

          <label className={styles.sealRow}>
            <Icon name="ui-clock" size={15} alt="" />
            <span>{lang === 'en' ? 'Seal until' : 'तब तक बंद रखो'}</span>
            <input
              type="date"
              className={styles.dateInput}
              value={sealDate}
              min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)}
              onChange={(e) => setSealDate(e.target.value)}
            />
            {sealDate && (
              <button className={styles.clearSeal} onClick={() => setSealDate('')}
                aria-label="Clear date">
                <Icon name="ui-close" size={12} alt="" />
              </button>
            )}
          </label>

          <div className={styles.composerActions}>
            <span className={styles.count}>{body.length}/2000</span>
            <button className={styles.cancel}
              onClick={() => { setComposing(false); setBody(''); setSealDate(''); }}>
              {lang === 'en' ? 'Cancel' : 'रहने दो'}
            </button>
            <Button size="sm" onClick={save} disabled={!body.trim()}>
              {sealDate
                ? lang === 'en' ? 'Seal it' : 'बंद करो'
                : lang === 'en' ? 'Leave it' : 'छोड़ दो'}
            </Button>
          </div>
        </div>
      )}

      {waiting.length > 0 && (
        <div className={styles.sealedStrip}>
          <span className={styles.sealedLabel}>
            {lang === 'en' ? 'Waiting to open' : 'खुलने का इंतज़ार'}
          </span>
          <div className={styles.sealedList}>
            {waiting.map((s) => (
              <span key={s.id} className={styles.sealedChip}>
                <Icon name="ui-lock" size={13} alt="" />
                {untilLabel(s.openAt, lang)}
              </span>
            ))}
          </div>
        </div>
      )}

      {notes.length > 0 && (
        <div className={styles.filters}>
          <button className={`${styles.fChip} ${filter === 'all' ? styles.fOn : ''}`}
            onClick={() => setFilter('all')}>
            {lang === 'en' ? 'All' : 'सब'}
          </button>
          {MOODS.filter((m) => notes.some((n) => n.mood === m.id)).map((m) => (
            <button key={m.id}
              className={`${styles.fChip} ${filter === m.id ? styles.fOn : ''}`}
              onClick={() => setFilter(m.id)}>
              {lang === 'en' ? m.en : m.hi}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 && !composing ? (
        <div className={styles.empty}>
          <Icon name="ui-note" size={72} alt="" />
          <p>{lang === 'en'
            ? 'No notes yet. The first one is always the hardest.'
            : 'अभी कोई नोट नहीं। पहला हमेशा सबसे मुश्किल होता है।'}</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {shown.map((n) => {
            const m = MOODS.find((x) => x.id === n.mood);
            return (
              <li key={n.id} className={`${styles.note} ${n.pinned ? styles.pinned : ''}`}>
                <button className={styles.noteBody}
                  onClick={() => { setOpen(n); markRead(n.id); }}>
                  <span className={styles.noteTop}>
                    <Icon name={m?.icon ?? 'rx-heart'} size={15} alt="" />
                    <span className={styles.moodName}>{lang === 'en' ? m?.en : m?.hi}</span>
                    <span className={styles.date}>
                      {new Date(n.createdAt).toLocaleDateString(
                        lang === 'hi' ? 'hi-IN' : 'en-IN',
                        { day: 'numeric', month: 'short' })}
                    </span>
                    {n.sync === 'local' && <span className={styles.localDot} title="On this device" />}
                  </span>
                  <span className={styles.text}>{n.body}</span>
                </button>
                <div className={styles.noteActions}>
                  <button onClick={() => { togglePin(n.id); sound.play('ui-tap'); }}
                    className={n.pinned ? styles.on : ''}
                    aria-label={n.pinned ? 'Unpin' : 'Pin'}>
                    <Icon name="ui-pin" size={14} alt="" />
                  </button>
                  <button onClick={() => { remove(n.id); sound.play('ui-tap'); }} aria-label="Delete">
                    <Icon name="ui-close" size={13} alt="" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {open && (
        <>
          <div className={styles.scrim} onClick={() => setOpen(null)} />
          <div className={`${styles.reader} animPop`} role="dialog">
            <button className={styles.readerClose} onClick={() => setOpen(null)} aria-label="Close">
              <Icon name="ui-close" size={16} alt="" />
            </button>
            <Icon name={MOODS.find((x) => x.id === open.mood)?.icon ?? 'rx-heart'} size={40} alt="" />
            <p className={styles.readerText}>{open.body}</p>
            <span className={styles.readerDate}>
              {new Date(open.createdAt).toLocaleDateString(
                lang === 'hi' ? 'hi-IN' : 'en-IN',
                { day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
