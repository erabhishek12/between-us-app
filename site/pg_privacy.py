#!/usr/bin/env python3
"""Page 7 — privacy.html: what is collected (nothing), and what an account stores."""
from build_common import WEB, icon, note, page

BODY = f'''
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> › <span>Privacy</span></nav>
    <span class="kicker">Privacy, plainly</span>
    <h1>Nothing to sell,<br>so nothing is collected.</h1>
    <p class="lead" style="max-width:56ch;margin-top:12px">
      There is no analytics service in this app, no advertising SDK, no crash reporter,
      no session recording. This page says exactly what happens to your data in each
      mode of use — and what does not.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="wrap">
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>What people usually worry about</th><th>Between Us</th></tr></thead>
        <tbody>
          <tr><td>Analytics or usage tracking</td><td><b>None.</b> No SDK, no events, no page views sent anywhere.</td></tr>
          <tr><td>Advertising identifier</td><td><b>Not used.</b> The app never reads it.</td></tr>
          <tr><td>Third-party trackers</td><td><b>None.</b> No embedded pixels, no social widgets.</td></tr>
          <tr><td>Location</td><td><b>Never requested.</b> No permission is declared for it.</td></tr>
          <tr><td>Contacts, calendar, SMS</td><td><b>Never requested.</b></td></tr>
          <tr><td>Camera / photos</td><td>Only when <i>you</i> pick a photo for your avatar, a memory or the couple puzzle — through the system picker, one picture at a time.</td></tr>
          <tr><td>Selling or sharing data</td><td><b>Impossible.</b> There is no data broker in the loop, and no business model that needs one.</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">Two modes</span>
    <h2>Signed out vs signed in</h2>
    <div class="grid grid-2" style="margin-top:20px">
      <div class="card">
        <h3 style="font-size:19px;margin-bottom:6px">Signed out <span class="tag" style="vertical-align:middle">Windows</span></h3>
        <p class="muted" style="font-size:15px">The desktop build starts here, and everything
        stays on the machine. The Android and web builds ask for an account before the games,
        so they begin in the right-hand column.</p>
        <ul class="check">
          <li>Games, scores and settings are in local storage on that device.</li>
          <li>No network request is made while you play.</li>
          <li>Nothing is uploaded, so there is nothing to breach.</li>
          <li>Uninstalling removes it permanently — export first if you want a copy.</li>
        </ul>
      </div>
      <div class="card">
        <h3 style="font-size:19px;margin-bottom:6px">Signed in <span class="tag" style="background:#EAF2FF;color:#2C5FA8;vertical-align:middle">Android, web, and Windows on request</span></h3>
        <p class="muted" style="font-size:15px">Only what the two of you share.</p>
        <ul class="check">
          <li>Your email address, used to sign in and to link a partner.</li>
          <li>Notes, sealed notes, chat messages and memories you create.</li>
          <li>Photos you deliberately add, and the couple-puzzle state.</li>
          <li>Stored in the project's Supabase database, scoped to your two accounts by row-level security.</li>
        </ul>
      </div>
    </div>

    <div class="note note-info" style="margin-top:18px">
      <div class="note-ico">{icon("lock", 18)}</div>
      <div>
        <h4>Row-level security, not trust</h4>
        <p>The database enforces access with Postgres row-level policies: a note row is only
        readable by the two linked accounts, regardless of what any client asks for. The
        migrations that define this are public in the
        <span class="mono">supabase/</span> folder of the repository, so you can read them
        rather than take this paragraph's word for it.</p>
      </div>
    </div>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">Permissions</span>
    <h2>What the app asks for, and why</h2>
    <div class="table-wrap" style="margin-top:18px">
      <table class="table">
        <thead><tr><th>Permission</th><th>When</th><th>Why</th></tr></thead>
        <tbody>
          <tr><td>Notifications</td><td>Only if you turn them on</td><td>“Miss you” nudges and chat replies when the app is closed.</td></tr>
          <tr><td>Photos / files</td><td>Only when you tap to add one</td><td>Avatar, memory photo, couple-puzzle image. One file, chosen by you.</td></tr>
          <tr><td>Internet</td><td>Only for the shared features</td><td>Sign-in, notes sync, chat. The single-device games never use it.</td></tr>
          <tr><td>Install from this source <span class="muted">(Android, one-time)</span></td><td>While installing the APK</td><td>Android requires it for any app not from the Play Store.</td></tr>
        </tbody>
      </table>
    </div>
    <p class="muted" style="margin-top:12px;font-size:14px">
      There is no background location, no microphone, no contact access, no call or SMS
      permission anywhere in the manifest.
    </p>
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <span class="kicker">Control</span>
    <h2>Getting your data out, or gone</h2>
    <div class="grid grid-3" style="margin-top:18px">
      <div class="card">
        <h4>Export</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">Settings ▸ Export progress
        writes your game history to a file you keep. Notes and memories can be exported the
        same way from their screens.</p>
      </div>
      <div class="card">
        <h4>Delete an account</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">Ask from
        <a href="mailto:naturelensbyabhi@gmail.com">email</a> or open an issue, and the
        account and its rows are removed. There is no “deactivate” limbo.</p>
      </div>
      <div class="card">
        <h4>Uninstall</h4>
        <p class="muted" style="font-size:14.5px;margin:6px 0 0">Removes everything the app
        stored on that device. On Windows the uninstaller also clears the app's profile
        folder if you tick the box.</p>
      </div>
    </div>

    <div class="note note-ok" style="margin-top:18px">
      <div class="note-ico">{icon("receipt", 18)}</div>
      <div>
        <h4>Verify it yourself</h4>
        <p>The app is not minified beyond a normal build, and the source is public. Search
        <span class="mono">src/</span> for <span class="mono">fetch(</span> and you will find
        every network call the app can make. That is a stronger guarantee than a policy
        document.</p>
      </div>
    </div>

    <p class="muted" style="margin-top:26px;font-size:13.5px">
      Last updated 6 December 2026 · this page describes version 1.0.0 of the app. If the
      behaviour ever changes, this page changes in the same commit.
    </p>
  </div>
</section>
'''

page("privacy.html",
     "Privacy — Between Us",
     "Between Us collects no analytics, no advertising identifiers and no location. "
     "Exactly what is stored when you are signed out versus signed in, which permissions "
     "are used and why, and how to export or delete everything.",
     "privacy", BODY)
