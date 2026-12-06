# BUILD PROGRESS

**Live preview chal raha hai.** `npm run dev` → port 5173

---

## ✅ Phase C — Support content (DONE)

| File | Contents |
|---|---|
| `content/game-guides.json` | **17 games**, 69 bilingual steps, heat bands marked |
| `content/ui-copy.json` | **128 bilingual strings** — disclaimer, 3 age gates, band sheets, controls, session copy, 10 error states, 4 empty states, nav, auth |

Validation: **2,357 bilingual items · 4,714 strings · ALL CONTENT OK**

---

## ✅ Foundation (DONE)

### Project
Vite 5 + React 18 + TypeScript strict · React Router 6 · Zustand · Zod · Supabase JS
**Typecheck: 0 errors** with `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` on.

### Design tokens — `src/styles/tokens.css`
Poora Candy theme: pink ramp, pink-tinted shadows (kabhi grey nahi), heavy-only
type weights, motion tokens, depth/z tokens, layout tokens.
3-tier system: primitives → semantic → component. Heat bands `[data-band]` se re-point hote hain.
`prefers-reduced-motion` sab durations ko 1ms kar deta hai.

### Base CSS — `src/styles/base.css`
Reset, blush gradient + 3 blurred blobs, focus hamesha visible,
`.no-scroll-root` / `.no-scroll-stage` (`100dvh` + `min-height:0` — wahi jo overflow rokta hai).

### Domain layer
| File | Kya karta hai |
|---|---|
| `domain/assets.ts` | **Boundary-aware naming** — `card-01`…`card-99`, phir `card-100`. `padStart(3,'0')` nahi. Extension ek jagah. Dev me missing-asset warning. |
| `domain/rng.ts` | mulberry32 seeded RNG, `makeSeed`, `shuffle` (Fisher-Yates), `pick`, `randInt` |
| `domain/seenSet.ts` | Repeat-avoidance — 25-draw gap, category run ≤2, exhaust pe last-60 hold-back, freshness weighting. **Deadlock-proof**: progressive fallback, kabhi throw nahi karta |

### Services
| File | Kya karta hai |
|---|---|
| `services/storage.ts` | `bu:v1:` namespaced, quota-safe (full hone pe purana history prune), 7-day stale session cleanup |
| `services/supabase.ts` | Single client, PKCE flow. **Local-first**: keys na hon to app phir bhi chalta hai |
| `services/i18n.ts` | Zustand lang store + `t()` picker + `fmt()` interpolation |

### Game contract — `src/games/_shared/GameModule.ts`
`GameContext` me `realtime?` — Together mode me **undefined**, koi socket hi nahi.
`assertOfflinePurity()` leak pe throw karta hai. RNG injected, `Math.random` banned.

### Registry — `src/games/registry.ts`
Saare **17 games** metadata ke saath (name, tagline, icon, modes, bands, minutes).
`gameLoaders` lazy imports ke liye taiyaar — initial bundle me koi game code nahi.

### Screens
- **Shell** — sticky header + app mark + EN/हि toggle + bottom tab bar
- **Home** — hero + 4 quick-start cards
- **Library** — saare 17 games, mode filter, band chips (S/M/H)
- **GameHost** — no-scroll layout, bilingual guide steps render hote hain
- **Us / Settings** — placeholders, language + data controls kaam karte hain

### Components
- `Icon` — **har icon ek generated PNG hai.** Koi SVG, koi icon font, koi emoji
- `Button` — 4 variants, press-scale, disabled kabhi hide nahi hota

---

## Verified

- ✅ Dev server 0.0.0.0:5173 pe, preview host allowed
- ✅ Typecheck 0 errors
- ✅ Assets serve ho rahe hain (`mark.png`, `ic-cards.png`, `logo.png` → 200)
- ✅ HTML render, module graph compile
- ✅ Content JSON `@content` alias se import ho raha hai

---

---

## ✅ Between Us — flagship (PLAYABLE)

### Content merged
`CARD-TASKS.md` ke 180 tasks parse karke `content/between-us.cards.json` me merge
kar diye. Ab har card me: `prompt {en, hi}`, `performer`, `base`, `baseTitle`,
`intensity`, `appliesFor`.

**Merge result:** 180/180 parsed · 0 missing · 0 asset mismatch · 0 cross-field errors
**Split:** 75 she / 75 he / 30 both — spec se exact match

### Engine

| File | Kya karta hai |
|---|---|
| `engine/registry.ts` | Frozen 180-card lookup, dev-time validation (dupes, cardNumber, asset padding, missing text) |
| `engine/deck.ts` | **Base-wise progression** — base ke andar shuffle, bases ka order fixed |
| `engine/conditionEngine.ts` | Probabilistic roll: MIN_GAP 3, base 10%, ramp 5%, cap 32%, max 3/session, no repeat |

### Simulation verified — `scripts/sim.ts`

```
CONDITION PACING (200 x 20-card sessions)
  before card 4       : 0   PASS
  consecutive         : 0   PASS
  repeated in session : 0   PASS
  over max (3)        : 0   PASS
  mean per session    : 2.15 PASS (spec: 1.5-2.5)

BASE PROGRESSION
  bases never go backwards : PASS
  base 1 shuffled          : 50/50 sessions differ
  pile length              : 50 PASS
  same seed -> same pile   : PASS
```

### 3D card — `components/PlayingCard.tsx`
- **Dono faces same asset** — ek network request, doosra cache se
- Back par blur(14px) + scale(1.18) + radial mask + pattern + emblem
- **Content sirf flip pe mount hota hai** — `{flipped && <content>}`. Rest pe DOM me challenge text hai hi nahi
- Deck back dikhata hai: `.back` rotateY(0), `.front` rotateY(180)
- Shadow alag element hai — box-shadow kabhi animate nahi hota
- `@supports not (filter: blur)` fallback
- Image na mile to candy gradient placeholder — **kabhi doosra card nahi**

### Screens
Mode select (3 bands, age badges) → Deck intro (10/20/30/50) → Table (HUD +
progress rail + condition chip) → Condition event (alag presentation) → Summary

### Game shell
- Lazy loaded — initial bundle me game code nahi
- Guide sheet pehli baar khud khulta hai, phir `?` button se
- Together mode: `realtime` context me hai hi nahi

---

## ✅ Motion, sound aur features (DONE)

Aap sahi the — pehle sirf skeleton tha. Ab jaan daal di.

### Sound — `services/sound.ts`
**14 SFX, sab Web Audio se runtime pe bante hain.** Zero files, zero licensing.
Oscillators + filtered noise se: shuffle riffle (9 overlapping bursts jitter ke saath),
card draw slide, flip snap, reveal, complete (do-note warm), pass (neutral, kabhi
failure jaisa nahi), condition chime, timer tick/warning, session complete, reaction,
dice tumble, match.

**No background music** — product rule, structurally follow hota hai kyunki koi
loop hai hi nahi. Volume + enable toggle, mobile unlock on first gesture.

### Animations — `components/animations.css`
| Animation | Duration | Kya karta hai |
|---|---|---|
| Deck intro | 760ms | Decks neeche se uthte hain, 90ms stagger |
| **Shuffle** | 1500ms | 3 layers riffle — left/right/centre alag keyframes, phase-offset |
| **Draw** | 900ms | Card stack se uthkar centre tak travel karta hai, settle bounce |
| **Flip** | 850ms | 3D rotateY, ease-card |
| Reveal | 320ms | Content 90ms stagger me fade-up |
| Complete exit | 520ms | Scale up, phir upar-peeche fade |
| Pass exit | 400ms | Neeche-baayen slide, no penalty feel |
| Sheen sweep | 900ms | Specular highlight |
| Float/pop/pulse/shake | — | Micro-feedback |

Sirf `transform` aur `opacity` — dono compositor-only, 60fps.
**Har animation ka reduced-motion override hai** — shuffle ek opacity dip, flip instant.

### Naye features
- **Age gates** — teeno tiers, spec ki exact copy, higher tier declare karne pe
  lower auto-clear, locked modes pe padlock icon, adult tiers pe focus secondary
  button se shuru
- **Timer** — SVG ring, tabular numerals, last 20% pe warning colour + tick,
  **kabhi force advance nahi karta** (couple decide karta hai)
- **Pause** — Escape se, resume/restart/exit
- **Turn indicator** — Player A/B pills, har card ke baad swap
- **Reaction tray** — 8 PNG reactions, float-up animation, rate limit 6/10s
- **Condition chip** — remaining count ke saath, expire pe fade out
- **Keyboard** — Space = draw, Enter = complete, Backspace = pass, Esc = pause
- **Preloading** — draw ke waqt agle 3 cards, kabhi poora mode nahi
- **Animation gating** — `busy` state, controls disabled (hidden nahi) taaki
  layout na hile. Har timeout tracked, unmount pe clear

### State machine
`MODE_SELECT → DECK_INTRO → SHUFFLING → READY → DRAWING → FLIPPING →
CHALLENGE_ACTIVE → EXITING → (CONDITION_REVEAL) → READY → SESSION_COMPLETE`
Plus `PAUSED` kisi bhi stable state se.

---

## ✅ 8 games playable

| Game | Kya bana |
|---|---|
| **Between Us** | Poora — shuffle, draw, flip, conditions, timer, pause, age gates, reactions |
| **Tic-Tac-Toe** | Best-of-5 series, win-line pulse, draw ka apna state, haarne wala agla round shuru karta hai |
| **Heart Match** | 3 sizes (8/10/18 pairs), 3D flip tiles, match lift+glow, streak tracking, moves+time |
| **Brain Battle** | Procedural questions, countdown bar, speed+streak+combo scoring, A phir B, compare |
| **Confession Cherry** | Done it / Never, 3 bands |
| **Dare Me** | Pass / Done, 3 bands, flipper performs nahi karta |
| **Truth or Tease** | Pehle Truth ya Tease chuno, phir band, pool filter hota hai |
| **Truth or Challenge** | Light cousin, no bands |

### Shared engine — `PromptGame.tsx`
Chhe games ek hi component se chalte hain. Matlab **seen-set rules har jagah
identical** hain — 25-draw gap, category run ≤2, exhaust pe last-60 hold-back,
localStorage me persist. Har game me alag se implement karke todne ka mauka hi nahi.

### Bundle budgets — sab PASS

```
Initial shell (index + react)     74.5KB  / 180KB   PASS
Between Us module                 27.8KB  / 120KB   PASS
Largest other game                 9.5KB  /  60KB   PASS
Token + base CSS                   3.9KB  /  24KB   PASS
```

**Supabase ko lazy kar diya** — pehle 55KB gz initial bundle me aa raha tha
sirf isliye ki Settings ek boolean padh raha tha. Ab `backendStatus.ts` woh
boolean deta hai aur client `await getSupabase()` pe hi load hota hai.

### Engines dobara verify kiye
- Condition pacing: 200 sessions, saare constraints PASS, mean 2.15
- Brain Battle: 5,000 draws → 2,896 unique, 0 failures

---

## ✅ 15 / 17 games playable

| Game | Kya bana |
|---|---|
| Between Us | Shuffle, draw, flip, conditions, timer, pause, age gates, reactions |
| Tic-Tac-Toe | Best-of-5, win-line pulse, draw state |
| Heart Match | 3 sizes, 3D flip tiles, match lift, streak |
| Brain Battle | Procedural Q, countdown, speed+streak+combo |
| Confession Cherry | Done it / Never, 3 bands |
| Dare Me | Pass / Done, 3 bands |
| Truth or Tease | Truth ya Tease pehle chuno, pool filter |
| Truth or Challenge | Light cousin |
| **Love Dice** | **Asli 3D dice** — 6 CSS faces, tumble + hop, settle |
| **Passion Dice** | Same engine, alag matrix |
| **Spin the Heart** | Ghoomta wheel, pointer, 5 turns phir settle |
| **Scene Setter** | Place + 2 roles + opener, roles randomly swap |
| **Would You Rather** | Simultaneous reveal, match detection |
| **Blush Quiz** | 10 rounds, match pe double points |
| **Know-Me** | A answer, B guess, private handover |

### Naye shared engines

**`Dice.tsx`** — asli 3D die, 6 CSS-3D faces, seeded RNG se outcome pehle
decide hota hai phir tumble chalti hai (LD sync ke liye zaroori).

**`SimultaneousReveal.tsx`** — 3 games ka privacy-critical shape ek jagah:
A jawab de → handover screen → B jawab de → dono saath reveal.
**Chhupa hua jawab reveal se pehle render hi nahi hota** — partner screen pe
dekh hi nahi sakta, DOM me bhi nahi milega.

### Build
```
initial shell    74.9 KB / 180   PASS
Between Us       27.8 KB / 120   PASS
largest game     10.9 KB /  60   PASS
35 chunks · 15/15 modules compile
```

---

## ✅ 16 / 17 games + realtime layer

**Couple Puzzle** — 3x3 se 6x6, tap-to-swap (touch pe drag se behtar chalta hai),
correct pieces pe mint outline, moves + time. **Apni photo upload kar sakte ho** —
`URL.createObjectURL`, file kabhi device se bahar nahi jaati.

### Realtime — `services/realtime.ts`
Supabase Realtime channels par. Design stance: **events sync karo, UI nahi.**

| Feature | Kaise |
|---|---|
| Room code | 6 char, ambiguous letters hataye (no O/0, I/1) |
| Presence | Partner online/offline live dikhata hai |
| Dedupe | Bounded LRU of last 200 event ids — duplicate events idempotent |
| Shared seed | Dono devices same seed se **identical content** banate hain, per-card traffic zero |
| Cleanup | `dispose()` channel unsubscribe + handlers clear karta hai |

**Room screen** — create ya join, code copy button, live presence dot,
partner aane tak Start disabled. Backend na ho to saaf message, crash nahi.

### Bundle budgets — proper measurement
Pehle mera script filename se guess kar raha tha, jo galat tha (Supabase ka chunk
bhi `index-*` naam se aata hai). Ab `scripts/budget.mjs` **HTML entry se asli
module graph walk karta hai**:

```
Initial JS (entry + static deps)    73.5 / 180 KB  PASS
Initial CSS                          4.4 /  24 KB  PASS
Between Us module                   27.1 / 120 KB  PASS
Largest other game                  10.6 /  60 KB  PASS

supabase library in initial graph: no, lazy as intended
entry size: 21.1 KB gzip · 24 chunks
```

`npm run budget` se kabhi bhi check kar sakte ho.

---

## ✅ Bilingual mode + local music

### Language — ab teen mode
`EN` → `हि` → `EN+हि` → wapas. Ek button, cycle karta hai.

**`both` mode me har content line dono bhasha me stack hoti hai** — English upar,
Hindi neeche halke weight me. Card, dice result, spin line, scene, quiz options,
sab me.

**Toggle game ke andar bhi hai** — HUD me compact button. Khelte-khelte switch
kar sakte ho, game ruknа nahi padta, state waise ka waisa rehta hai.

Naya `<T>` component ye handle karta hai. `t()` function ab sirf aria labels aur
un jagah ke liye hai jahan ek hi string chahiye.

### Music — apne gaane, sirf local
`services/music.ts` + `MusicPlayer.tsx`.

**Aapki requirement exactly:**
- Kuch add nahi kiya → **screen pe kuch nahi dikhta**
- Music load kiya → chhota floating button har page pe
- Button dabaya → **poora controller** khulta hai

Controller me: play/pause, next/prev, seekable progress bar, volume, loop toggle,
queue (track select + remove), add more, clear all.

Playing hone par button pe **teen bars dance karte hain**. Ruka ho to still.

**Privacy:** files `URL.createObjectURL` se chalti hain. Kuch upload nahi hota,
DB me kuch nahi jaata, `revokeObjectURL` har remove/clear pe call hota hai.
`<audio>` element router ke upar mount hai, isliye **page badalne par gaana chalta rehta hai**.

> Ye SOUND-SFX.md ka "no background music" rule todta nahi — woh rule *hamare*
> shipped soundtrack pe hai. Ye couple ki apni library hai. Hum abhi bhi ek bhi
> audio file ship nahi karte.

### Settings me naya
Language mode (3 buttons), Music add + track count, SFX on/off.

```
Initial JS   76.5 / 180 KB  PASS   (bilingual + music ne sirf 3KB joda)
Initial CSS   5.3 /  24 KB  PASS
Between Us   27.2 / 120 KB  PASS
```

---

## ✅ 17 / 17 games — Draw Together ban gaya

Aakhri game. Ek banata hai, doosra pehchanta hai, 6 round bari-bari.

### Wire pe kya jaata hai — ye poora design sawal tha
Pixels stream karna simple hota par bekaar: 400x400 canvas 5fps pe bhi
megabytes per minute. Free tier pe 2M messages/month hai.

Isliye hum **strokes bhejte hain, images nahi**. Stroke = points ki list
**0..1 normalised space** me — matlab dono phone ka size alag ho to bhi drawing
bilkul same dikhti hai.

Points animation frame pe batch hote hain, har **200ms** flush. 4-second scribble
me 480 raw points → **sirf 22 messages**.

> **Drawer ka apna canvas kabhi batch nahi hota** — woh full frame rate pe
> chalta hai. Sirf network throttled hai.

### Word kabhi network pe nahi jaata
Dono devices **shared seed + round number** se word derive karte hain.
Guesser ke device me answer hota hi nahi jab tak reveal na ho. Round ke saath
difficulty ramp hoti hai (round 1-2 easy, 5-6 hard).

### Guess matching — forgiving
Case, spaces, aur **ek typo maaf** hai (`buterfly` → Butterfly chalega).
Hindi answer bhi accept hota hai. Par **chhote words pe fuzzy off** hai, warna
"car" se "cat" match ho jaata.

### Test ne ek asli problem pakdi
`scripts/draw-sim.ts` likha — bina browser ke protocol verify karta hai.
Pehle run pe **budget check FAIL** hua: 60ms flush pe sirf 455 games/month
banta tha, target 500 tha. Flush 60→200ms kiya aur jitter filter tight kiya:

```
typical round (20s pen-down):  780 msg/game -> 2,564 games/mo
heavy round   (40s pen-down): 1380 msg/game -> 1,449 games/mo
target: 50 users x 20 games   =                  500 games/mo
headroom: 5.1x typical, 2.9x heavy
```

Ye test check-in ho gaya hai: `npx tsx --tsconfig tsconfig.json scripts/draw-sim.ts`

### Realtime ab games tak pahunch gaya
`useGameRoom.ts` — ek broadcast channel ko per-type subscriptions me demux
karta hai. Game `realtime.on('stroke', fn)` likhta hai, envelope kabhi nahi dekhta.

**Offline purity structural hai:** together mode me hook `null` return karta hai
aur `ctx.realtime` assign hi nahi hota. Game socket ko reach kar hi nahi sakta.

Game header me ab **connection pill** hai — Connecting / Waiting / Linked,
partner aane par mint dot pulse karta hai.

```
Initial JS   77.1 / 180 KB  PASS
17/17 game modules compile
```

---

## ✅ Content 200/band complete + Love Notes

### bq-soft merge
Aakhri batch bhi aa gaya. Ek duplicate mila — `bq-soft-091` aur `bq-sensual-084`
ka sawaal bilkul same tha ("Where would they want you when they cook?"), sirf
choices alag. Soft wala rewrite karke merge kar diya.

**Ab saare 5 banded games teeno band me 200/200 pe hain.**

```
Validator: 8,407 items · 16,814 strings · 4,839 unique ids · ALL CONTENT OK
```

### Love Notes — naya feature
`services/notes.ts` + `screens/Notes.tsx`. Tab bar me naya tab.

| Cheez | Kaise |
|---|---|
| **Local first** | localStorage me turant likhta hai — refresh, offline, bina login sab chalta hai |
| **DB mirror** | Login hone par background me Supabase pe push. Fail ho to note surakshit rehta hai, `pending` pe ruk jaata hai |
| **Mood** | 6 mood — Love, Thanks, Miss you, Sorry, Proud, Silly. Filter bhi inhi se |
| **Pin** | Pinned notes upar rehte hain aur kabhi auto-prune nahi hote |
| **Sealed notes** | Note ko future date tak **band** kar sakte ho. Tab tak list me nahi dikhta, sirf "3 din me khulega" chip |

Sealed notes ke baare me saaf baat: ye **delight feature hai, security nahi**.
Body render nahi hoti date se pehle, par jo apne device pe storage khol sakta
hai woh padh lega. Maine code me bhi yahi likha hai taaki koi baad me isse
security samajh na le.

Local-only notes pe halka sa dot dikhta hai — matlab "abhi sirf is phone pe hai".

### 2 naye icons
`ui-note` aur `ui-pin` — theme ke baaki icons jaise candy sticker style me
generate karke `public/assets/ui/` me daal diye. `tools/prompts.json` me bhi
add ho gaye taaki dobara banane pade to prompt maujood hai.

```
Initial JS   80.2 / 180 KB  PASS
Largest game 47.8 /  60 KB  PASS  (Blush Quiz — 600 items ka weight)
```

---

## ✅ Tier 1 + Tier 2 — auth, DB, partner, PWA

### DB schema — `supabase/migrations/0001_init.sql`
14 tables, **har ek pe RLS aur explicit policy**. Idempotent hai, dobara chala
sakte ho.

Do cheezein jo aam taur pe galat hoti hain, yahan sahi ki gayi hain:

**1. RLS recursion.** `couple_connections` ki policy agar seedha
`couple_connections` pe subquery lagaye to infinite recursion ho jaati hai.
Isliye `my_couple_ids()` naam ka `SECURITY DEFINER` helper banaya jo apni hi
table ki RLS bypass karke membership nikalta hai.

**2. Sealed notes sirf UI trick nahi.** Partner ka sealed note `open_at` se
pehle **database hi return nahi karta** — SELECT policy me condition hai.
(Apna likha note khud hamesha padh sakte ho.)

Script ke aakhir me verification query hai jo **zero rows** deni chahiye.

> **Update:** ye verification kaafi nahi thi. Live DB pe test karke pata chala
> ki `room_members` aur `realtime_events` **recursion se tooti hui** thin —
> maine `couple_connections` ko bachaya par `room_members` pe wahi galti kar
> di. `0002_fix_room_recursion.sql` isko theek karta hai, aur ab verification
> me **asli query bhi chalti hai** anon role se, sirf metadata check nahi.
> `tools/check-rls.py` ye pattern migration files me hi pakad leta hai.

Plus: signup trigger (profile + settings auto), `create_couple()` /
`join_couple()` RPCs, `pg_cron` hourly cleanup, `keepalive` table.

### Auth — `services/auth.ts` + `screens/SignIn.tsx`
Email + password, **Google OAuth** (aapne dashboard pe configure kar diya hai),
forgot password, email confirm flow.

Design stance: **app bina login ke poora chalta hai.** Auth ek enhancement hai —
sync, partner, long distance. Isliye koi login wall nahi hai, aur SignIn screen
pe "बिना खाते के खेलते रहो" link prominently rakha hai.

Supabase errors ko insaani bhasha me badla — "Invalid login credentials" ki
jagah "Email or password is wrong."

### Partner connection — `screens/Us.tsx`
Chaar state, aur screen har ek me honest hai: no backend / signed out /
unpaired / paired.

Pairing invite code se — ek banata hai, doosra daalta hai. `join_couple()`
self-pairing aur teesre insaan dono ko rok deta hai. Paired hone pe dono ke
initials, heartbeat animation, aur "kitne din saath" counter.

### Session summary
`ctx.finish()` pehle **khali function tha** — game khatam hone pe kuch nahi
hota tha. Ab host ke paas summary screen hai, isliye **saare 17 games ko ek
hi ending free me mil gayi**. Rounds, time, passes. Pass count ke saath likha
hai "Passing is part of the game. No score lost."

Local log me hamesha, DB me tab jab login ho.

### PWA
`vite-plugin-pwa`. Home screen pe icon, standalone (browser chrome nahi),
aur **poora offline** — 58 entries precached.

Card art precache me nahi hai jaanbujhkar — 180 images budget kha jaate, aur
zyadatar couple poora deck khatam nahi karte. Woh CacheFirst pe hai, dekhte hi
cache ho jaata hai. Supabase calls NetworkOnly hain, kabhi stale nahi.

### Sound settings
Ab asli hai — on/off **persist hota hai**, volume slider bhi. Pehle toggle
state reload pe bhool jaata tha.

```
Initial JS   85.2 / 180 KB  PASS
tsc          0 errors
supabase     abhi bhi lazy
```

---

## ✅ Storage + Memories

### Buckets kaam nahi kar rahe the
Aapke screenshot me `POLICIES = 0` dikha. `storage.objects` pe RLS default se
ON hoti hai — zero policies matlab **koi upload nahi kar sakta**, login wala
bhi nahi. Test kiya to `403 new row violates row-level security policy`.

Anon ke liye ye sahi tha, par **login ke baad bhi yahi error aata** — jo app
ka bug lagta, jabki asli wajah missing grant thi.

`0003` ne teen cheezein theek kin:
- 5 policies (own read/write/delete + partner read)
- memories bucket **2 MB → 5 MB** (phone photo 4-8 MB hoti hai)
- MIME **"Any" → sirf images** (warna video/zip 1 GB quota kha jaate)

Ownership path se check hoti hai: `memories/<user_id>/<memory_id>/01.webp`.
Partner **padh sakta hai, mita nahi sakta** — jhagde me koi doosre ki yaadein
na mita de.

### Upload service
`services/upload.ts` — path khud banata hai (user id prefix, taaki policy
kabhi violate na ho) aur **upload se pehle compress** karta hai. Canvas se
WebP, bina library ke.

6 MB photo → ~200 KB. Free tier ke 1 GB me ye farq **160 vs 5,000 photos**
ka hai.

### Memories screen
Ek screen, wizard nahi (MEMORIES.md ka rule). Photos, title, date, place,
description. Favourite filter.

Zaroori detail: **memory turant dikhti hai**, upload baad me hota hai. Photo
pehle local blob se render hoti hai, phir chupchaap signed URL se replace ho
jaati hai. Upload fail bhi ho to **memory kabhi kho nahi sakti** — spec me
yahi likha tha.

### Tab bar — 6 se 5
Memories add karne se 6 tabs ho gaye the. 360px phone pe har target 44px se
neeche gir jaata, isliye **Settings ko header me** bhej diya. Woh sabse kam
khulne wala tab hai.

```
Initial JS   88.8 / 180 KB  PASS
tsc          0 errors
```

### Live auth test
Signup API se asli user banaya — `200`, user created, email confirmation ON
(jaisa configure kiya tha). Anon writes sab `42501` se refuse.

---

## ✅ Tier 3 — Progress, Surprise, Export

### Progress screen
Session log se **derive** hota hai (jo GameHost pehle se likhta tha), isliye
koi doosra source of truth nahi hai.

Ek product decision code me likh di hai: **streak guilt machine nahi banega.**
- Din miss karne pe streak **zero nahi hoti**, bas badhna ruk jaata hai
- Copy kabhi "tumne toda" nahi kehti, chhoote din nahi ginti
- **Longest streak hamesha yaad rehta hai** — ek shaant hafta ek achhe mahine
  ko mita nahi sakta

Ek chhota sa detail: agar aaj nahi khela par **kal khela tha**, streak abhi bhi
zinda hai. Subah uthkar app kholo to "0" nahi dikhega.

Saath me: 14-din ka dot grid, 6 stats, most-played bars, aur data export.

### Surprise us
17 games choice paralysis ki asli wajah hain. Jawab ek aur filter nahi, **ek
button** hai.

Purely random bekaar hota — wahi favourite baar baar aata. Isliye weighted hai:
kabhi na khele games sabse pehle, phir jo der se nahi khele. Test kiya:

```
never-played share:      88.8%
a (aaj khela, 40 baar):   1.5%
c (20 din pehle khela):   7.3%
```

Band bhi chunta hai — par **sirf woh jo age-declare kiya ho**. Bina 21+ declare
kiye wild kabhi nahi aayega.

### Export
Do format. **JSON** developer ke liye, **HTML** insaan ke liye.

HTML isliye kyunki notes aur memories emotional data hai — backup khol ke
seedha padh paana chahiye, kisi developer ke bina. Styled page banta hai jo
browser me theek dikhta hai.

Photos file me nahi jaate (woh bade hain), aur ye saaf likha hai page pe.

### Ek bug jo raaste me mila
`?band=` param **GameHost handle hi nahi karta tha**. Surprise pick band bhejta
tha par woh chupchaap ignore ho jaata. Ab wire ho gaya.

Aur session log me **timestamp nahi tha** — streak compute ho hi nahi sakti
thi. Ab har entry pe `at` hai.

```
scripts/progress-sim.ts — 12/12 checks pass
Initial JS   93.1 / 180 KB  PASS
tsc          0 errors
```

---

## ✅ Phase 3 — sab 17 games long distance pe

**17 / 17 games ab realtime sync karte hain.**

### Ek jagah likha, sab jagah chala
`_shared/useSyncedGame.ts` — ek hook jo saare games use karte hain.

Sabse zaroori design decision: games **state nahi bhejte, actions bhejte hain.**
Dono devices same seeded RNG pe same reducer chalate hain, isliye screens
identical rehti hain aur wire pe lagbhag kuch nahi jaata.

**Echo guard structural hai:** `dispatch` local apply karta hai aur emit karta
hai; receive path apply karta hai **par emit nahi**. Isliye action kabhi wapas
bounce nahi ho sakta, chahe game author kuch bhi likhe.

Shared engines se 7 games ek saath theek hue — PromptGame (4) aur
SimultaneousReveal (3).

### Privacy — ye sabse nazuk hissa tha
WYR / Blush Quiz / Know-Me me "dono jawab do phir reveal" hota hai. LD me agar
main pick karte hi apna jawab bhej doon, to woh **partner ke device pe pahunch
jaata hai unke chunne se pehle**. UI chhupa deta, par devtools kholke koi bhi
padh leta — matlab "no peeking" jhooth ho jaata.

Isliye **two-phase commit** kiya: pick karne pe sirf "maine jawab de diya"
jaata hai. Jab device ko pata chalta hai ki **dono** commit kar chuke, tab asli
value release hoti hai.

Test se prove kiya:
```
PASS  A's answer is NOT transmitted before B commits
PASS  B has not received A's answer
PASS  only a commit went out
PASS  exactly 4 messages total (2 commits, 2 values)
```

### Ek asli bug jo mila
**Between Us LD me toota hua tha.** `begin()` me `makeSeed()` local roll karta
tha — matlab dono devices **alag deck** banate, aur poora session partners
alag-alag cards khelte rehte, bina pata chale.

Ab LD me seed room se aata hai.

### Har game me kya sync hota hai

| Game | Wire pe kya jaata hai |
|---|---|
| PromptGame ×4 | band, card resolve |
| SimultaneousReveal ×3 | commit, phir value |
| Between Us | mode, draw, finish |
| Tic-Tac-Toe | sirf square index |
| Heart Match | tile taps |
| Dice / Spin / Scene | sirf trigger (outcome seed se) |
| Brain Battle | sirf final score |
| Couple Puzzle | taps (photo local rehti hai) |
| Draw Together | stroke batches |

Couple Puzzle me **photo jaanbujhkar sync nahi hoti** — woh private image hai,
usko wire pe daalna galat hoga.

### Tests
`npm test` ab paanch suites chalata hai:
```
sim  draw-sim  progress-sim  repeat-sim  sync-sim   — sab PASS
17/17 game modules compile
Initial JS 97.1 / 180 KB  PASS
```

---

## ⬜ Aage

Simple games (XO, Heart Match, Brain Battle, Puzzle) → content-driven →
7 intimate games → realtime.

**Aapke liye:** 180 card images `public/assets/between-us/cards/` me,
aur 93 generated assets `public/assets/ui/` + `public/assets/keyart/` me.
Bina unke bhi sab chalta hai — card art gradient placeholder dikhata hai,
missing icons chhup jaate hain.
