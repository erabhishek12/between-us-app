/**
 * Profile.tsx — edit your name, picture and a one-line tagline.
 *
 * The picture has three sources, in the order a member would expect:
 *   upload their own > pick a built-in chibi > let gender choose one.
 *
 * Gender exists here only to pick a default face. It is never displayed as a
 * label anywhere in the app, and 'other' is a real option rather than an
 * afterthought — so the copy says what it is for, plainly.
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useLang } from '@/services/i18n';
import { sound } from '@/services/sound';
import { uploadImage, signedUrl } from '@/services/upload';
import {
  useProfile, avatarSrc, presetsFor, presetSrc, type Gender,
} from '@/services/profile';
import styles from './Profile.module.css';

const GENDERS: { id: Gender; en: string; hi: string }[] = [
  { id: 'feminine', en: 'Girl', hi: 'लड़की' },
  { id: 'masculine', en: 'Boy', hi: 'लड़का' },
  { id: 'other', en: 'Neither', hi: 'इनमें से नहीं' },
];

export function Profile() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const { me, partner, busy, error, load, save, loadPartner } = useProfile();

  const [name, setName] = useState(me.displayName);
  const [tagline, setTagline] = useState(me.tagline ?? '');
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void load();
    void loadPartner();
  }, [load, loadPartner]);

  useEffect(() => {
    setName(me.displayName);
    setTagline(me.tagline ?? '');
  }, [me.displayName, me.tagline]);

  const flash = () => {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  const onSave = async () => {
    sound.play('ui-tap');
    const ok = await save({ displayName: name.trim() || 'You', tagline: tagline.trim() || null });
    if (ok) flash();
  };

  const pickPreset = async (id: string) => {
    sound.play('ui-tap');
    // Choosing a chibi also clears an upload, otherwise the upload would keep
    // winning and the tap would appear to do nothing.
    await save({ avatarPreset: id, clearAvatar: true });
    flash();
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadImage('avatars', file, 'me');
      // The avatars bucket is private, so store the PATH and resolve a signed
      // URL for display. A long expiry because an avatar is re-read on every
      // screen and a broken face is worse than a stale one.
      const url = await signedUrl('avatars', res.path, 60 * 60 * 24 * 7);
      if (url) {
        await save({ avatarUrl: url });
        flash();
      }
    } catch {
      // uploadImage already surfaces its own failure; nothing to add.
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const presets = presetsFor(me.gender);

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <button className={styles.back} onClick={() => nav(-1)} aria-label="Back">
          <Icon name="ui-back" size={20} alt="" />
        </button>
        <h1 className={styles.title}>{lang === 'en' ? 'Your profile' : 'तुम्हारी प्रोफ़ाइल'}</h1>
      </header>

      {/* ------------------------------------------------ current picture */}
      <section className={styles.hero}>
        <div className={styles.avatarRing}>
          <img className={styles.avatar} src={avatarSrc(me)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        </div>
        <div className={styles.heroText}>
          <span className={styles.heroName}>{me.displayName}</span>
          {me.tagline && <span className={styles.heroTag}>{me.tagline}</span>}
        </div>
      </section>

      {/* ------------------------------------------------------- name etc */}
      <section className={styles.card}>
        <label className={styles.label} htmlFor="pf-name">
          {lang === 'en' ? 'Name' : 'नाम'}
        </label>
        <input
          id="pf-name"
          className={styles.input}
          value={name}
          maxLength={32}
          onChange={(e) => setName(e.target.value)}
          placeholder={lang === 'en' ? 'What should they call you?' : 'वो तुम्हें क्या कहकर बुलाएँ?'}
        />

        <label className={styles.label} htmlFor="pf-tag">
          {lang === 'en' ? 'One line about you' : 'अपने बारे में एक लाइन'}
        </label>
        <input
          id="pf-tag"
          className={styles.input}
          value={tagline}
          maxLength={120}
          onChange={(e) => setTagline(e.target.value)}
          placeholder={lang === 'en' ? 'Optional' : 'ज़रूरी नहीं'}
        />

        <Button full onClick={() => void onSave()} disabled={busy}>
          {busy
            ? lang === 'en' ? 'Saving...' : 'सेव हो रहा है...'
            : lang === 'en' ? 'Save' : 'सेव करो'}
        </Button>
        {saved && (
          <p className={styles.ok}>{lang === 'en' ? 'Saved' : 'सेव हो गया'}</p>
        )}
        {error && <p className={styles.err}>{error}</p>}
      </section>

      {/* ---------------------------------------------------------- photo */}
      <section className={styles.card}>
        <h2 className={styles.h2}>{lang === 'en' ? 'Your picture' : 'तुम्हारी तस्वीर'}</h2>
        <p className={styles.hint}>
          {lang === 'en'
            ? 'Use your own photo, or pick one of the drawn ones below.'
            : 'अपनी फ़ोटो लगाओ, या नीचे बनी हुई तस्वीरों में से एक चुनो।'}
        </p>

        <div className={styles.photoRow}>
          <Button
            variant="secondary"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
          >
            <Icon name="ui-camera" size={18} alt="" />
            {uploading
              ? lang === 'en' ? 'Uploading...' : 'भेज रहे हैं...'
              : lang === 'en' ? 'Use my photo' : 'मेरी फ़ोटो'}
          </Button>
          {me.avatarUrl && (
            <Button variant="ghost" onClick={() => void save({ clearAvatar: true })}>
              {lang === 'en' ? 'Remove photo' : 'फ़ोटो हटाओ'}
            </Button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => void onUpload(e)}
        />

        <div className={styles.presetGrid}>
          {presets.map((id) => (
            <button
              key={id}
              className={`${styles.presetBtn} ${
                me.avatarPreset === id && !me.avatarUrl ? styles.presetOn : ''
              }`}
              onClick={() => void pickPreset(id)}
              aria-label={`Avatar ${id}`}
            >
              <img src={presetSrc(id)} alt="" width={64} height={64} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            </button>
          ))}
        </div>
      </section>

      {/* --------------------------------------------------------- gender */}
      <section className={styles.card}>
        <h2 className={styles.h2}>{lang === 'en' ? 'Default picture' : 'डिफ़ॉल्ट तस्वीर'}</h2>
        <p className={styles.hint}>
          {lang === 'en'
            ? 'Only used to choose a picture for you if you do not pick one. Never shown to anyone as a label.'
            : 'सिर्फ़ इसलिए कि अगर तुम कोई तस्वीर न चुनो तो अपने आप एक लग जाए। किसी को लेबल की तरह नहीं दिखाया जाता।'}
        </p>
        <div className={styles.genderRow}>
          {GENDERS.map((g) => (
            <button
              key={g.id}
              className={`${styles.genderBtn} ${me.gender === g.id ? styles.genderOn : ''}`}
              onClick={() => { sound.play('ui-tap'); void save({ gender: g.id }); }}
            >
              {lang === 'en' ? g.en : g.hi}
            </button>
          ))}
        </div>
      </section>

      {/* -------------------------------------------------------- partner */}
      {partner && (
        <section className={styles.card}>
          <h2 className={styles.h2}>{lang === 'en' ? 'Your partner' : 'तुम्हारा पार्टनर'}</h2>
          <div className={styles.partnerRow}>
            <img className={styles.partnerPic} src={avatarSrc(partner)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
            <div className={styles.partnerText}>
              <span className={styles.partnerName}>{partner.displayName}</span>
              {partner.tagline && (
                <span className={styles.partnerTag}>{partner.tagline}</span>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
