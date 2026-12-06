# Notifications, images aur stickers — setup

## Pehle: SQL chalao

Supabase dashboard → SQL Editor → `supabase/migrations/0009_chat_media_and_push.sql`
ka poora content paste karke run karo.

Isse milta hai:
- chat me `image` aur `sticker` message types
- private **`chat`** storage bucket (3 MB cap, sirf images)
- `push_subscriptions` table
- **ek purana bug ka fix:** `cleanup_chat()` kabhi call hi nahi ho raha tha.
  0007 me wo function bana tha lekin cron `cleanup_ephemeral()` ko bulata hai,
  aur usme `cleanup_chat()` tha hi nahi. Matlab **7-din wala chat sweep aaj
  tak chala hi nahi**. Ab wired hai.

---

## Sticker ab chat me bhi hain

Wahi stickers, wahi folder — ab **chat aur games dono** me.

```
public/assets/stickers/            -> "Stickers" tab
public/assets/stickers/romantic/   -> "Romantic" tab
```

Chat me neeche **speech-bubble button** dabao → picker khulta hai → tab
select karo → sticker bhejo.

Sticker bhejne me **koi upload nahi hota** — file already app ke saath hai,
bas uska id jaata hai. Matlab instant, aur storage zero.

---

## Photo bhejna

Camera button dabao → gallery ya camera → photo chuno.

**Compression apne aap hoti hai.** Maine asli numbers naape:

| | |
|---|---|
| original (4032×3024 phone photo) | **8.2 MB** |
| bhejne ke baad | **571 KB** |
| kami | **93%** |

Ye worst case hai (bahut detail wali photo). Normal photo isse bhi choti hoti
hai. 1 GB free storage me lagbhag **1,800 aisi photo** aa jayengi — aur wo bhi
7 din baad delete ho jati hain, toh kabhi bharegi hi nahi.

**Photo temporary hai — ye jaan-boojh kar hai.** Server 7 din baad mita deta
hai. Rakhni ho to photo par **save button** (ya photo tap karke full screen →
"Save to device") se apne phone me utar lo. Chat screen par ye likha bhi hai
taaki koi galti se na khoye.

Caption bhi bhej sakte ho: pehle text likho, phir camera button dabao.

---

## Real notifications — **haan, PWA me possible hai**

Sach ye hai:

| Device | Kaam karta hai? |
|---|---|
| **Android** (Chrome/Edge/Samsung/Firefox) | **Haan, poora.** App band ho, phone lock ho — notification aayega |
| **Desktop** Chrome/Edge/Firefox | Haan, poora |
| **iPhone / iPad, iOS 16.4+** | Haan — **lekin pehle app ko Home Screen me add karna padega**. Safari tab me kaam nahi karta. Ye Apple ki paabandi hai, code se nahi hat sakti |
| iOS 16.4 se purana | Nahi. In-app vibration phir bhi chalega |

Paisa: **zero**. Notification browser ki apni push service bhejti hai
(Chrome ke liye Google, Firefox ke liye Mozilla, Safari ke liye Apple).
Supabase Edge Function free tier me 500,000 calls/mahina — tum dono milkar
kuch sau use karoge.

### Setup — 5 minute

**1. Keys banao** (free, ek command):

```bash
npx web-push generate-vapid-keys
```

Do keys milengi: Public aur Private.

**2. Public key** `.env.local` me daalo:

```
VITE_VAPID_PUBLIC_KEY=<public key yahan>
```

**3. Edge function deploy karo:**

```bash
supabase functions deploy notify-partner
supabase secrets set VAPID_PUBLIC_KEY=<public>
supabase secrets set VAPID_PRIVATE_KEY=<private>
supabase secrets set VAPID_SUBJECT=mailto:abhishekyadav954698@gmail.com
```

**Private key kabhi bhi `.env.local` me mat daalna** — wo browser bundle me
chali jayegi aur koi bhi tumhare users ko notification bhej sakega.

**4. App me:** Settings → Notifications → "Turn on notifications".

Agar key set nahi hai to Settings saaf-saaf likh dega ki setup nahi hua —
chup-chaap fail nahi hoga.

### Notification me kya dikhta hai

```
Between Us
sent you a photo
```

**Message ka text jaan-boojh kar nahi dikhata.** Notification lock screen par
aata hai, aur is app ke messages lock screen ke liye nahi hain.

---

## Verify

```
typecheck   clean
build       4.3s · zero warnings
npm test    20 steps · all pass
audit       0 errors · 0 warnings
SQL         9/9 migrations parse
```

Naye test: `chat-media-sim` (51 checks) aur `compress-check` (12 checks).

---

## Honest baat

Jo cheezein maine **verify kar li**:
- migration parse hoti hai, sab constraints sahi hain
- StickerPicker sach me render hota hai — 2 tabs, Romantic tab present
- ChatImage render hota hai, uploading state dikhta hai
- compression ke numbers asli naap hain, andaaza nahi
- `push-sw.js` sach me build ki `sw.js` me import hota hai (grep karke dekha)

Jo **verify nahi kar paya**:
- asli notification phone par aata hua — uske liye VAPID keys, deploy, aur do
  asli device chahiye. Code aur SQL sahi hain, lekin end-to-end delivery tum
  hi confirm kar paoge.
- photo upload ka poora round trip — canvas compression browser me hi chalta
  hai, Node me nahi.

Ye isliye keh raha hoon kyunki tumne kaha tha honest status chahiye.
