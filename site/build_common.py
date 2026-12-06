#!/usr/bin/env python3
"""Build the Between Us promo site: 7 separate pages from one shared shell.

Why a generator: nav, footer, head and the game catalogue must be identical on
every page. Hand-editing seven files guarantees they drift. The output is plain
static HTML/CSS/JS with no build step — open index.html and it works.

Facts here are read from the app itself (src/games/registry.ts) and from the
built artifacts, so the site cannot claim something the app doesn't do.
"""
import json
import os

OUT = os.path.dirname(os.path.abspath(__file__))

REPO = "https://github.com/erabhishek12/between-us-app"
REL = f"{REPO}/releases/download/v1.0.0"
WEB = "https://beetween-us.netlify.app"

SETUP = {"name": "Between-Us-Setup-1.0.0.exe", "size": "143.4 MB", "bytes": "143,366,117",
         "sha": "964c936268939b3cc13fb5cf45854422fea74d842da265ae34e0b16d374352b0"}
PORT = {"name": "Between-Us-Portable-1.0.0.exe", "size": "143.2 MB", "bytes": "143,231,741",
        "sha": "c5a789ef1556ef166a5ae30e909c6de5b258ed89972869aa45d1fa949d453c18"}
APK = {"name": "BetweenUs-1.0-release-signed.apk", "size": "68.0 MB", "bytes": "67,993,119",
       "sha": "961c868db1158b80ecf850094eb910fa0b6b94eccf4832bfb6dd78c1b5999960"}

# id, English name, Hindi name, tagline, icon file, minutes, modes, bands
GAMES = [
    ("tic-tac-toe", "Tic-Tac-Toe", "टिक-टैक-टो", "Best of five, quick and sharp", "ic-xo", "1–3", "both", ""),
    ("connect-four", "Connect Four", "कनेक्ट फ़ोर", "Four in a row, drop by drop", "ic-connect4", "3–6", "both", ""),
    ("what-was-there", "What Was There?", "क्या-क्या था?", "Look, remember, then name them", "ic-tray", "3–6", "both", ""),
    ("catch-the-feels", "Catch the Feels", "कैच द फ़ील्स", "Tap what falls, dodge the bombs", "ic-catch", "2–5", "both", ""),
    ("dots-boxes", "Dots and Boxes", "डॉट्स एंड बॉक्सेस", "Close a box, claim it, go again", "ic-dots", "5–10", "both", ""),
    ("between-us", "Between Us", "बिटवीन अस", "The card deck, three levels deep", "ic-cards", "10–30", "both", "soft sensual wild"),
    ("heart-match", "Heart Match", "हार्ट मैच", "Memory pairs, no failure states", "ic-hearts", "3–6", "both", ""),
    ("know-me", "How Well Do You Know Me?", "मुझे कितना जानते हो?", "Answer, guess, then swap", "ic-quiz", "5–10", "both", ""),
    ("would-you-rather", "Would You Rather", "क्या चुनोगे", "Two options, one reveal", "ic-fork", "3–8", "both", "soft sensual wild"),
    ("truth-or-challenge", "Truth or Challenge", "सच या चुनौती", "The light-hearted one", "ic-truth", "5–15", "both", ""),
    ("love-dice", "Love Dice", "प्यार के पासे", "Action and place, rolled", "ic-dice", "2–5", "both", "soft sensual wild"),
    ("brain-battle", "Brain Battle", "दिमाग़ी जंग", "Fast maths, never repeats", "ic-brain", "2–5", "both", ""),
    ("couple-puzzle", "Couple Puzzle", "कपल पज़ल", "Rebuild a photo between you", "ic-puzzle", "4–10", "both", ""),
    ("draw-together", "Draw Together", "साथ बनाओ", "One canvas, two hands", "ic-draw", "3–10", "ld", ""),
    ("confession-cherry", "Confession Cherry", "कबूलनामा", "Never have I ever, gently", "ic-never", "5–15", "both", "soft sensual wild"),
    ("dare-me", "Dare Me", "डेयर मी", "Dares that scale to your mood", "ic-dare", "5–15", "both", "soft sensual wild"),
    ("spin-the-heart", "Spin the Heart", "स्पिन द हार्ट", "The wheel decides", "ic-roulette", "5–15", "both", "soft sensual wild"),
    ("scene-setter", "Scene Setter", "सीन सेटर", "Set a mood in five prompts", "ic-truthdare", "10–20", "both", "soft sensual wild"),
    ("truth-or-tease", "Truth or Tease", "सच या छेड़", "The playful end of the scale", "ic-kiss", "5–15", "both", "soft sensual wild"),
    ("passion-dice", "Passion Dice", "पैशन डाइस", "Two dice, one evening", "ic-dice", "2–5", "both", "soft sensual wild"),
    ("blush-quiz", "Blush Quiz", "शरमाने का क्विज़", "Ten questions you'll both fail", "ic-hot", "5–10", "both", "soft sensual wild"),
]

NAV = [
    ("index.html", "Home"),
    ("games.html", "Games"),
    ("install.html", "Install"),
    ("warnings.html", "Warnings"),
    ("versions.html", "Download"),
    ("faq.html", "FAQ"),
    ("privacy.html", "Privacy"),
]

ICON = {
    "home": '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    "download": '<path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
    "play": '<path d="M8 5v14l11-7z"/>',
    "arrow": '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    "check": '<path d="m4 12 5 5L20 6"/>',
    "shield": '<path d="M12 3 5 6v6c0 5 7 9 7 9s7-4 7-9V6z"/><path d="m9 12 2 2 4-4"/>',
    "globe": '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.5 3 14 0 18"/>',
    "chev": '<path d="m6 9 6 6 6-6"/>',
    "dice": '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.3"/><circle cx="15.5" cy="15.5" r="1.3"/><circle cx="12" cy="12" r="1.3"/>',
    "moon": '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>',
    "lock": '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    "gift": '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13"/><path d="M12 8S9 3 6.5 5 9 8 12 8s5.5 0 5.5-3S12 8 12 8z"/>',
    "eyeoff": '<path d="M3 3l18 18"/><path d="M10.6 6.2A9 9 0 0 1 12 6c6 0 9 6 9 6a17 17 0 0 1-3 3.6"/><path d="M6.3 7.3A17 17 0 0 0 3 12s3 6 9 6a9 9 0 0 0 3.4-.7"/>',
    "offline": '<path d="M3 3l18 18"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.5a10 10 0 0 1 4-2.4"/><path d="M15 10.1a10 10 0 0 1 4 2.4"/><circle cx="12" cy="20" r="1"/>',
    "receipt": '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    "levels": '<path d="M4 20V10M10 20V4M16 20v-7M22 20V7"/>',
    "sofa": '<path d="M4 13V9a2 2 0 0 1 4 0v4"/><path d="M16 13V9a2 2 0 0 1 4 0v4"/><rect x="2" y="13" width="20" height="7" rx="2"/>',
    "adult": '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 8h8"/>',
    "keyboard": '<rect x="2" y="6" width="20" height="12" rx="3"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/>',
    "link": '<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
    "cloudoff": '<path d="M3 3l18 18"/><path d="M17 17H7a4 4 0 0 1-.6-8 6 6 0 0 1 2-4"/><path d="M17.5 9.5A4 4 0 0 1 17 17"/>',
    "refresh": '<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>',
    "block": '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
    "warn": '<path d="M12 3 2 20h20z"/><path d="M12 9v5M12 17h.01"/>',
    "search": '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    "paperclip": '<path d="M20 11.5 12 19.5a5 5 0 0 1-7-7l8-8a3.5 3.5 0 0 1 5 5l-8 8a2 2 0 0 1-3-3l7-7"/>',
    "save": '<path d="M5 3h11l3 3v15H5z"/><path d="M8 3v6h7V3M8 14h8"/>',
    "windows": '<path d="M3 6.5 10.5 5.5v6H3zM12.5 5 21 3.8v7.7h-8.5zM3 13.5h7.5v6L3 18.5zM12.5 13.5H21v7.2l-8.5-1.2z"/>',
    "briefcase": '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/>',
    "android": '<path d="M6 10v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8z"/><path d="M8 10a4 4 0 0 1 8 0"/><path d="M9 6 8 4M15 6l1-2"/><path d="M4 11v5M20 11v5"/>',
    "package": '<path d="m12 3 9 5v8l-9 5-9-5V8z"/><path d="m3 8 9 5 9-5M12 13v10"/>',
    "puzzle": '<path d="M9 4a2 2 0 1 1 4 0v1h3a1 1 0 0 1 1 1v3h1a2 2 0 1 1 0 4h-1v3a1 1 0 0 1-1 1h-3v-1a2 2 0 1 0-4 0v1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4z"/>',
    "mail": '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>',
    "rocket": '<path d="M5 15c-1 3 0 4 0 4s2 0 4-1"/><path d="M14 4c4 1 6 4 6 8-4 4-9 6-9 6l-3-3s2-7 6-11z"/><circle cx="15" cy="9" r="1.6"/>',
    "heart": '<path d="M12 20s-7-4.5-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.5 12 20 12 20z"/>',
    "users": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 8.2a3 3 0 0 1 0 5.6M18.5 20a6 6 0 0 0-2-4.5"/>',
    "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    "screen": '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    "pin": '<path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>',
    "copy": '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
    "star": '<path d="m12 3 2.8 6 6.2.8-4.5 4.3 1.1 6.4L12 17.4 6.4 20.5l1.1-6.4L3 9.8 9.2 9z"/>',
    "x": '<path d="M6 6l12 12M18 6 6 18"/>',
    "file": '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5"/>',
    "chat": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"/>',
}


def icon(name, size=18):
    return (f'<svg viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" '
            f'stroke="currentColor" stroke-width="2" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true">{ICON[name]}</svg>')


def head(page_title, desc, page):
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{page_title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#FF2D78">
<meta property="og:title" content="{page_title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="assets/showcase-hero.png">
<meta property="og:type" content="website">
<link rel="icon" href="assets/mark.png">
<link rel="preload" href="assets/fonts/baloo2.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/site.css">
</head>
<body data-page="{page}">
<div class="ground" aria-hidden="true"></div>
'''


def nav(page):
    links = "".join(
        f'<a href="{href}"{" aria-current=page" if href == page else ""}>{label}</a>'
        for href, label in NAV)
    return f'''<header class="nav">
  <a class="brand" href="index.html"><img src="assets/mark.png" alt="" width="30" height="30"> Between&nbsp;Us</a>
  <nav class="nav-links" id="navLinks" aria-label="Main">{links}</nav>
  <div class="nav-actions">
    <a class="btn btn-sm" href="versions.html#download">{icon('download', 15)} Get the app</a>
    <button class="menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="navLinks" aria-label="Menu">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
    </button>
  </div>
</header>
'''


def footer():
    nav_links = "".join(f'<a href="{h}">{l}</a>' for h, l in NAV)
    return f'''<footer class="footer">
  <div class="wrap">
    <div class="footer-grid">
      <div>
        <a class="brand" href="index.html"><img src="assets/mark.png" alt="" width="30" height="30"> Between&nbsp;Us</a>
        <p style="margin-top:12px;max-width:34ch">A private little world for two — twenty games, notes, chat and memories. Free, no ads, no tracking.</p>
        <p class="muted" style="font-size:13px">Made by Abhishek Kumar · Patna, Bihar</p>
      </div>
      <div>
        <h5>Pages</h5>
        {nav_links}
      </div>
      <div>
        <h5>Elsewhere</h5>
        <a href="{REPO}">Source on GitHub</a>
        <a href="{REPO}/releases/tag/v1.0.0">All releases</a>
        <a href="{WEB}">Web version</a>
        <a href="mailto:naturelensbyabhi@gmail.com">Email the maker</a>
      </div>
    </div>
    <p style="margin-top:26px;font-size:12.5px">© <span id="year">2026</span> Abhishek Kumar. The artwork, card text and sounds are original to this project.</p>
  </div>
</footer>
<script src="js/site.js" defer></script>
</body>
</html>
'''


def page(path, title, desc, page_id, body):
    html = head(title, desc, page_id) + nav(path) + "<main>\n" + body + "\n</main>\n" + footer()
    with open(os.path.join(OUT, path), "w", encoding="utf-8") as fh:
        fh.write(html)
    print(f"{path}: {len(html)/1024:.1f} KB")


def game_card(g, show_hi=True):
    gid, en, hi, tag, ico, mins, modes, bands = g
    tags = [f'<span class="tag">{mins} min</span>']
    tags.append('<span class="tag tag-ld">Long distance</span>' if modes == "ld"
                else '<span class="tag">Together</span>')
    if bands:
        tags.append('<span class="tag tag-band">3 intensity levels</span>')
    return f'''<a class="game" href="{WEB}" target="_blank" rel="noopener"
   data-modes="{modes}" data-bands="{bands or 'none'}">
  <div class="game-art"><img src="assets/icons/{ico}.png" alt="" loading="lazy"></div>
  <div class="game-body">
    <h4>{en}{f' <span class="muted" style="font-weight:500">· {hi}</span>' if show_hi else ''}</h4>
    <p>{tag}</p>
    <div class="tags">{''.join(tags)}</div>
  </div>
</a>'''


def note(kind, ico, title, text):
    """`ico` is an ICON key (SVG), not an emoji — the render environment has no
    emoji font, so emoji silently vanish. Everything is vector."""
    return f'''<div class="note note-{kind}">
  <div class="note-ico">{icon(ico, 20)}</div>
  <div><h4>{title}</h4><p>{text}</p></div>
</div>'''
