# PWA update aur APK — pura jawab

---

## 1. "App pehle se bana hua hai, ab kya karna hoga?"

**APK dobara banane ki zarurat NAHI hai.**

TWA/PWABuilder ka APK sirf ek khaali khol hai — wo bas tumhari website ko
fullscreen me kholta hai. Asli app har baar server se aati hai.

```
APK (khol)  →  https://tumhari-site.com  →  yahan asli app hai
```

To update ka tarika:

```bash
git push          # Vercel khud deploy kar dega
```

Bas. User ko app me **"New version available"** card dikhega, wo Update
dabayega, aur naya version aa jayega. APK wahi purana chalta rahega.

### APK sirf tab dobara banana padega

| Kya badla | APK dobara? |
|---|---|
| Koi bhi code, game, content, design | **Nahi** |
| App ka naam ya icon | Haan |
| Package ID (`in.erabhi.betweenus`) | Haan |
| Domain badla | Haan |

---

## 2. Update system — ab kya laga hai

Pehle `registerType: 'autoUpdate'` tha, aur **app ne kabhi `registerSW` call
hi nahi kiya tha**. Matlab update ka koi control nahi tha — page kabhi bhi
apne aap reload ho sakta tha, khel ke beech me bhi.

Ab ye hai:

### Update card

```
┌────────────────────────────────┐
│  ❤   New version available     │
│      A new version of          │
│      Between Us is ready.      │
│                                │
│   [ Later ]  [ Update now ]    │
└────────────────────────────────┘
```

Hindi me: **"नया वर्ज़न आ गया"** / **"अभी अपडेट करो"**

### Andar kya hota hai

1. Naya `sw.js` install hota hai aur **wait** karta hai (activate nahi hota)
2. Card dikhta hai
3. User "Update now" dabata hai
4. `SKIP_WAITING` message jaata hai → naya worker activate hota hai
5. Page reload, naya version

**Khel ke beech me kabhi apne aap reload nahi hoga.**

### Ek trap jisme main phas raha tha

Maine pehle `skipWaiting: true` set kiya tha. Build check karke pata chala ki
workbox ne **bina kisi shart ke** `self.skipWaiting()` likh diya — matlab naya
worker install hote hi activate ho jaata, card dikhne se **pehle**. Prompt
bekaar ho jaata.

Sahi tarika: `skipWaiting: false`, aur client `updateSW(true)` se message
bhejta hai. Ab build me `skipWaiting()` message listener ke **andar** hai.
`scripts/pwa-audit.mjs` ye check karta hai.

### Update kab check hota hai

- Har **1 ghanta**
- Jab app **foreground me wapas** aata hai
- Offline ho to skip (bekaar error nahi)

---

## 3. Cache — ek bada bug theek hua

`index.html` par **koi Cache-Control rule tha hi nahi**. Ye PWA ka sabse
common trap hai:

> Purana `index.html` cache me → wo purane hashed bundles ko point karta hai →
> naya `sw.js` kabhi milta hi nahi → **user hamesha ke liye purane version pe
> atak jaata hai**

Ab:

| File | Cache |
|---|---|
| `index.html` | `max-age=0, must-revalidate` |
| `sw.js` | `max-age=0, must-revalidate` |
| `manifest.webmanifest` | `max-age=0, must-revalidate` |
| `/assets/*.js` `.css` (hashed) | 1 saal, immutable |
| Images | 30 din |

### API kabhi cache nahi hoti

```
supabase.co/storage/.../sign/   → StaleWhileRevalidate  (photos)
supabase.co/*                   → NetworkOnly           (auth, DB, realtime)
```

Order zaroori hai — workbox **pehla** matching rule leta hai. Signed-storage
rule pehle hai, warna photos kabhi cache na hoti. Audit ye order check karta
hai.

---

## 4. Bada navbar/URL bar — yahi asli sawaal 😒

Ye **PWABuilder ki galti nahi hai**. Ye isliye hai kyunki
**`assetlinks.json` missing hai**.

Android ko proof chahiye ki APK aur website ek hi banda ka hai. Proof na mile
to wo "Custom Tab" mode me khol deta hai — matlab URL bar ke saath.

### Theek kaise karo

**Step 1** — PWABuilder ne jo ZIP diya tha usme `assetlinks.json` hai.
Nahi mila to `signing-key-info.txt` me SHA-256 fingerprint hai, ya nikalo:

```bash
keytool -list -v -keystore signing.keystore -alias <alias>
```

**Step 2** — File yahan daalo:

```
public/.well-known/assetlinks.json
```

Content aisa dikhta hai:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "in.erabhi.betweenus",
    "sha256_cert_fingerprints": ["AB:CD:EF:..."]
  }
}]
```

**Step 3** — Deploy karke check karo:

```bash
curl https://tumhari-site.com/.well-known/assetlinks.json
```

JSON dikhna chahiye, 404 nahi.

**Step 4** — Phone pe app ka data clear karo aur dobara kholo. Android
verification ko cache karta hai, isliye purana result chipka rehta hai.

### Fir bhi na jaye

Google ka official tester:

```
https://developers.google.com/digital-asset-links/tools/generator
```

Sabse common galti: **fingerprint galat hai**. Debug key se sign kiya aur
release key ka fingerprint daala, ya ulta. Dono me alag hota hai.

`vercel.json` me `Content-Type: application/json` pehle se set hai — wo bhi
ek common wajah hoti hai.

---

## 5. Test

```bash
npm test              # 13 suites, pwa-audit included
npm run pwa-audit     # sirf PWA (build ke baad)
```

PWA audit 20 cheezein check karta hai — skipWaiting gating, cache rules, API
safety, manifest, icons.
