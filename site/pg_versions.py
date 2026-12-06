#!/usr/bin/env python3
"""Page 5 — versions.html: every download, checksums, and what changed."""
from build_common import APK, PORT, REL, SETUP, WEB, icon, note, page

BODY = f'''
<section class="page-head" id="download">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> › <span>Download</span></nav>
    <span class="kicker">Version 1.0.0 · 6 December 2026</span>
    <h1>Download</h1>
    <p class="lead" style="max-width:56ch;margin-top:12px">
      Three builds of the same app. Pick one — or all three, your progress travels with
      you through export.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="wrap">
    <div class="grid grid-3">

      <div class="card card-hover" style="display:flex;flex-direction:column">
        <div class="deco">{icon("windows", 26)}</div>
        <h3 style="margin:8px 0 4px">Windows installer</h3>
        <p class="muted" style="font-size:14.5px;margin:0 0 14px">
          Windows 10 / 11, 64-bit. Per-user install, shortcuts, uninstaller.</p>
        <p class="muted" style="font-size:14px;margin:0 0 4px"><b>{SETUP['size']}</b> · .exe</p>
        <div style="flex:1"></div>
        <a class="btn btn-block" href="{REL}/{SETUP['name']}">{icon('download', 16)} Download</a>
        <p class="muted" style="font-size:12.5px;margin:10px 0 0">
          Expect a one-time SmartScreen notice · <a href="warnings.html#windows">what to press</a></p>
      </div>

      <div class="card card-hover" style="display:flex;flex-direction:column">
        <div class="deco">{icon("briefcase", 26)}</div>
        <h3 style="margin:8px 0 4px">Windows portable</h3>
        <p class="muted" style="font-size:14.5px;margin:0 0 14px">
          No install, nothing left behind. Same app in a single file.</p>
        <p class="muted" style="font-size:14px;margin:0 0 4px"><b>{PORT['size']}</b> · .exe</p>
        <div style="flex:1"></div>
        <a class="btn btn-block" href="{REL}/{PORT['name']}">{icon('download', 16)} Download</a>
        <p class="muted" style="font-size:12.5px;margin:10px 0 0">
          Runs from a temp folder · good for a shared PC</p>
      </div>

      <div class="card card-hover" style="display:flex;flex-direction:column">
        <div class="deco">{icon("android", 26)}</div>
        <h3 style="margin:8px 0 4px">Android APK</h3>
        <p class="muted" style="font-size:14.5px;margin:0 0 14px">
          Android 7.0 and newer. Signed release build, sideloaded.</p>
        <p class="muted" style="font-size:14px;margin:0 0 4px"><b>{APK['size']}</b> · .apk</p>
        <div style="flex:1"></div>
        <a class="btn btn-block" href="{REL}/{APK['name']}">{icon('download', 16)} Download</a>
        <p class="muted" style="font-size:12.5px;margin:10px 0 0">
          Expect a Play Protect sheet · <a href="warnings.html#android">what to press</a></p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-top:22px">
      {note("info", "globe", "No install at all", f"In a browser: <a href='{WEB}' target='_blank' rel='noopener'>beetween-us.netlify.app</a>. Add it to your home screen and it behaves like the installed app, offline included.")}
      {note("ok", "package", "Everything at once", f"The <a href='{REL}/SHA256SUMS.txt'>checksum file</a> and the <a href='{REL}'>whole release page</a> on GitHub. Source code is in <a href='https://github.com/erabhishek12/between-us-app'>the repository</a>.")}
    </div>

    <div class="note note-warn" style="margin-top:16px">
      <div class="note-ico">{icon("puzzle", 18)}</div>
      <div>
        <h4>Why the installers live on GitHub Releases</h4>
        <p>GitHub refuses any single file over 100 MB inside a repository, and each of these
        is larger. Releases allow up to 2 GB per file, so the binaries are published there
        while the source stays in the repository.</p>
      </div>
    </div>
  </div>
</section>

<!-- ─────────────────────────────── VERIFY ─────────────────────────────── -->
<section class="section" id="verify">
  <div class="wrap">
    <span class="kicker">Integrity</span>
    <h2>Check what you downloaded</h2>
    <p class="lead" style="max-width:58ch">A SHA-256 is a fingerprint of the file. If yours
    matches, you have exactly the bytes that were published — no tampering, no partial
    download.</p>

    <div class="table-wrap" style="margin-top:22px">
      <table class="table">
        <thead><tr><th>File</th><th>Bytes</th><th>SHA-256</th></tr></thead>
        <tbody>
          <tr>
            <td><b>{SETUP['name']}</b></td><td>{SETUP['bytes']}</td>
            <td><code style="word-break:break-all;background:none;padding:0">{SETUP['sha']}</code></td>
          </tr>
          <tr>
            <td><b>{PORT['name']}</b></td><td>{PORT['bytes']}</td>
            <td><code style="word-break:break-all;background:none;padding:0">{PORT['sha']}</code></td>
          </tr>
          <tr>
            <td><b>{APK['name']}</b></td><td>{APK['bytes']}</td>
            <td><code style="word-break:break-all;background:none;padding:0">{APK['sha']}</code></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="grid grid-2" style="margin-top:22px">
      <div class="card">
        <h4 style="margin-bottom:10px">On Windows</h4>
        <pre><code>certutil -hashfile {SETUP['name']} SHA256</code></pre>
        <p class="muted" style="font-size:14px;margin:10px 0 0">
        Compare the long line it prints with the table above. Case does not matter.</p>
      </div>
      <div class="card">
        <h4 style="margin-bottom:10px">On Linux or macOS</h4>
        <pre><code>sha256sum {PORT['name']}
shasum -a 256 {APK['name']}</code></pre>
        <p class="muted" style="font-size:14px;margin:10px 0 0">
        Or download <span class="mono">SHA256SUMS.txt</span> and run
        <span class="mono">sha256sum -c SHA256SUMS.txt</span> beside the files.</p>
      </div>
    </div>
  </div>
</section>

<!-- ─────────────────────────────── CHANGELOG ──────────────────────────── -->
<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">Release notes</span>
    <h2>What is in 1.0</h2>
    <div class="grid grid-2" style="margin-top:20px">
      <div class="card">
        <h3 style="font-size:19px;margin-bottom:12px">First public release</h3>
        <ul class="check">
          <li>Twenty-one games, all content authored in Hindi and English</li>
          <li>Three intensity levels for the card decks</li>
          <li>Notes, sealed notes, memories, chat and “miss you” nudges</li>
          <li>Couple puzzle built from your own photos</li>
          <li>Progress export and import</li>
          <li>Windows installer and portable build</li>
          <li>Signed Android APK</li>
          <li>Offline-first: the whole library ships inside the app</li>
        </ul>
      </div>
      <div class="card">
        <h3 style="font-size:19px;margin-bottom:12px">Known limits</h3>
        <ul class="check x">
          <li>No auto-update. A new version is a manual download.</li>
          <li>The binaries are unsigned — the warnings page explains what that means.</li>
          <li>No macOS build yet.</li>
          <li>No Play Store or Microsoft Store listing.</li>
          <li>Live two-player features need a network; single-device play never does.</li>
          <li>Some card decks are written for adults in a relationship.</li>
        </ul>
      </div>
    </div>

    <div class="card" style="margin-top:22px">
      <h3 style="font-size:19px;margin-bottom:8px">Where it runs</h3>
      <div class="table-wrap" style="margin-top:10px">
        <table class="table">
          <thead><tr><th>Platform</th><th>Version</th><th>Notes</th></tr></thead>
          <tbody>
            <tr><td>Windows 10 / 11</td><td>64-bit</td><td>Installer and portable, Electron 33</td></tr>
            <tr><td>Android</td><td>7.0+</td><td>Signed APK, 64-bit and 32-bit</td></tr>
            <tr><td>Any modern browser</td><td>Chrome, Edge, Safari, Firefox</td><td>Installable as a PWA</td></tr>
            <tr><td>Linux</td><td>AppImage, .deb</td><td>Buildable from source, not published here</td></tr>
            <tr><td>macOS</td><td>—</td><td>Buildable from source, not published here</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</section>
'''

page("versions.html",
     "Download Between Us 1.0 — Windows, Android",
     "Download the Between Us Windows installer, portable build or signed Android APK, "
     "with SHA-256 checksums, release notes and platform support.",
     "versions", BODY)
