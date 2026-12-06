/**
 * SimultaneousReveal.tsx — the shared "both answer, then reveal" engine.
 *
 * Would You Rather, Blush Quiz and How Well Do You Know Me all share one
 * privacy-critical shape: on a single device, player A must answer without
 * player B seeing, then the device is handed over, then both answers appear
 * together.
 *
 * The hidden answer is never rendered until the reveal step, so it cannot be
 * read off the screen or found in the DOM by a curious partner.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { LangToggle } from '@/components/LangToggle';
import { useSyncedGame } from './useSyncedGame';
import { LinkPill } from './LinkPill';
import { T } from '@/components/T';
import { useLang, t } from '@/services/i18n';
import { sound } from '@/services/sound';
import type { Bilingual, GameContext } from './GameModule';
import ui from '@content/ui-copy.json';
import shared from './shared.module.css';
import styles from './simultaneous.module.css';

export interface Choice {
  key: string;
  label: Bilingual;
}

export interface RevealRound {
  id: string;
  prompt: Bilingual;
  choices: Choice[];
  tag?: string;
}

interface Props {
  ctx: GameContext;
  icon: string;
  round: RevealRound | null;
  roundNumber: number;
  totalRounds?: number;
  score?: { a: number; b: number; matches: number };
  /** Called with both answers once revealed. */
  onResolved: (a: string, b: string, matched: boolean) => void;
  onNext: () => void;
  /** Copy for the handover screen, e.g. "guess their answer". */
  secondPrompt?: Bilingual;
}

type Step = 'a' | 'handover' | 'b' | 'reveal' | 'waiting';

/**
 * Wire protocol. Note that 'commit' carries NO value — that is the point.
 * The answer only travels once both sides have locked theirs in.
 */
type RevealAction =
  | { t: 'commit' }
  /**
   * `roundId` travels with the answer as a correctness check.
   *
   * Answers are choice INDICES, so "2" equals "2" no matter what the question
   * was. When the two devices had drawn different questions — the old
   * seen-set bug — the reveal happily announced "you matched" for two
   * unrelated prompts. Comparing the round id first makes that impossible to
   * report, and surfaces the desync instead of hiding it.
   */
  | { t: 'value'; value: string; roundId: string }
  | { t: 'next' };

export function SimultaneousReveal({
  ctx, icon, round, roundNumber, totalRounds, score, onResolved, onNext, secondPrompt,
}: Props) {
  const lang = useLang((s) => s.lang);
  const copy = ui as any;
  const [step, setStep] = useState<Step>('a');
  const [answerA, setAnswerA] = useState<string | null>(null);
  const [answerB, setAnswerB] = useState<string | null>(null);

  /**
   * Long distance changes the shape of this game completely.
   *
   * On one device it is answer -> hand over -> answer -> reveal. On two
   * devices there is nothing to hand over: both players answer at the same
   * time on their own screens, and the reveal fires when both have committed.
   *
   * Privacy is the hard part. Sending my answer the moment I pick would put it
   * in my partner's memory before they have chosen — the UI would hide it, but
   * anyone with devtools could read it, which makes "no peeking" a lie.
   *
   * So this is a two-phase commit. Picking emits only "I have answered". Once
   * a device knows BOTH sides have committed, it releases the actual value.
   * The answer is genuinely not on the other machine until it can no longer
   * influence anything.
   */
  const myAnswer = useRef<string | null>(null);
  const iCommitted = useRef(false);
  const theyCommitted = useRef(false);
  const [remoteAnswer, setRemoteAnswer] = useState<string | null>(null);

  const roundIdRef = useRef<string | null>(null);
  roundIdRef.current = round?.id ?? null;
  const [desync, setDesync] = useState(false);

  const releaseIfReady = useCallback((emit: (a: RevealAction) => void) => {
    if (iCommitted.current && theyCommitted.current && myAnswer.current !== null) {
      emit({ t: 'value', value: myAnswer.current, roundId: roundIdRef.current ?? '' });
    }
  }, []);

  const sync = useSyncedGame<RevealAction>(ctx, (action, origin) => {
    if (action.t === 'commit') {
      if (origin === 'remote') {
        theyCommitted.current = true;
        // Their commit may be the second one; release ours in response.
        releaseIfReady((a) => ctx.realtime?.emit('reveal', a));
      }
    } else if (action.t === 'value') {
      if (origin === 'remote') {
        // Refuse to score two different questions against each other.
        if (action.roundId && roundIdRef.current && action.roundId !== roundIdRef.current) {
          setDesync(true);
          return;
        }
        setRemoteAnswer(action.value);
      }
    } else if (action.t === 'next') {
      hardReset();
      if (origin === 'remote') onNext();
    }
  }, 'reveal');

  const hardReset = useCallback(() => {
    setStep('a');
    setAnswerA(null);
    setAnswerB(null);
    setRemoteAnswer(null);
    myAnswer.current = null;
    iCommitted.current = false;
    theyCommitted.current = false;
    setDesync(false);
  }, []);

  const reset = hardReset;

  /** Both values in hand: show the reveal on both screens at once. */
  useEffect(() => {
    if (!sync.isRemote || remoteAnswer === null || myAnswer.current === null) return;
    const mine = myAnswer.current;
    // Host is always "A" so the two screens label the sides identically.
    const a = sync.isHost ? mine : remoteAnswer;
    const b = sync.isHost ? remoteAnswer : mine;
    setAnswerA(a);
    setAnswerB(b);
    setStep('reveal');
    const matched = a === b;
    sound.play(matched ? 'match' : 'card-reveal');
    onResolved(a, b, matched);
  }, [remoteAnswer, sync.isRemote, sync.isHost]); // eslint-disable-line

  if (!round) return null;

  /** Long-distance pick: commit now, release the value later. */
  const pickRemote = (key: string) => {
    if (iCommitted.current) return;
    sound.play('ui-tap');
    ctx.haptics.tap();
    myAnswer.current = key;
    iCommitted.current = true;
    setStep('waiting');
    sync.dispatch({ t: 'commit' });
    releaseIfReady((a) => ctx.realtime?.emit('reveal', a));
  };

  const pickA = (key: string) => {
    sound.play('ui-tap');
    ctx.haptics.tap();
    setAnswerA(key);
    setStep('handover');
  };

  const pickB = (key: string) => {
    sound.play('ui-tap');
    ctx.haptics.tap();
    setAnswerB(key);
    setStep('reveal');
    const matched = answerA === key;
    sound.play(matched ? 'match' : 'card-reveal');
    onResolved(answerA ?? '', key, matched);
  };

  const advance = () => {
    if (sync.isRemote) {
      sync.dispatch({ t: 'next' });
      onNext();
      return;
    }
    reset();
    onNext();
  };

  const labelOf = (key: string | null) =>
    round.choices.find((c) => c.key === key)?.label;

  // --------------------------------------------------------------- desync
  if (desync) {
    return (
      <div className={shared.centered}>
        <Icon name="ui-refresh" size={56} alt="" />
        <h2>{lang === 'en' ? 'You two fell out of step' : 'तालमेल बिगड़ गया'}</h2>
        <p className={shared.muted}>
          {lang === 'en'
            ? 'You were on different questions, so that round could not be scored. Tap next to resync.'
            : 'तुम दोनों अलग सवालों पर थे, इसलिए वो राउंड गिना नहीं जा सकता। रीसिंक के लिए आगे बढ़ो।'}
        </p>
        <Button full onClick={() => { setDesync(false); advance(); }}>
          {t(copy.controls.next, lang)}
        </Button>
      </div>
    );
  }

  // -------------------------------------------------- waiting (remote only)
  if (step === 'waiting') {
    return (
      <div className={shared.centered}>
        <Icon name="ui-spinner" size={56} alt="" className={styles.spin} />
        <h2>{lang === 'en' ? 'Locked in' : 'जवाब दे दिया'}</h2>
        <p className={shared.muted}>
          {sync.partnerOnline
            ? lang === 'en'
              ? 'Waiting for them to answer. Yours stays hidden until they do.'
              : 'उनके जवाब का इंतज़ार। तब तक तुम्हारा जवाब छुपा रहेगा।'
            : lang === 'en'
              ? 'Waiting for them to come back online...'
              : 'उनके वापस आने का इंतज़ार...'}
        </p>
        <LinkPill online={sync.partnerOnline} />
      </div>
    );
  }

  // ------------------------------------------------------------- handover
  if (step === 'handover') {
    return (
      <div className={shared.centered}>
        <Icon name="ui-forward" size={56} alt="" />
        <h2>{t(copy.controls.passDevice, lang)}</h2>
        <p className={shared.muted}>
          {secondPrompt
            ? t(secondPrompt, lang)
            : lang === 'en'
              ? 'Player B answers next. No peeking.' : 'अब खिलाड़ी B जवाब देगा। झाँकना नहीं।'}
        </p>
        <Button full onClick={() => { sound.play('ui-tap'); setStep('b'); }}>
          {t(copy.controls.iAmReady, lang)}
        </Button>
      </div>
    );
  }

  // --------------------------------------------------------------- reveal
  if (step === 'reveal') {
    const matched = answerA === answerB;
    return (
      <div className={shared.frame}>
        <div className={shared.topline}>
          <span className={shared.kicker}>
            {totalRounds ? `${roundNumber} / ${totalRounds}` : `#${roundNumber}`}
          </span>
          {score && (
            <span className={shared.score}>
              <span className={shared.scoreA}>{score.a}</span>
              <span>·</span>
              <span className={shared.scoreB}>{score.b}</span>
            </span>
          )}
        </div>

        <div className={shared.arena}>
          <div className={`${styles.revealCard} animPop`}>
            <p className={styles.smallPrompt}>{t(round.prompt, lang)}</p>

            <div className={styles.answers}>
              <div className={`${styles.answer} ${styles.aSide}`}>
                <span className={styles.who}>A</span>
                <span className={styles.answerText}>{t(labelOf(answerA), lang)}</span>
              </div>
              <div className={`${styles.answer} ${styles.bSide}`}>
                <span className={styles.who}>B</span>
                <span className={styles.answerText}>{t(labelOf(answerB), lang)}</span>
              </div>
            </div>

            <span className={matched ? styles.matched : styles.differed}>
              {matched
                ? lang === 'en' ? 'You matched' : 'दोनों का जवाब एक'
                : lang === 'en' ? 'Different answers — talk about it' : 'अलग जवाब — इस पर बात करो'}
            </span>
          </div>
        </div>

        <div className={shared.actions}>
          <Button full onClick={advance}>{t(copy.controls.next, lang)}</Button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------- answering steps
  const who = step === 'a' ? 'A' : 'B';
  const onPick = sync.isRemote ? pickRemote : (step === 'a' ? pickA : pickB);

  return (
    <div className={shared.frame}>
      <div className={shared.topline}>
        <Icon name={icon} size={22} alt="" />
        <span className={shared.kicker}>
          {totalRounds ? `${roundNumber} / ${totalRounds}` : `#${roundNumber}`}
        </span>
        <LangToggle compact />
        {sync.isRemote ? (
          <LinkPill online={sync.partnerOnline} />
        ) : (
          <span className={`${styles.whoTag} ${step === 'a' ? styles.tagA : styles.tagB}`}>
            {who}
          </span>
        )}
      </div>

      <div className={shared.arena}>
        <div className={`${shared.promptCard} animDraw`} key={round.id + step}>
          {round.tag && <span className={shared.tag}>{round.tag}</span>}
          <T as="p" className={shared.promptText} value={round.prompt} />
        </div>
      </div>

      <div className={styles.choiceGrid}>
        {round.choices.map((c) => (
          <button key={c.key} className={styles.choiceBtn} onClick={() => onPick(c.key)}>
            <T value={c.label} />
          </button>
        ))}
      </div>
    </div>
  );
}
