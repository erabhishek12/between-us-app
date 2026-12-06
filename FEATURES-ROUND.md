# Chat, countdown, dark mode, fonts — aur ek badi cheez jo missing thi

Sab feature ban gaye. Ek baat pehle jo shayad tumhe pata bhi nahi thi.

---

# Fonts kabhi load hue hi nahi the

`tokens.css` me pehle din se likha tha:

```css
--font-display: 'Baloo 2', 'Quicksand', system-ui, ...;
--font-body:    'Nunito', 'Quicksand', system-ui, ...;
```

Par **kahin se load hi nahi ho rahe the.** `index.html` me koi `<link>` nahi, `public/` me koi font file nahi. Poora app aaj tak **system-ui** me chal raha tha.

Isliye display type kabhi waisa nahi laga jaisa design me socha gaya tha. Tumne "font design enhance karo" bola — asal me font kabhi tha hi nahi.

**Ab self-hosted hain.** Google se link karne ke bajaye files download karke `public/fonts/` me daali:

- Koi third-party request nahi — kisko pata na chale ki app kaun use kar raha hai
- **Offline chalta hai** — PWA ke liye zaroori
- CDN ka blocking round-trip nahi

12 files, 562 KB total — par `unicode-range` ki wajah se browser sirf zaroori subset uthata hai. Devanagari (112 KB) sirf tab jab Hindi text ho.

`font-display: swap` — text turant fallback me dikhta hai, file aane pe upgrade ho jaata hai. Kabhi invisible nahi.

---

# Dark mode

Tokens do tier me the, isliye ye saaf nikla: **sirf Tier 1 override kiya**. Saare semantic tokens (`--surface`, `--text`, `--border-subtle`) `var(--tier1)` hain, to ek bhi component CSS chhune ki zaroorat nahi padi.

**Warm dark, grey nahi.** Couple app ko raat me thanda slate grey banana usse developer tool jaisa bana deta hai. Base deep plum hai.

Ek cheez jo dhyaan me rakhni padi: `#C2185B` (pink-700) plum pe padha hi nahi jaata. To dark me wo **tint** ban jaata hai shade ke bajaye:

```
light:  --pink-700: #C2185B   (gehra)
dark:   --pink-700: #FFA8C8   (halka)
```

Shadows bhi badle — dark ground pe black shadow invisible hai, to gehri shadow + halki white rim.

**Teen states, do nahi:** Light → Dark → Automatic. Zyadatar log chahte hain ki app phone jaisa ho; jo nahi chahte unhe explicit override milta hai.

**White flash nahi hota.** `index.html` me inline script hai jo first paint se pehle theme set kar deta hai. React me hota to dark user ko ek frame safed screen dikhti.

> Yahan ek galti ki: storage prefix `between-us:` maan liya tha, asal me `bu:v1:` hai. To script kaam hi nahi karta. Pakda aur theek kiya.

---

# Chat + Miss button

## Storage — jaisa tumne kaha

```
DB     temporary   7 din baad khud delete
LOCAL  permanent   localStorage me, kabhi delete nahi
```

DB **delivery channel** hai, archive nahi. Isse free tier bilkul aaram se chalta hai — 50 user ek hafte tak khoob chat karein to bhi kuch MB, aur wo badhta nahi.

## Delivery — do raste, jaan-boojhkar

1. **Realtime broadcast** — turant, koi row read nahi. Isse partner ka phone tab buzz karta hai jab wo dekh raha ho.
2. **Row insert** — reload ke baad bhi message rehta hai, aur agar partner offline tha to baad me mil jaata hai.

Sirf broadcast se message kho jaate. Sirf insert se slow hota aur polling chahiye hoti. Dono saath me sasta aur sahi hai.

## Miss button

Bina text ka message. Dusre phone pe **vibrate** hota hai aur nudge card dikhta hai. Kuch likhna nahi padta — isiliye use hoga.

**30 second cooldown hai.** Jo button kisi aur ka phone bajata hai usme cooldown zaroori hai, warna wo hathiyar ban jaata hai. Button pe counter dikhta hai.

Vibration pattern alag hain: nudge `[90,60,90,60,140]`, normal message `40`.

## Unread badge

Channel **Shell** kholta hai, Chat screen nahi. Isliye message tab bhi aata hai (aur phone buzz karta hai) jab tum kisi bhi screen pe ho. Header me badge dikhta hai.

---

# Countdown

Do counter, ek hi date se:

**Upar ginta hai** — kitne din saath. Din + ghante + minute + second.
**Neeche ginta hai** — agli saalgirah tak.

Dono `together-since` padhte hain jo Us page pehle se likhta hai.

**Tick smart hai** — jab seconds dikhte hain tabhi 1 second pe, warna 60 second pe. Din ka counter har second re-render karna bekaar hai.

## 29 February

Ye woh bug hai jo saal me ek baar dikhta hai aur bahut bura lagta hai. Non-leap year me 29 Feb hai hi nahi, aur JavaScript chupchaap **1 March** bana deta hai.

Ab month ke aakhri din pe clamp hota hai:

```
2020-02-29 → 2026 me: 2026-02-28  ✓  (1 March nahi)
2020-02-29 → 2028 me: 2028-02-29  ✓  (leap year, 29 hi)
```

Test me dono cover hain.

---

# Naya test: chat-sim

22 checks, sab pass.

**Message merge** — har message do baar aa sakta hai (broadcast + reload fetch), aur optimistic copy alag id pe hoti hai. Galat hua to duplicate bubbles.

```
PASS  ten duplicates collapse to one
PASS  confirmed beats pending
PASS  confirmed still wins when it arrives first
PASS  repeated merges do not grow the log
PASS  a changed id would duplicate without an explicit filter
```

Aakhri wala zaroori hai — ye batata hai ki `merge()` akela kaafi **nahi** hai jab temp id badalti hai, isiliye `push()` me explicit filter hai.

**Anniversary dates** — 29 Feb, month-end, year rollover, future date.

---

# Audit ne phir pakda

`theme.ts` pe warning aayi: "addEventListener without cleanup".

Yahan wo **jaan-boojhkar** hai — store poore page ke liye ek baar banta hai, remove karne ka matlab hoga theme system follow karna band kar de. Par rule sahi hai, kyunki component ke andar ye har mount pe leak karta.

To rule ko sikhaya ki documented singleton accept kare, aur guard verify kiya (justification hataya → warning wapas aayi).

---

# Verify

```
tsc                CLEAN
audit              NO ERRORS, 0 warnings (111 tokens, 0 dangling)
9/9 sims           PASS  (chat-sim naya)
14/14 routes       200
fonts              3/3 served
budget             CSS 13.9/24 · entry 58.1 KB gz · PASS
```

---

# Tumhe karna hai

Supabase SQL editor me **do** migration chalao:

```
0006_profiles_avatars.sql    profile + avatars
0007_chat_and_nudge.sql      chat + miss button
```

`0007` ke aakhir me ek note hai — hourly cleanup job me ye line add karni hai:

```sql
perform public.cleanup_chat();
```

Iske bina purane message DB me pade rahenge (app phir bhi chalega, bas sweep nahi hoga).

**Verify:** dono me se koi bhi RPC chalao, `not authenticated` aana chahiye — yahi pass hai.

> Ek cheez pehle hi bata deta hoon: `0007` likhte waqt maine `is_couple_member()` helper maan liya tha. Wo exist nahi karta — asal helper `my_couple_ids()` hai. Migration chalane se **pehle** pakad kar theek kar diya, to jo file tumhare paas hai wo sahi hai.
