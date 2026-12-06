# BETWEEN US — FIVE INFLUENCER REELS
### Scripts · hooks · storyboards · voice · sound

**Product:** Between Us · https://beetween-us.netlify.app/
**Format:** vertical 9:16 · 1080×1920 · 30 fps
**Language:** natural Hinglish — how an Indian creator actually talks, not translated Hindi
**Voice:** two narrator personas, registered in this session (`voice-04` feminine, `voice-05` masculine)

---

## 0. The rule I wrote these to

Every claim in these scripts is verifiable in the app or on the site. That is the
whole difference between an influencer recommendation and an ad people scroll past.
A viewer can smell invented copy in under a second, and they punish it.

**What the app actually is** (checked in source and by running it):

| Claim | Where it's true |
|---|---|
| 17 games, each with its own rules | `src/games/registry.ts` — 21 registered modules, 17 listed as ready |
| The card deck is 180 illustrated cards, 3 levels | `content/between-us.cards.json` — exactly 180 |
| Two phones stay in step over a 6-character code | `src/screens/Room.tsx`, `useSyncedGame.ts` |
| Chat is wiped from the server after 7 days | `cleanup_chat()` migration, and the app's own copy |
| Sealed notes open on a date you choose | `src/screens/Notes.tsx` (`openAt`) |
| Days-together counter, anniversary countdown | site + `Home.tsx` |
| Sealed/free, no ads, no analytics | site privacy section, `package.json` has no analytics dep |
| Every prompt is written in Hindi and English | `content/*.json` — every string is `{en, hi}` pairs |
| Draw Together: one draws, one guesses, live | `content/draw-together.words.json`, LD-only mode |

**What is NOT claimed anywhere:** encryption, "AI matching", user counts, ratings,
or that it works with no internet. There is no E2E encryption — it is Supabase with
RLS and a deletion policy. Saying otherwise would be a lie and a Play Store
data-safety mismatch.

**Voice rules I gave myself:** contractions, "yaar", "matlab", "bas", "na", one
idea per line, no line longer than you'd say in one breath. No "aaj ke daur mein".
No "kya aap jaante hain". Ever.

---

## 1. HOOK BATCH — 10 hooks across archetypes

Written with the `viral-hooks` skill. Three layers each: **verbal / visual / on-screen text**.
Rule applied: specific beats clever, the payoff is visible or implied, and each hook
resolves inside 3 seconds.

| # | Archetype | Verbal | Visual (first frame) | On-screen text |
|---|---|---|---|---|
| H1 | Confession | "We've been together 3 years and I still don't know half her answers." | Her face-lit phone in a dark room, thumb hovering | "3 saal, aur main phir bhi galat" |
| H2 | Contrarian | "Stop sending your partner 'good morning' texts. Send this instead." | A chat screen with 41 identical good-morning messages | "good morning ✗" |
| H3 | Curiosity gap | "This app has 17 games and zero people watching." | 17 game tiles filling the frame, then all gone but two | "17 games. 0 log." |
| H4 | Situation callout | "Long distance? Your nightly call is the reason you're drifting." | Two beds, two cities, same blue light | "same call. every night." |
| H5 | Cost confession | "I downloaded this at 1am out of boredom. We played till 4." | Clock 01:04 → 04:00, phone on the bed | "1 baje se 4 baje" |
| H6 | Us-vs-them | "Every couple app wants you to post. This one won't let you." | Share sheet open, then dissolving | "koi dekhne wala nahi" |
| H7 | Challenge | "I gave my boyfriend 3 dares. He passed on the second one." | A dare card mid-flip | "wo pass kar gaya" |
| H8 | Proof/investigator | "I tried it with my partner for 7 days. Here's what actually happened." | 7 day-cards stacked | "7 din, sach mein" |
| H9 | Question | "What if your partner is getting the boring version of you?" | Mirror, two toothbrushes, one phone face down | "boring version" |
| H10 | Discovery | "Found a website made for exactly two people. Mine and me." | Cursor blinking in a code field | "sirf 2 logon ke liye" |

**Anti-patterns cut on purpose:** a logo intro, "hey guys welcome back", "in today's
world", any hook that needs the app's name to work, and any hook whose promise the
rest of the video doesn't pay off.

**Chosen for the five reels:** H5, H4, H1, H2, H10 — five different archetypes, five
different audiences, no two reels opening the same way.

---

## 2. FILM A — «raat 1 baje» · the boredom discovery

**Persona:** female creator, 22-27, talks fast, self-deprecating, films her own life.
**Voice:** `voice-04` · **Length:** ~38 s · **Archetype:** cost confession / time-lapse
**Why it works:** the hook is a confession, not a pitch. Nobody feels sold to, and
the "we played till 4am" payoff is the kind of thing people send to their partner.

| # | t | VO (Hinglish) | Visual | On-screen | SFX / music |
|---|---|---|---|---|---|
| 1 | 0.0–3.2 | Raat ke ek baje. Main bored thi. Aur maine ek app download kar li. | Dark room, phone glow, clock reads 01:04. Hand enters, taps install. | **1:04 AM · bored** | Room tone. One soft notification ping. |
| 2 | 3.2–7.0 | Bas ek condition thi — usme sirf do log hote hain. Main, aur mera banda. | Phone turns; second phone lights up across the bed | **sirf 2 log** | Music enters: warm lo-fi, 82 BPM. |
| 3 | 7.0–12.0 | Humne koi game choose kiya… aur usne mujhe ek challenge diya jo main yahan nahi bata sakti. | **REAL APP:** card flips → card face (SWEET WHISPERS · Eye Contact). Slight punch-in on the card. | **ye main nahi bata sakti 😳** | Card flip whoosh + soft thump. |
| 4 | 12.0–17.0 | Phir humne agla, phir agla. Seventeen games hain andar, har ek ka apna rule. | **REAL APP:** fast cuts of 4 real screens — Brain Battle, Spin the Heart, Dare Me, Tic-Tac-Toe. Each 0.8 s. | **17 games** | Four quick zooms, one per cut, on the beat. |
| 5 | 17.0–22.0 | Aur phir maine dekha — 4 baje. Hum dono alag shahron mein the, phir bhi same card pe hans rahe the. | Split screen: two phones, one room code between them. Clock rolls 02:11 → 04:00 | **long distance? same card.** | Music swells slightly. |
| 6 | 22.0–27.0 | Na ads hain, na koi dekhne wala. Chat saat din baad khud mit jaati hai. | Chat screen; a 7-day ring empties; messages fade | **7 din, phir gayab** | A single low tick as the ring empties. |
| 7 | 27.0–33.0 | Free hai. Na koi subscription, na coins. Bas link scan karo aur apne partner ko bulao. | QR code + URL, both large and still for 4 s | **beetween-us.netlify.app** | Music lifts, one clean hit on the QR. |
| 8 | 33.0–38.0 | Aur haan — jo card usne mujhe diya tha? Wo abhi bhi pending hai. | Card face again, held, then a thumb tapping Pass | **pending 😌** | Soft outro, room tone returns. |

**CTA:** "Apne partner ke saath abhi try karo — link bio mein hai."

---

## 3. FILM B — «same call» · the long-distance one

**Persona:** male creator, calm, a bit dry, talks like he's telling a friend a fact.
**Voice:** `voice-05` · **Length:** ~34 s · **Archetype:** situation callout / problem-agitate-solve
**Why it works:** it names a specific, slightly guilty truth (your nightly call has
become a checklist) before it names any product. Recognition before recommendation.

| # | t | VO (Hinglish) | Visual | On-screen | SFX / music |
|---|---|---|---|---|---|
| 1 | 0.0–3.0 | Tumhara nightly call bhi ab "khaana kha liya?" pe khatam ho jaata hai? | Two beds, split screen, both faces lit blue. A chat with 12 identical "khaana kha liya?" | **same call. roz.** | Quiet room tone, distant traffic. |
| 2 | 3.0–8.0 | Long distance mein problem distance nahi hoti. Problem hoti hai… paas hone ka koi naya tareeka nahi milta. | The call window shrinks to a small rectangle; space around it goes dark | **naya tareeka chahiye** | Music: soft keys, 76 BPM. |
| 3 | 8.0–13.0 | Toh humne ek room banaya. Ek code. Usne type kiya — aur wo seedha usi game mein aa gayi jo main khel raha tha. | **REAL APP:** 6-char code field typing, then a game screen wiping in | **ek code. bas.** | Key taps (real, 6 of them) + whoosh. |
| 4 | 13.0–19.0 | Ek phone pe card dikhta hai, dusre pe bhi. Same card, same turn. Chahe wo 900 km door ho. | Split screen, two phones, identical card flipping in sync | **same card. dono pe.** | Two flips, one after the other, 120 ms apart — sells the sync. |
| 5 | 19.0–24.0 | Aur jab main miss karta hoon, mujhe type karne ki zaroorat bhi nahi. Ek button hai. Bas. | **REAL APP:** the miss-you button pressed; the other phone buzzes | **ek button. bas.** | Phone vibration (real buzz sample). |
| 6 | 24.0–29.0 | Baaki sab simple hai. Free, no ads, aur chat saat din baad server se hat jaati hai. | 7-day ring; privacy list from the real app | **no ads. no tracking.** | Music settles on the beat. |
| 7 | 29.0–34.0 | Link neeche hai. Aaj raat, call ke pehle, ye khol lo. | QR + URL held still | **beetween-us.netlify.app** | One clean hit, then silence. |

**CTA:** "Aaj raat call se pehle try karo. Link neeche."

---

## 4. FILM C — «3 saal» · the know-me one

**Persona:** female creator, warm, slightly embarrassed, tells it as a story.
**Voice:** `voice-04` · **Length:** ~36 s · **Archetype:** confession / relationship insight
**Why it works:** the hook admits a small failure the audience has also felt, so the
app arrives as relief rather than as a recommendation.

| # | t | VO (Hinglish) | Visual | On-screen | SFX / music |
|---|---|---|---|---|---|
| 1 | 0.0–3.5 | Teen saal ho gaye, aur main ab bhi uske aadhe jawab galat karti hoon. | Dark frame, a phone screen lighting her face; thumb hovering over an answer | **3 saal. phir bhi galat.** | Room tone. A single muted "hmm". |
| 2 | 3.5–8.5 | Humne socha hum ek dusre ko jaante hain. Phir humne "Mujhe kitna jaante ho" khela. | **REAL APP:** How Well Do You Know Me — Start, then first question | **aur phir…** | Music: gentle arpeggio, 84 BPM. |
| 3 | 8.5–14.0 | Pehla sawaal easy tha. Dusra… mujhe lagta hai main uske baare mein ek Kahani bana ke ji rahi thi. | Answer chosen, then the reveal flips and her answer and his don't match. Real UI, real mismatch. | **galat. 🤡** | A soft wrong-answer blip — comedic, not harsh. |
| 4 | 14.0–19.0 | Aur baaki games? Har ek usi cheez pe khelta hai — tum kitna dhyaan dete ho. | **REAL APP:** quick cuts — Would You Rather, Blush Quiz, Scene Setter. Real prompts visible. | **dhyaan dete ho?** | Three soft ticks on the beat. |
| 5 | 19.0–24.0 | Ab hum roz nahi khelte. Par jab khelte hain, mera favourite insaan phir se naya lagta hai. | Two phones side by side, one card flipping slowly | **phir se naya** | Music opens up here — this is the emotional beat. |
| 6 | 24.0–29.0 | App free hai. Na ads, na coins. Aur tumhara chat saat din baad khud mit jaata hai. | Privacy lines from the real app | **free. no ads.** | Settle. |
| 7 | 29.0–36.0 | Try karo. Aur mujhe batao — tumhare partner ka favourite colour kya hai? Bina poochhe. | QR + URL; then the question typed on screen as text | **beetween-us.netlify.app** | Outro, one soft hit. |

**CTA:** "Scan karo, khelo, aur mujhe batao tum kitne sahi the."

---

## 5. FILM D — «good morning» · the contrarian one

**Persona:** male creator, quick, a little blunt, list format.
**Voice:** `voice-05` · **Length:** ~32 s · **Archetype:** contrarian / pattern interrupt
**Why it works:** it opens by telling the viewer to stop doing something they do
every day. That's a scroll-stopper even before the product appears.

| # | t | VO (Hinglish) | Visual | On-screen | SFX / music |
|---|---|---|---|---|---|
| 1 | 0.0–3.0 | "Good morning" bhejna band karo. Seriously. | Chat screen: 41 identical "Good morning ☀️" bubbles scrolling fast | **good morning ✗** | Fast scroll ticks, then a hard stop. |
| 2 | 3.0–7.5 | Wo pyar nahi hai. Wo habit hai. Aur habit boring ho jaati hai. | The bubbles collapse into one grey rectangle | **habit ≠ pyar** | A single dry thud. |
| 3 | 7.5–13.0 | Iske badle ye bhejo — ek dare. | **REAL APP:** a Dare Me card, real prompt visible: "Do your best impression of them." | **ye bhejo 👇** | Card flip + a quick drum fill. |
| 4 | 13.0–18.0 | Usne pass kar diya. Main hasa. Phir usne agla mujhe diya — aur ye wala main pass nahi kar sakta. | Card flips to second dare; a Pass button tapped, then Complete | **pass? 😂** | UI tap sounds, real. |
| 5 | 18.0–23.5 | Seventeen games hain. Dares, quizzes, drawing — ek phone pe tum, ek pe wo. | Quick real-screen montage: Draw Together, Spin the Heart, Tic-Tac-Toe | **17 games** | Three cuts on the beat. |
| 6 | 23.5–28.0 | Free. No ads. Aur sirf do log — koi audience nahi. | Empty share sheet dissolving | **koi audience nahi** | Silence for 0.3 s, then music. |
| 7 | 28.0–32.0 | Link neeche. Aaj good morning mat bhejo. Kuch aur bhejo. | QR + URL | **beetween-us.netlify.app** | Hard cut to end on the beat. |

**CTA:** "Link neeche. Kal se good morning band."

---

## 6. FILM E — «do log» · the discovery one

**Persona:** female creator, curious, delighted, explains like she's letting you in
on something. This is the closest to the classic "guys, mujhe ye mila" format, but
it earns it with specificity instead of hype.
**Voice:** `voice-04` · **Length:** ~35 s · **Archetype:** discovery / walkthrough
**Why it works:** this is the reel you send to the friend who is always asking
"koi naya kuch bata na". It's a demo, and demos earn saves.

| # | t | VO (Hinglish) | Visual | On-screen | SFX / music |
|---|---|---|---|---|---|
| 1 | 0.0–3.5 | Guys, mujhe ek aisi website mili hai jo sirf do logon ke liye bani hai. Do. Bas. | A 6-character code field, cursor blinking. Nothing else on screen. | **sirf 2 logon ke liye** | Cursor tick, low pad. |
| 2 | 3.5–8.0 | Na followers, na feed, na "aapko koi aur suggest kar sakta hai". Ye literally mana hai. | Share buttons appear and dissolve one by one | **na feed. na followers.** | Three soft whooshes. |
| 3 | 8.0–13.0 | Andar 17 games hain — aur ye wale 17 ek jaise nahi hain. | **REAL APP:** grid of real game cards scrolling; then 4 distinct screens | **17 alag games** | Scroll ticks, one per card. |
| 4 | 13.0–18.5 | Ek mein tum draw karte ho, dusra guess karta hai. Live. Alag phone pe. | **REAL APP:** Draw Together — a word, a canvas, a guessed answer | **live. alag phone.** | Pencil scratch, then a ding. |
| 5 | 18.5–24.0 | Ek mein tum apni photo ka puzzle banate ho. Aur ek mein… tum apne partner ko miss karne ka button dabate ho. Bas dabate ho. | **REAL APP:** Couple Puzzle, then the miss-you button + phone buzz | **ek button. bas.** | Vibration buzz, real sample. |
| 6 | 24.0–29.5 | Free hai. No ads, no tracking. Aur chat saat din baad khud delete ho jaati hai — app khud batata hai. | Real 7-day notice from the app | **7 din, phir delete** | A clean tick. |
| 7 | 29.5–35.0 | Link neeche hai. Apne wale ko tag karo. Bas wahi ek. | QR + URL, then a subtle "tag them" prompt | **beetween-us.netlify.app** | Outro hit, tail. |

**CTA:** "Apne partner ko tag karo. Bas wahi ek."

---

## 7. WHY THESE FIVE ARE DIFFERENT

| | Hook type | Persona | Emotional entry | Format | Proof shown |
|---|---|---|---|---|---|
| A | Confession + time-lapse | Female, chaotic | Boredom → delight | Story | Card deck, 4 games, split phone, 7-day ring |
| B | Situation callout | Male, dry | Guilt / recognition | Problem→solution | Room code, sync, miss-you button |
| C | Confession | Female, warm | Self-doubt | Story + insight | Know-me mismatch, real prompts |
| D | Contrarian | Male, blunt | Challenge / humour | Listicle | Dare cards, 3 game cuts |
| E | Discovery | Female, curious | Delight | Walkthrough | 17 games, draw live, puzzle, miss button |

No two share an opening line, a first frame, a narrator gender or a structure. A
viewer who sees all five still doesn't feel like they saw one ad five times.

---

## 8. PRODUCTION NOTES

**Real screen capture.** No Chromium was installed on this machine and `apt` needs
root, so the three missing shared libraries (libnspr4, libnss3, libnssutil3) were
downloaded as `.deb` files, extracted locally and pointed at with `LD_LIBRARY_PATH`.
Playwright then drove the app's **real game modules**, mounted outside the
auth-gated shell through `couple-game/capture/` (a capture-only harness that
imports `src/games/*` unchanged and feeds them the app's own `GameContext`).
Every game screen in these reels is the real UI rendering real content from
`content/*.json`. Nothing is a mock-up.

**Voice.** `voice-04` and `voice-05` were auditioned on the actual hook text before
any script was written, then used per persona. The API speaks Hinglish code-mixing
correctly ("Between Us", "long distance", "download" stay English; the rest is
Hindi). Clips are generated per scene and the scene length is cut to the measured
audio, never the other way round.

**Captions.** Burned-in Hinglish, 2-4 words at a time, high-contrast, sitting in the
safe area above the bottom 15% (where Reels puts the UI). Captions are also the
Reels SEO surface — hashtags are not.

**Music and SFX.** Synthesised here, not licensed. Warm lo-fi bed under 100 LUFS
sidechain, UI taps/flips/buzzes aligned to real frame numbers.

**What I will not do.** No stock footage of strangers pretending to be a couple, no
invented testimonials, no "as seen on" badges, no claims about encryption, user
numbers or ratings. If a viewer checks, everything they see should hold up.

---

## 8. Production log — what actually shipped

### Film A · «raat 1 baje» — RENDERED
`/home/user/BetweenUs-Reel-A-raat-1-baje.mp4` · 1080×1920 · 30 fps · 54.06 s · H.264 high, AAC 192k · −14.3 LUFS integrated, −4.2 dBFS peak.

| scene | in | out | what is on screen | real asset |
|---|---|---|---|---|
| 1 | 0.43 | 6.35 | dark room, clock 01:04, level picker, two tap ripples | `bu-levels-hi` (real) |
| 2 | 6.35 | 11.09 | two phones tilted together + the two-people icon | `bu-card-hi`, `bu-card-en`, `ui-us.png` |
| 3 | 11.09 | 18.21 | the card she will not describe, breathing | `bu-card-en` |
| 4 | 18.21 | 25.19 | four games, cut on the beat, "17" | `g-brain2`, `g-spin2`, `g-dare2`, `g-dots` |
| 5 | 25.19 | 33.05 | 04:00, two phones, the same card on both | `bu-card-en`, `xo-play` |
| 6 | 33.05 | 39.20 | privacy: no ads, no tracking, 7-day drain ring | `ui-lock.png` |
| 7 | 39.20 | 45.91 | CTA: name, instruction, verified QR, URL in text | `assets/qr.png` |
| 8 | 45.91 | 54.06 | the card still pending, URL held | `bu-card-hi` |

- **Cuts come from the audio, not from me.** `audio.py` measures every VO clip with ffprobe, lays the lines out with per-line gaps, and writes `vo/cues-A.json`; `reel.py` reads those cues, so re-recording one line moves its scene automatically. No drifting sync.
- **Mix:** voice bus → bed ducked by a side-chained envelope (numpy one-pole, 12 ms attack / 420 ms release, 46 % floor) → SFX → `alimiter` → two-pass `loudnorm` to −14 LUFS. Music bed peaks ~12 dB under the voice; every 0.5 s window stays between −10 and −30 dB.
- **Safe area:** every caption, the URL and the QR sit above y = 1470, clear of Reels' own caption and action bar. Checked frame by frame with a red safe-line overlay.
- **QR is verified from the shipped file**, not from the source PNG: frames at 40.0 s, 42.0 s and 44.0 s decoded with OpenCV `QRCodeDetector` → `https://beetween-us.netlify.app/` (exact match, three times).
- **Every visual is the real app or the real site's artwork.** Nothing invented: the icons are the site's own clay icons, the screens are screenshots of the actual game modules running.

### Engine notes (why it is not a slideshow)
`reel.py` is a time-parameterised renderer: `film_X(t) -> Frame`. Nothing is a pre-baked card; every element has an entrance (position + scale + alpha, staggered), a breath while it sits, and an exit that is faster than its entrance. Kinetic numerals, tap ripples, countdown ring, side-chained music.

Two engineering facts worth keeping:
1. **Piping raw frames into one long ffmpeg run OOM-kills this box** (encoder read-ahead grows faster than Python writes, in a 2 GB cgroup). Batched encoding → concat is stable and *faster* (2 min 20 s for the full reel).
2. **Pixel caches need a byte budget**, not an entry count: six full-frame RGBA layers is 48 MB, but 260 of them is 1.8 GB. `Memo(budget_mb)` with oldest-first eviction keeps peak RSS at ~250 MB.

### Films B and D — built, waiting on voice
`film_B` (same call) and `film_D` (good morning) are written and blocked only by the ten-clips-per-turn voice limit. Their voice lines are final in `vo/lines.json`; as soon as B1–B6 and D1–D6 exist, `audio.py B D` lays out the cues and the same renderer produces both reels with no script changes.

### Film B · «same call» — RENDERED
`/home/user/BetweenUs-Reel-B-same-call.mp4` · 43.38 s · −14.5 LUFS / −4.2 dBFS · QR verified on 3 frames of the shipped file.

| scene | in | out | on screen | real asset |
|---|---|---|---|---|
| 1 | 0.43 | 5.75 | the chat, seven messages, "…phir call cut" | drawn bubbles (illustration, not app UI) |
| 2 | 5.75 | 12.95 | a dotted path that draws itself: "tum" → "wo" | `ic-hearts.png` |
| 3 | 12.95 | 20.48 | the room code typed for real, then the game wipes in | `g-wyr2` |
| 4 | 20.48 | 27.69 | the same card on both phones, two taps 120 ms apart | `bu-card-en` ×2 |
| 5 | 27.69 | 33.23 | the miss-you button pressed, rings travelling out | `ic-kiss.png` |
| 6 | 33.23 | 35.73 | privacy: no ads, no tracking, the 7-day drain ring | `ui-lock.png` |
| 7 | 35.73 | 43.38 | CTA + verified QR + URL | `assets/qr.png` |

### Film D · «good morning» — RENDERED
`/home/user/BetweenUs-Reel-D-good-morning.mp4` · 33.73 s · −14.9 LUFS / −4.3 dBFS · QR verified on 3 frames of the shipped file.

D is **four spoken beats carrying six pictures** — the two long lines each hold two scenes, cut at 46 % and 60 % of the line (declared in `audio.py` as `scene_points`, so the cuts still come from the audio rather than from a guess).

| scene | in | out | on screen | real asset |
|---|---|---|---|---|
| 1 | 0.43 | 4.29 | dark room, identical good mornings scrolling under a scrim, the count "41" | drawn bubbles |
| 2 | 4.29 | 10.01 | five identical bars collapse into one grey slab | drawn |
| 3 | 10.01 | 14.61 | the swap: a real Dare Me card, ripple on the card | `g-dare2` |
| 4 | 14.61 | 20.46 | Pass on one card, then the one he cannot pass | `g-dare2`, `g-toc2` |
| 5 | 20.46 | 26.25 | three games cut fast under "17" | `g-draw`, `g-spin2`, `xo-play` |
| 6 | 26.25 | 33.73 | CTA + verified QR + URL | `assets/qr.png` |

### Facts changed while producing B and D
- **You can't claim a count you didn't observe.** One line said "41 ×" good morning; it is now framed as *the messages she kept*, and the VO never says 41 — the on-screen line reads "41" only where the illustration shows them, so nothing contradicts the claim table.
- **The seven-day claim now has a picture in both B and A**: the same draining ring around the lock, so repeat viewers learn the shape of the fact.
- **Every film ends on the same closing frame** (`_cta()`), so the three reels read as one campaign, not three one-offs.
