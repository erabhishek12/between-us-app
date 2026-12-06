# SOUND-SFX.md

> Sound-effect system. **No background music anywhere in the product.**

**Related:** [ANIMATION.md](./ANIMATION.md) · [ASSETS.md](./ASSETS.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md) · [MICROINTERACTIONS.md](./MICROINTERACTIONS.md)

---

## 1. Prime rule

> **No background music. No ambient loops. No soundtrack.**

Sound exists only to confirm actions and mark events. The app is used in
intimate, private settings where a soundtrack would be intrusive and
embarrassing. Every sound is short, discrete, and skippable.

Also forbidden: cartoon boings, arcade jingles, coin sounds, applause,
laugh tracks, voice-overs.

---

## 2. Sonic identity

| Quality | Direction |
|---|---|
| Material | Paper, felt, wood, soft metal. Never plastic or synth. |
| Register | Low-mid. Nothing shrill above 6kHz. |
| Length | 80-400ms typical; shuffle up to 2.2s. |
| Dynamics | Gentle attack, natural decay. No hard limiting. |
| Reverb | Small warm room, short tail. Never cathedral. |
| Loudness | Normalised to -16 LUFS; peaks below -3 dBFS. |

Think: a card set down on a felt table in a quiet room.

---

## 3. Sound catalogue

| Id | Trigger | Character | Length | Vol |
|---|---|---|---|---|
| `ui-tap` | Any button press | Soft felt tick | 70ms | .35 |
| `ui-toggle` | Switch, checkbox | Two-tone click | 90ms | .30 |
| `ui-back` | Back, dismiss | Descending soft tick | 110ms | .30 |
| `mode-select` | Mode chosen | Warm swell + soft chime | 700ms | .45 |
| `deck-set` | Deck intro settles | Cards set on felt | 380ms | .50 |
| `card-shuffle` | Shuffle phase 6 | Riffle, layered | 1400ms | .55 |
| `card-draw` | Card lifts | Slide off stack | 260ms | .45 |
| `card-flip` | Flip, peak at 45% | Air + paper turn | 340ms | .50 |
| `card-reveal` | Content lands | Soft low bloom | 420ms | .35 |
| `card-complete` | Complete | Warm two-note rise | 480ms | .45 |
| `card-pass` | Pass | Neutral soft slide | 300ms | .35 |
| `condition` | Condition reveal | **Unique** low chime + shimmer | 900ms | .55 |
| `condition-end` | Condition expires | Soft descending shimmer | 400ms | .30 |
| `timer-tick` | Each second in final 20% | Muted wood tick | 60ms | .22 |
| `timer-warning` | Enter final 20% | Single low tone | 300ms | .35 |
| `timer-end` | Timer reaches zero | Soft chime | 500ms | .40 |
| `session-complete` | Summary appears | Warm resolving chord | 1200ms | .50 |
| `reaction-send` | Reaction sent | Light pop | 150ms | .30 |
| `reaction-receive` | Reaction received | Light pop, higher | 150ms | .30 |
| `partner-join` | Partner connects | Two-note rise | 500ms | .40 |
| `partner-leave` | Partner disconnects | Two-note fall | 500ms | .35 |
| `error` | Blocked action | Soft muted thud | 200ms | .30 |

**`condition` must be sonically unique.** It is the only "event" sound and must
never be confused with a normal card sound.

`card-pass` must be **neutral** — no descending "failure" motif.

---

## 4. SoundManager

```ts
interface SoundManager {
  preload(ids: SoundId[]): Promise<void>;
  play(id: SoundId, opts?: { volume?: number; rate?: number }): void;
  stop(id: SoundId): void;
  stopAll(): void;
  setEnabled(on: boolean): void;
  setVolume(v: number): void;      // 0..1 master
  get unlocked(): boolean;
  dispose(): void;
}
```

### Implementation

Use the **Web Audio API** with decoded buffers, not `<audio>` elements. Audio
elements have unreliable latency and per-element overhead.

```ts
class WebAudioSoundManager implements SoundManager {
  private ctx?: AudioContext;
  private buffers = new Map<SoundId, AudioBuffer>();
  private master?: GainNode;
  private enabled = true;

  private ensureContext() {
    if (this.ctx) return this.ctx;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(this.ctx.destination);
    return this.ctx;
  }

  async preload(ids: SoundId[]) {
    const ctx = this.ensureContext();
    await Promise.all(ids.map(async id => {
      if (this.buffers.has(id)) return;
      const res = await fetch(assets.sound(SOUND_FILES[id]));
      const buf = await ctx.decodeAudioData(await res.arrayBuffer());
      this.buffers.set(id, buf);
    }));
  }

  play(id: SoundId, opts = {}) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const buf = this.buffers.get(id);
    if (!buf) return;                       // never throw on a missing sound
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts.rate ?? 1;
    const g = this.ctx.createGain();
    g.gain.value = (opts.volume ?? SOUND_VOLUMES[id]) ;
    src.connect(g).connect(this.master!);
    src.start();
    src.onended = () => { src.disconnect(); g.disconnect(); };
  }
}
```

Note the `onended` disconnect — without it, nodes accumulate and leak.

---

## 5. Mobile autoplay unlock

Browsers block audio until a user gesture. Handle it explicitly.

```ts
function installUnlock(sm: WebAudioSoundManager) {
  const unlock = async () => {
    await sm.resume();                    // ctx.resume()
    await sm.preload(CORE_SOUNDS);
    ['pointerdown','keydown','touchstart'].forEach(e =>
      document.removeEventListener(e, unlock));
  };
  ['pointerdown','keydown','touchstart'].forEach(e =>
    document.addEventListener(e, unlock, { once: true, passive: true }));
}
```

Rules:

- Never show a "tap to enable sound" modal.
- Sound simply begins working after the first interaction.
- If it never unlocks, the app stays fully functional in silence.

`CORE_SOUNDS` = `ui-tap`, `card-draw`, `card-flip`, `card-reveal`,
`card-complete`, `card-pass`. The rest load lazily.

---

## 6. Preloading strategy

| When | What |
|---|---|
| After first gesture | 6 core sounds (~110KB) |
| On entering Between Us | shuffle, condition, timer set |
| On entering long-distance | reaction, partner join/leave |
| Never | Everything at once |

---

## 7. User controls

Settings expose:

| Control | Default | Persistence |
|---|---|---|
| Sound effects on/off | On | localStorage |
| Master volume | 0.7 | localStorage |
| Haptics on/off | On | localStorage |

Disabling sound stops everything immediately and prevents future decode work.
The toggle is also reachable from the in-game pause sheet.

### Respecting the system

If the device is on silent, the Web Audio API will already be muted by the OS on
iOS. Do not try to circumvent that.

---

## 8. Timing sound to motion

Sound must land with the **visual event**, not the start of the animation.

| Animation | Sound offset |
|---|---|
| Shuffle | `card-shuffle` at 780ms (interleave phase) |
| Draw | `card-draw` at 180ms (as the card lifts) |
| Flip | `card-flip` at 380ms (~45% of the flip) |
| Reveal | `card-reveal` at 60ms after flip ends |
| Complete | `card-complete` at 100ms |
| Condition | `condition` at 200ms (as the card rises) |

Implement via a scheduled callback in the animation timeline, not a `setTimeout`
chain that can drift.

```ts
tl.call(() => sound.play('card-flip'), [], 0.38);
```

---

## 9. Overlap and throttling

| Rule | Reason |
|---|---|
| Same sound cannot retrigger within 60ms | Prevents machine-gun artefacts |
| Max 4 concurrent sources | Prevents mud and clipping |
| `timer-tick` never overlaps itself | Ducked if a heavier sound plays |
| Sounds are one-shot; no loops exist | By product rule |

---

## 10. Accessibility

- Sound is **never** the only signal for anything. Every audio cue has a visual
  counterpart. See [ACCESSIBILITY.md](./ACCESSIBILITY.md#7-no-audio-only-signals).
- No sound above 6kHz at significant amplitude (hearing-aid comfort).
- No sudden loud onsets; all sounds have a soft attack.
- Nothing flashes in sync with audio (photosensitivity).

---

## 11. Asset specification

| Property | Value |
|---|---|
| Primary format | WebM / Opus, 48kHz mono |
| Fallback | MP3 128kbps mono |
| Naming | `<group>-<action>.<ext>` |
| Location | `/assets/sounds/` |
| Per-file | <= 30KB |
| Total | <= 400KB |

```ts
const SOUND_FILES: Record<SoundId, string> = {
  'ui-tap': 'ui/tap',
  'card-flip': 'cards/flip',
  // ...
};

function soundUrl(base: string) {
  const ext = supportsOpus() ? 'webm' : 'mp3';
  return assets.sound(`${base}.${ext}`);
}
```

---

## Acceptance criteria

- [ ] No background music or looping ambience exists anywhere.
- [ ] Audio unlocks silently on first interaction; no modal.
- [ ] The app is fully usable with sound disabled or blocked.
- [ ] `condition` is sonically distinct from all card sounds.
- [ ] `card-pass` carries no negative connotation.
- [ ] Sounds land with visual events, verified frame by frame.
- [ ] No sound retriggers within 60ms of itself.
- [ ] Audio nodes are disconnected on end; no leak over a long session.
- [ ] Total sound payload under 400KB.
