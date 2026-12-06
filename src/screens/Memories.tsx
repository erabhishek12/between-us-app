/**
 * Memories.tsx — a dated timeline of moments.
 *
 * MEMORIES.md asks for one screen rather than a wizard, and for the memory to
 * appear the instant it is saved rather than after an upload. Both are honoured
 * here: photos render from local blobs immediately and quietly swap to signed
 * URLs once they land.
 */

import { useEffect, useRef, useState } from 'react';
import { useMemories, formatDate, type Memory } from '@/services/memories';
import { useLang } from '@/services/i18n';
import { useAuth } from '@/services/auth';
import { isBackendConfigured } from '@/services/backendStatus';
import { Icon } from '@/components/Icon';
import { Button } from '@/components/Button';
import { sound } from '@/services/sound';
import styles from './Memories.module.css';
import { useBackLayer } from '@/native';

export function Memories() {
  const lang = useLang((s) => s.lang);
  const user = useAuth((s) => s.user);
  const { items, ready, urls, uploading, load, pull, add, update, remove, toggleFavourite, resolveUrls } =
    useMemories();

  const [open, setOpen] = useState(false);
  useBackLayer(open, () => setOpen(false));
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [place, setPlace] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  /** Memory being edited, or null. */
  const [editing, setEditing] = useState<Memory | null>(null);
  /** Memory awaiting delete confirmation. Deleting affects both partners. */
  const [confirmDel, setConfirmDel] = useState<Memory | null>(null);
  /**
   * Edit buffer. A ref, not state: re-rendering the sheet on every keystroke
   * made the inputs lose their caret position mid-word.
   */
  const editRef = useRef<{
    title?: string; description?: string; place?: string; occurredOn?: string;
  }>({});
  const [onlyFavs, setOnlyFavs] = useState(false);
  const [reading, setReading] = useState<Memory | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!ready) load(); }, [ready, load]);

  /*
   * Pull from the database on open.
   *
   * Without this a memory saved on one phone never appeared on the other —
   * the row was in the database the whole time, but load() only ever read
   * localStorage.
   */
  useEffect(() => { void pull(); }, [pull]);
  useEffect(() => { items.forEach((m) => void resolveUrls(m)); }, [items]); // eslint-disable-line
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), []); // eslint-disable-line

  const pick = (list: FileList | null) => {
    if (!list) return;
    const chosen = Array.from(list).filter((f) => f.type.startsWith('image/')).slice(0, 10);
    previews.forEach(URL.revokeObjectURL);
    setFiles(chosen);
    setPreviews(chosen.map((f) => URL.createObjectURL(f)));
  };

  const save = async () => {
    if (!title.trim()) return;
    await add({ title, description: desc, place, occurredOn: date, files });
    sound.play('card-place');
    previews.forEach(URL.revokeObjectURL);
    setTitle(''); setDesc(''); setPlace(''); setFiles([]); setPreviews([]);
    setDate(new Date().toISOString().slice(0, 10));
    setOpen(false);
  };

  const shown = onlyFavs ? items.filter((m) => m.favourite) : items;

  const src = (m: Memory, i: number): string | undefined => {
    const p = m.photos[i];
    if (!p) return undefined;
    return p.localUrl ?? (p.path ? urls[p.path] : undefined);
  };

  return (
    <div className={styles.wrap}>
      <header className={styles.head}>
        <div>
          <h2 className={styles.title}>{lang === 'en' ? 'Memories' : 'यादें'}</h2>
          <p className={styles.sub}>
            {lang === 'en' ? 'Moments worth keeping.' : 'सँभालने लायक पल।'}
          </p>
        </div>
        {!open && (
          <button className={styles.newBtn} onClick={() => { setOpen(true); sound.play('ui-tap'); }}>
            <Icon name="ui-plus" size={18} alt="" />
            {lang === 'en' ? 'Add' : 'जोड़ो'}
          </button>
        )}
      </header>

      {uploading > 0 && (
        <div className={styles.uploading}>
          <Icon name="ui-spinner" size={15} alt="" />
          {lang === 'en'
            ? `Uploading ${uploading} photo${uploading === 1 ? '' : 's'}...`
            : `${uploading} फ़ोटो अपलोड हो रही हैं...`}
        </div>
      )}

      {open && (
        <div className={`${styles.composer} animPop`}>
          {previews.length > 0 && (
            <div className={styles.strip}>
              {previews.map((p, i) => (
                <img key={i} src={p} className={styles.stripImg} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
              ))}
            </div>
          )}

          <button className={styles.photoBtn} onClick={() => fileRef.current?.click()}>
            <Icon name="ui-camera" size={17} alt="" />
            {previews.length
              ? lang === 'en' ? `${previews.length} selected` : `${previews.length} चुनी गईं`
              : lang === 'en' ? 'Add photos' : 'फ़ोटो जोड़ो'}
          </button>

          <input
            className={styles.input}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={lang === 'en' ? 'What happened?' : 'क्या हुआ था?'}
            maxLength={80}
            autoFocus
          />
          <div className={styles.row}>
            <input type="date" className={styles.dateInput} value={date}
              max={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setDate(e.target.value)} />
            <input
              className={styles.input}
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder={lang === 'en' ? 'Where?' : 'कहाँ?'}
              maxLength={120}
            />
          </div>
          <textarea
            className={styles.area}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder={lang === 'en' ? 'Anything you want to remember...' : 'जो याद रखना है...'}
            rows={3}
            maxLength={2000}
          />

          <div className={styles.composerActions}>
            <button className={styles.cancel} onClick={() => {
              previews.forEach(URL.revokeObjectURL);
              setOpen(false); setFiles([]); setPreviews([]);
            }}>
              {lang === 'en' ? 'Cancel' : 'रहने दो'}
            </button>
            <Button size="sm" onClick={() => void save()} disabled={!title.trim()}>
              {lang === 'en' ? 'Save' : 'सेव करो'}
            </Button>
          </div>

          <input ref={fileRef} type="file" accept="image/*" multiple hidden
            onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
        </div>
      )}

      {items.some((m) => m.favourite) && (
        <div className={styles.filters}>
          <button className={`${styles.fChip} ${!onlyFavs ? styles.fOn : ''}`}
            onClick={() => setOnlyFavs(false)}>
            {lang === 'en' ? 'All' : 'सब'}
          </button>
          <button className={`${styles.fChip} ${onlyFavs ? styles.fOn : ''}`}
            onClick={() => setOnlyFavs(true)}>
            {lang === 'en' ? 'Favourites' : 'पसंदीदा'}
          </button>
        </div>
      )}

      {shown.length === 0 && !open ? (
        <div className={styles.empty}>
          <Icon name="ui-memories" size={72} alt="" />
          <p>{lang === 'en'
            ? 'Nothing saved yet. A memory with no photo still counts.'
            : 'अभी कुछ सेव नहीं। बिना फ़ोटो वाली याद भी याद है।'}</p>
          {isBackendConfigured && !user && (
            <p className={styles.hint}>
              {lang === 'en'
                ? 'Saved on this device. Sign in to keep them safe.'
                : 'इस फ़ोन पर सेव होंगी। सुरक्षित रखने के लिए लॉगिन करो।'}
            </p>
          )}
        </div>
      ) : (
        <ul className={styles.list}>
          {shown.map((m) => (
            <li key={m.id} className={styles.card}>
              <button className={styles.cardMain} onClick={() => setReading(m)}>
                {m.photos.length > 0 && src(m, 0) && (
                  <div className={styles.cover}>
                    <img src={src(m, 0)} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
                    {m.photos.length > 1 && (
                      <span className={styles.count}>+{m.photos.length - 1}</span>
                    )}
                  </div>
                )}
                <div className={styles.meta}>
                  <span className={styles.date}>{formatDate(m.occurredOn, lang)}</span>
                  <span className={styles.cardTitle}>{m.title}</span>
                  {m.place && (
                    <span className={styles.place}>
                      <Icon name="ui-link" size={11} alt="" /> {m.place}
                    </span>
                  )}
                </div>
              </button>
              <div className={styles.cardActions}>
                <button className={m.favourite ? styles.on : ''}
                  onClick={() => { toggleFavourite(m.id); sound.play('ui-tap'); }}
                  aria-label="Favourite">
                  <Icon name="ui-star" size={15} alt="" />
                </button>
                <button onClick={() => setEditing(m)} aria-label="Edit">
                  <Icon name="ui-edit" size={14} alt="" />
                </button>
                {/* Deleting removes it for BOTH of you, so it asks first. */}
                <button onClick={() => setConfirmDel(m)} aria-label="Delete">
                  <Icon name="ui-close" size={13} alt="" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* ------------------------------------------------- edit a memory */}
      {editing && (
        <div className={styles.sheet} role="dialog" aria-modal="true">
          <div className={styles.sheetCard}>
            <h3>{lang === 'en' ? 'Edit memory' : 'याद बदलो'}</h3>

            <input
              className={styles.field}
              defaultValue={editing.title}
              maxLength={80}
              placeholder={lang === 'en' ? 'Title' : 'शीर्षक'}
              onChange={(e) => { editRef.current.title = e.target.value; }}
            />
            <input
              className={styles.field}
              type="date"
              defaultValue={editing.occurredOn}
              onChange={(e) => { editRef.current.occurredOn = e.target.value; }}
            />
            <input
              className={styles.field}
              defaultValue={editing.place}
              maxLength={120}
              placeholder={lang === 'en' ? 'Place' : 'जगह'}
              onChange={(e) => { editRef.current.place = e.target.value; }}
            />
            <textarea
              className={styles.field}
              defaultValue={editing.description}
              maxLength={2000}
              rows={4}
              placeholder={lang === 'en' ? 'What happened?' : 'क्या हुआ था?'}
              onChange={(e) => { editRef.current.description = e.target.value; }}
            />

            <div className={styles.sheetActions}>
              <Button
                full
                onClick={async () => {
                  const m = editing;
                  setEditing(null);
                  sound.play('ui-tap');
                  await update(m.id, editRef.current);
                  editRef.current = {};
                }}
              >
                {lang === 'en' ? 'Save' : 'सेव करो'}
              </Button>
              <Button
                full
                variant="ghost"
                onClick={() => { setEditing(null); editRef.current = {}; }}
              >
                {lang === 'en' ? 'Cancel' : 'रहने दो'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* --------------------------------------------- confirm deletion */}
      {confirmDel && (
        <div className={styles.sheet} role="dialog" aria-modal="true">
          <div className={styles.sheetCard}>
            <h3>{lang === 'en' ? 'Delete this memory?' : 'ये याद हटा दें?'}</h3>
            <p className={styles.muted}>
              {lang === 'en'
                ? 'It disappears for both of you, along with its photos. This cannot be undone.'
                : 'ये दोनों के लिए हट जाएगी, फ़ोटो के साथ। वापस नहीं आएगी।'}
            </p>
            <div className={styles.sheetActions}>
              <Button
                full
                variant="danger"
                onClick={async () => {
                  const m = confirmDel;
                  setConfirmDel(null);
                  sound.play('ui-tap');
                  await remove(m.id);
                }}
              >
                {lang === 'en' ? 'Delete for both' : 'दोनों के लिए हटाओ'}
              </Button>
              <Button full variant="ghost" onClick={() => setConfirmDel(null)}>
                {lang === 'en' ? 'Keep it' : 'रहने दो'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {reading && (
        <>
          <div className={styles.scrim} onClick={() => setReading(null)} />
          <div className={`${styles.reader} animPop`} role="dialog">
            <button className={styles.readerClose} onClick={() => setReading(null)} aria-label="Close">
              <Icon name="ui-close" size={16} alt="" />
            </button>
            {reading.photos.length > 0 && (
              <div className={styles.gallery}>
                {reading.photos.map((_, i) => {
                  const u = src(reading, i);
                  return u ? <img key={i} src={u} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          /> : null;
                })}
              </div>
            )}
            <span className={styles.date}>{formatDate(reading.occurredOn, lang)}</span>
            <h3 className={styles.readerTitle}>{reading.title}</h3>
            {reading.place && <span className={styles.place}>{reading.place}</span>}
            {reading.description && <p className={styles.readerText}>{reading.description}</p>}
          </div>
        </>
      )}
    </div>
  );
}
