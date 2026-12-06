# Deploy Guide — GitHub → Vercel → APK

Step by step, shuru se aakhir tak. Har command copy-paste karne layak hai.

**Kul time: ~45 minute.** Kharcha: **zero.**

---

# ⚠️ Sabse pehle — ye padh lo

Aapke workspace me `.env.local` file hai jisme Supabase keys hain.
`.gitignore` me woh already hai, **par ek baar khud check kar lo** push karne
se pehle:

```bash
cat .gitignore | grep env
```

`.env.local` dikhna chahiye. Agar galti se push ho gayi, to key rotate karni
padegi.

> Waise aapki key **publishable** hai (`sb_publishable_...`), woh frontend me
> जाने के लिए hi bani hai. Phir bhi git me nahi honi chahiye.

---

# PART 1 — GitHub pe project daalo (VS Code terminal se)

## Step 1 — Git setup (pehli baar hai to)

VS Code me terminal kholo — **Ctrl + `** (backtick)

```bash
git --version
```

Kuch na aaye to git.com se install karo, phir VS Code restart.

Naam aur email set karo (ek baar hi):

```bash
git config --global user.name "Er. Abhi"
git config --global user.email "abhishekyadav954698@gmail.com"
```

## Step 2 — Repo banao

```bash
cd path/to/your/project

git init
git branch -M main
```

## Step 3 — Check karo kya push ho raha hai

**Ye step skip mat karna.**

```bash
git add .
git status
```

Ab list dekho. **`.env.local` ya `node_modules` dikhe to ruko** — `.gitignore`
theek karo pehle:

```bash
git rm -r --cached .
git add .
git status
```

Sirf ye dikhna chahiye: `src/`, `public/`, `content/`, `tools/`, `scripts/`,
`supabase/`, config files, `.md` files.

## Step 4 — Pehla commit

```bash
git commit -m "Between Us — 17 games, notes, memories, long distance"
```

## Step 5 — GitHub pe repo banao

1. **github.com** → login → upar right **+** → **New repository**
2. Name: `between-us`
3. **Private** chuno (ye personal app hai)
4. **Kuch bhi tick mat karo** — README, .gitignore, license, kuch nahi.
   Warna conflict aayega.
5. **Create repository**

## Step 6 — Push

GitHub jo URL dikhaye woh use karo:

```bash
git remote add origin https://github.com/erabhishek12/between-us.git
git push -u origin main
```

Password maangega to **password mat dena** — GitHub ne 2021 me band kar diya.
Browser window khulegi, wahan login kar lo. Ya Personal Access Token banao:
Settings → Developer settings → Personal access tokens → Fine-grained →
repo access → Generate. Woh token hi password ki jagah paste karna.

## Aage se update kaise karna hai

```bash
git add .
git commit -m "kya badla"
git push
```

Bas. Vercel apne aap naya version deploy kar dega.

---

# PART 2 — Vercel pe host karo

## Step 1 — Import

1. **vercel.com** → **Continue with GitHub**
2. **Add New** → **Project**
3. `between-us` repo pe **Import**

## Step 2 — Settings

Vercel khud pehchan lega (maine `vercel.json` bana diya hai):

```
Framework:  Vite
Build:      npm run build
Output:     dist
```

Kuch badalne ki zaroorat nahi.

## Step 3 — Environment variables ⚠️

**Ye sabse zaroori step hai.** `.env.local` git me nahi gayi, isliye Vercel ko
keys alag se deni hongi.

**Environment Variables** section me do variable add karo:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://buvqkqpubgutolklgysx.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | `sb_publishable_yixdUSHJ7j1qUeIkuQj9OA_ZslI0Tkj` |

Teeno environment (Production, Preview, Development) pe tick rehne do.

> Ye bhoole to app deploy to ho jaayegi par **login kaam nahi karega** aur
> "Offline build" wala message dikhega.

## Step 4 — Deploy

**Deploy** dabao. 1-2 minute. URL milega jaise:
`https://between-us-abc123.vercel.app`

Chaho to Settings → Domains me chhota naam le lo: `betweenus-abhi.vercel.app`

---

# PART 3 — Supabase aur Google me URL update karo

Deploy ke baad **ye do kaam karne hi padenge**, warna login toot jaayega.

## Supabase

Dashboard → **Authentication** → **URL Configuration**

- **Site URL:** `https://aapka-url.vercel.app`
- **Redirect URLs** me add karo:
  ```
  https://aapka-url.vercel.app/**
  http://localhost:5173/**
  ```

Localhost bhi rehne do taaki aap local pe test kar sako.

## Google Cloud Console

1. **console.cloud.google.com** → apna project
2. **APIs & Services** → **Credentials**
3. Apna OAuth 2.0 Client ID kholo
4. **Authorised JavaScript origins** me add:
   ```
   https://aapka-url.vercel.app
   ```
5. **Authorised redirect URIs** me ye pehle se hona chahiye:
   ```
   https://buvqkqpubgutolklgysx.supabase.co/auth/v1/callback
   ```
6. **Save** — Google ko 5 minute lagte hain

## Test karo

App kholo → Sign in → **Continue with Google**. Kaam karna chahiye.

Na kare to browser console kholo (F12), error usually saaf batata hai kaunsa
URL missing hai.

---

# PART 4 — Keep-alive setup (project sona na chale)

Supabase free tier **7 din database activity na ho to project pause** kar deta
hai. Data nahi jaata, par app tab tak nahi chalti jab tak aap dashboard se
manually restore na karo.

Maine `.github/workflows/keep-alive.yml` bana diya hai. Ise sirf **do secrets**
chahiye.

## Secrets add karo

1. GitHub pe apna repo kholo
2. **Settings** (repo ka, account ka nahi)
3. Left me **Secrets and variables** → **Actions**
4. **New repository secret** — do baar:

| Name | Secret |
|---|---|
| `SUPABASE_URL` | `https://buvqkqpubgutolklgysx.supabase.co` |
| `SUPABASE_ANON_KEY` | `sb_publishable_yixdUSHJ7j1qUeIkuQj9OA_ZslI0Tkj` |

## Chal raha hai ya nahi, check karo

1. Repo → **Actions** tab
2. Left me **keep-alive**
3. **Run workflow** → **Run workflow** (green button)
4. 20 second baad refresh — green tick aana chahiye
5. Us run pe click karke log dekho, `HTTP 200` dikhna chahiye

Ab har 3 din me apne aap chalega.

> **Ek baat:** GitHub scheduled workflows ko 60 din tak koi activity na ho to
> band kar deta hai. Aap repo pe kuch bhi push karoge to timer reset ho jaayega.
> Ya kabhi-kabhi manually "Run workflow" dabade dena.

---

# PART 5 — APK banao

Ab app live hai, to APK banana aasaan hai.

## Step 1 — PWABuilder

1. **pwabuilder.com** kholo
2. Apna Vercel URL daalo → **Start**
3. Score dikhega. **Manifest, Service Worker, Security — teeno green** hone
   chahiye. Maine icons theek kar diye hain to green aana chahiye.
4. **Package for Stores** → **Android**
5. Options:
   - **Package ID:** `in.erabhi.betweenus` (ye baad me badal nahi sakte)
   - **App name:** Between Us
   - **Signing key:** "Create new" chuno
6. **Generate** → zip download hoga

## Step 2 — Zip ke andar kya hai

```
app-release-signed.apk    ← phone pe direct install
app-release-bundle.aab    ← Play Store ke liye
signing.keystore          ← ⚠️ SABSE ZAROORI FILE
signing-key-info.txt      ← password isme hai
assetlinks.json           ← next step
```

## ⚠️ Step 3 — Keystore backup karo, abhi

`signing.keystore` aur `signing-key-info.txt` **kho gaye to app kabhi update
nahi kar paoge**. Nayi app publish karni padegi, purane users chhoot jaayenge.

Google Drive pe daal do, ya email kar lo khud ko. Abhi kar lo.

## Step 4 — assetlinks.json daalo

Zip me se `assetlinks.json` nikalo aur project me rakho:

```
public/.well-known/assetlinks.json
```

Folder pehle se bana hua hai. Phir push:

```bash
git add public/.well-known/assetlinks.json
git commit -m "Add digital asset links for TWA"
git push
```

Vercel deploy hone do (1 min), phir check:

```bash
curl https://aapka-url.vercel.app/.well-known/assetlinks.json
```

JSON dikhna chahiye. **404 aaya to app me upar browser ka address bar dikhega.**

## Step 5 — Install karo

`app-release-signed.apk` phone pe bhejo (WhatsApp/Drive) → install →
"Unknown sources" allow karo.

Kholo. Address bar **nahi** dikhna chahiye — agar dikh raha hai to
assetlinks.json theek se live nahi hui.

---

# Speed — pehli baar ke baad app instant khulti hai

Aapne poocha "images host karenge to slow to nahi hoga". Ye teen layers isi
liye lagayi hain:

**1. Service worker precache** — 72 files (poora app shell, code, CSS,
saare UI icons) install hote hi cache ho jaate hain. Doosri baar app khulne
me network lagta hi nahi.

**2. Runtime CacheFirst** — deck cards aur baaki images **ek baar dekhi, phir
hamesha cache se**. 180 cards ka deck sirf ek baar download hoga.

**3. Idle prefetch** (`services/prefetch.ts`) — library khulte hi background
me baaki icons cache ho jaate hain, **par sirf tab** jab connection achha ho.
2G ya Data Saver on ho to kuch nahi karta — kisi ka data kharch karke aadha
second bachana galat hai.

Plus Vercel headers: hashed JS/CSS pe 1 saal ka cache, images pe 30 din,
aur **service worker pe zero cache** (warna users purane build pe atak jaate).

---

# Troubleshooting

| Problem | Wajah | Fix |
|---|---|---|
| "Offline build" dikhta hai | Vercel me env vars nahi daale | Part 2 Step 3 |
| Google login pe error | Redirect URL update nahi kiya | Part 3 |
| APK me address bar dikhta hai | assetlinks.json 404 | Part 5 Step 4 |
| PWABuilder score kam | Purana deploy cached | Deploy ho jaane do, phir retry |
| App khulti nahi, blank | Console (F12) dekho | Usually missing env var |
| Project paused | 7 din activity nahi | Dashboard se restore, cron check karo |

---

# Poora checklist

```
[ ] .gitignore me .env.local check kiya
[ ] git init, commit, GitHub pe push
[ ] Vercel pe import
[ ] VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY daale
[ ] Deploy hua, URL mila
[ ] Supabase me Site URL + Redirect URLs
[ ] Google Console me JavaScript origin
[ ] Login test kiya (email + Google dono)
[ ] GitHub secrets: SUPABASE_URL + SUPABASE_ANON_KEY
[ ] keep-alive workflow manually chala ke dekha
[ ] PWABuilder se APK banaya
[ ] keystore backup kiya  ⚠️
[ ] assetlinks.json push kiya
[ ] APK install karke address bar check kiya
[ ] Partner ko APK bheja
```

iPhone pe? Safari me site kholo → Share → **Add to Home Screen**.
