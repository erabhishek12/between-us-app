# Final Audit — poora codebase check

Aapne kaha "ek-ek karke sab check karo aur bug mile to fix karo". Maine
automated audit likha (`tools/audit.py`) jo har woh galti dhoondhta hai jo is
project me **asal me ho sakti hai** — generic linter nahi.

Chalane ke liye: `python3 tools/audit.py`

---

## Pehle: Couple Puzzle ka photo — aapne sahi pakda

Maine likha tha "photo local rehti hai, privacy ke liye". **Woh galat tha.**

LD me photo share na karne ka matlab: partner **alag tasveer** solve karta,
jabki moves sync hote rehte. Do log alag-alag picture pe khel rahe hote aur
pata bhi nahi chalta — ye feature na hone se bura hai.

**Ab theek hai:**
- Photo compress hoti hai, `drawings` bucket me jaati hai
- Sirf **storage path** wire pe jaata hai, bytes nahi
- Partner signed URL se load karta hai
- **24 ghante me apne aap delete** — `0004` migration me cron rule
- Screen pe saaf likha hai: *"तुम्हारी फ़ोटो इस खेल के लिए उन्हें जाएगी, फिर एक दिन बाद हट जाएगी।"*
- Upload fail ho to game chalta rehta hai, bas dono apni-apni photo dekhte hain

Naya bucket nahi banaya — `drawings` pehle se transient, image-only, 2 MB aur
cron se साफ़ hota hai. Puzzle photo bilkul utni hi disposable hai.

---

## Audit ne 6 asli bug pakde — sab ek hi family ke

Sabse chaunkane wali baat: chhe alag files me **wahi galti** thi, aur maine
khud paanch me se teen naye code me ki thi.

### Galti: `setState` updater ke andar side effect

```jsx
setRemaining((r) => {
  const next = r - 0.1;
  if (next === 0) onComplete();   // ← ye do baar chal sakta hai
  return next;
});
```

React updater ko **ek se zyada baar** chala sakta hai (StrictMode, aur aage
concurrent rendering). Updater sirf value nikalne ke liye hai — usme sound,
network, ya callback **kabhi nahi**.

| File | Kya toota tha |
|---|---|
| `between-us/Timer.tsx` | `onComplete()` do baar → **card apne aap skip ho sakta tha** |
| `brain-battle` | timer tick sound + double resolve |
| `brain-battle` (sync) | score **do baar** partner ko jaata |
| `heart-match` | teen nested updaters, `best` do se badhta, win sound double |
| `couple-puzzle` | solve hone pe completion sound double |
| `draw-together` | timer warning double, round do baar khatam |

Timer wala sabse gambhir tha — **gameplay bug** hai, cosmetic nahi.

Ab audit me permanent rule hai, ye dobara ghusega to build pe hi pakda jaayega.

---

## Baaki sab jo check hua

| Area | Result |
|---|---|
| 17 game folders + 17 lazy loaders | PASS |
| `Math.random` games/ me | **zero** — sirf seeded RNG |
| LD sync | **17/17** games |
| Echo guard (remote path emit na kare) | intact |
| Object URL leaks | sab revoke hote hain |
| Interval / listener cleanup | sab clean |
| Content pools 200/band floor | PASS |
| Content ids | **4,839 unique, 0 duplicate** |
| Routes | 14 wired, koi orphan screen nahi |
| Auth gate + offline fallback | present |
| Service-role key client me | **nahi** |
| `.env.local` gitignored | haan |
| Card naming `padStart(3)` | nahi (spec rule) |
| `box-shadow` animation | nahi (spec rule) |
| Emoji reaction tray ke bahar | nahi |
| RLS recursion | none, sab table reachable |

## Tests

```
sim           PASS   Between Us engine
draw-sim      PASS   stroke protocol + free-tier budget
progress-sim  PASS   streaks + surprise weighting
repeat-sim    PASS   0 repeats over 10 days
sync-sim      PASS   echo guard + answer privacy
```

## Build

```
Initial JS    97.1 / 180 KB  PASS
Initial CSS    9.5 /  24 KB  PASS
Between Us    27.4 / 120 KB  PASS
Largest game  47.8 /  60 KB  PASS
tsc           0 errors
17/17 modules compile · 11/11 routes 200
```

---

## Bacha kya hai

**Sirf assets.** Code side pe kuch pending nahi.

```
UI art:  16 / 95
Cards:    0 / 180
```

Ye aap daal rahe ho. Missing art crash nahi karti — placeholder dikhta hai.

Aur **deploy** — hosting, redirect URLs, keep-alive cron. ~1 ghanta.
