# File Architecture — kya upload karna hai, kya nahi

Do sawaal the. Dono ka jawab yahan hai:

1. GitHub par kaun si file jaayegi, kaun si nahi
2. Assets kahan kya daalna hai — 180 cards, icons, reactions

---

# PART 1 — GitHub: kya jaayega, kya nahi

## Ek line ka rule

> **Jo cheez command se dobara ban sakti hai, ya jo secret hai — wo GitHub par nahi jaati. Baaki sab jaati hai.**

Aapko manually kuch select nahi karna. `.gitignore` file pehle se likhi hui hai aur ye sab apne aap sambhal legi. Aap sirf `git add .` chalao.

---

## ✅ YE SAB UPLOAD HOGA (aur hona chahiye)

| Folder / File | Kya hai | Kyun zaroori hai |
|---|---|---|
| **`src/`** | 109 files — poora React app | Ye hi to app hai |
| **`content/`** | 18 JSON files, 10,337 game items | Games ka saara content |
| **`public/assets/`** | Aapki saari art | Vercel isse serve karta hai. **Ye rebuild nahi ho sakti** |
| **`supabase/`** | 4 migration files | Database ka schema history |
| **`tools/`** | Python audit/validate scripts | Quality checks |
| **`scripts/`** | Test suites | `npm test` inhi ko chalata hai |
| **`.github/`** | keep-alive workflow | Isi se Supabase pause nahi hoga |
| **`index.html`** | Entry point | App yahin se shuru hota hai |
| **`package.json`** | Dependencies list | Vercel isse padhta hai |
| **`package-lock.json`** | Exact versions | **Zaroori** — isse Vercel wahi banata hai jo aapne test kiya |
| **`vite.config.ts`** | Build + PWA config | Manifest, service worker, caching |
| **`vercel.json`** | Hosting config | Rewrites, cache headers, security |
| **`tsconfig.json`** | TypeScript config | Build ke liye chahiye |
| **`.gitignore`** | Ye khud | Isse hi baaki sab ignore hota hai |
| **`.env.example`** | Variable ke **naam**, value ke bina | Safe hai — dusre developer ko pata chalta hai kya chahiye |
| **`*.md`** files | Documentation | Optional, par rakhna behtar |

**Total: lagbhag 6.5 MB.** GitHub ke liye bilkul theek.

---

## ❌ YE KABHI UPLOAD NAHI HOGA

### Group 1 — SECRETS (sabse zaroori)

| File | Kyun |
|---|---|
| **`.env.local`** | Isme aapki Supabase keys hain |
| `*.keystore` / `*.jks` | APK signing key — leak hui to koi bhi aapke naam se app publish kar sakta hai |

> **Agar `.env.local` galti se push ho gayi:** turant Supabase dashboard me jaake keys rotate karo. Sirf file delete karna kaafi nahi — Git history me wo phir bhi rehti hai.

Push karne se pehle hamesha ye chalao:

```bash
git status
```

Agar `.env.local` list me dikhe — **ruk jao**. Kuch galat hai.

### Group 2 — Jo command se dobara ban jaati hai

| Folder | Size | Kaise wapas aayega |
|---|---:|---|
| **`node_modules/`** | ~200 MB | `npm install` |
| **`dist/`** | 5.3 MB | `npm run build` |

`dist/` upload karna ek **aam galti** hai. Vercel khud build karta hai — aapki `dist/` use hi nahi hoti. Ulta har commit pe merge conflict deti hai.

### Group 3 — Local kaam ki files

| Folder | Size | Kya hai |
|---|---:|---|
| **`raw/`** | 9.0 MB | Cutout se pehle ki full-size PNGs. Sirf processed version `public/assets/` me ship hota hai |
| **`uploads/`** | 3.4 MB | Aapke diye 43 spec markdown files. Reference hai, code nahi |
| **`archive/`** | 844 KB | Purane drafts |

Ye teeno **kaam ki hain — par aapke computer par**. Deploy repo me inka koi role nahi. `uploads/` ki ek copy kahin aur safe rakh lena.

**Bachaya gaya: ~18 MB + 200 MB node_modules.**

---

## Verify karne ka tareeka

Push karne se pehle:

```bash
# Kya kya jaa raha hai, count dekho
git status --short | wc -l

# Secret to nahi jaa raha?
git status --short | grep -E "\.env|keystore"
# ↑ isme kuch bhi output aaya to RUKO

# Confirm karo ki ignore kaam kar raha hai
git check-ignore -v .env.local dist raw uploads node_modules
# ↑ har line pe ".gitignore" dikhna chahiye
```

---

# PART 2 — Assets: kya kahan daalna hai

Ye wala confusion samajh aata hai. Poora naksha:

```
public/assets/
│
├── between-us/
│   └── cards/          ← 180 CARDS YAHAN     (abhi: 0/180)
│
├── ui/                 ← ICONS + REACTIONS + EMBLEMS  (abhi: 16/74)
│
├── pwa/                ← APP ICON            ✅ HO GAYA (4/4)
├── dev/                ← DEVELOPER CHIBI     ✅ HO GAYA (1/1)
└── sfx/                ← 3 SOUND FILES       (abhi: 0/3, optional)
```

**Sirf 5 folder hain.** Reactions ka alag folder nahi hai — wo `ui/` me hi jaate hain.

---

## Folder 1 — `public/assets/between-us/cards/` (180 cards)

Aapke 180 illustrated cards yahan.

### Filename ka rule — ye sabse important hai

```
card-01.webp   card-02.webp   ...   card-09.webp     ← 2 digit
card-10.webp   card-11.webp   ...   card-99.webp     ← 2 digit
card-100.webp  card-101.webp  ...   card-180.webp    ← 3 digit
```

> ⚠️ **`card-001.webp` GALAT hai.**
> 1 se 99 tak **do** digit. 100 se 180 tak **teen** digit.
>
> Ye spec me likha hai aur code (`src/domain/assets.ts`) exactly aisa hi expect karta hai. `padStart(3,'0')` galat hai — `card-001` exist hi nahi karta.

Format **`.webp`** hona chahiye. Size: **1024×1536** (2:3 portrait).

Agar aapke paas PNG hain to convert kar lo:

```bash
python tools/towebp.py raw/card-*.png -o public/assets/between-us/cards --size 1024x1536
```

Check karne ke liye:

```bash
ls public/assets/between-us/cards/*.webp | wc -l    # 180 aana chahiye
python3 tools/audit.py                              # "deck cards present" line dekho
```

---

## Folder 2 — `public/assets/ui/` (icons, reactions, emblems — sab ek jagah)

Yahi wo jagah hai jahan confusion tha. **Reactions, icons, emblems — sabki alag folder nahi hai, sab `ui/` me hain.** Naam ke prefix se pata chalta hai kaunsa kya hai:

| Prefix | Matlab | Size | Kitne | Abhi hain |
|---|---|---|---:|---:|
| `mark` / `logo` | App brand mark | 512² | 2 | ✅ **2/2** |
| `ic-*` | Game icons | 512² | 20 | 8/20 |
| `ui-*` | Interface icons | 256² | 37 | 2/37 |
| `rx-*` | **Reactions (8 wale)** | 192² | 8 | 0/8 |
| `em-*` / `pat-*` | Mode emblems + patterns | 512² | 7 | 0/7 |
| `ill-*` | Onboarding illustrations | — | 4 | ✅ **4/4** |

Sab **PNG**, transparent background.

### Abhi kya hai (16)

```
✅ mark.png  logo.png
✅ ic-brain  ic-cards  ic-dice  ic-hearts  ic-hot  ic-puzzle  ic-roulette  ic-xo
✅ ui-note  ui-pin
✅ ill-couple  ill-dogesh  ill-single  ill-welcome
```

### Priority 1 — code inhe abhi maang raha hai (30 files)

Ye wo hain jo screens par actually use ho rahe hain. Inhe pehle banao:

**Game icons (5):**
```
ic-draw  ic-fork  ic-kiss  ic-quiz  ic-truthdare
```

**UI icons (20):**
```
ui-back      ui-forward   ui-close     ui-chevron   ui-plus
ui-refresh   ui-settings  ui-memories  ui-us        ui-info
ui-lock      ui-link      ui-copy      ui-star      ui-clock
ui-calendar  ui-camera    ui-pause     ui-spinner   ui-wifi-off
```

**Reactions (3 — ye teen code me use ho rahe hain):**
```
rx-heart  rx-flame  rx-sparkle
```

**Emblems (2):**
```
em-soft  em-rings
```

### Priority 2 — baaki 28 (abhi use nahi ho rahe)

**Reactions ke bache 5** — reaction tray me poore 8 chahiye, warna tray adhoora dikhega:
```
rx-kiss  rx-note  rx-drop  rx-bolt  rx-flower
```

Baaki: `ic-dare ic-gear ic-ice ic-lock ic-never ic-photo ic-truth`, `ui-check ui-cross ui-edit ui-heart-outline ui-home ui-menu ui-minus ui-play ui-profile ui-search ui-share ui-sound-off ui-sound-on ui-trash ui-unlock`, `em-sensual em-wild pat-guilloche pat-linen pat-noise`.

### Banane ka tareeka

Har asset ka **exact prompt** `tools/prompts.json` me pehle se likha hai:

```bash
python3 -c "
import json
p=json.load(open('tools/prompts.json'))['assets']
print(p['reactions']['rx-heart'])
"
```

Generate karne ke baad background hatao aur resize karo:

```bash
python tools/cutout.py raw/ic-*.png -o public/assets/ui -s 512   # game icons
python tools/cutout.py raw/ui-*.png -o public/assets/ui -s 256   # ui icons
python tools/cutout.py raw/rx-*.png -o public/assets/ui -s 192   # reactions
python tools/cutout.py raw/em-*.png -o public/assets/ui -s 512   # emblems
```

> ⚠️ **`cutout.py` sirf WHITE background hatata hai.** Isliye subject kabhi cream ya white mat banwana — wo bhi ud jaayega. Blush pink, lilac ya mint use karo.
>
> Black background ke liye `/tmp/cut_black.py` wala flood-fill tareeka hai.

---

## Folder 3 — `public/assets/pwa/` ✅ ho gaya

```
✅ icon-192.png  icon-512.png  maskable-192.png  maskable-512.png
```

Aapka naya couple chibi icon. Kuch nahi karna.

## Folder 4 — `public/assets/dev/` ✅ ho gaya

```
✅ dev-chibi.png
```

## Folder 5 — `public/assets/sfx/` (optional)

```
AW.mp3      FAAH.mp3      JOKER.mp3
```

Teeno optional. Na hone par synthesised fallback bajta hai, kuch nahi tootta. Detail `public/assets/sfx/README.txt` me.

---

## Missing art se app tootta nahi

Ye jaanbujhkar aise banaya hai. Abhi 16/74 icons hain aur app poori tarah chal rahi hai — missing icon ki jagah blank space aata hai, crash nahi hota.

Matlab: **aap aaj deploy kar sakte ho** aur art dheere-dheere add karte raho. Har baar bas `public/assets/ui/` me file daalo, commit karo, push karo. Vercel apne aap redeploy kar dega.

---

# Quick reference card

```
GITHUB PAR JAAYEGA                    GITHUB PAR NAHI JAAYEGA
─────────────────────                 ────────────────────────
src/                                  .env.local          ← SECRET
content/                              node_modules/       ← npm install
public/                               dist/               ← npm run build
supabase/                             raw/                ← 9 MB local
tools/  scripts/                      uploads/            ← spec pack
.github/                              archive/            ← purane draft
package.json + lock                   *.keystore          ← SECRET
vite.config.ts  vercel.json
tsconfig.json  index.html
.gitignore  .env.example
*.md
                ~6.5 MB                        ~218 MB bacha


ASSETS KAHAN DAALNA HAI
───────────────────────
180 cards  →  public/assets/between-us/cards/   card-01.webp … card-180.webp
icons      →  public/assets/ui/                 ic-*.png   512²
ui icons   →  public/assets/ui/                 ui-*.png   256²
reactions  →  public/assets/ui/                 rx-*.png   192²   ← ui/ me hi!
emblems    →  public/assets/ui/                 em-*.png   512²
app icon   →  public/assets/pwa/                ✅ ho gaya
sounds     →  public/assets/sfx/                3 files, optional
```
