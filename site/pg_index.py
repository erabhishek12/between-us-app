#!/usr/bin/env python3
"""Page 1 — index.html: the hero."""
from build_common import (APK, GAMES, PORT, REL, SETUP, WEB, footer, game_card,
                          head, icon, nav, note, page)

BODY = f'''
<section class="hero">
  <div class="wrap hero-grid">
    <div>
      <span class="kicker">For two people, not for everyone</span>
      <h1>Twenty-one games.<br><span class="grad">One small world.</span></h1>
      <p class="lead" style="margin-top:16px;max-width:46ch">
        A private place for the two of you: games you can play side by side or
        across a city, notes that stay between you, and memories worth keeping.
        Works offline. Costs nothing.
      </p>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:26px">
        <a class="btn btn-lg" href="versions.html#download">{icon('download')} Download</a>
        <a class="btn btn-ghost btn-lg" href="games.html">{icon('play')} See the games</a>
      </div>
      <p class="muted" style="font-size:14px;margin-top:14px">
        Windows installer · Android APK · runs in the browser too
      </p>
    </div>
    <div class="hero-art">
      <picture>
        <source media="(max-width: 640px)" srcset="assets/shots/m-01-welcome.png">
        <img src="assets/shots/02-library.png" width="1280" height="900"
             alt="The Between Us games library on desktop, and the first-run question on a phone">
      </picture>
    </div>
  </div>
</section>

<section class="section-tight">
  <div class="wrap">
    <div class="stats">
      <div class="stat"><b>21</b><span>games, all authored</span></div>
      <div class="stat"><b>2</b><span>languages, Hindi + English</span></div>
      <div class="stat"><b>0</b><span>ads, trackers, in-app purchases</span></div>
      <div class="stat"><b>100%</b><span>playable offline</span></div>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <span class="kicker">The point</span>
    <h2>Built for the distance,<br>and for the sofa.</h2>
    <div class="grid grid-3" style="margin-top:26px">
      <div class="card card-hover">
        <div class="deco">{icon("dice", 26)}</div>
        <h3 style="margin:10px 0 8px">Play in the same room</h3>
        <p class="muted" style="margin:0">Pass the phone. Every game works on one device —
        no partner, no second phone, no network. Tic-Tac-Toe, Dots and Boxes, Heart Match,
        Brain Battle, and seventeen more.</p>
      </div>
      <div class="card card-hover">
        <div class="deco">{icon("moon", 26)}</div>
        <h3 style="margin:10px 0 8px">Play across one</h3>
        <p class="muted" style="margin:0">Share a room code and play live: Draw Together,
        the Couple Puzzle built from your own photo, and cards that wait for both of you.</p>
      </div>
      <div class="card card-hover">
        <div class="deco">{icon("lock", 26)}</div>
        <h3 style="margin:10px 0 8px">Keep the small things</h3>
        <p class="muted" style="margin:0">Notes, sealed notes that open on a date, chat with
        “miss you” nudges, and a memories wall. Yours, not a feed.</p>
      </div>
    </div>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">A look inside</span>
    <h2>Every screen, captured from the app</h2>
    <p class="lead" style="max-width:52ch;margin-top:10px">No mockups. These are the real screens,
    taken by driving the installed build.</p>
    <div class="grid grid-2" style="margin-top:24px">
      <figure class="shot" style="margin:0">
        <img src="assets/anim/library.gif" alt="The games library being browsed with a mouse" loading="lazy">
        <figcaption>Browse all twenty — hover lifts each card.</figcaption>
      </figure>
      <figure class="shot" style="margin:0">
        <img src="assets/anim/tic-tac-toe.gif" alt="A round of Tic-Tac-Toe being played" loading="lazy">
        <figcaption>A real round of Tic-Tac-Toe, five moves in.</figcaption>
      </figure>
    </div>
    <div style="margin-top:20px;display:flex;gap:12px;flex-wrap:wrap">
      <a class="btn btn-ghost" href="games.html">All 20 games {icon('arrow', 16)}</a>
      <a class="btn btn-ghost" href="install.html">How to install {icon('arrow', 16)}</a>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="card" style="background:linear-gradient(150deg,#fff,#FFF3F8)">
      <span class="kicker">Up and running in a minute</span>
      <h2 style="margin-bottom:18px">Three steps, no account needed</h2>
      <div class="steps">
        <div class="step">
          <h4>Download</h4>
          <p>Pick the Windows installer, the portable single file, or the Android APK.</p>
        </div>
        <div class="step">
          <h4>Allow it once</h4>
          <p>Windows shows a SmartScreen notice and Android shows a Play Protect notice,
          because the app is not sold through a store. Both have a “run anyway” path —
          <a href="warnings.html">see exactly what they look like</a>.</p>
        </div>
        <div class="step">
          <h4>Play</h4>
          <p>On <b>Windows</b> the app opens straight into the games. On <b>Android</b> and the
          <b>web</b> you answer one question and make an account first — that is how your
          partner finds you. <a href="install.html#first-run">What first run looks like →</a></p>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">The promises</span>
    <div class="grid grid-2" style="margin-top:8px">
      {note("ok", "gift", "Free, and it stays free", "No ads, no upsell, no premium tier waiting to be unlocked. Everything in the app is in the app.")}
      {note("info", "eyeoff", "No analytics, no trackers", "There is no telemetry SDK. The only servers involved are the ones that sync your own notes and chat, with your own account.")}
      {note("info", "offline", "Offline by default", "The apps ship the whole game library, artwork and sounds. Aeroplane mode changes nothing except the live two-player features.")}
      {note("ok", "receipt", "Checksums published", "Every binary has a SHA-256 on the download page and in SHA256SUMS.txt, so you can verify what you got.")}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <span class="kicker">Preview</span>
    <h2>Watch it move</h2>
    <p class="lead" style="max-width:52ch">Cold start into the home screen, then a round
    being played. Nine seconds, no audio.</p>
    <video controls playsinline preload="metadata" poster="assets/showcase-hero.png"
           style="width:100%;max-width:900px;margin-top:20px;border-radius:26px;box-shadow:var(--shadow-lg);background:#000">
      <source src="assets/walkthrough.mp4" type="video/mp4">
      Your browser cannot play the video — <a href="assets/walkthrough.mp4">download it</a>.
    </video>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <div class="card" style="text-align:center;background:linear-gradient(150deg,#FF2D78,#E2246A);border:0;color:#fff">
      <h2 style="color:#fff">Give it to the person you miss</h2>
      <p style="color:#FFE3EE;max-width:46ch;margin:10px auto 22px">
        One account each, no subscription, no ads. Install it on both phones and link them,
        or just pass one phone back and forth on the sofa.</p>
      <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-lg" style="background:#fff;color:#E2246A" href="versions.html#download">{icon('download')} Download {SETUP['size']}</a>
        <a class="btn btn-ghost btn-lg" style="background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.6)" href="faq.html">Read the FAQ</a>
      </div>
    </div>
  </div>
</section>
'''

page("index.html",
     "Between Us — twenty games made for two",
     "Twenty-one games, notes, chat and memories for two people, in Hindi and English. "
     "Windows installer, Android APK and web. Free, offline, no ads, no tracking.",
     "home", BODY)
