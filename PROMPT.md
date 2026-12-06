# BETWEEN US — 60–90s HINDI PROMO · MASTER BRIEF

**Status:** v1 script + storyboard → awaiting your approval before any rendering.
**Owner's brief:** senior-creative-copywriter voice, conversational Hindi/Hinglish,
4 art styles, Remotion/Canvas (no AI video models), 1080p MP4.

---

## 0. WHAT I VERIFIED BEFORE WRITING

All nine repos in your list exist (checked against the GitHub API, not taken on faith):

| Repo | Stars | Real? |
|---|---|---|
| `zhuyansen/awesome-claude-video-skills` | 3,390 | ✅ |
| `digitalsamba/agent-video-toolkit` | 2,953 | ✅ |
| `iart-ai/motion-skills` | 2,651 | ✅ |
| `artemnovitckii/claude-animation-skills` | 1,986 | ✅ |
| `JDhruv14/line-art-animation` | 1,531 | ✅ |
| `deenukhan/animation-styles` | 336 | ✅ (39 styles, Remotion, SVG+Canvas) |
| `illodev/drawn-by-code` | 91 | ✅ (2D Canvas + WebGL2 engine, self-review loop) |
| `qualixar/brief2mp4` | 101 | ✅ |
| `deenukhan/story-animator` | 47 | ✅ |

**Toolchain on this machine:** Node v20.20.2 ✅ · ffmpeg 7.1.5 ✅ (just installed) ·
1.9 GB RAM (≈926 MB free) · 2 vCPU · no GPU.

---

## 1. APP CONTEXT — filled from your actual code, not guessed

You left these blank, so I read the source. These four are the real product:

1. **Private couple space.** Two people, one invite code (6 characters), no feeds,
   no followers, no third party. *"यहाँ सब कुछ तुम दोनों के बीच रहेगा।"*
2. **Love Notes — including sealed notes.** You write a note with a mood, and you
   can seal it so it stays locked until a date you choose. It unlocks itself on
   that morning. (`Notes.tsx` → `openAt`, `sealed()`)
3. **Chat that deletes itself — 7 days, by design.** Server-side sweep
   (`cleanup_chat()`), photos gone unless saved. Plus stickers, reactions, nudges.
4. **Memories, 17 games, and long-distance play.** Photos with place + date; games
   that work when you're in different cities (`Room` with presence sync).

> If any of those four is wrong or you'd rather not feature it, say which — it
> changes the script, not just a bullet.

---

## 2. THE SCRIPT — v1 (for approval)

**Register:** informal **तुम**, the same voice your app already uses. Not श्रीमान-Ji
corporate Hindi, not translation-Hindi. Hinglish loans where Indians actually use
them (*feed, followers, status, download*). ~185 Hindi words ≈ **82 seconds** at a
warm conversational pace.

| # | Time | VO (Hindi) | On-screen |
|---|---|---|---|
| 1 | 0:00–0:06 | वो बातें जो हम कहना चाहते हैं… | *वो बातें* |
| 2 | 0:06–0:11 | वो कभी status पर नहीं जातीं। | *status पर नहीं* |
| 3 | 0:11–0:16 | वो दो लोगों के बीच रहती हैं। बस। | *दो लोगों के बीच* |
| 4 | 0:16–0:22 | हर ऐप चाहता है कि दुनिया देखे। | — |
| 5 | 0:22–0:28 | कोई एक ऐसा भी हो, जो किसी को न दिखाए। | *किसी को न दिखाए* |
| 6 | 0:28–0:34 | मिलिए — **Between Us** से। | **Between Us** |
| 7 | 0:34–0:40 | दो लोगों के लिए बना। तुम… और वो। बस। | *तुम + वो* |
| 8 | 0:40–0:46 | न feed, न followers, न कोई देखने वाला। | *न feed · न followers* |
| 9 | 0:46–0:54 | ऐसे नोट्स लिखो जो आज नहीं — किसी ख़ास दिन खुलें। | *sealed until…* |
| 10 | 0:54–1:02 | यादें, जगहें और तारीख़ें — एक जगह, हमेशा के लिए। | *Memories* |
| 11 | 1:02–1:10 | और चैट — जो सात दिन बाद ख़ुद मिट जाती है। | *7 दिन* |
| 12 | 1:10–1:16 | सर्वर पर कुछ नहीं बचता। | *कुछ नहीं* |
| 13 | 1:16–1:22 | बोर हो? सत्रह गेम्स, दो लोगों के लिए। | *17 games* |
| 14 | 1:22–1:29 | **Between Us.** दो लोगों के बीच। | **Between Us** |
| 15 | 1:29–1:36 | आज डाउनलोड करो… | *Download* |
| 16 | 1:36–1:42 | और आज रात, वो बात कह दो। | *आज रात* |

**Why the last line.** The hook opens on the thing left unsaid; the CTA closes it.
That loop is the whole ad. Everything in the middle is proof.

**Two lines I deliberately did NOT write** (they were the obvious temptation):
- ~~"क्या आप जानते हैं…"~~ — the most worn-out opening in Indian advertising.
- ~~"आज के दौर में, जहाँ हर कोई जुड़ा हुआ है…"~~ — says nothing a viewer hasn't heard.

---

## 3. STORYBOARD — 4 art styles

| Scene | Time | Art style | Visual action | Transition |
|---|---|---|---|---|
| **A. Hook** | 0:00–0:16 | **Minimal line art** (white ground, single ink line, one accent `#FF2D78`) | One continuous line draws two people sitting back-to-back, phones glowing. The line hesitates, then draws a small closed shape **between** them — a lock, or a folded note. Speech bubbles are drawn and then *erased* before they finish. | Line becomes the edge of Scene B |
| **B. Intro** | 0:16–0:40 | **Warm flat vector** (Kurzgesagt-ish, palette = your real tokens `#FFE9F1`→`#FF2D78`, Baloo 2 headline) | Camera pulls back: two figures, one phone each, everything around them falls away into soft gradient. A 6-character invite code types itself. Two rings connect. Noise/feed icons drift away and fade. | Push-through on the gradient |
| **C. Features** | 0:40–1:16 | **Dynamic paper-cutout / comic** (torn edges, hard shadows, snap-on-twos motion) | Three beats: (1) a note folds shut and a wax seal stamps it — a calendar leaf spins to a future date; (2) polaroids drop and pin themselves to a wall with place/date labels; (3) chat bubbles appear then **burn away one by one** as a 7-day ring empties. | Cut on the burning bubble |
| **D. CTA** | 1:16–1:42 | **Bold kinetic typography** (Hindi in Baloo 2 Devanagari — your actual app font, already self-hosted) | Words slam in on the beat: **Between Us** / दो लोगों के बीच / Download. Ends on a single line of type with the app mark drawing itself in one stroke. | Fade to brand pink |

**Fonts:** `public/fonts/baloo2-devanagari-600/800.woff2` — already in your repo, so
the video's type is literally the app's type. That's the detail that makes a promo
feel like the product.

---

## 4. HONEST CONSTRAINTS (read before approving)

I would rather you know these now than be disappointed at the render.

1. **These repos are Claude *Code* skills.** I'm not Claude Code, so I can't "install"
   them and invoke their skill system. What I *will* do is take their style
   definitions, structure and review checklists and implement the animation directly
   in Remotion + Canvas inside your repo. You get the same look; you don't get a
   skill you can run on your own laptop unless you install those separately.

2. **This machine is small.** 1.9 GB RAM, 2 vCPU, no GPU. Remotion renders through
   headless Chromium. At 1080p/30fps, 82 seconds = **2,460 frames**, and on this box
   that is somewhere between *slow* and *OOM-killed*. **Plan:** render each scene as
   its own pass at 1080p/24fps, then `ffmpeg concat` — smaller peak memory, and a
   failure costs one scene, not the whole film.

3. **Voice.** I can generate Hindi TTS with a voice you pick from an audition. I do
   **not** have ElevenLabs API access — so the voice will be good, natural and in
   your language, but not ElevenLabs-grade. If you have an ElevenLabs key, drop the
   MP3s in and I'll sync to them instead.

4. **Music.** I cannot generate music. The film will be **voice + sound design**
   (whooshes, paper, seal stamp, UI ticks — all synthesised) unless you supply a
   royalty-free track.

5. **No AI video models.** Correct for this brief — every frame is code. But that
   means *no photoreal hands, no real faces, no actor footage*. Everything is
   stylised by design, which for this film is the right call anyway.

---

## 5. BUILD PLAN (once approved)

| Step | What | Gate |
|---|---|---|
| 1 | Scaffold `promo/` inside the repo: Remotion project, 4 scene components, shared tokens read from `src/styles/tokens.css` | `npm run studio` opens |
| 2 | Render 3 still frames per scene → PNG, **you look at them** | frames approved |
| 3 | Voice: audition → generate 16 VO clips → measure real durations → re-time the storyboard to the actual audio (not the other way round) | timings lock |
| 4 | Scene A (line art) render · Scene B (flat vector) · Scene C (paper-cutout) · Scene D (kinetic type), separately | each under memory budget |
| 5 | `ffmpeg concat` + sound design + `loudnorm` to −14 LUFS (phone-speaker friendly) | full MP4 |
| 6 | Deliver `BetweenUs-promo-1080p.mp4` + `promo/storyboard.md` + the source so you can re-cut | done |

**Definition of Done**
- 1080×1920 (the phone-first vertical you'll actually post) **and** 1920×1080 if you
  want a landscape cut — say which, or both.
- Hindi VO, correct Devanagari shaping (Baloo 2, your font), no clipped glyphs.
- −14 LUFS loudness, no clipping.
- Every claim in the VO is true of the shipped app.
- Source in the repo, so a re-cut is a text edit, not a re-shoot.

---

## 6. WHAT I NEED FROM YOU

1. **Approve or edit the script** (§2) — specific lines, not "make it better".
2. **Runtime + aspect** — 82 s vertical (1080×1920) is my recommendation for
   APK-shareable promo. Or trim to 60 s?
3. **Voice** — I'll run an audition next; you pick.
4. **Music** — supply a track, or ship VO + sound design only?
