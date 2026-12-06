/**
 * Welcome.tsx — the relationship-status gate. Three screens.
 *
 *   1. ask     — single or taken, with a pop
 *   2. taken   — a cute note, AW.mp3
 *   3. single  — a roast, FAAH.mp3, and the joker song looping underneath
 *
 * The single branch is a joke about someone's relationship status, which can
 * land badly, so three things are deliberate:
 *
 *   - the app is the butt of the joke, not the user. It is the app that has a
 *     silly rule; the dogs are being rude on their own
 *   - the screen says out loud that it is joking
 *   - the way out never punishes. "Continue" goes straight through, the
 *     choice is remembered, nobody is asked twice, and there is a "clicked
 *     wrong" link for anyone who wants it
 *
 * The Hindi is written as its own voice, not a translation of the English.
 * It is the funnier of the two and should stay that way.
 */

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '@/services/i18n';
import { storage } from '@/services/storage';
import { playClip, loopClip } from '@/services/clips';
import { sound } from '@/services/sound';
import { LangToggle } from '@/components/LangToggle';
import { Button } from '@/components/Button';
import styles from './Welcome.module.css';

export const WELCOME_KEY = 'relationship-status';

type Step = 'ask' | 'taken' | 'single';

export function Welcome() {
  const lang = useLang((s) => s.lang);
  const nav = useNavigate();
  const [step, setStep] = useState<Step>('ask');
  /** Stop function for the looping joker song. */
  const stopSong = useRef<(() => void) | null>(null);
  /** Handle for the delayed song start, so leaving can cancel it. */
  const songTimer = useRef<number | null>(null);

  /*
   * The song must never outlive this screen.
   *
   * Clearing stopSong alone was not enough: the song starts on a 700ms
   * delay, so leaving inside that window let the timer fire AFTER unmount
   * and start a player nothing held a reference to. The music then played
   * forever with no way to stop it.
   */
  useEffect(() => () => {
    if (songTimer.current) window.clearTimeout(songTimer.current);
    stopSong.current?.();
    stopSong.current = null;
  }, []);

  /**
   * A pop when the question lands. Browsers block audio before any gesture,
   * so this is best-effort by design — if it is silenced the screen simply
   * appears quietly and the choice sounds still work.
   */
  useEffect(() => {
    if (step === 'ask') sound.play('card-draw');
  }, [step]);

  const choose = (status: 'couple' | 'single') => {
    storage.set(WELCOME_KEY, status);
    if (status === 'couple') {
      playClip('AW.mp3', 'round-win');
      setStep('taken');
    } else {
      playClip('FAAH.mp3', 'round-lose');
      // Let the FAAH land before the song starts underneath it.
      songTimer.current = window.setTimeout(() => {
        songTimer.current = null;
        stopSong.current = loopClip('JOKER.mp3', 0.3);
      }, 700);
      setStep('single');
    }
  };

  const onwards = () => {
    // Cancel a pending start as well as stopping a running song.
    if (songTimer.current) { window.clearTimeout(songTimer.current); songTimer.current = null; }
    stopSong.current?.();
    stopSong.current = null;
    sound.play('ui-tap');
    storage.set('welcome-done', true);
    nav('/signin', { replace: true });
  };

  const back = () => {
    stopSong.current?.();
    stopSong.current = null;
    sound.play('ui-tap');
    setStep('ask');
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.langCorner}><LangToggle /></div>

      {/* ------------------------------------------------------- 1. ask */}
      {step === 'ask' && (
        <div className={`${styles.card} animPop`}>
          <img src="/assets/ui/ill-welcome.png" alt="" className={styles.art} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
          <h1 className={styles.title}>
            {lang === 'en' ? 'Before we begin' : 'शुरू करने से पहले'}
          </h1>
          <p className={styles.sub}>
            {lang === 'en'
              ? 'One quick question. Be honest, nobody is watching.'
              : 'एक छोटा सा सवाल। सच बताना, कोई देख नहीं रहा।'}
          </p>

          <div className={styles.choices}>
            <button className={`${styles.choice} ${styles.choiceLove}`}
              onClick={() => choose('couple')}>
              <span className={styles.choiceMain}>
                {lang === 'en' ? 'I am in a relationship' : 'मैं रिलेशनशिप में हूँ'}
              </span>
              <span className={styles.choiceSub}>
                {lang === 'en' ? 'Taken, and quite pleased about it'
                               : 'बुक हो चुका हूँ, और ख़ुश हूँ'}
              </span>
            </button>

            <button className={`${styles.choice} ${styles.choiceSolo}`}
              onClick={() => choose('single')}>
              <span className={styles.choiceMain}>
                {lang === 'en' ? 'I am single' : 'मैं सिंगल हूँ'}
              </span>
              <span className={styles.choiceSub}>
                {lang === 'en' ? 'Free as a bird, thank you'
                               : 'आज़ाद पंछी हूँ, धन्यवाद'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------- 2. taken */}
      {step === 'taken' && (
        <div className={`${styles.card} animPop`}>
          <img src="/assets/ui/ill-couple.png" alt="" className={styles.art} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />
          <div className={styles.noteCard}>
            <span className={styles.noteTape} />
            <p className={styles.noteText}>
              {lang === 'en'
                ? 'Perfect. This whole thing was built for exactly two people, and you brought one of them.'
                : 'बढ़िया। ये पूरी ऐप सिर्फ़ दो लोगों के लिए बनी है, और तुम एक को साथ ले आए।'}
            </p>
            <span className={styles.noteSign}>
              {lang === 'en' ? 'Now go be unbearable together.'
                             : 'अब जाओ, साथ में लोगों को जलाओ।'}
            </span>
          </div>
          <Button onClick={onwards}>
            {lang === 'en' ? 'Let us in' : 'अंदर चलो'}
          </Button>
        </div>
      )}

      {/* ---------------------------------------------------- 3. single */}
      {step === 'single' && (
        <div className={`${styles.card} animPop`}>
          <img src="/assets/ui/ill-dogesh.png" alt=""
            className={`${styles.artWide} ${styles.artShake}`} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }}
          />

          <h1 className={styles.titleFun}>
            {lang === 'en' ? 'Ah. Awkward.' : 'ओहो। पहले ढूँढ ले भाई।'}
          </h1>

          <div className={styles.roastCard}>
            <span className={styles.roastTape} />
            <p className={styles.roastText}>
              {lang === 'en'
                ? 'This app is for couples only. Not for the mighty, undefeated, permanently available single.'
                : 'ये ऐप सिर्फ़ कपल्स के लिए है। अखंड, अपराजित, हमेशा उपलब्ध सिंगल के लिए नहीं।'}
            </p>
            <p className={styles.roastText}>
              {lang === 'en'
                ? 'Even the dogs found someone. Two of them. Look at them go.'
                : 'देखो, कुत्तों ने भी सेटिंग कर ली। दो-दो ने। और तुम?'}
            </p>
            <p className={styles.roastText}>
              {lang === 'en'
                ? 'Please maintain a safe distance from this app.'
                : 'कृपया इस ऐप से सुरक्षित दूरी बनाए रखें।'}
            </p>
            <span className={styles.roastSign}>
              {lang === 'en'
                ? 'This is a joke. Please do not take it to heart.'
                : 'ये मज़ाक है। दिल पे मत लेना, यार।'}
            </span>
          </div>

          <Button onClick={onwards}>
            {lang === 'en' ? 'I am strong. Let me in anyway.'
                           : 'मैं मज़बूत हूँ। फिर भी अंदर जाऊँगा।'}
          </Button>

          <button className={styles.backLink} onClick={back}>
            {lang === 'en' ? 'Wait, I clicked wrong' : 'रुको, गलती से दब गया'}
          </button>
        </div>
      )}
    </div>
  );
}
