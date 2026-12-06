# Content Authoring Spec — bache hue 2,500 items

Ye file **complete aur self-contained** hai. Isko kisi bhi AI ko do (ya khud
likho), aur jo output aaye woh seedha paste ho jaayega — main use merge kar
doonga aur validator green rahega.

Har game ka **exact JSON shape**, **kaunse ids se shuru karna hai**, **kitne
chahiye**, **category distribution**, aur **band ka matlab** — sab neeche hai.

---

# भाग 0 — सबसे ज़रूरी नियम (ये तोड़े तो सब reject)

Ye 9 rules **har game, har item** pe lagte hain. Validator inhi ko check karta hai.

| # | Rule | Kyun |
|---|---|---|
| 1 | Har item me **`en` aur `hi` dono** — ek bhi missing = build fail | App bilingual hai |
| 2 | Koi bhi string **180 character se lambi nahi** | Screen pe scroll nahi hona chahiye |
| 3 | **Emoji bilkul nahi** — kahin bhi nahi | Emoji sirf 8 reactions ke liye reserved hai |
| 4 | **HTML/markdown nahi** — koi `<b>`, `**bold**`, `[link](url)` nahi | Plain text render hota hai |
| 5 | **id kabhi repeat nahi** — poore `content/` folder me unique | Duplicate id = build fail |
| 6 | **Hindi me Devanagari hona chahiye** — romanised Hindi nahi | "tum kaise ho" ❌ · "तुम कैसे हो" ✅ |
| 7 | Hindi **bol-chaal** ho, kitaabi nahi | Neeche §0.2 me detail |
| 8 | **Coercion framing kabhi nahi** — "make them", "force", "don't let them" | Pass hamesha free hai |
| 9 | Sirf **2 log** — hamesha `you` aur `them`. Koi teesra insaan nahi | Ye couple app hai |

## 0.1 — Hindi kaise likhni hai

Ye sabse zyada galti hone wali cheez hai. Hindi **translation nahi, natural
rewrite** honi chahiye.

**Galat (kitaabi/Google-translate):**
```
EN: What is the first thing you noticed about me?
HI: आपने मेरे विषय में सर्वप्रथम क्या अवलोकन किया?     ❌ बहुत भारी
```

**Sahi (bol-chaal):**
```
EN: What is the first thing you noticed about me?
HI: मेरी सबसे पहले कौन सी चीज़ नोटिस की थी?            ✅
```

Rules:
- **`तुम` use karo, `आप` nahi.** Ye couple hai, formality nahi chahiye.
- English words jo Hindi me normally bole jaate hain, **waise hi rakho**:
  नोटिस, किस, मैसेज, फ़ोन, कॉल, सरप्राइज़, कॉमेडी, बीच. Inka Hindi mat dhoondo.
- Nuqta lagao jahan bolte hain: `ज़` (ज़्यादा), `फ़` (फ़ोन), `क़` (क़िस्मत).
- Word-for-word translate mat karo. **Matlab same rakho, phrasing natural rakho.**
- Hindi length English se ±40% ke andar honi chahiye. Bahut chhoti = meaning
  gir gaya. Bahut lambi = kitaabi ho gayi.

## 0.2 — Band ka matlab (heat levels)

Teen bands hain. Inhe **galat samajhna** sabse badi problem hai — soft me
sensual content daal diya to age-gate ka matlab hi khatam.

| Band | Age gate | Kya allowed hai | Kya NAHI |
|---|---|---|---|
| **soft** | 15+ | Flirty, emotional, playful. Kapde poore. Hand-holding, hug, cheek/forehead kiss, tareef, sharam, purani yaadein | Koi bhi sexual reference. "desire", "body", "bed" jaise implications bhi nahi |
| **sensual** | 18+ | Kapde utarte hain. Desire khulkar. Explicit **par graphic nahi**. Neck, collarbone, thighs, "what you want tonight" | Anatomy ke naam, sex acts ka detail |
| **wild** | 21+ | **Fully graphic.** Anatomy, acts, positions, sab | Coercion, humiliation, pain jise consent na kaha ho, teesra insaan |

**Test:** ek soft item ko ek 15-saal ka bacha padhe to awkward nahi lagna chahiye.
Ek wild item padhkar agar lage "ye sensual me bhi chal jaata" — to woh wild ke
liye kamzor hai.

## 0.3 — Do aur cheezein

**Pass hamesha free hai.** Koi item aisa na ho jo pass karne pe sharminda kare.
- ❌ "If you refuse, you lose a point."
- ❌ "No backing out now."
- ✅ "If you would rather not, just say pass."

**Har item khud-mukhtaar ho.** Pichle item ka reference nahi ("do it again",
"like before"). Items shuffle hote hain, order kabhi fixed nahi.

---

# भाग 1 — कितना चाहिए (master table)

| Game | File | Band | Abhi | Chahiye | **Likhne hain** |
|---|---|---|---|---|---|
| Confession Cherry | `confession-cherry.json` | sensual | 144 | 200 | **56** |
| Confession Cherry | `confession-cherry.json` | wild | 60 | 200 | **140** |
| Dare Me | `dare-me.json` | soft | 60 | 200 | **140** |
| Dare Me | `dare-me.json` | sensual | 60 | 200 | **140** |
| Dare Me | `dare-me.json` | wild | 60 | 200 | **140** |
| Truth or Tease | `truth-or-tease.json` | soft | 60 | 200 | **140** |
| Truth or Tease | `truth-or-tease.json` | sensual | 60 | 200 | **140** |
| Truth or Tease | `truth-or-tease.json` | wild | 60 | 200 | **140** |
| Would You Rather | `would-you-rather.json` | soft | 60 | 200 | **140** |
| Would You Rather | `would-you-rather.json` | sensual | 60 | 200 | **140** |
| Would You Rather | `would-you-rather.json` | wild | 60 | 200 | **140** |
| Blush Quiz | `blush-quiz.json` | soft | 30 | 200 | **170** |
| Blush Quiz | `blush-quiz.json` | sensual | 30 | 200 | **170** |
| Blush Quiz | `blush-quiz.json` | wild | 30 | 200 | **170** |
| Truth or Challenge | `truth-or-challenge.json` | — | 60 | 600 | **540** |
| Draw Together | `draw-together.words.json` | — | 448 | 450 | **2** |

**Kul: 2,508 items = 5,016 strings.**

> Ek saath sab mat maango. **Ek game, ek band, ek baar** — neeche har ek ka
> alag-alag prompt block diya hai. Chhote batch me quality bachti hai.

---

# भाग 2 — Output format (ye exactly follow karo)

Mujhe **sirf naye items ka JSON array** chahiye. Poori file nahi.

```json
[
  { "id": "cc-sensual-145", "band": "sensual", "category": "desire",
    "en": "...", "hi": "..." },
  { "id": "cc-sensual-146", "band": "sensual", "category": "touch",
    "en": "...", "hi": "..." }
]
```

**Rules:**
- Array ke bahar **kuch mat likho** — koi explanation, koi markdown fence outside
- `id` **exactly** batayi hui numbering se shuru ho, aur **1-1 karke** badhe
- Number hamesha **3-digit zero-padded**: `145` ✅, `1450` ✅ (4-digit tab jab 1000+), `45` ❌
- Field order upar jaisa rakho (padhne me aasaan rehta hai)

---

# भाग 3 — हर game का exact spec

---

## 3.1 · Confession Cherry — `confession-cherry.json`

**Game kya hai:** "Never have I ever" ka couple version. Ek insaan card padhta
hai, dono batate hain kisne kiya hai.

**Format rule — ye sabse important hai:**
Har item **"I have never..."** se shuru hona chahiye. Negative statement.
Sawaal nahi, dare nahi.

```
✅ "I have never checked their phone."
❌ "Have you ever checked their phone?"      ← sawaal ban gaya
❌ "Check their phone now."                   ← dare ban gaya
```

Hindi me ye **"मैंने कभी... नहीं"** structure banta hai:
```
EN: I have never checked their phone.
HI: मैंने कभी उनका फ़ोन नहीं देखा।
```

### JSON shape
```json
{ "id": "cc-<band>-<NNN>", "band": "<band>", "category": "<cat>",
  "en": "I have never ...", "hi": "मैंने कभी ... नहीं ..." }
```

### Batch A — sensual, 56 items
- **ids:** `cc-sensual-145` se `cc-sensual-200`
- **Categories (aur kitne):**
  `desire` 12 · `touch` 10 · `kissing` 8 · `clothes` 8 · `words` 6 ·
  `risk` 5 · `deep` 4 · `confess` 3

### Batch B — wild, 140 items
- **ids:** `cc-wild-061` se `cc-wild-200`
- **Categories:**
  `desire` 20 · `control` 18 · `oral` 12 · `position` 12 · `touch` 12 ·
  `words` 10 · `fantasy` 10 · `sound` 8 · `place` 8 · `frequency` 8 ·
  `marks` 6 · `tease` 6 · `deep` 5 · `solo` 5

**Category ka matlab:** `desire` chahat · `touch` chhuna · `kissing` chumban ·
`clothes` kapde · `words` bologe kya · `risk` pakde jaane ka khatra ·
`deep` emotional/vulnerable · `confess` sharminda karne wali baat ·
`control` kaun lead karta hai · `oral` · `position` · `sound` awaaz ·
`place` kahan · `frequency` kitni baar · `marks` nishan · `tease` tadpana ·
`solo` akele · `fantasy` kalpana

---

## 3.2 · Dare Me — `dare-me.json`

**Game kya hai:** Ek dare milta hai, karna hai. Ye **instruction** hai, sawaal nahi.

**Format rule:** Imperative se shuru — "Kiss...", "Give...", "Tell...", "Hold..."

```
✅ "Give them a two minute shoulder massage. No talking."
❌ "Would you give them a massage?"          ← sawaal
❌ "I have never given a massage."           ← confession
```

**Coercion check yahan sabse zaroori hai** (§0.3). Dare hamesha **karne wale ko**
bola jaata hai, partner pe kabhi force nahi:
```
✅ "Kiss their neck slowly until they pull you closer."
❌ "Make them kiss you and don't let them stop."      ← coercion
```

### JSON shape
```json
{ "id": "dm-<band>-<NNN>", "band": "<band>", "category": "<cat>",
  "en": "...", "hi": "...", "durationSec": 120 }
```

**`durationSec` optional hai** — sirf tab do jab dare timed ho ("for two
minutes", "for one minute"). Agar diya to text me bhi woh time likha ho.
Allowed values: `10, 30, 60, 120, 180, 300, 600, 900`.
Roughly **har 3 me se 1** item timed ho, zyada nahi.

### Batch C — soft, 140 items
- **ids:** `dm-soft-061` se `dm-soft-200`
- **Categories:** `touch` 32 · `words` 32 · `play` 28 · `kiss` 20 ·
  `gaze` 14 · `care` 14

### Batch D — sensual, 140 items
- **ids:** `dm-sensual-061` se `dm-sensual-200`
- **Categories:** `kiss` 28 · `touch` 26 · `tease` 22 · `clothes` 20 ·
  `words` 18 · `control` 14 · `marks` 12

### Batch E — wild, 140 items
- **ids:** `dm-wild-061` se `dm-wild-200`
- **Categories:** `control` 24 · `oral` 18 · `position` 18 · `tease` 16 ·
  `touch` 16 · `deep` 12 · `place` 10 · `words` 10 · `marks` 8 · `clothes` 8

`care` = dekhbhaal wale dare (chai bana ke do, baal sanwaro) — sirf soft me.

---

## 3.3 · Truth or Tease — `truth-or-tease.json`

**Game kya hai:** Har item ya to **truth** hai (sawaal) ya **tease** (chhota dare).
Player dono me se chunta hai.

### JSON shape — is game me `kind` field EXTRA hai
```json
{ "id": "tt-<band>-<NNN>", "band": "<band>", "kind": "truth",
  "category": "<cat>", "en": "...", "hi": "..." }
```

`kind` sirf do value: **`"truth"`** ya **`"tease"`**. Aur kuch nahi.

**Har band me exactly 50-50** — 140 items matlab **70 truth + 70 tease**.

**Difference samjho:**
```
truth → sawaal hai, jawab bolna hai
  "What is the first thing you noticed about me?"

tease → chhoti si harkat hai, karke dikhana hai
  "Whisper what you are thinking right now."
```

Tease dare se **halka** hota hai — Dare Me se chhota, ek line ka, jaldi ho jaane
wala. Tease pe bhi `durationSec` de sakte ho agar timed ho (§3.2 wale rules).

### Batch F — soft, 140 items (70 truth + 70 tease)
- **ids:** `tt-soft-061` se `tt-soft-200`
- **Categories:** `touch` 24 · `words` 24 · `us` 20 · `first` 16 ·
  `confess` 16 · `gaze` 14 · `kiss` 14 · `past` 12

### Batch G — sensual, 140 items (70 truth + 70 tease)
- **ids:** `tt-sensual-061` se `tt-sensual-200`
- **Categories:** `desire` 24 · `touch` 22 · `kiss` 20 · `control` 18 ·
  `clothes` 16 · `fantasy` 14 · `words` 14 · `tease` 12

### Batch H — wild, 140 items (70 truth + 70 tease)
- **ids:** `tt-wild-061` se `tt-wild-200`
- **Categories:** `control` 22 · `desire` 20 · `fantasy` 18 · `position` 16 ·
  `oral` 14 · `deep` 14 · `tease` 14 · `solo` 12 · `sound` 10

---

## 3.4 · Would You Rather — `would-you-rather.json`

**Game kya hai:** Do option, ek chunna hai. Dono alag-alag jawab dete hain phir
saath reveal hota hai.

### JSON shape — is game me `en`/`hi` NAHI hai
Iski jagah **`optionA` aur `optionB`** hain, aur dono ke andar `en`/`hi` hai:

```json
{ "id": "wyr-<band>-<NNN>", "band": "<band>", "category": "<cat>",
  "optionA": { "en": "A whole day in bed together", "hi": "पूरा दिन साथ बिस्तर में" },
  "optionB": { "en": "A whole day out exploring",   "hi": "पूरा दिन बाहर घूमते हुए" } }
```

> ⚠️ Top level pe `en` ya `hi` **mat likhna** — is game me woh exist nahi karte.

**Sabse zaroori rule — dono option barabar acche hone chahiye.**
Agar ek option clearly better hai to choice hi nahi bachi:
```
✅ A: "Be kissed slowly"        B: "Kiss them slowly"        ← dono achhe
❌ A: "A romantic dinner"       B: "Do the dishes alone"     ← koi B nahi chunega
```

Option **chhote** rakho — 2 se 7 shabd. Poora vaakya nahi.
"Would you rather" **likhna nahi hai** — woh UI khud dikhata hai.

### Batch I — soft, 140 items
- **ids:** `wyr-soft-061` se `wyr-soft-200`
- **Categories:** `habits` 26 · `time` 20 · `deep` 20 · `affection` 18 ·
  `travel` 16 · `future` 16 · `play` 14 · `words` 10

### Batch J — sensual, 140 items
- **ids:** `wyr-sensual-061` se `wyr-sensual-200`
- **Categories:** `control` 22 · `touch` 20 · `tease` 20 · `clothes` 18 ·
  `setting` 18 · `kissing` 16 · `words` 14 · `time` 12

### Batch K — wild, 140 items
- **ids:** `wyr-wild-061` se `wyr-wild-200`
- **Categories:** `control` 24 · `position` 20 · `oral` 16 · `tease` 16 ·
  `deep` 14 · `setting` 14 · `frequency` 12 · `clothes` 12 · `words` 12

---

## 3.5 · Blush Quiz — `blush-quiz.json`

**Game kya hai:** "Tumhe lagta hai unhone kya jawab diya?" Ek partner sawaal ka
jawab deta hai, doosra guess karta hai.

### JSON shape — is game me `choices` array hai
```json
{ "id": "bq-<band>-<NNN>", "band": "<band>", "category": "<cat>",
  "en": "Where would they most want to be kissed right now?",
  "hi": "अभी वो सबसे ज़्यादा कहाँ किस चाहेंगे?",
  "choices": [
    { "en": "Forehead", "hi": "माथा" },
    { "en": "Cheek",    "hi": "गाल" },
    { "en": "Neck",     "hi": "गर्दन" },
    { "en": "Lips",     "hi": "होंठ" }
  ] }
```

> ⚠️ **`choices` me hamesha EXACTLY 4 options.** 3 nahi, 5 nahi. Game ka layout
> 4 pe fixed hai.

**Rules:**
- Sawaal hamesha **partner ke baare me** ho — "they", "unhone", "unko"
- Chaaron option **plausible** hon. Ek bhi bakwaas filler option nahi:
  ```
  ✅ Forehead / Cheek / Neck / Lips
  ❌ Neck / Lips / Elbow / A cactus        ← filler options
  ```
- Options **chhote** — 1 se 4 shabd
- Koi "correct" answer nahi hota — jo partner bole wahi sahi hai

### Batch L — soft, 170 items
- **ids:** `bq-soft-031` se `bq-soft-200`
- **Categories:** `romance` 34 · `touch` 28 · `reaction` 28 · `attraction` 24 ·
  `words` 20 · `habits` 20 · `us` 16

### Batch M — sensual, 170 items
- **ids:** `bq-sensual-031` se `bq-sensual-200`
- **Categories:** `desire` 30 · `touch` 24 · `tease` 22 · `clothes` 20 ·
  `setting` 20 · `kissing` 18 · `fantasy` 18 · `words` 18

### Batch N — wild, 170 items
- **ids:** `bq-wild-031` se `bq-wild-200`
- **Categories:** `desire` 26 · `control` 24 · `position` 22 · `deep` 20 ·
  `oral` 18 · `fantasy` 18 · `frequency` 16 · `sound` 14 · `place` 12

---

## 3.6 · Truth or Challenge — `truth-or-challenge.json`

**Game kya hai:** Truth or Dare ka clean version. **Ye game unbanded hai** —
koi heat level nahi, hamesha soft-level content.

> ⚠️ **`band` field bilkul mat daalna.** Is file me woh exist nahi karta.
> Aur content **hamesha soft** rahega — koi sensual/wild item nahi.
> Ye game 15+ ke liye hai aur wahi rahega.

### JSON shape
```json
{ "id": "toc-<NNN>", "kind": "truth", "category": "<cat>",
  "en": "...", "hi": "..." }
```

`kind`: **`"truth"`** ya **`"challenge"`**.
`durationSec` optional (§3.2 rules).

### Batch O — 540 items (270 truth + 270 challenge)
- **ids:** `toc-061` se `toc-600`
- **Categories:** `funny` 90 · `personal` 90 · `perform` 80 · `deep` 70 ·
  `word` 60 · `physical` 50 · `social` 50 · `past` 30 · `play` 20

**Category matlab:** `funny` hansi · `personal` apne baare me · `perform` karke
dikhao (nakal, gaana, dance) · `deep` gehri baat · `word` shabdon ka khel
(tongue twister, bina 'a' ke bolo) · `physical` sharirik (balance, plank) ·
`social` doosron se juda (kisi ko message karo) · `past` purani baatein ·
`play` khel

> Ye batch **540 items ka hai — bahut bada.** Isko **6 hisson me todo**,
> har baar 90 items. Warna quality gir jaayegi aur repetition aa jaayegi.
> Jaise: pehle `toc-061` se `toc-150`, phir `toc-151` se `toc-240`, aise.

---

## 3.7 · Draw Together — `draw-together.words.json`

Sirf **2 items** bache. Ye main khud kar loonga, aapko karne ki zaroorat nahi.

---

# भाग 4 — Repetition कैसे रोकें (ye step skip mat karna)

Sabse badi problem: 140 items maangoge to AI **20 achhe, phir 120 ghumaa-phiraa
ke wahi** likh dega.

**Isse bachne ke liye:**

1. **Ek baar me 40-50 se zyada mat maango.** 140 chahiye to 3 baar me lo.
2. **Har naye batch me pichle batch ka output paste karke bolo:** "Ye pehle se
   hain, inse alag likho."
3. **Category-wise maango**, mila-jula nahi. "20 items, sirf `touch` category ke"
   se behtar output aata hai.
4. Output aane ke baad khud check karo: agar 5 items ek hi baat alag shabdon me
   keh rahe hain, dobara likhwao.

**Variety ke liye ye angles suggest karo:**
setting badlo (ghar, bahar, safar, video call) · time badlo (subah, raat,
lambe din ke baad) · mood badlo (playful, gehra, jaldi me, aalasi) ·
sense badlo (dekhna, sunna, chhuna, khushboo) · lambai badlo (kuch 5 shabd,
kuch 20).

---

# भाग 5 — Ready-to-paste prompt template

Ye copy karo, `[]` wali cheezein bharo, kisi bhi AI ko do:

```
Tum ek couple game app ke liye bilingual content likh rahe ho (English + Hindi).

GAME: [game ka naam]
BAND: [soft / sensual / wild — ya "unbanded"]
KITNE: [number] items
IDs: [start-id] se [end-id] tak, 1-1 karke badhte hue

JSON SHAPE (bilkul yahi, ek bhi field extra/kam nahi):
[bhaag 3 se shape paste karo]

CATEGORY DISTRIBUTION (exactly ye count):
[bhaag 3 se distribution paste karo]

BAND KA MATLAB:
[bhaag 0.2 se apne band wali row paste karo]

FORMAT RULE:
[bhaag 3 se us game ka format rule paste karo — jaise Confession ke liye
 "har item 'I have never' se shuru ho"]

HINDI KAISE LIKHNI HAI:
- तुम use karo, आप nahi
- Bol-chaal Hindi, kitaabi nahi
- English words jo normally bolte hain waise hi rakho (नोटिस, किस, मैसेज, फ़ोन)
- Nuqta lagao: ज़, फ़, क़
- Word-for-word translate mat karo, matlab same rakhkar natural phrasing likho

SAKHT NIYAM:
- Har item me en aur hi dono
- Koi string 180 character se lambi nahi
- Emoji bilkul nahi
- HTML/markdown nahi
- Coercion nahi — "make them", "force", "don't let them" jaise shabd nahi
- Sirf 2 log — you aur them, koi teesra nahi
- Har item khud-mukhtaar, pichle item ka reference nahi

OUTPUT:
Sirf JSON array. Array ke bahar kuch mat likho. Koi explanation nahi.

REPETITION:
Har item alag idea ho. Setting, time, mood, aur lambai badalte raho.
[agar pichla batch hai to yahan paste karo:]
Ye items pehle se hain, inse alag likho:
[pichla output]
```

---

# भाग 6 — Mujhe kaise bhejein

Jo bhi ban jaaye, mujhe bhej do. Do tareeke:

**Tareeka 1 (aasaan):** Chat me paste kar do. Batao kaunse game/band ka hai.

**Tareeka 2 (bade batch ke liye):** File bana ke workspace me daal do:
```
/home/user/incoming/cc-sensual.json
/home/user/incoming/dm-soft.json
/home/user/incoming/toc-batch1.json
```
Naam kuch bhi rakho, bas bata dena kaunse game ka hai.

## Bhejne se pehle KHUD check kar lo

Maine ek checker bana diya hai. Ye **saare rules** check karta hai jo is file me
likhe hain — aur seconds me batata hai kya galat hai:

```bash
python3 tools/check-batch.py incoming/cc-sensual.json
```

Output aisa aata hai:

```
==============================================================
  cc-sensual.json -> confession-cherry.json
  56 items, ids cc-sensual-145 .. cc-sensual-200
==============================================================
  bands     : {'sensual': 56}
  categories: {'desire': 12, 'touch': 10, 'kissing': 8, ...}

  BATCH OK — no errors.
```

Agar kuch galat hoga to **exact item aur exact wajah** batayega:

```
  8 ERROR(S) — must fix:
  [cc-sensual-146] 'hi' has no Devanagari (romanised Hindi is not allowed)
  [cc-sensual-146] duplicate English text (same as cc-sensual-145)
  [cc-sensual-148] band 'wild' does not match the id
  [cc-sensual-148] 'en' uses coercion framing -> 'Make them'
  [cc-soft-001] id already exists in confession-cherry.json
  [cc-soft-001] 'en' contains an emoji
  [sequence] ids are not consecutive; gaps at [2, 3, 4]
```

**Ye kya kya pakadta hai:**
- Shape galat, field missing, extra field
- id duplicate (poore `content/` folder me), sequence me gap, band mismatch
- 180 char se lambi string, emoji, HTML/markdown
- Romanised Hindi (Devanagari missing)
- **Duplicate English text** — same baat do baar
- **Coercion words** — "make them", "force", "don't let them"
- Blush Quiz me 4 se kam/zyada choices, duplicate choice
- Truth or Tease / Truth or Challenge me kind ka split uneven
- Hindi/English length ratio ajeeb (warning, blocking nahi)

Errors zero aa jaayein to merge bhi ye khud kar dega:

```bash
python3 tools/check-batch.py incoming/cc-sensual.json --merge
```

Ya mujhe bhej do, main kar doonga.

## Main kya karunga

1. **Shape check** — sahi fields, sahi types
2. **Id check** — sequence sahi hai, koi duplicate nahi (poore content folder me)
3. **Rule check** — length, emoji, markup, Devanagari
4. **Quality check** — duplicate `en` text, near-duplicate ideas, band mismatch
   (soft me sensual content ghusa to pakad loonga), coercion words
5. **Merge** — sahi file me append, purane ids kabhi touch nahi
6. **Validate** — `tools/validate-content.py` chalega

Agar kuch items reject hue to main **exactly batunga kaunse aur kyun** — poora
batch wapas nahi karunga, sirf jo galat hai woh.

Kuch bhi tootega nahi. Merge append-only hai, isliye kisi player ka seen-set
invalid nahi hoga.

---

# भाग 7 — Quick reference (ek nazar me)

| Game | id prefix | Special fields | Format |
|---|---|---|---|
| Confession Cherry | `cc-<band>-NNN` | — | "I have never..." |
| Dare Me | `dm-<band>-NNN` | `durationSec` (optional) | Imperative |
| Truth or Tease | `tt-<band>-NNN` | **`kind`** truth/tease, `durationSec` | 50-50 split |
| Would You Rather | `wyr-<band>-NNN` | **`optionA`/`optionB`** (koi `en`/`hi` nahi) | 2 barabar option |
| Blush Quiz | `bq-<band>-NNN` | **`choices`** — exactly 4 | "they" ke baare me |
| Truth or Challenge | `toc-NNN` | **`kind`** truth/challenge · **koi `band` nahi** | Hamesha soft |

**Suggested order** (aasaan se mushkil):
1. Confession sensual 56 — sabse chhota, format seekhne ke liye best
2. Dare Me soft 140
3. Blush Quiz soft 170
4. Would You Rather soft 140
5. Truth or Tease soft 140
6. Baaki sensual bands
7. Baaki wild bands
8. Truth or Challenge 540 — sabse aakhir me, 6 tukdon me

Ek batch bhej ke dekh lo pehle — main check karke bata doonga ki format sahi
aa raha hai ya nahi. Phir baaki confidently bana lena.
