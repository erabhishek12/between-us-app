#!/usr/bin/env python3
"""
audio.py — one source of truth for a film's timing.

The voice-over is measured, not guessed: each line's real duration comes from
ffprobe, the lines are laid out with breathing gaps, and the *picture* is told
where to cut from the same numbers. So a scene can never drift out of sync with
the sentence it belongs to, and re-recording one line only moves the cuts that
depend on it.

    python3 audio.py A           # -> build/mix-A.wav + vo/cues-A.json
    python3 audio.py B D

Bed and SFX come from music.py (synthesised here, no licensed audio).
"""
from __future__ import annotations

import json
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
BUILD = os.path.join(HERE, "build")
VO = os.path.join(HERE, "vo")

# per-film layout: (line id, gap before this line in seconds)
LAYOUT = {
    "A": dict(clips=["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8"],
              gaps=[0.85, 0.42, 0.40, 0.42, 0.46, 0.44, 0.46, 0.50],
              tail=2.90, lead=0.42),
    "B": dict(clips=["B1", "B2", "B3", "B4", "B5", "B6"],
              gaps=[0.85, 0.42, 0.44, 0.42, 0.44, 0.46],
              tail=3.20, lead=0.42),
    # D is written as four spoken beats that carry six pictures: the two long
    # lines each hold a second scene, cut at a fraction of the line's length.
    "D": dict(clips=["D1", "D2", "D3", "D4"],
              gaps=[0.85, 0.40, 0.42, 0.44],
              tail=3.20, lead=0.42,
              scene_points=[(1, 0.0), (2, 0.0), (2, 0.46), (3, 0.0), (3, 0.60)]),
}

# which SFX lands where, in scene index -> (file, offset into the scene)
SFX = {
    "A": [(0, "blip", 0.30), (0, "tap", 1.55), (1, "whoosh", 0.05),
          (2, "flip", 0.10), (3, "hit", 0.02), (4, "whoosh", 0.06),
          (5, "blip", 0.55), (6, "hit", 0.02), (6, "whoosh", 0.02),
          (7, "blip", 0.70)],
    "B": [(0, "blip", 0.25), (2, "tap", 0.55), (2, "tap", 0.72),
          (2, "tap", 0.89), (2, "tap", 1.06), (2, "tap", 1.23),
          (2, "tap", 1.40), (2, "whoosh", 1.75), (3, "flip", 0.12),
          (3, "flip", 0.34), (4, "buzz", 0.60), (6, "hit", 0.05)],
    "D": [(0, "blip", 0.20), (1, "buzz", 0.30), (2, "flip", 0.10),
          (3, "tap", 0.85), (4, "whoosh", 0.05), (5, "whoosh", 0.05),
          (6, "hit", 0.05)],
}


def dur(path: str) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", path], capture_output=True, text=True).stdout
    return float(out.strip())


def _wav(path: str):
    import numpy as np
    import wave
    w = wave.open(path)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16)
    a = a.reshape(-1, w.getnchannels()).mean(1) / 32768.0
    return a, w.getframerate()


def _resample(x, sr_in: int, sr_out: int):
    import numpy as np
    n = int(round(len(x) * sr_out / sr_in))
    xi = np.arange(n) * (sr_in / sr_out)
    return np.interp(xi, np.arange(len(x)), x).astype(np.float32)


def duck(bed_path: str, voice_path: str, out_path: str, sr: int = 48000):
    """Side-chain the bed against the voice.

    The graph keeps a floor so the music never disappears, then divides the bed
    by it: bed * (floor + (1-floor) * (1 - gain)). Attack/release are implemented
    as one-pole smoothers on the voice envelope, which is what a real side-chain
    compressor does to the music bed under a narrator.
    """
    import numpy as np
    b, bsr = _wav(bed_path)
    v, vsr = _wav(voice_path)
    b = _resample(b, bsr, sr)
    v = _resample(v, vsr, sr)
    n = len(b)
    if len(v) < n:
        v = np.pad(v, (0, n - len(v)))
    v = v[:n]
    env = np.abs(v)
    atk = 1 - np.exp(-1 / (0.012 * sr))
    rel = 1 - np.exp(-1 / (0.42 * sr))
    sm = np.empty_like(env)
    acc = 0.0
    for i in range(n):
        c = atk if env[i] > acc else rel
        acc += (env[i] - acc) * c
        sm[i] = acc
    floor = 0.46
    gain = np.clip(sm / 0.09, 0.0, 1.0)
    mult = floor + (1 - floor) * (1 - gain) ** 1.4
    out = b * mult
    out = np.clip(out * 1.0, -0.98, 0.98)
    import wave
    w = wave.open(out_path, "w")
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(sr)
    w.writeframes((out * 32767).astype(np.int16).tobytes())
    w.close()


def lay_out(film: str) -> dict:
    spec = LAYOUT[film]
    t = 0.0
    lines = []
    for cid, gap in zip(spec["clips"], spec["gaps"]):
        p = os.path.join(VO, cid + ".mp3")
        if not os.path.exists(p):
            raise SystemExit(f"missing VO: {p} — record {cid} first")
        d = dur(p)
        start = t + gap
        lines.append(dict(id=cid, path=p, start=round(start, 3),
                          dur=round(d, 3), end=round(start + d, 3)))
        t = start + d
    pts = spec.get("scene_points") or [(i, 0.0) for i in range(1, len(lines))]
    starts = [lines[0]["start"]] + [lines[i]["start"] + frac * lines[i]["dur"]
                                    for i, frac in pts]
    cues = [round(max(0.0, s - spec["lead"]), 3) for s in starts]
    total = round(t + spec["tail"], 3)
    return dict(film=film, lines=lines, cues=[round(c, 3) for c in cues],
                total=total)


def build(film: str) -> dict:
    plan = lay_out(film)
    os.makedirs(BUILD, exist_ok=True)
    out = os.path.join(BUILD, f"mix-{film}.wav")
    bed = os.path.join(BUILD, "bed.wav")

    # ── inputs: VO clips, the bed (looped to length), and the SFX hits ─────
    inputs, filters, mix_ins = [], [], []
    # [0] is the bed, everything else is laid onto it; keeps every label valid
    inputs += ["-i", bed]
    idx = 1
    for ln in plan["lines"]:
        inputs += ["-i", ln["path"]]
        ms = int(round(ln["start"] * 1000))
        filters.append(
            f"[{idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
            f"adelay={ms}|{ms},apad[vo{idx}]")
        mix_ins.append(f"[vo{idx}]")
        idx += 1
    n_vo = idx

    bed_dur = dur(bed)
    loops = max(1, int(plan["total"] / bed_dur) + 1)
    filt = (f"[0:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
            f"aloop=loop={loops}:size={int(bed_dur * 48000)},"
            f"atrim=0:{plan['total']},volume=0.82,"
            f"afade=t=in:st=0:d=0.9,afade=t=out:st={plan['total'] - 2.2}:d=2.2[bed]")
    filters.append(filt)

    sfx_ins = []
    if os.path.exists(os.path.join(BUILD, "sfx-hit.wav")):
        for scene_i, name, off in SFX.get(film, []):
            p = os.path.join(BUILD, f"sfx-{name}.wav")
            if not os.path.exists(p) or scene_i >= len(plan["cues"]):
                continue
            at = plan["cues"][scene_i] + off
            inputs += ["-i", p]
            ms = int(round(at * 1000))
            filters.append(
                f"[{idx}:a]aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,"
                f"volume=0.42,adelay={ms}|{ms},apad[sfx{idx}]")
            sfx_ins.append(f"[sfx{idx}]")
            idx += 1

    # the voice bus, then the bed is ducked by it (sidechain), then everything sums
    filters.append("".join(mix_ins) +
                   f"amix=inputs={len(mix_ins)}:normalize=0,"
                   f"aformat=sample_fmts=fltp:channel_layouts=stereo[voice]")
    filters.append("[voice]asplit=2[voiceA][voiceB]")
    mixed = "[voiceA]" + "".join(sfx_ins)
    filters.append(mixed + f"amix=inputs={1 + len(sfx_ins)}:normalize=0:"
                   f"dropout_transition=0[front]")
    filters.append("[front]alimiter=limit=0.90:level=false[fronlim]")

    voice_only = os.path.join(BUILD, f"voice-{film}.wav")
    bed_only = os.path.join(BUILD, f"bed-{film}.wav")
    cmd = ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"] + inputs
    cmd += ["-filter_complex", ";".join(filters),
            "-map", "[fronlim]", "-t", str(plan["total"]), "-ac", "1",
            "-ar", "48000", voice_only,
            "-map", "[voiceB]", "-t", str(plan["total"]), "-ac", "1",
            "-ar", "48000", voice_only + ".v.wav",
            "-map", "[bed]", "-t", str(plan["total"]), "-ac", "1",
            "-ar", "48000", bed_only]
    subprocess.run(cmd, check=True)
    duck(bed_only, voice_only + ".v.wav", os.path.join(BUILD, f"bed-{film}-duck.wav"))
    os.remove(voice_only + ".v.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
         "-i", bed_only.replace(".wav", "-duck.wav"), "-i", voice_only,
         "-filter_complex", "[0][1]amix=inputs=2:normalize=0,alimiter=limit=0.94[m]",
         "-map", "[m]", "-t", str(plan["total"]), "-ac", "1", "-ar", "48000", out],
        check=True)

    # two-pass loudness to about -14 LUFS (Instagram's own target)
    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", out, "-af",
         "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    j = probe[probe.rindex("{"):probe.rindex("}") + 1]
    m = json.loads(j)
    out2 = os.path.join(BUILD, f"mix-{film}-n.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", out,
         "-af", (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={m['input_i']}:"
                 f"measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:"
                 f"measured_thresh={m['input_thresh']}:offset={m['target_offset']}:"
                 f"linear=true"), "-ar", "48000", out2], check=True)
    os.replace(out2, out)

    with open(os.path.join(VO, f"cues-{film}.json"), "w") as fh:
        json.dump(plan, fh, indent=1)
    print(f"{film}: {plan['total']:.2f}s  cues={plan['cues']}  -> {out}")
    return plan


if __name__ == "__main__":
    for film in (sys.argv[1:] or ["A"]):
        build(film)
