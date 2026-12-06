"""Encode captured frames into animated GIFs and an MP4 walkthrough.

ffmpeg does the work: `palettegen`/`paletteuse` gives every GIF one global
palette (no per-frame flicker) and file sizes a third of what PIL produced.
"""
import glob
import os
import shutil
import subprocess

BASE = "/home/user/between-us-repo/docs/media"
FRAMES = f"{BASE}/_frames"
ANIM = f"{BASE}/anim"
TMP = "/home/user/.anim"
os.makedirs(ANIM, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

FPS = 12
CLIPS = [
    ("boot", "boot.gif", 720),
    ("grid", "library.gif", 760),
    ("ttt", "tic-tac-toe.gif", 800),
]


def run(args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)


def gif(name, out, width):
    src = f"{FRAMES}/{name}/f%04d.png"
    n = len(glob.glob(f"{FRAMES}/{name}/f*.png"))
    if not n:
        print("skip", name)
        return
    vf = (f"fps={FPS},scale={width}:-1:flags=lanczos,split[a][b];"
          f"[a]palettegen=max_colors=110:stats_mode=diff[p];"
          f"[b][p]paletteuse=dither=sierra2_4a:diff_mode=rectangle")
    path = f"{ANIM}/{out}"
    run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS),
         "-i", src, "-vf", vf, "-loop", "0", path])
    print(f"{out}: {n} frames, {os.path.getsize(path)/1024:.0f} KB")


def walkthrough():
    """One continuous video: boot → library → a round of tic-tac-toe."""
    seq = f"{TMP}/walk"
    shutil.rmtree(seq, ignore_errors=True)
    os.makedirs(seq)
    i = 0
    for name in ("boot", "grid", "ttt"):
        for f in sorted(glob.glob(f"{FRAMES}/{name}/f*.png")):
            shutil.copy2(f, f"{seq}/f{i:04d}.png")
            i += 1
    out = f"{BASE}/walkthrough.mp4"
    run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS),
         "-i", f"{seq}/f%04d.png",
         "-vf", "scale=1280:900:flags=lanczos,format=yuv420p",
         "-c:v", "libx264", "-preset", "medium", "-crf", "28",
         "-movflags", "+faststart", out])
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "default=nw=1:nk=1", out],
                         capture_output=True, text=True).stdout.strip()
    print(f"walkthrough.mp4: {i} frames, {float(dur):.1f}s, "
          f"{os.path.getsize(out)/1e6:.1f} MB")
    shutil.rmtree(seq, ignore_errors=True)


if __name__ == "__main__":
    for c in CLIPS:
        gif(*c)
    walkthrough()
