# Ye chalayein — isi order me

```bat
npm ci
npm run doctor
npm run dev
```

`npm ci` zaroori hai. `npm install` **nahi**. Wajah neeche.

---

## Asli bug mil gaya — aur wo mera hi tha

Aapke screenshot me dono taraf "Connecting" tha. Maine pichhli do baar jo fix
kiye wo sahi the **lekin asli wajah nahi thi**. Ab mil gayi:

### supabase-js channels ko topic se CACHE karta hai

`client.channel('room:ABC')` do baar call karo to **wahi object** milta hai.

React StrictMode har effect ko development me do baar mount karta hai:
mount → cleanup → mount. Aur `join()` async hai — wo `getSupabase()` par ruk
jata hai. Toh:

```
mount 1   : join() shuru, await par ruka
cleanup 1 : dispose() chala
mount 2   : join() shuru -> client.channel('room:ABC')
            -> mount 1 ka WAHI channel mila, jo pehle se subscribed hai
            -> agla .on(...) call THROW karta hai:
               "cannot add broadcast callbacks after subscribe()"
```

Wo throw `join()` ke andar hota tha, `subscribe()` tak pahunchne se pehle. Toh
status `'connecting'` par set hokar **kabhi hilta hi nahi tha**. Bilkul wahi
jo aapki screen par tha.

Maine ye aapke asli Supabase project par reproduce kiya — script ne wahi error
throw kiya. Phir fix lagakar dobara chalaya:

```
[mount1] aborted after dispose (correct)
[mount2] SUBSCRIBED
live channels: 1    presence keys: ['mount2']
RESULT: FIXED — one channel, one member, no zombie
```

Aur do-device test (do alag client, jaise do phone):

```
A: status=open partnerOnline=true
B: status=open partnerOnline=true
A received: [{"type":"move","cell":0,"by":"B"}]
B received: [{"type":"move","cell":4,"by":"A"}]
RESULT: BOTH CONNECTED, MOVES SYNC BOTH WAYS
```

**Ye StrictMode ke bina bhi hota tha:** lobby (`Room.tsx`) ka channel abhi
zinda hota hai jab `GameHost` usi topic par join karta hai. Production me bhi
wahi collision. Ab `join()` pehle us topic ka koi bhi purana channel hata deta
hai, aur har `await` ke baad check karta hai ki room dispose to nahi ho gaya.

---

## `ws://localhost:443` wala error — bhi meri galti

`vite.config.ts` me `hmr: { clientPort: 443 }` likha tha. Ye **mere cloud
sandbox** ke liye chahiye tha (wo HTTPS proxy ke peeche chalta hai). Aapke
laptop par iska matlab tha ki browser `ws://localhost:443` par connect karne
ki koshish kare, jabki server `5173` par hai. Isliye hot reload kabhi kaam
nahi kiya.

Ab default par chhod diya. Proxy chahiye to `VITE_HMR_PORT` set kar dena.

---

## Wo saari deprecation warnings — version mismatch thi

Aapke `package-lock.json` me **vite 5.4.21** likha hai, lekin aap
**vite 8.2.2 (rolldown)** chala rahe the. Kabhi `npm install vite@latest`
type ka command chala hoga.

Isi se ye sab aaya:
- `oxc` / `rolldownOptions` / `plugin-react-oxc` warnings
- `vite.config.ts:144` wala TS2769 (rolldown me `manualChunks` sirf function
  ho sakta hai)
- `[PLUGIN_TIMINGS]` ka lamba block

Maine `vite`, `@vitejs/plugin-react`, `typescript` — teeno ko exact version par
pin kar diya aur lockfile regenerate kiya. **Isliye `npm ci` chalana, `npm
install` nahi** — `npm ci` bilkul wahi install karta hai jo lockfile me hai.

`npm run doctor` naya command hai: agar aapka environment lockfile se alag
hua to wo saaf-saaf bata dega.

---

## Aur kya theek kiya

Wo 4 `INEFFECTIVE_DYNAMIC_IMPORT` warnings asli dead code the — `Progress.tsx`
me `notes`/`memories`/`progress` ek hi file me static **aur** dynamic dono
tarah import ho rahe the. `auth` bhi aise hi. Hata diya, ab build bilkul saaf
hai.

---

## Verify

| | |
|---|---|
| typecheck | clean |
| build | 4.1s, **zero warnings** |
| npm test | 17 steps, sab pass |
| link-sim | 29 checks (naya) |
| audit | 0 errors |
| content / SQL | OK |

Ab do phone par kholiye. Agar phir bhi atke to browser console (F12) ka
**laal error** bhej dijiye — ab status latakta nahi, asli message dikhega.
