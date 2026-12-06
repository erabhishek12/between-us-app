/**
 * Tour.tsx — the after-login walkthrough.
 *
 * Five slides shown once, right after the first sign-in: how long distance
 * works, the profile, the partner link, the together date, and music. Every
 * slide is skippable, and the whole tour can be dismissed from any slide,
 * because a wall between someone and the app they just signed into is worse
 * than an unexplained feature.
 *
 * Both languages are on screen at the same time rather than following the
 * language toggle — a first-run explanation is exactly where someone may not
 * yet have found the toggle.
 */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { storage } from '@/services/storage';
import { sound } from '@/services/sound';
import styles from './Tour.module.css';

export const TOUR_KEY = 'tour-seen:v1';

/** True when the tour has never been completed or skipped. */
export function shouldShowTour(): boolean {
  return !storage.get<boolean>(TOUR_KEY, false);
}

export function markTourSeen() {
  storage.set(TOUR_KEY, true);
}

interface Slide {
  /** Illustration in public/assets/guide/. */
  art: string;
  tint: string;
  en: { title: string; body: string };
  hi: { title: string; body: string };
}

const SLIDES: Slide[] = [
  {
    art: 'g-longdistance',
    tint: 'rose',
    en: {
      title: 'Play from anywhere',
      body: 'One of you picks a game and gets a six-character code. The other opens Join, types only that code, and lands in the same game. No setup, nothing to install.',
    },
    hi: {
      title: 'कहीं से भी खेलो',
      body: 'एक जन खेल चुनता है और छह अक्षर का कोड मिलता है। दूसरा Join खोलकर सिर्फ़ वो कोड डाले और उसी खेल में पहुँच जाए। कुछ और सेट करने की ज़रूरत नहीं।',
    },
  },
  {
    art: 'g-profile',
    tint: 'lilac',
    en: {
      title: 'Make it yours',
      body: 'Set a display name and a picture so your partner sees you, not a letter. Pick one of the built-in avatars or upload your own photo.',
    },
    hi: {
      title: 'अपनी पहचान बनाओ',
      body: 'नाम और फ़ोटो सेट करो ताकि पार्टनर को तुम दिखो, कोई अक्षर नहीं। दिए हुए अवतार चुनो या अपनी फ़ोटो डालो।',
    },
  },
  {
    art: 'g-date',
    tint: 'sunny',
    en: {
      title: 'Your date, on every device',
      body: 'Set the day you got together and the app counts the days and the next anniversary. Either of you can set it, and it follows you to any device you sign in on.',
    },
    hi: {
      title: 'तुम्हारी तारीख़, हर डिवाइस पर',
      body: 'जिस दिन साथ हुए वो तारीख़ डालो, ऐप दिन और अगली सालगिरह गिनता रहेगा। कोई भी सेट कर सकता है, और किसी भी डिवाइस पर लॉगिन करो तो वहीं दिखेगी।',
    },
  },
  {
    art: 'g-reactions',
    tint: 'mint',
    en: {
      title: 'React while you play',
      body: 'Send a sticker or a quick message without leaving the game. Your partner sees it on their screen the moment you send it.',
    },
    hi: {
      title: 'खेलते-खेलते जवाब दो',
      body: 'खेल छोड़े बिना स्टिकर या छोटा संदेश भेजो। भेजते ही पार्टनर की स्क्रीन पर दिख जाएगा।',
    },
  },
  {
    art: 'g-sound',
    tint: 'cyan',
    en: {
      title: 'Sound and music',
      body: 'Background music and effects are on by default. Turn either off in Settings whenever you want a quiet round.',
    },
    hi: {
      title: 'आवाज़ और संगीत',
      body: 'म्यूज़िक और साउंड शुरू से चालू हैं। चुपचाप खेलना हो तो Settings में से बंद कर दो।',
    },
  },
];

export function Tour() {
  const nav = useNavigate();
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const s = SLIDES[i]!;

  const finish = () => {
    markTourSeen();
    // Straight into the profile prompt, which is the one thing the tour
    // actually needs the user to do.
    nav('/?setup=1', { replace: true });
  };

  const next = () => {
    sound.play('ui-tap');
    if (last) finish();
    else setI((n) => n + 1);
  };

  return (
    <div className={styles.wrap}>
      <button className={styles.skip} onClick={finish}>
        Skip · छोड़ो
      </button>

      <div className={styles.card} data-tint={s.tint} key={i}>
        <div className={styles.art}>
          <img
            className={styles.artImg}
            src={`/assets/guide/${s.art}.webp`}
            alt=""
            width={1200}
            height={900}
            /* The first slide is above the fold on a cold start, so it must
               not be lazy — the rest can wait. */
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
        </div>

        <h2 className={styles.title}>{s.en.title}</h2>
        <p className={styles.body}>{s.en.body}</p>

        <div className={styles.rule} />

        <h3 className={styles.titleHi}>{s.hi.title}</h3>
        <p className={styles.bodyHi}>{s.hi.body}</p>
      </div>

      <div className={styles.dots}>
        {SLIDES.map((_, k) => (
          <span key={k} className={styles.dot} data-on={k === i} />
        ))}
      </div>

      <div className={styles.actions}>
        {i > 0 && (
          <Button variant="secondary" onClick={() => setI((n) => n - 1)}>
            Back · पीछे
          </Button>
        )}
        <Button full={i === 0} onClick={next}>
          {last ? 'Set up profile · प्रोफ़ाइल बनाओ' : 'Next · आगे'}
        </Button>
      </div>
    </div>
  );
}

export default Tour;
