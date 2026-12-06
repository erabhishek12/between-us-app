# APK kaise banaye — poori guide

**Chhota jawab: haan, ban jaayega, aur bilkul free.**

Aapne poocha "jaise simple HTML CSS JS se app banta hai waise" — haan, wahi
tareeka hai, par aapki app ke liye **ek behtar raasta** hai kyunki ye pehle se
PWA hai.

---

# Pehle ek cheez theek ki

Aapka manifest **TWA build ke liye ready nahi tha** — sirf 512px icon tha,
192px nahi. Bubblewrap 192 ke bina build karne se **mana kar deta hai**.

Ab theek hai:

```
icon-192.png       icon-512.png
maskable-192.png   maskable-512.png
```

Maskable alag isliye banaye kyunki Android launcher icon ko **gol kaat deta
hai** — bina safe-zone padding ke logo ke kinare kat jaate.

---

# Do raaste hain — aur aapke liye pehla behtar hai

| | **TWA (Bubblewrap)** | **Capacitor** |
|---|---|---|
| APK size | **~800 KB** | ~4 MB |
| Service worker chahiye | Haan — **aapke paas hai** | Nahi |
| Kaise chalta hai | Chrome ka engine, bina browser UI | Apna WebView bundle |
| Update | **Website update karo, app khud update** | Har baar naya APK |
| Play Store risk | Bahut kam (Google ka apna tareeka) | Kam |
| Native camera/biometric | Sirf web APIs | Plugins se |
| iOS | Nahi | Haan |

**Aapke liye TWA sahi hai** kyunki:
- PWA pehle se hai — manifest, service worker, offline sab
- **App size 5x chhota**
- Sabse bada fayda: **content update karne ke liye naya APK nahi chahiye.**
  Aap website deploy karo, users ki app apne aap nayi ho jaati hai. Naye
  content packs bina Play Store review ke pahunch jaayenge.

> **Ek zaroori baat Play Store ke baare me:** Google policy 4.3 "thin wrapper"
> apps reject karta hai — matlab woh app jo bas website khol de. **Bina service
> worker wale TWA reject ho jaate hain.** Aapke paas service worker hai (72
> files precached), offline chalta hai, isliye ye policy paas karta hai.

---

# Raasta A — PWABuilder (sabse aasaan, 10 minute)

Ye Microsoft ka tool hai, andar Bubblewrap hi chalata hai. Kuch install nahi
karna.

**Pehle app deploy karni padegi** (neeche §Deploy dekho), kyunki tool ko live
HTTPS URL chahiye.

1. **pwabuilder.com** kholo
2. Apni URL daalo, **Start** dabao
3. Score dikhega — Manifest / Service Worker / Security teeno green hone chahiye
4. **Package for Stores** → **Android** → **Generate**
5. Zip download hoga, usme:
   - `app-release-signed.apk` — **phone pe direct install ke liye**
   - `app-release-bundle.aab` — Play Store ke liye
   - `signing.keystore` + `signing-key-info.txt`
   - `assetlinks.json`

## ⚠️ Do cheezein jo log yahan galat karte hain

**1. Keystore kho mat dena.** Ye file aur uska password hi aapki app ki pehchaan
hai. Kho gaya to **kabhi update nahi kar paoge** — nayi app publish karni padegi
aur users chale jaayenge. Backup rakho, Google Drive pe, alag jagah.

**2. `assetlinks.json` upload karna hi padega.** Ye file `public/.well-known/`
me daalni hai aur deploy karni hai. Bina iske app khulegi to **upar browser ka
address bar dikhega** — native feel khatam. Ye file batati hai ki APK aur
website ek hi malik ke hain.

---

# Raasta B — Bubblewrap CLI (khud control chahiye to)

```bash
npm i -g @bubblewrap/cli

bubblewrap init --manifest https://aapki-site.com/manifest.webmanifest
# sawaal poochega: naam, package id (com.erabhi.betweenus), colour...

bubblewrap build
# banega: app-release-signed.apk aur app-release-bundle.aab
```

JDK 17 aur Android SDK chahiye — Bubblewrap khud download karne ki offer deta
hai, haan bol dena.

---

# Raasta C — Capacitor (agar aage native chahiye)

Ye tab lena jab **iOS** bhi chahiye ya **native camera/biometric** chahiye.

```bash
npm i @capacitor/core @capacitor/cli
npx cap init "Between Us" com.erabhi.betweenus --web-dir=dist
npm i @capacitor/android
npx cap add android
npm run build && npx cap sync
npx cap open android      # Android Studio khulega, wahan se APK
```

Nuksan: har content update pe **naya APK** banana padega. TWA me ye problem
nahi.

---

# Deploy — ye pehle karna hoga

APK banane se pehle app live honi chahiye. Teeno free hain:

## Vercel (sabse aasaan)

```bash
npm i -g vercel
vercel --prod
```

Build command `npm run build`, output `dist`.

## Ya Netlify / Cloudflare Pages
GitHub repo connect karo, build `npm run build`, publish `dist`.

## Deploy ke baad ye 3 cheezein zaroori hain

**1. Supabase me redirect URL badlo**
Dashboard → Authentication → URL Configuration:
- Site URL: `https://aapki-site.com`
- Redirect URLs me add karo: `https://aapki-site.com/**`

Bina iske **Google login toot jaayega** — abhi localhost pe set hoga.

**2. Google Cloud Console me origin add karo**
Credentials → aapka OAuth client → Authorised JavaScript origins me
`https://aapki-site.com` daalo.

**3. Keep-alive cron**
Supabase free tier **7 din inactivity pe project pause** kar deta hai.
`.github/workflows/keep-alive.yml` banao:

```yaml
name: keep-alive
on:
  schedule: [{ cron: '0 6 */3 * *' }]
  workflow_dispatch:
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -s "${{ secrets.SUPABASE_URL }}/rest/v1/keepalive?select=id&limit=1" \
            -H "apikey: ${{ secrets.SUPABASE_ANON_KEY }}"
```

`keepalive` table pehle se bana hua hai isi ke liye.

---

# assetlinks.json — TWA ke liye compulsory

PWABuilder/Bubblewrap ye file degi. Ise yahan rakhna hai:

```
public/.well-known/assetlinks.json
```

Vite `public/` ka sab kuch as-is serve karta hai, to deploy hone par ye
`https://aapki-site.com/.well-known/assetlinks.json` pe milegi.

Check karo:
```bash
curl https://aapki-site.com/.well-known/assetlinks.json
```

JSON dikhna chahiye. 404 aaya to app me browser bar dikhega.

---

# Play Store pe daalna hai to

- **$25 ek baar** — Google Play developer account (lifetime)
- `.aab` upload karna hai, `.apk` nahi
- Chahiye: 512×512 icon (bana hua hai), feature graphic 1024×500,
  2-8 screenshots, privacy policy URL
- Review: 1-7 din

**Content rating pe dhyan do.** App me sensual aur wild bands hain, isliye
questionnaire me **saach bolna** — "Mature 17+" ya "Adults only 18+" aayega.
Chhupaya aur pakde gaye to app hat jaayegi.

## Play Store ke bina bhi chal sakta hai

`.apk` file seedha WhatsApp/Drive se bhej do. User "Unknown sources" allow
karke install kar lega. Do logon ke liye ye **bilkul theek hai** — na $25, na
review, na content rating.

---

# iOS ka sach

**PWA seedha App Store pe nahi ja sakti.** Apple ka guideline 4.2 "repackaged
website" apps reject karta hai. Ye 2026 me bhi waisa hi hai.

**Par iPhone pe app fir bhi install hoti hai** — Safari me site kholo → Share →
"Add to Home Screen". Icon aa jaata hai, full screen chalti hai, offline bhi।
App Store me nahi dikhegi, bas.

Aap dono ke liye ye kaafi hai.

---

# Mera suggestion — kya karo

```
1. Vercel pe deploy karo                    10 min
2. Supabase + Google me URL update karo      5 min
3. keep-alive workflow daalo                 5 min
4. PWABuilder se APK banao                  10 min
5. assetlinks.json daalke dobara deploy      5 min
6. APK khud pe install karke test karo
7. Partner ko APK bhej do
```

**Play Store optional hai.** Do logon ki app ke liye sirf APK bhej dena kaafi
hai — $25 aur review ka jhanjhat nahi.

iPhone pe? Safari se "Add to Home Screen".
