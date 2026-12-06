#!/usr/bin/env python3
"""
music.py — the whole soundtrack for the reels, synthesised from scratch.

No sample packs, no licensed loops, nothing to clear. Everything here is
oscillators, envelopes and filters: a warm lo-fi bed, plus the UI sounds that
land on specific frames (taps, card flips, a phone buzz, a soft wrong-answer blip).

Why synthesise instead of using a music library
-----------------------------------------------
A Reel with an unlicensed track gets muted or demoted, and a stock "corporate
uplift" bed is exactly the generic-advertisement sound the brief rules out. A
slow lo-fi bed at 82 BPM with a real chord movement costs nothing and is ours.

    python3 music.py            # writes build/bed-A.mp3, build/sfx/*.wav
"""
from __future__ import annotations

import math
import os
import wave

import numpy as np

SR = 44100          # sample rate
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "build")


# ─────────────────────────────────────────────────────── helpers ──
def t_axis(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR), dtype=np.float32) / SR


def adsr(n: int, a=0.01, d=0.1, s=0.7, r=0.2) -> np.ndarray:
    """Attack / decay / sustain / release envelope, in samples."""
    a_n, d_n, r_n = int(a * SR), int(d * SR), int(r * SR)
    s_n = max(0, n - a_n - d_n - r_n)
    env = np.concatenate([
        np.linspace(0, 1, a_n, dtype=np.float32),
        np.linspace(1, s, d_n, dtype=np.float32),
        np.full(s_n, s, dtype=np.float32),
        np.linspace(s, 0, r_n, dtype=np.float32),
    ])
    if len(env) < n:
        env = np.pad(env, (0, n - len(env)))
    return env[:n]


def note(freq: float, dur: float, kind: str = "sine", amp: float = 0.2,
         detune: float = 0.0) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n, dtype=np.float32) / SR
    if kind == "sine":
        w = np.sin(2 * math.pi * freq * t)
    elif kind == "tri":
        w = 2 / math.pi * np.arcsin(np.sin(2 * math.pi * freq * t))
    elif kind == "soft-square":
        # a square rounded off by its own harmonics — not a buzzy 8-bit thing
        w = sum(np.sin(2 * math.pi * freq * h * t) / h ** 2
                for h in (1, 3, 5, 7))
        w = w / 1.2
    else:
        raise ValueError(kind)
    if detune:
        w = 0.5 * w + 0.5 * np.sin(2 * math.pi * freq * (1 + detune) * t)
    return (w * amp).astype(np.float32)


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    """One-pole low-pass. Cheap, and it is all a lo-fi bed needs."""
    a = math.exp(-2 * math.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def reverb(x: np.ndarray, decay: float = 0.35, mix: float = 0.22) -> np.ndarray:
    """A short comb reverb — enough to stop the bed sounding like a test tone."""
    d1, d2, d3 = int(0.031 * SR), int(0.047 * SR), int(0.071 * SR)
    y = x.copy()
    for d, g in ((d1, decay), (d2, decay * 0.7), (d3, decay * 0.5)):
        for i in range(d, len(y)):
            y[i] += g * y[i - d]
    return (x * (1 - mix) + y * mix * 0.5).astype(np.float32)


def write_wav(path: str, data: np.ndarray, channels: int = 1) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    peak = np.max(np.abs(data)) or 1.0
    if peak > 0.99:
        data = data / peak * 0.99
    pcm = (data * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ────────────────────────────────────────────────── the music bed ──
# 82 BPM, four chords, nothing above 2 kHz. Chosen so a speaking voice at
# 300 Hz-4 kHz sits comfortably on top without ducking.
BPM = 82
BEAT = 60 / BPM
CHORDS = [
    # Fmaj7 - Am7 - Dm7 - Bbmaj7  (a sad-but-warm loop in F)
    (174.61, [220.00, 261.63, 329.63, 392.00]),   # F  A C E G
    (220.00, [261.63, 329.63, 392.00, 440.00]),   # A  C E G A
    (146.83, [174.61, 220.00, 261.63, 329.63]),   # D  F A C E
    (116.54, [174.61, 233.08, 293.66, 349.23]),   # Bb F Bb D F
]


def bed(bars: int = 8, bpm_dur: float | None = None) -> np.ndarray:
    """One pass of the loop: pad + soft bass + a slow bell on the offbeat."""
    total = bars * 4 * BEAT
    n = int(total * SR)
    mix = np.zeros(n, dtype=np.float32)
    for bar in range(bars):
        root, chord = CHORDS[bar % len(CHORDS)]
        start = bar * 4 * BEAT
        # pad: the chord, held for a bar, gently detuned
        for i, f in enumerate(chord):
            seg = note(f, 4 * BEAT * 0.98, "tri", amp=0.052, detune=0.0015)
            seg *= adsr(len(seg), a=0.35, d=0.4, s=0.75, r=0.5)
            s0 = int(start * SR)
            mix[s0:s0 + len(seg)] += seg[:max(0, n - s0)]
        # bass: root on 1 and 3
        for b in (0, 2):
            seg = note(root / 2, BEAT * 1.4, "sine", amp=0.16)
            seg *= adsr(len(seg), a=0.02, d=0.25, s=0.5, r=0.3)
            s0 = int((start + b * BEAT) * SR)
            mix[s0:s0 + len(seg)] += seg[:max(0, n - s0)]
        # bell: a high, quiet note on the "and" of 2 — the lo-fi signature
        f = chord[2] * 4
        seg = note(f, BEAT * 0.9, "sine", amp=0.035)
        seg *= adsr(len(seg), a=0.005, d=0.5, s=0.05, r=0.4)
        s0 = int((start + 1.5 * BEAT) * SR)
        mix[s0:s0 + len(seg)] += seg[:max(0, n - s0)]

    # vinyl-ish noise floor, very low, keeps it from sounding synthetic
    noise = np.random.default_rng(4).normal(0, 1, n).astype(np.float32)
    mix += lowpass(noise, 3000) * 0.006
    mix = lowpass(mix, 2400)
    return reverb(mix, decay=0.32, mix=0.20)


# ─────────────────────────────────────────────────────── SFX ──
def sfx_tap() -> np.ndarray:
    t = t_axis(0.075)
    return (np.sin(2 * math.pi * 1500 * t) * np.exp(-t * 90) * 0.5).astype(np.float32)


def sfx_flip() -> np.ndarray:
    """A card flip: filtered noise swept down, plus a low thump."""
    t = t_axis(0.34)
    n = len(t)
    noise = np.random.default_rng(9).normal(0, 1, n).astype(np.float32)
    sweep = np.linspace(6000, 900, n)
    out = np.zeros(n, dtype=np.float32)
    acc = 0.0
    for i in range(n):
        a = math.exp(-2 * math.pi * sweep[i] / SR)
        acc = (1 - a) * noise[i] + a * acc
        out[i] = acc
    out *= np.exp(-t * 9)
    thump = np.sin(2 * math.pi * 105 * t) * np.exp(-t * 28) * 0.5
    return ((out * 0.55 + thump) * 0.8).astype(np.float32)


def sfx_buzz() -> np.ndarray:
    """A phone buzzing on a table: two bursts, 90 Hz, hard-gated."""
    dur = 0.62
    t = t_axis(dur)
    carrier = (np.sin(2 * math.pi * 90 * t) + 0.5 * np.sin(2 * math.pi * 180 * t))
    gate = ((t % 0.31) < 0.19).astype(np.float32)
    env = np.ones_like(t)
    env *= np.clip((0.31 - (t % 0.31)) * 40, 0, 1)
    return (carrier * gate * env * 0.55).astype(np.float32)


def sfx_blip() -> np.ndarray:
    """Soft wrong answer. Two descending sine notes, no harshness."""
    a = note(660, 0.09, "sine", 0.30) * adsr(int(0.09 * SR), 0.004, 0.03, 0.5, 0.04)
    b = note(494, 0.16, "sine", 0.30) * adsr(int(0.16 * SR), 0.004, 0.04, 0.4, 0.09)
    return np.concatenate([a, b])


def sfx_whoosh(dur: float = 0.42) -> np.ndarray:
    t = t_axis(dur)
    n = len(t)
    noise = np.random.default_rng(2).normal(0, 1, n).astype(np.float32)
    # amplitude swells then cuts
    env = np.sin(np.linspace(0, math.pi, n)) ** 2
    return (lowpass(noise, 1400) * env * 0.5).astype(np.float32)


def sfx_hit() -> np.ndarray:
    """The clean end-card hit: a low sine thump with a short tail."""
    t = t_axis(0.5)
    body = np.sin(2 * math.pi * 68 * t) * np.exp(-t * 12)
    click = np.random.default_rng(1).normal(0, 1, len(t)).astype(np.float32)
    return ((body * 0.8 + lowpass(click, 2500) * np.exp(-t * 60) * 0.25)).astype(np.float32)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    b = bed(bars=8)                 # 8 bars ≈ 23.4 s; the video loops it
    write_wav(os.path.join(OUT, "bed.wav"), b)
    for name, fn in [("tap", sfx_tap), ("flip", sfx_flip), ("buzz", sfx_buzz),
                     ("blip", sfx_blip), ("whoosh", sfx_whoosh), ("hit", sfx_hit)]:
        write_wav(os.path.join(OUT, f"sfx-{name}.wav"), fn())
    print("bed", len(b) / SR, "s")
    print("wrote", sorted(os.listdir(OUT)))
