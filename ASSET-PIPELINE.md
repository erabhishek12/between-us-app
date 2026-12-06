# ASSET PIPELINE — Sab Images Kaise Banayein

> Ye guide + `tools/` ke 4 scripts se aap saare **93 non-card assets** khud bana loge.
> 180 card images aapke paas already hain.

---

## 1. Kya ban chuka hai (main ne banaya)

`public/assets/ui/` me **10 assets ready hain**, cutout ho chuke, sahi size pe:

| File | Size | Kya hai |
|---|---|---|
| `mark.png` | 512 | App mark — heart + roulette spinner |
| `logo.png` | 512 | Secondary logo — do overlapping hearts |
| `ic-cards.png` | 256 | Between Us icon |
| `ic-xo.png` | 256 | Tic-Tac-Toe |
| `ic-hearts.png` | 256 | Heart Match |
| `ic-dice.png` | 256 | Love Dice / Passion Dice |
| `ic-brain.png` | 256 | Brain Battle |
| `ic-puzzle.png` | 256 | Couple Puzzle |
| `ic-roulette.png` | 256 | Spin the Heart |
| `ic-hot.png` | 256 | Blush Quiz |

> ⚠️ **`ic-cards.png` dobara banana hoga.** Uska card face cream-white tha, isliye cutout ne
> use bhi transparent kar diya. `prompts.json` me already fix ho chuka hai — ab woh
> "blush pink card face" bolta hai. Bas dobara generate kar lena.

**Baaki 83 assets** ke prompts `tools/prompts.json` me ready hain.

---

## 2. Setup (ek baar)

```bash
pip install pillow numpy
```

Bas. Agar OpenAI se auto-generate karna ho to `pip install openai` bhi.

---

## 3. Prompts nikalo

**Screen pe dekhne ke liye:**
```bash
python tools/generate.py --group icons --backend print
```

**Har prompt ki alag .txt file banane ke liye** (paste karne ke liye sabse aasan):
```bash
python tools/generate.py --group all --backend print --dump prompts-out/
```
Ye `prompts-out/` me 93 files banayega — `mark.txt`, `ic-quiz.txt`, `key-dare-me.txt`…
Har file me poora assembled prompt hai: **SYSTEM BLOCK + SUBJECT + NEGATIVES**.

**Groups:** `marks` (2) · `icons` (20) · `ui` (35) · `reactions` (8) · `emblems` (7) · `keyart` (17) · `hero` (4)

**Ek hi asset chahiye:**
```bash
python tools/generate.py --only ic-cards,ic-quiz --backend print
```

---

## 4. Images generate karo

Jis bhi tool se aapke 180 cards bane the, **wahi use karo** — style match rahega.
Prompt jaisa hai waisa paste karo, paraphrase mat karna.

| Group | Size | Kitne |
|---|---|---|
| marks, icons, ui, reactions, emblems | **1024×1024** | 72 |
| keyart, hero | **1024×1536 (2:3)** | 18 |

**Auto-generate karna ho (OpenAI):**
```bash
export OPENAI_API_KEY=sk-...
python tools/generate.py --group icons --backend openai -o raw/
```
Ye retry karta hai, jo file already bani hai use skip karta hai, aur refuse hone pe
saaf batata hai.

### Generate karte waqt 3 rules
1. **Background hamesha pure white** rakhna (System A ke liye) — cutout isi pe kaam karta hai.
2. **Subject ka main colour kabhi cream/off-white mat rakhna** — warna cutout use kha jayega
   (`ic-cards` wali galti).
3. Sab kuch **`raw/` folder** me daalo — waha se scripts uthayenge.

---

## 5. Post-process

### Icons / marks / reactions → transparent PNG
```bash
python tools/cutout.py raw/mark.png raw/logo.png  -o public/assets/ui -s 512
python tools/cutout.py raw/ic-*.png raw/ui-*.png  -o public/assets/ui -s 256
python tools/cutout.py raw/em-*.png raw/pat-*.png -o public/assets/ui -s 256
python tools/cutout.py raw/rx-*.png               -o public/assets/ui -s 192
```

`cutout.py` kya karta hai (ASSET-GENERATION-GUIDE.md §4 exactly):
1. `min(r,g,b) > 232 AND (max-min) < 18` → alpha 0
2. Feather: `min > 205 AND chroma < 26` → alpha 150
3. Bbox pe trim, 6px pad
4. LANCZOS resize, square transparent canvas pe centre

Plus ek extra safety: **border se flood-fill** karta hai, taaki subject ke andar ke
white highlights (jaise mark ka white pointer arrow) bache rahein.

### Key art / hero → WebP
```bash
python tools/towebp.py raw/key-*.png -o public/assets/keyart --size 1024x1536
python tools/towebp.py raw/hero-login.png -o public/assets/ui --size 1024x1536
```
Quality 88, exact 2:3 crop, source PNG delete (`--keep` se bacha sakte ho).

---

## 6. Verify karo

```bash
python tools/validate-assets.py --skip-cards    # cards drop karne se pehle
python tools/validate-assets.py                  # cards drop karne ke baad
```

Ye pakadta hai: missing file, galat size, **`card-001.webp` wali padding galti**,
white halo jo bacha reh gaya, aur woh PNG jinme alpha channel hai hi nahi.

---

## 7. Final folder structure

```
public/assets/
  ui/
    mark.png  logo.png                      512, transparent
    ic-*.png            (20)                256, transparent
    ui-*.png            (35)                256, transparent
    em-*.png  pat-*.png (7)                 256, transparent
    rx-*.png            (8)                 192, transparent
    hearts.png                              760, transparent
    hero-login.webp                         1024x1536
    empty-*.webp        (2)                 1024x1024
  keyart/
    key-*.webp          (17)                1024x1536
  between-us/
    cards/
      card-01.webp … card-99.webp           <- AAP YAHAN DAALO
      card-100.webp … card-180.webp
    patterns/                                (pat-*.png yahan bhi copy ho sakte hain)
```

### 🎯 Aapka kaam: sirf ek line

180 webp files ko yahan paste kar do:
```
public/assets/between-us/cards/
```

Naam bilkul aise: `card-01.webp` se `card-99.webp` (do digit), phir
`card-100.webp` se `card-180.webp` (teen digit). **`card-001.webp` nahi.**
Ye reminder waha `README.txt` me bhi rakh diya hai.

---

## 8. Complete asset inventory (93 + 180)

| Group | Count | Format | Size | Status |
|---|---|---|---|---|
| App marks | 2 | PNG alpha | 512 | ✅ ban gaye |
| Game icons `ic-*` | 20 | PNG alpha | 256 | 7 ✅ · 13 baaki |
| UI icons `ui-*` | 35 | PNG alpha | 256 | prompts ready |
| Reactions `rx-*` | 8 | PNG alpha | 192 | prompts ready |
| Emblems `em-*` | 4 | PNG alpha | 256 | prompts ready |
| Patterns `pat-*` | 3 | PNG alpha | 256 | prompts ready |
| Key art `key-*` | 17 | WebP | 1024×1536 | prompts ready |
| Login hero | 1 | WebP | 1024×1536 | prompt ready |
| Decoration `hearts` | 1 | PNG alpha | 760 | prompt ready |
| Empty-state art | 2 | WebP | 1024×1024 | prompts ready |
| **Non-card total** | **93** | | | **10 done** |
| **Between Us cards** | **180** | WebP | 1024×1536 | ✅ aapke paas |
| **GRAND TOTAL** | **273** | | | |

---

## 9. Sound — koi file download nahi karni

SFX **Web Audio API se code me synthesize** honge. Card whoosh, flip snap, dice tumble,
soft chime, timer tick, condition sting — sab oscillator + noise + envelope se ban jaayenge.

Fayde: zero files, zero licensing, zero bundle weight, aur volume/pitch runtime pe tune ho sakta hai.
Aur "no background music" rule apne aap follow ho jaata hai.

Ye Phase 11 me implement hoga.
