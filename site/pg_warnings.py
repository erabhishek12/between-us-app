#!/usr/bin/env python3
"""Page 4 — warnings.html: every security warning, drawn as it actually looks.

The figures are HTML/CSS reconstructions, not little images: they scale, they stay
sharp on a phone, and they can be read by a screen reader. Wording is quoted from
what Windows 11 SmartScreen, Chrome's download bubble and Google Play Protect
actually show for an unsigned, side-loaded app.
"""
from build_common import icon, note, page, SETUP, APK, REL

BODY = f'''
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> › <span>Warnings</span></nav>
    <span class="kicker">Before you begin</span>
    <h1>You will see a warning.<br>Here is exactly what it looks like.</h1>
    <p class="lead" style="max-width:60ch;margin-top:14px">
      Between Us is not sold through the Microsoft Store or Google Play, and the files are
      not signed with a paid certificate. Windows and Android therefore warn you the first
      time — every time you install an app from outside their stores, for every developer,
      not just this one. Nothing is wrong with the file. Below is each screen, in order,
      with the button to press.
    </p>
    <div class="grid grid-2" style="margin-top:22px">
      {note("ok", "check", "It appears once", "After you allow it the first time, the app opens with no warning at all — from the shortcut, the Start menu or the home screen.")}
      {note("ok", "receipt", "You can check the file first", "Every build has a SHA-256 you can compare before running anything — see the <a href='versions.html#verify'>download page</a>.")}
    </div>
  </div>
</section>

<!-- ══════════════════════════════════ WINDOWS ═════════════════════════════ -->
<section class="section" id="windows">
  <div class="wrap">
    <span class="kicker">Windows 10 / 11</span>
    <h2>Three notices, in this order</h2>
    <p class="lead" style="max-width:58ch">Download notice in the browser, then SmartScreen
    when you run the file, then a browser warning only if you keep a second copy.</p>

    <!-- figure 1 -->
    <div class="figrow" style="margin-top:30px">
      <div>
        <h3 style="font-size:20px;margin-bottom:6px">1 · The browser's download warning</h3>
        <p class="muted" style="font-size:15px">Chrome and Edge cannot virus-scan an
        <span class="mono">.exe</span> that has no download reputation, so the download
        bubble says so. It is not a detection.</p>
        <div class="desktop-frame" style="margin-top:14px">
          <div class="desktop-bar">
            <span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
            <div class="desktop-url">github.com/erabhishek12/between-us-app/releases</div>
          </div>
          <div style="padding:22px 18px;background:#F7F7F9">
            <div class="os-dialog" style="margin:0 auto">
              <div class="t">
                <span style="font-size:20px">{icon("warn", 18)}</span>
                <b>{SETUP['name']} isn't commonly downloaded</b>
              </div>
              <p>Make sure you trust {SETUP['name']} before opening it. Chrome can't scan
              this file for viruses because it is not a common download.</p>
              <div class="os-btns">
                <button class="os-btn">Discard</button>
                <button class="os-btn hl">Keep</button>
              </div>
            </div>
          </div>
        </div>
        <p style="margin-top:10px;font-size:14px"><b>Press “Keep”.</b> If a second sheet
        appears — <i>“This file is dangerous”</i> — it will offer
        <b>Keep anyway</b>; that option only exists once you have clicked through the first.</p>
      </div>

      <div>
        <h3 style="font-size:20px;margin-bottom:6px">2 · SmartScreen, when you run it</h3>
        <p class="muted" style="font-size:15px">The blue full-screen notice. This is the one
        that worries people, and it is the most routine of the three.</p>
        <div class="desktop-frame" style="margin-top:14px">
          <div class="desktop-bar">
            <span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
            <div class="desktop-url">Between-Us-Setup-1.0.0.exe</div>
          </div>
          <div style="padding:26px 20px;background:#0B3D91;color:#fff">
            <div style="font-size:15px;font-weight:700;margin-bottom:14px">Windows protected your PC</div>
            <p style="font-size:12.5px;color:#D6E4FF;margin:0 0 6px">
              Microsoft Defender SmartScreen prevented an unrecognised app from starting.
              Running this app might put your PC at risk.</p>
            <p style="font-size:12.5px;color:#D6E4FF;margin:0 0 16px">
              <b style="color:#fff">App:</b> Between-Us-Setup-1.0.0.exe<br>
              <b style="color:#fff">Publisher:</b> Unknown publisher</p>
            <div style="display:flex;gap:10px;align-items:center">
              <span class="os-btn hl" style="background:#fff;border-color:#fff;color:#0B3D91">More info</span>
              <button class="os-btn" style="background:transparent;border-color:#7FA8FF;color:#fff">Don't run</button>
            </div>
          </div>
        </div>
        <p style="margin-top:10px;font-size:14px"><b>Press “More info”, then
        “Run anyway”.</b> The button only appears after you expand More info — that is
        deliberate on Microsoft's part, and it is why people think they are stuck.</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-top:26px">
      {note("warn", "search", "What “Unknown publisher” means", "The file has no Authenticode signature, so Windows has no name to show. Signing certificates require a paid annual subscription and an identity verification; without one, the publisher field is blank for every app in the world.")}
      {note("info", "paperclip", "If “Run anyway” is missing", "Right-click the downloaded file → <b>Properties</b> → tick <b>Unblock</b> near the bottom → <b>Apply</b>. Windows marks files that came from the internet with a zone flag; clearing it removes the block.")}
    </div>

    <h3 style="font-size:20px;margin:34px 0 6px">3 · The second copy: “Windows cannot verify the publisher”</h3>
    <p class="muted" style="font-size:15px;max-width:60ch">If you download again after an
    update you may see the older-style UAC dialog instead of SmartScreen. Same cause, same
    answer.</p>
    <div class="desktop-frame" style="margin-top:14px;max-width:520px">
      <div class="desktop-bar">
        <span class="dot r"></span><span class="dot y"></span><span class="dot g"></span>
        <div class="desktop-url">User Account Control</div>
      </div>
      <div style="padding:22px;background:#1F1F1F;color:#fff">
        <div style="font-size:13px;font-weight:700;margin-bottom:10px">Do you want to allow this app to make changes to your device?</div>
        <p style="font-size:12px;color:#C9C9C9;margin:0 0 14px">
          <b style="color:#fff">Between Us</b><br>
          Publisher: Unknown<br>
          File origin: Downloaded from the Internet</p>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button class="os-btn">No</button>
          <button class="os-btn hl primary">Yes</button>
        </div>
      </div>
    </div>
    <p style="margin-top:10px;font-size:14px"><b>Press “Yes”</b> — and note it is the
    <i>per-user</i> installer, so it does not actually need administrator rights; the
    prompt is Windows being cautious about the file's origin.</p>

    <div class="note note-ok" style="margin-top:26px">
      <div class="note-ico">{icon("check", 18)}</div>
      <div>
        <h4>How to know the file is genuinely ours</h4>
        <p>Open a Command Prompt where you downloaded it and run
        <code>certutil -hashfile {SETUP['name']} SHA256</code>. The first line of output
        should be
        <code style="word-break:break-all">{SETUP['sha']}</code>.
        If it matches, you have the exact build published here — the warning was only about
        paperwork. Full list on <a href="versions.html#verify">the download page</a>.</p>
      </div>
    </div>
  </div>
</section>

<!-- ══════════════════════════════════ ANDROID ═════════════════════════════ -->
<section class="section" id="android">
  <div class="wrap">
    <span class="kicker">Android</span>
    <h2>Two sheets, in this order</h2>
    <p class="lead" style="max-width:58ch">Android guards side-loading with two separate
    screens: one about the <i>source</i> (your browser), one about the <i>app</i> (Play Protect).</p>

    <div class="figrow" style="margin-top:30px">
      <div>
        <h3 style="font-size:20px;margin-bottom:6px">1 · “Your phone is not allowed to install unknown apps”</h3>
        <p class="muted" style="font-size:15px">This is about Chrome or Files, not about
        Between Us. Android requires you to grant the app you downloaded <i>with</i> the
        right to install packages.</p>
        <div class="phone" style="margin-top:14px">
          <div class="phone-screen">
            <div class="phone-status"><span>9:41</span><span>◍ ⋯ ▮</span></div>
            <div class="phone-body">
              <div style="font-size:15px;font-weight:700;color:#1B1B1F;line-height:1.3;margin-top:8px">
                For your security, your phone is not allowed to install unknown apps from this source.
              </div>
              <p style="font-size:12px;color:#5A5A66;margin-top:10px;line-height:1.5">
                You can allow Chrome to install apps from this source in Settings.
              </p>
              <div style="flex:1"></div>
              <div style="display:flex;gap:10px;justify-content:flex-end">
                <button class="os-btn ghost">Cancel</button>
                <button class="os-btn hl primary" style="background:#1A73E8;border-color:#1A73E8">Settings</button>
              </div>
            </div>
          </div>
        </div>
        <p style="margin-top:10px;font-size:14px"><b>Press “Settings”</b>, switch on
        <b>Allow from this source</b> for Chrome (or Files), then press Back — the install
        screen is waiting underneath.</p>
      </div>

      <div>
        <h3 style="font-size:20px;margin-bottom:6px">2 · “Unsafe app blocked” / “App scan recommended”</h3>
        <p class="muted" style="font-size:15px">Play Protect's sheet. It says the app was
        not scanned by Google and was not installed from the Play Store — both true of
        every side-loaded app.</p>
        <div class="phone" style="margin-top:14px">
          <div class="phone-screen" style="background:#fff">
            <div class="phone-status"><span>9:42</span><span>◍ ⋯ ▮</span></div>
            <div class="phone-body">
              <div style="display:grid;place-items:center;margin-top:18px">
                <div style="width:52px;height:52px;border-radius:50%;background:#FEF3E2;display:grid;place-items:center;font-size:26px">{icon("shield", 18)}</div>
              </div>
              <div style="text-align:center;font-size:15px;font-weight:700;color:#1B1B1F;margin-top:14px">
                Unsafe app blocked
              </div>
              <p style="font-size:12px;color:#5A5A66;text-align:center;line-height:1.5;margin-top:8px">
                Between Us was not scanned by Google. It may be harmful. Play Protect is
                on for this device.
              </p>
              <div style="flex:1"></div>
              <button class="os-btn" style="width:100%;margin-bottom:8px;text-align:center">OK</button>
              <button class="os-btn hl" style="width:100%;text-align:center;background:#fff;border-color:#D5D5DA">
                More details · Install anyway
              </button>
            </div>
          </div>
        </div>
        <p style="margin-top:10px;font-size:14px"><b>Press “More details”, then
        “Install anyway”.</b> On older Android versions the button is simply
        <b>Install anyway</b> under the same sheet.</p>
      </div>
    </div>

    <div class="grid grid-2" style="margin-top:26px">
      {note("info", "receipt", "Play Protect scans, it does not approve", "It compares an app against Google's reputation data. An app released by an individual, never uploaded to Play, has no reputation to find — so the sheet appears. It is not a virus detection.")}
      {note("warn", "lock", "Install the APK from GitHub only", "Anyone can re-pack an APK. Get it from the release page and compare the SHA-256. A modified APK would fail that check.")}
    </div>

    <div class="note note-ok" style="margin-top:16px">
      <div class="note-ico">{icon("check", 18)}</div>
      <div>
        <h4>Check the APK before installing</h4>
        <p>On Windows: <code>certutil -hashfile {APK['name']} SHA256</code>.
        On Linux or macOS: <code>sha256sum {APK['name']}</code>. Expected:
        <code style="word-break:break-all">{APK['sha']}</code></p>
      </div>
    </div>
  </div>
</section>

<!-- ══════════════════════════════════ AFTER ═══════════════════════════════ -->
<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">Afterwards</span>
    <h2>It never asks again</h2>
    <div class="grid grid-3" style="margin-top:20px">
      <div class="card">
        <h4>Windows</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">SmartScreen only inspects
        the file the first time it is run. The installed app launches from the Start menu
        and the Desktop shortcut with no prompt.</p>
      </div>
      <div class="card">
        <h4>Android</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">The “allow from this source”
        switch stays on for that browser, so future updates install in two taps. Play Protect
        may re-scan the new version and show the sheet once more.</p>
      </div>
      <div class="card">
        <h4>If you are unsure</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">Don't install it. Use the
        <a href="https://beetween-us.netlify.app" target="_blank" rel="noopener">web version</a>
        instead — same app, nothing to allow, nothing to trust with install rights.</p>
      </div>
    </div>
  </div>
</section>
'''

page("warnings.html",
     "Security warnings explained — Between Us",
     "Every Windows SmartScreen and Android Play Protect warning you will see when "
     "installing Between Us, drawn screen by screen, with the exact button to press "
     "and how to verify the download first.",
     "warnings", BODY)
