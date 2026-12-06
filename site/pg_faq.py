#!/usr/bin/env python3
"""Page 6 — faq.html: the questions people actually ask, with <details> accordions."""
from build_common import WEB, icon, note, page

FAQS = [
    ("Do I need an account to play?",
     "It depends on the build, and this is the one place the three versions differ. "
     "<b>Windows:</b> no account — the installer opens straight into all twenty games, and "
     "you sign in only if you want to link a partner (Help ▸ Sign in). "
     "<b>Android and the web:</b> yes — one question, then an account, because that is how "
     "two people find each other at a public address. Either way, once you are past that "
     "point every single-device game works offline with no partner and no second phone."),
    ("Is it really free?",
     "Yes, and there is nothing to unlock. No ads, no premium tier, no subscription, no "
     "in-app purchases. The whole card library — all three intensity levels — is in the "
     "download."),
    ("What does “twenty-one games” include, exactly?",
     "See the <a href='games.html'>games page</a> for all of them with times and tags. "
     "Twenty are same-room games; Draw Together needs both phones. The Between Us card "
     "deck alone has 180 cards across Soft Romance, Sensual Passion and Wild Intimacy."),
    ("Why does my phone say the app may be unsafe?",
     "Because it was not installed from Google Play, so Play Protect has no reputation data "
     "for it. Every side-loaded app gets that sheet. The <a href=\"warnings.html#android\">"
     "warnings page</a> shows it screen by screen with the button to press."),
    ("Why does Windows say “unknown publisher”?",
     "The installer is not signed with a paid code-signing certificate. That is the whole "
     "reason. You can prove the file is the real one by comparing its SHA-256 with the "
     "<a href=\"versions.html#verify\">published checksum</a>."),
    ("Will it be on the Play Store?",
     "Not at the moment. A Play listing needs a developer account, a review process and a "
     "store-signed build. The APK works the same way — the only difference is the one-time "
     "notice."),
    ("Does it work offline?",
     "Yes. The games, artwork, card content and sounds are inside the package. Aeroplane mode "
     "changes nothing except the live two-player features and notifications. On Android and "
     "the web you sign in once; the session then stays on the device, so later launches work "
     "with no network."),
    ("How does the long-distance part work?",
     "One of you taps “Apart tonight?” and gets a six-character code; the other enters it. "
     "From there the shared games, notes and chat work between the two devices. The couple "
     "puzzle is built from a photo you both contribute."),
    ("Is my data private?",
     "There are no analytics SDKs and no trackers in the app. Without an account nothing "
     "leaves the device at all. With an account, your notes and messages are stored in the "
     "project's database and are readable only by the two linked accounts. "
     "See <a href=\"privacy.html\">Privacy</a> for the details."),
    ("What if I stop using it — what happens to my notes?",
     "They stay on your device until you uninstall, or in your account until you delete them. "
     "Settings ▸ Export progress writes a file you can keep. Uninstalling removes the local "
     "copy permanently, so export first if you care about the history."),
    ("My update said “App not installed”. Why?",
     "The old copy on the phone was signed with a different key, so Android refuses to "
     "replace it. Uninstall the old app — export your progress first — then install the new "
     "APK."),
    ("Can I use it on two platforms, Windows and Android?",
     "Yes. The games, notes and chat sync through your account, and Settings ▸ Export progress "
     "moves a game history between them if you would rather not sign in."),
    ("Are the sensual decks explicit?",
     "No nudity, no images of people — the cards are text prompts. They are direct about "
     "intimacy and written for adults in an established relationship. Soft Romance is the "
     "gentle level, and you can stay there permanently."),
    ("How big is the download, and why?",
     "About 143 MB on Windows, 68 MB on Android. Almost all of it is the app runtime plus the "
     "artwork and the 180-card library, shipped inside so that it works offline. Nothing is "
     "downloaded after install."),
    ("Can I build it myself?",
     "Yes — the source is public on <a href=\"https://github.com/erabhishek12/between-us-app\">"
     "GitHub</a>, with instructions for the web app, the Electron desktop shell and the "
     "Android project. Bring your own Supabase project and signing keystore."),
    ("Does it collect anything about me?",
     "No. There is no analytics, no crash reporting service and no advertising identifier. "
     "The only network calls are the ones that sync your own notes, chat and game state to "
     "the database you have an account on."),
]

items = "\n".join(
    f'''<details class="faq">
  <summary>{q}<span class="chev">{icon('chev', 18)}</span></summary>
  <div class="faq-body"><p>{a}</p></div>
</details>''' for q, a in FAQS)

BODY = f'''
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a> › <span>FAQ</span></nav>
    <span class="kicker">Questions</span>
    <h1>Honest answers</h1>
    <p class="lead" style="max-width:56ch;margin-top:12px">
      Including the ones about warnings, privacy and money — the three things people
      actually want to know before installing something from outside a store.
    </p>
  </div>
</section>

<section class="section-tight">
  <div class="wrap" style="max-width:820px">
    {items}
  </div>
</section>

<section class="section" style="padding-top:0">
  <div class="wrap">
    <div class="grid grid-2">
      {note("info", "mail", "Something not answered here", "Open an issue on <a href='https://github.com/erabhishek12/between-us-app/issues'>GitHub</a> or email <a href='mailto:naturelensbyabhi@gmail.com'>naturelensbyabhi@gmail.com</a>. Real replies, no support bot.")}
      {note("ok", "rocket", "Ready to install", "The <a href='install.html'>setup guide</a> covers Windows, Android and the browser, with the warnings page linked at each step.")}
    </div>
  </div>
</section>
'''

page("faq.html",
     "FAQ — Between Us",
     "Straight answers about Between Us: accounts, price, offline play, long-distance "
     "rooms, privacy, the SmartScreen and Play Protect warnings, updates and data.",
     "faq", BODY)
