# Home + Us redesign — aur ek chhupa hua bug jo mila

Design ka kaam shuru karne se pehle ek cheez pakdi gayi jo zyada zaroori thi.

---

# Pehle: 11 stylesheets chup-chaap toote hue the

Kaam shuru karte hi maine check kiya ki CSS me jo tokens use ho rahe hain, wo asal me exist bhi karte hain ya nahi. Jawab: **nahi**.

```
--accent-deep     MISSING
--fs-display-3    MISSING
--fs-h1  --fs-h2  --fs-h3   MISSING
--fs-small        MISSING
--ink-soft        MISSING
--bg  --danger-tint  --lilac-500  --mint-100/500/700   MISSING
```

Pichhle turn me maine Profile page banate waqt kuch tokens **maan liye** the ki hain. Wo nahi the. Aur purane code me bhi 10 aur files me yahi problem thi.

**CSS me ye bilkul chup-chaap fail hota hai.** `var(--nahi-hai)` likho to poori declaration gir jaati hai — koi console error nahi, koi build warning nahi. Bas element browser default pe chala jaata hai aur halka sa ganda dikhta hai.

Isliye Profile page ke font-size aur colour aa hi nahi rahe the.

**Fix:** har token asli token pe map kiya (`--accent-deep` → `--pink-700`, `--fs-small` → `--fs-meta`, waghera). 13 files theek hui.

**Aur ab audit isse pakadta hai.** Ek naya rule joda. Do baar galti bhi ki jo batana chahiye:

1. Pehla regex `^\s*--token:` tha — par `tokens.css` me ek line pe kai tokens hain (`--sp-1: 4px; --sp-2: 8px;`), to sirf pehla milta tha aur 30 files galat se fail ho rahi thi.
2. Phir `var(--x, #fallback)` wale bhi fail ho rahe the — wo **safe hain**, fallback lag jaata hai. Sirf bina fallback wala girta hai.

Dono theek karke guard verify kiya — nakli token daala, audit ne pakad liya.

---

# Home page

## Pehle kya galat tha

Chaar box, chaaron ka **same weight**. Aankh ko kahin tikne ki jagah nahi thi, to poora page menu jaisa lagta tha. Aur:

- Subah 7 baje aur raat 1 baje **bilkul same** dikhta tha
- "Seventeen games" likha rehta tha chahe tumne 0 khela ho ya 400 round

## Ab

**1. Ek cheez badi hai.** Hero full-bleed card hai, baaki sab se lagbhag dugna weight. Aankh wahin girti hai.

**2. Waqt ke hisaab se badalta hai.** Chaar slot — subah, dopahar, shaam, raat. Har ek ka apna greeting aur apna gradient:

```
morning    "Good morning"       warm cream → pink
afternoon  "Good afternoon"     pink → lilac
evening    "Good evening"       deep pink → violet
night      "Still awake"        muted violet
```

Raat 1 baje "Good evening" dikhna wo chhoti si galti hai jo batati hai ki software pe dhyaan nahi diya gaya.

**3. Tumhare khelne ke hisaab se badalta hai.** Naya user ko invitation. Streak wale ko streak. Jinka favourite game hai unhe seedha uska card.

**4. Rows ek-ek karke aati hain.** 70ms ke gap se fade-up. Isse page "bana hua" lagta hai, "joda hua" nahi.

**5. Featured games roz badalte hain.** Day-of-year se rotate hote hain — deterministic, to re-render pe hilte nahi, par kal alag 4 honge.

**6. Do glow blobs** hero me, dheere-dheere drift karte. Ek bhi image request nahi — pure CSS.

---

# Us page

## Pehle

Do **akshar** golon me (`A` aur `K`), ek din ka number, do buttons. Jabki avatars ban chuke the aur use hi nahi ho rahe the.

## Ab

**Asli avatars** — jo tumne profile me set kiya, ya chibi, ya gender default.

**Bada counter** — 56px me din. Ye page ka hero hai.

**Milestone progress bar.** Ye mera favourite hissa hai:

```
One year                    47 days to go
████████████████████░░░░░░
```

Milestones wo hain jo log **sach me** manate hain — 30 din, 100 din, aadha saal, ek saal, 500 din, 2 saal, 1000 din. 500 din pehle isliye nahi kyunki wo round number nahi lagta jab tak 1 saal na nikal jaye.

**Chaar stat tiles** — sessions, rounds, 17 me se kitne khele, sabse lambi streak.

**Chaar shortcut rows** — LD room, note, memories, progress. Har ek ka apna tint, to chaar grey boxes nahi lagte.

Sab kuch **pehle se maujood data** se banta hai. Kuch naya store nahi kiya.

---

# Verify

```
tsc                  CLEAN
audit                NO ERRORS, 0 warnings
                     (111 tokens defined, 0 dangling)
validate-content     ALL OK
8/8 sims             PASS
13/13 routes         200
budget               CSS 11.8/24 · entry 53.5 KB gz · PASS
```

---

# Ab kya bacha

**Tumhe karna hai:** Supabase SQL editor me `0006_profiles_avatars.sql` chalao. Iske bina profile save nahi hoga aur Us page pe partner ka naam/DP nahi aayega.

Uske baad batao kya karna hai — baaki 15 games ke tiles bhi is design pe la sakta hoon, ya kuch aur.
