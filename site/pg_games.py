#!/usr/bin/env python3
"""Page 2 — games.html: the full catalogue, filterable."""
from build_common import GAMES, WEB, game_card, icon, note, page

cards = "\n".join(game_card(g) for g in GAMES)

BODY = f'''
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> › <span>Games</span></nav>
    <span class="kicker">The catalogue</span>
    <h1>All twenty-one games</h1>
    <p class="lead" style="max-width:56ch;margin-top:12px">
      Every one of these is written, illustrated and running in the app — not planned.
      Twenty play on a single device; <b>Draw Together</b> needs both phones and appears
      once you are playing long distance.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="wrap">
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between">
      <div id="filters" style="display:flex;gap:8px;flex-wrap:wrap" role="group" aria-label="Filter games">
        <button class="btn btn-sm" data-filter="all" aria-pressed="true">All</button>
        <button class="btn btn-ghost btn-sm" data-filter="together" aria-pressed="false">Play together</button>
        <button class="btn btn-ghost btn-sm" data-filter="ld" aria-pressed="false">Long distance</button>
        <button class="btn btn-ghost btn-sm" data-filter="levels" aria-pressed="false">Three intensity levels</button>
      </div>
      <p class="muted" style="margin:0;font-size:14px" id="gameCount" aria-live="polite">21 games</p>
    </div>

    <div class="grid grid-4" style="margin-top:20px">
      {cards}
    </div>

    <div class="grid grid-2" style="margin-top:34px">
      {note("info", "levels", "What “three intensity levels” means", "Soft Romance, Sensual Passion and Wild Intimacy are three separately written card decks. You pick a level before the game starts, and you can stay in the softest one forever — nothing escalates on its own.")}
      {note("ok", "sofa", "Pass-and-play is the default", "Nineteen games need one device and one player at a time — no partner, no second phone. Hand it over between turns; the app keeps both scores.")}
      {note("info", "moon", "Long distance needs one code", "Join with a six-character room code. The couple puzzle builds from a photo you both send, and Draw Together is one canvas with two hands.")}
      {note("warn", "adult", "Some decks are for adults", "The sensual and wild levels are written for adults in a relationship. There is no nudity, but the questions are direct. Stay on Soft if that is not what you want.")}
    </div>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <div class="card" style="text-align:center">
      <h3>Rather try before installing?</h3>
      <p class="muted" style="max-width:44ch;margin:8px auto 18px">The web version runs the same
      code in a browser tab — no download, no sign-up.</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a class="btn" href="{WEB}" target="_blank" rel="noopener">Open the web app {icon('arrow', 16)}</a>
        <a class="btn btn-ghost" href="install.html">Install it instead</a>
      </div>
    </div>
  </div>
</section>
'''

page("games.html",
     "All 20 games — Between Us",
     "Tic-Tac-Toe, Connect Four, Dots and Boxes, the Between Us card deck at three "
     "intensity levels, Couple Puzzle, Draw Together and more. Nineteen play on one "
     "device; the app installs as a Windows app or an Android APK.",
     "games", BODY)
