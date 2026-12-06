# Is round me kya hua

Aapne saat cheezein maangi thin. Paanch ho gayi, do bade kaam bache hain — main saaf-saaf bata raha hoon kya bacha hai.

| # | Kya maanga | Status |
|---|---|---|
| 1 | Content rules ka MD file | ✅ `CONTENT-RULES.md` |
| 2 | Room code se seedha game me entry | ✅ ho gaya |
| 3 | Draw game me draw nahi hota | ✅ 3 bug mile, fix |
| 4 | Saare LD games check karo | ✅ audit banaya, 1 aur bug mila |
| 5 | Profile edit + inbuilt avatars | ✅ ho gaya |
| 6 | Home + game grid rectangle | ✅ ho gaya |
| 7 | **Saara content dobara likhna** | ⏳ **rules ban gaye, likhna baaki** |

---

# 1. CONTENT-RULES.md — sabse zaroori deliverable

Aapne kaha tha "regenerate content.md file according to new rule". Wo bana diya.

Usme hai:
- **Shabd ki table** — `sex`/`सेक्स`, `penis`/`लिंग`, `orgasm`/`ऑर्गैज़्म`, `suck`/`चूसो`, `vagina`/`योनि`, `nipples`/`निपल` — kya likhna hai, kya nahi
- **Banned list** — `edge them`, `go down on`, `आने की बात`, `सवार`, `नोक`
- **Band ke hisaab se kitna khulkar** — wild me poora sex, saaf shabdon me. Example ke saath
- **Har item ka JSON shape** — id format, fields, categories
- **Length rule** — Hindi English ka 0.75×–1.15× ho
- **Generator script ka template** aur chalane ke baad kya verify karna hai
- **Endless targets** — har game ka current vs target count

> Sabse zaroori line jo usme likhi hai: **wild band me ghumav-phirav galti hai, sabhyata nahi.** Jo wild chunta hai wo yahi maang raha hai.

---

# 2. Room code — ab seedha entry

**Pehle:** dono ko dropdown se same game chunna padta tha. Galat chun liya to dono alag game me, bina kisi warning ke.

**Ab:** host jo game kholta hai, wo presence me broadcast hota hai. Guest sirf code daalta hai aur **apne aap usi game me** pahunch jaata hai.

```
Host  → game chunta hai → code banta hai
Guest → sirf code daalta hai → seedha host ke game me
```

Guest ko ab game picker dikhta hi nahi. Screen pe likha aata hai *"They chose the game. Taking you there."*

---

# 3. Draw Together — teen bug

**Bug 1 — stale role.** `iDraw` `round` se banta hai. `onPointerDown` har render pe naya banta hai, par round **network se** badalta hai. Jo touch re-render se pehle aaya, wo purane role se jaancha gaya. Pen kisi ka nahi raha.

**Bug 2 — ek-tarfa start.** "Start" dabane wala hi aage badhta tha, doosra ready screen pe hi baitha rehta. Ab emit pehle hota hai.

**Bug 3 — start bina partner ke.** Button tab bhi kaam karta tha jab partner aaya hi nahi. Ab tab tak "Waiting for them..." dikhta hai.

Fix: `iDrawRef` + `phaseRef`, aur `startRound` state se **pehle** refs set karta hai.

---

# 4. LD audit — ek aur bug mila

Naya file: `scripts/ld-audit.ts`. Char bug-class check karta hai saare 17 games me.

Pehli baar chalane pe **galat** result diya — 8 games ko "together-only" bola. Wo galat tha: wo `PromptGame`/`SimultaneousReveal` ke through sync karte hain. Audit ko delegation follow karna sikhaya, phir:

**Blush Quiz me asli bug mila.** Band pick **sync hi nahi hota tha**. Dono alag band chun sakte the — ek soft, ek wild — alag pool se draw karte, aur "different questions" wali samasya wapas aa jaati.

"Play again" bhi sirf local tha.

Ab dono `sync.dispatch` se jaate hain. Result: **16/17 LD games pass**, 17th (passion-dice) together-only hai.

---

# 5. Profile

**Nayi migration:** `0006_profiles_avatars.sql` — aapko Supabase SQL editor me chalani hai.

- `gender` — sirf default tasveer chunne ke liye. **Kahin label ki tarah nahi dikhta**
- `avatar_preset` — `avatar_url` se alag rakha, taaki chibi chunne se upload mit na jaaye
- `update_my_profile()` RPC — client `user_id` ya `created_at` nahi likh sakta
- `get_partner_profile()` — sirf naam/tasveer/tagline. Email, birthday, timezone nahi

**6 inbuilt chibi avatars** — 3 ladki, 3 ladka. `public/assets/avatars/`

**Tasveer ka kram:**
```
apni upload  →  chuna hua chibi  →  gender ka default  →  app mark
```

Matlab jo kabhi settings kholta hi nahi, use bhi chehra milta hai — khaali grey circle nahi.

**Nayi screen** `/profile` — naam, tagline, photo upload, chibi picker, gender. Partner ka profile bhi neeche dikhta hai.

---

# 6. Design

**Game grid ab tiles hain, line nahi.** `auto-fit minmax(148px)` — phone pe 2 column, bada screen pe 3-4. Art 88px, dekhne layak.

**Home pe ab dono ke chehre** — logo ki jagah tum dono. Tap karo to profile khulti hai. Partner na ho to uski jagah phir bhi rehti hai, halki, taaki jab wo aaye to layout na hile.

---

# 7. Content likhna — ye baaki hai

Ye main saaf bata raha hoon: **rules ban gaye, content dobara nahi likha.**

Kyun: aap **6,000+ items** ko naye rules pe chahte hain. Ye ek turn ka kaam nahi hai — 400/band × 5 games = 6,000 lines, plus procedural slots. Aur agar main jaldi me likhta, to wahi adhoori quality wapas aati jiski aapne shikayat ki.

Isliye pehle **rules likhe aur audit me daale**, taaki jo bhi likha jaaye wo apne aap check ho.

**Ab kya karna hai — batao main shuru karta hoon:**

| Kaam | Kitna |
|---|---|
| Wild band — 150 nayi lines × 3 games | sabse pehle, kyunki shikayat wahin thi |
| Sensual band — 150 × 3 | |
| Slot games — Spin/Dice/Scene expand | count teen guna kar dega |
| Soft band + flat pools | |

Agle turn me **Dare Me + Truth or Tease + Blush Quiz ke wild band** se shuru karta hoon — 450 nayi lines, poori tarah unfiltered, `CONTENT-RULES.md` ke hisaab se. Phir aap dekhkar batao ki tone sahi hai ya nahi, phir baaki likhta hoon.

---

## Aapko abhi kya karna hai

1. **Supabase SQL editor** me `0006_profiles_avatars.sql` chalao — warna profile save nahi hoga

Verify: `select * from public.update_my_profile('Test');` → `not authenticated` aana chahiye (yahi pass hai).

---

```
tsc CLEAN · audit 0 errors · 8/8 test suites PASS
10/10 routes · 6/6 avatars · budget PASS
16/17 LD games structurally clean
```
