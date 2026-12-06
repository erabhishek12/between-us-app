/**
 * sound.ts — SFX synthesised at runtime with the Web Audio API.
 *
 * NO BACKGROUND MUSIC. EVER. Sound effects only. (SOUND-SFX.md section 1)
 *
 * Nothing is downloaded: every effect is built from oscillators and filtered
 * noise. That means zero files, zero licensing, zero bundle weight, and the
 * "no assets ship with this repo" rule holds for audio too.
 *
 * Sonic identity: soft, warm, papery. No cartoon boings, no arcade jingles,
 * no coin sounds, no applause.
 */

type SfxId =
  | 'ui-tap'
  | 'card-shuffle'
  | 'card-draw'
  | 'card-flip'
  | 'card-reveal'
  | 'card-complete'
  | 'card-pass'
  | 'condition'
  | 'timer-tick'
  | 'timer-warning'
  | 'session-complete'
  | 'reaction'
  | 'dice-roll'
  | 'victory'
  | 'confetti-pop'
  | 'good-game'
  | 'match';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
/**
 * Preferences persist across sessions. Read synchronously at module load so
 * the very first sound already respects a muted user.
 */
function pref<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`bu:${key}`);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch { return fallback; }
}

let enabled = pref('sfx-enabled', true);
let volume = pref('sfx-volume', 0.7);

function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as any).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  // Browsers suspend the context until a gesture; resume lazily.
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** A short filtered-noise burst — the basis of every paper/card sound. */
function noise(
  a: AudioContext,
  out: AudioNode,
  opts: { dur: number; freq: number; q?: number; gain?: number; type?: BiquadFilterType; at?: number },
) {
  const { dur, freq, q = 1, gain = 0.3, type = 'bandpass', at = 0 } = opts;
  const start = a.currentTime + at;
  const frames = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, frames, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;

  const src = a.createBufferSource();
  src.buffer = buf;

  const filter = a.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;

  const g = a.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + dur * 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  src.connect(filter).connect(g).connect(out);
  src.start(start);
  src.stop(start + dur + 0.02);
}

/** A soft sine/triangle tone with a gentle envelope. */
function tone(
  a: AudioContext,
  out: AudioNode,
  opts: { freq: number; dur: number; gain?: number; type?: OscillatorType; at?: number; slideTo?: number },
) {
  const { freq, dur, gain = 0.22, type = 'sine', at = 0, slideTo } = opts;
  const start = a.currentTime + at;

  const osc = a.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);

  const g = a.createGain();
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + Math.min(0.02, dur * 0.2));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);

  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

const RECIPES: Record<SfxId, (a: AudioContext, out: AudioNode) => void> = {
  'ui-tap': (a, o) => {
    tone(a, o, { freq: 620, dur: 0.05, gain: 0.1, type: 'sine' });
    noise(a, o, { dur: 0.03, freq: 2600, q: 2, gain: 0.05 });
  },

  // Riffling paper: eight overlapping bursts with slight timing jitter.
  'card-shuffle': (a, o) => {
    for (let i = 0; i < 9; i++) {
      noise(a, o, {
        dur: 0.09,
        freq: 1500 + Math.random() * 1600,
        q: 1.1,
        gain: 0.15,
        at: i * 0.085 + Math.random() * 0.03,
      });
    }
  },

  // A card sliding off the deck.
  'card-draw': (a, o) => {
    noise(a, o, { dur: 0.26, freq: 1100, q: 0.7, gain: 0.2, type: 'lowpass' });
    tone(a, o, { freq: 300, dur: 0.18, gain: 0.07, type: 'triangle', slideTo: 460 });
  },

  // The snap as the face lands.
  'card-flip': (a, o) => {
    noise(a, o, { dur: 0.1, freq: 2100, q: 1.6, gain: 0.22 });
    tone(a, o, { freq: 520, dur: 0.1, gain: 0.1, type: 'triangle', slideTo: 760, at: 0.04 });
  },

  'card-reveal': (a, o) => {
    tone(a, o, { freq: 660, dur: 0.2, gain: 0.1, type: 'sine' });
    tone(a, o, { freq: 990, dur: 0.26, gain: 0.07, type: 'sine', at: 0.06 });
  },

  // Warm two-note confirmation. Never a fanfare.
  'card-complete': (a, o) => {
    tone(a, o, { freq: 587.33, dur: 0.16, gain: 0.15, type: 'sine' });
    tone(a, o, { freq: 880, dur: 0.28, gain: 0.13, type: 'sine', at: 0.09 });
  },

  // Neutral. A pass is never a failure sound.
  'card-pass': (a, o) => {
    noise(a, o, { dur: 0.18, freq: 900, q: 0.8, gain: 0.12, type: 'lowpass' });
    tone(a, o, { freq: 400, dur: 0.14, gain: 0.08, type: 'sine', slideTo: 320 });
  },

  // A soft chime that reads as "something changed".
  condition: (a, o) => {
    tone(a, o, { freq: 523.25, dur: 0.5, gain: 0.12, type: 'sine' });
    tone(a, o, { freq: 783.99, dur: 0.55, gain: 0.1, type: 'sine', at: 0.1 });
    tone(a, o, { freq: 1046.5, dur: 0.6, gain: 0.07, type: 'sine', at: 0.2 });
  },

  'timer-tick': (a, o) => tone(a, o, { freq: 1200, dur: 0.03, gain: 0.05, type: 'sine' }),

  'timer-warning': (a, o) => {
    tone(a, o, { freq: 880, dur: 0.07, gain: 0.11, type: 'triangle' });
  },

  'session-complete': (a, o) => {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      tone(a, o, { freq: f, dur: 0.42, gain: 0.11, type: 'sine', at: i * 0.11 }),
    );
  },

  reaction: (a, o) => {
    tone(a, o, { freq: 880, dur: 0.12, gain: 0.12, type: 'sine', slideTo: 1320 });
  },

  // Tumbling: a scatter of short low knocks.
  'dice-roll': (a, o) => {
    for (let i = 0; i < 7; i++) {
      noise(a, o, {
        dur: 0.05,
        freq: 260 + Math.random() * 380,
        q: 3,
        gain: 0.16,
        at: i * 0.09 + Math.random() * 0.05,
      });
    }
  },

  /*
   * Victory. Bigger than 'session-complete' on purpose — this is the only
   * moment in the app that is allowed to feel like a celebration, so the
   * winner screen has something to land on.
   */
  victory: (a, o) => {
    // Rising major arpeggio, then the octave held.
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone(a, o, { freq: f, dur: 0.34, gain: 0.13, type: 'triangle', at: i * 0.085 }),
    );
    tone(a, o, { freq: 1046.5, dur: 0.7, gain: 0.1, type: 'sine', at: 0.44 });
    tone(a, o, { freq: 1567.98, dur: 0.6, gain: 0.06, type: 'sine', at: 0.5 });
  },

  /** Party popper: a burst of noise plus a rising whistle. */
  'confetti-pop': (a, o) => {
    noise(a, o, { dur: 0.12, freq: 2200, q: 0.7, gain: 0.22, type: 'bandpass' });
    tone(a, o, { freq: 500, dur: 0.26, gain: 0.12, type: 'sine', slideTo: 1900 });
    for (let i = 0; i < 5; i++) {
      noise(a, o, {
        dur: 0.05,
        freq: 900 + Math.random() * 2200,
        q: 2,
        gain: 0.1,
        at: 0.05 + i * 0.045,
      });
    }
  },

  /** Consolation. Warm, never a buzzer — nobody gets punished here. */
  'good-game': (a, o) => {
    tone(a, o, { freq: 440, dur: 0.26, gain: 0.11, type: 'sine' });
    tone(a, o, { freq: 587.33, dur: 0.34, gain: 0.09, type: 'sine', at: 0.14 });
  },

  match: (a, o) => {
    tone(a, o, { freq: 659.25, dur: 0.14, gain: 0.13, type: 'sine' });
    tone(a, o, { freq: 987.77, dur: 0.22, gain: 0.11, type: 'sine', at: 0.08 });
  },
};

export const sound = {
  play(id: string): void {
    if (!enabled) return;
    const recipe = RECIPES[id as SfxId];
    if (!recipe) return;
    const a = ac();
    if (!a || !master) return;
    try {
      recipe(a, master);
    } catch {
      /* audio must never break gameplay */
    }
  },

  setEnabled(v: boolean): void {
    enabled = v;
    try { localStorage.setItem('bu:sfx-enabled', JSON.stringify(v)); } catch { /* private mode */ }
  },

  isEnabled(): boolean {
    return enabled;
  },

  setVolume(v: number): void {
    volume = Math.max(0, Math.min(1, v));
    if (master) master.gain.value = volume;
    try { localStorage.setItem('bu:sfx-volume', JSON.stringify(volume)); } catch { /* private mode */ }
  },

  getVolume(): number {
    return volume;
  },

  /** Call once from a user gesture so mobile browsers unlock audio. */
  unlock(): void {
    const a = ac();
    if (a?.state === 'suspended') void a.resume();
  },
};
