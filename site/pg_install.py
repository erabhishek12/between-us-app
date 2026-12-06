#!/usr/bin/env python3
"""Page 3 — install.html: setup and installation, platform by platform."""
from build_common import (APK, PORT, REL, SETUP, WEB, icon, note, page)

BODY = f'''
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> › <span>Install</span></nav>
    <span class="kicker">Setup guide</span>
    <h1>Install it in a minute</h1>
    <p class="lead" style="max-width:58ch;margin-top:12px">
      Pick your platform. Each section is the whole path: download, allow, install,
      first run. If a warning appears, <a href="warnings.html">the warnings page
      shows every screen you'll see</a> and what to press.
    </p>
  </div>
</section>

<!-- ─────────────────────────────────── WINDOWS ─────────────────────────── -->
<section class="section-tight" id="windows">
  <div class="wrap">
    <span class="kicker">Windows 10 / 11 · 64-bit</span>
    <h2>Windows</h2>
    <p class="lead" style="max-width:56ch">Two builds. Both are the complete app; the
    difference is whether it installs.</p>

    <div class="table-wrap" style="margin-top:22px">
      <table class="table">
        <thead><tr><th>File</th><th>Size</th><th>What it does</th></tr></thead>
        <tbody>
          <tr>
            <td><b>{SETUP['name']}</b><br><span class="muted" style="font-size:13px">the installer</span></td>
            <td>{SETUP['size']}</td>
            <td>Asks where to install, adds a Desktop shortcut and a Start-menu entry,
                registers <span class="mono">betweenus://</span> for partner linking, and
                adds itself to <i>Add or remove programs</i> with an uninstaller.
                Installs <b>per user</b>, so no administrator password.</td>
          </tr>
          <tr>
            <td><b>{PORT['name']}</b><br><span class="muted" style="font-size:13px">the portable</span></td>
            <td>{PORT['size']}</td>
            <td>Double-click and it runs. Unpacks itself to a temporary folder and leaves
                your files alone. Good for a borrowed or shared PC.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="steps" style="margin-top:30px">
      <div class="step">
        <h4>Download the file</h4>
        <p>From the <a href="versions.html#download">download page</a>. Chrome or Edge may
        say <i>“this file can’t be scanned for viruses”</i> — that appears for any
        <span class="mono">.exe</span> not signed by a known publisher. Choose <b>Keep</b>.</p>
      </div>
      <div class="step">
        <h4>Run it, allow it once</h4>
        <p>SmartScreen shows <i>“Windows protected your PC”</i>. Press <b>More info</b> →
        <b>Run anyway</b>. This is the one-time notice for an unsigned app.
        <a href="warnings.html#windows">Screenshots of each step →</a></p>
      </div>
      <div class="step">
        <h4>Install and open</h4>
        <p>Pick a folder (the default is fine) and finish. Tick <i>Open Between Us</i>
        at the end — or double-click the new Desktop shortcut.</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-top:26px">
      {note("ok", "keyboard", "Desktop shortcuts that work", "<b>Alt+←</b> or <b>Backspace</b> walks the app's own history · <b>F11</b> full screen · <b>Ctrl +/−/0</b> zoom · a real menu bar with File, Edit, View and Help.")}
      {note("info", "link", "Linking a partner later", "Open <b>Help ▸ Sign in (link your partner)</b>. Sign-in happens in your normal browser and hands the result back to the app through the <span class='mono'>betweenus://</span> link — Google blocks sign-in inside embedded windows, so this is deliberate.")}
    </div>

    <div class="note note-warn" style="margin-top:16px">
      <div class="note-ico">{icon("shield", 18)}</div>
      <div>
        <h4>Why there is no “verified publisher” name</h4>
        <p>Code signing certificates cost a few hundred dollars a year and need an
        identity check. This build is unsigned, so Windows cannot name the publisher and
        shows the generic warning instead. That is a statement about paperwork, not about
        the file — the checksum on the <a href="versions.html#verify">download page</a>
        proves you have the exact build that was published.</p>
      </div>
    </div>
  </div>
</section>

<!-- ─────────────────────────────────── ANDROID ─────────────────────────── -->
<section class="section" id="android">
  <div class="wrap">
    <span class="kicker">Android 7.0 and newer</span>
    <h2>Android</h2>
    <p class="lead" style="max-width:56ch">One APK, signed with the project's release key.
    It is not on the Play Store, so Android asks permission once.</p>

    <div class="table-wrap" style="margin-top:22px">
      <table class="table">
        <thead><tr><th>File</th><th>Size</th><th>Notes</th></tr></thead>
        <tbody>
          <tr>
            <td><b>{APK['name']}</b></td><td>{APK['size']}</td>
            <td>Release build, signed. Works from Android 7.0 upwards, 64-bit and 32-bit.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="steps" style="margin-top:30px">
      <div class="step">
        <h4>Download the APK</h4>
        <p>On the phone itself is easiest — the file lands in <b>Downloads</b>. If you
        downloaded it on a computer, send it across with a cable or a file transfer.</p>
      </div>
      <div class="step">
        <h4>Allow installs from this source</h4>
        <p>Tap the downloaded file. Android says <i>“For your security, your phone is not
        allowed to install unknown apps from this source”</i>. Tap <b>Settings</b> and
        switch on <b>Allow from this source</b> for <b>Files</b> or <b>Chrome</b>.
        <a href="warnings.html#android">Screenshots →</a></p>
      </div>
      <div class="step">
        <h4>Install past Play Protect</h4>
        <p>A second sheet appears: <i>“Unsafe app blocked”</i> / <i>“App scan recommended”</i>.
        Choose <b>Install anyway</b> (or <b>More details → Install anyway</b>). Then open
        the app from the home screen or app drawer.</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-top:26px">
      {note("ok", "offline", "Play Protect is not an antivirus verdict", "It flags every app that was not installed through the Play Store, or whose developer is not enrolled with Play. An app you built yourself and side-loaded gets the same yellow sheet.")}
      {note("info", "refresh", "Updating later", "Install the newer APK over the old one. As long as it is signed with the same key, your notes, chat and progress stay — the app's data is not touched by an update.")}
      {note("warn", "block", "If you update and Android refuses", "A <i>“App not installed”</i> error after choosing the new APK almost always means the old copy came from a different signing key. Uninstall the old app first — that erases its local data, so back up with progress export before you do.")}
      {note("info", "globe", "No Play Store, no problem", "The APK carries the whole library offline: 180 cards, stickers, sounds and artwork. Nothing is downloaded on first run.")}
    </div>
  </div>
</section>

<!-- ─────────────────────────────────── WEB ─────────────────────────────── -->
<section class="section" id="web" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">Nothing to install</span>
    <h2>In a browser</h2>
    <p class="lead" style="max-width:56ch">The same app at
      <a href="{WEB}" target="_blank" rel="noopener">beetween-us.netlify.app</a>.
      Works on a phone, tablet, or a laptop someone else owns.</p>
    <div class="grid grid-3" style="margin-top:22px">
      <div class="card">
        <h4>Add to home screen</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">
          On Android Chrome: <b>⋮ → Add to Home screen</b>. On iPhone Safari:
          <b>Share → Add to Home Screen</b>. It then opens full-screen like an app,
          and keeps working offline.</p>
      </div>
      <div class="card">
        <h4>On a desktop browser</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">
          Chrome and Edge show a small install icon at the right of the address bar.
          Click it and you get a window with no tabs and a real app icon — the same
          experience as the Windows installer.</p>
      </div>
      <div class="card">
        <h4>What is different</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">
          Notifications depend on the browser's permission model, and there is no
          <span class="mono">betweenus://</span> hand-off — sign-in stays in the tab.
          Everything else is the same code.</p>
      </div>
    </div>
  </div>
</section>

<!-- ─────────────────────────────────── FIRST RUN ───────────────────────── -->
<section class="section" id="first-run">
  <div class="wrap">
    <span class="kicker">First run</span>
    <h2>What happens the first time</h2>
    <p class="lead" style="max-width:58ch">This differs by platform, and it is worth knowing
    before you hand the phone to someone.</p>
    <div class="grid grid-2" style="margin-top:22px">
      <div class="card">
        <h4 style="margin-bottom:10px">On Windows — straight in, no account</h4>
        <p class="muted" style="font-size:14.5px">The installer skips the login wall by design:
        you already chose to install it.</p>
        <ul class="check">
          <li>A short intro, once.</li>
          <li>A profile prompt — name and picture. <b>Later</b> skips it without nagging.</li>
          <li>Twenty games open immediately, signed out.</li>
          <li>Sign-in, when you want to link a partner: <b>Help ▸ Sign in</b>.</li>
        </ul>
      </div>
      <div class="card">
        <h4 style="margin-bottom:10px">On Android and the web — one account first</h4>
        <p class="muted" style="font-size:14.5px">These builds ask you to sign in before the
        games, because an account is how the two of you find each other.</p>
        <ul class="check">
          <li>A question first: <b>“I am in a relationship / I am single”</b>.</li>
          <li>Then sign in with Google, or an email and password.</li>
          <li>New accounts get a one-time walkthrough of the app.</li>
          <li>Once signed in, everything below is available on both devices.</li>
        </ul>
      </div>
    </div>

    <h3 style="margin:34px 0 6px">The Android / web first run, screen by screen</h3>
    <p class="muted" style="font-size:15px;max-width:58ch">Captured from the app itself.
    Two taps and one account, then you are in.</p>
    <div class="grid grid-3" style="margin-top:16px">
      <figure class="shot" style="margin:0">
        <img src="assets/shots/m-01-welcome.png" alt="Before we begin: I am in a relationship, or I am single" loading="lazy">
        <figcaption><b>1.</b> One question, honestly. There is no wrong answer — picking
        “single” does not lock anything.</figcaption>
      </figure>
      <figure class="shot" style="margin:0">
        <img src="assets/shots/m-02-after-question.png" alt="Perfect. This whole thing was built for exactly two people, and you brought one of them. Let us in." loading="lazy">
        <figcaption><b>2.</b> A small celebration, then <b>Let us in</b>.</figcaption>
      </figure>
      <figure class="shot" style="margin:0">
        <img src="assets/shots/m-03-consent.png" alt="Welcome back: continue with Google, or email and password" loading="lazy">
        <figcaption><b>3.</b> Sign in with Google, or make an account with an email and
        password. This is what pairs you with your partner.</figcaption>
      </figure>
    </div>

    <div class="note note-info" style="margin-top:16px">
      <div class="note-ico">{icon('users', 20)}</div>
      <div>
        <h4>Why the two differ</h4>
        <p>The Android and web builds live at a public address, so an account is what pairs
        two people and keeps their notes separate from everyone else's. The desktop build is
        a deliberate install on one machine: the app can hand you the games first and let you
        link a partner whenever you want. Nothing is faked in either case — on Windows you
        simply stay signed out until you choose otherwise.</p>
      </div>
    </div>
    <div class="note note-info" style="margin-top:16px">
      <div class="note-ico">{icon("save", 18)}</div>
      <div>
        <h4>Where your data lives</h4>
        <p>Without an account, everything stays in the app's local storage on that device —
        nothing is uploaded, and uninstalling erases it. Use <b>Settings ▸ Export progress</b>
        first if you want to keep a game history. With an account, your notes and chat live
        in the project's Supabase database, readable only by the two linked accounts.</p>
      </div>
    </div>
  </div>
</section>

<!-- ─────────────────────────────────── TROUBLE ─────────────────────────── -->
<section class="section" style="padding-top:0" id="trouble">
  <div class="wrap">
    <span class="kicker">If something goes wrong</span>
    <h2>Common snags</h2>
    <div class="table-wrap" style="margin-top:20px">
      <table class="table">
        <thead><tr><th style="width:36%">What you see</th><th>What to do</th></tr></thead>
        <tbody>
          <tr><td>Windows: “Windows protected your PC”</td>
              <td><b>More info → Run anyway</b>. Expected for an unsigned app; see <a href="warnings.html#windows">warnings</a>.</td></tr>
          <tr><td>Windows: Smartscreen won't offer “Run anyway”</td>
              <td>Right-click the file → <b>Properties</b> → tick <b>Unblock</b> at the bottom → <b>Apply</b>, then run it again.</td></tr>
          <tr><td>Android: “App not installed”</td>
              <td>The old copy was signed with a different key. Uninstall the old app (export progress first), then install again.</td></tr>
          <tr><td>Android: “Unsafe app blocked”</td>
              <td><b>More details → Install anyway</b>. Play Protect flags every side-loaded app.</td></tr>
          <tr><td>Android: nothing happens on tap</td>
              <td>Your browser may have saved it as <span class="mono">.zip</span>. Check the file name ends in <span class="mono">.apk</span>, and open it from the Files app.</td></tr>
          <tr><td>Windows: installer closes silently</td>
              <td>An older copy may be running. Quit it from the tray, or reboot, then run the installer again.</td></tr>
          <tr><td>“Windows cannot verify the publisher” on update</td>
              <td>Same as the first run — the new build is unsigned too. Compare its SHA-256 with the download page before allowing it.</td></tr>
          <tr><td>No notifications</td>
              <td>Windows: <b>Settings ▸ System ▸ Notifications</b> and allow Between Us. Android: <b>App info ▸ Notifications</b>. The app never asks twice.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>
'''

page("install.html",
     "Install Between Us — Windows, Android and web",
     "Step-by-step setup for the Windows installer and portable build, the Android APK, "
     "and the browser version — including the one-time SmartScreen and Play Protect "
     "warnings and what to press.",
     "install", BODY)
