# Kya add karna hi chahiye

Aapne poocha "kuch aisi cheez batao jo add karni hi chahiye". Maine poore app
ko dekhkar honest list banayi hai. Ye wishlist nahi hai — har item ke saath
wajah likhi hai ki **kyun ye zaroori hai**, aur kya tootega agar na banaya.

Teen tier me baanta hai. Tier 1 ke bina launch nahi hona chahiye.

---

# ✅ TIER 1 — HO GAYA

1. **Login** — email + Google, done
2. **DB schema + RLS** — 0001/0002/0003, live verified
3. **Partner connection** — invite code pairing, done

# ✅ TIER 2 — zyada hissa ho gaya

4. **Memories** — done (photos + compression + signed URLs)
5. **PWA** — done, 58 entries offline
6. **Sound settings** — done, persist hota hai
7. **Session summary** — done, saare 17 games ko mila

# ✅ TIER 3 — HO GAYA

8. **Streak / progress** — done, guilt-free by design
9. **Surprise pick** — done, weighted (unplayed games first)
11. **Export** — done, JSON + readable HTML

**Bacha sirf:** content packs (#10) — woh already possible hai, JSON
append-only hai, app update nahi chahiye. Naya pack matlab bas nayi file.

---

<details>
<summary>Purana plan (reference ke liye)</summary>

# TIER 1 — ye na hue to app tootega

## 1. Login (Auth) — **sabse zaroori**

**Abhi kya hai:** kuch nahi. Supabase configured hai, keys hain, par koi login
screen nahi.

**Kyun zaroori:** aapki apni requirement thi — "login must properly work".
Aur iske bina:
- Partner connection nahi ho sakta (kaun kiska partner hai pata hi nahi)
- Notes/memories dusre device pe nahi jaayenge
- Long distance rooms me koi identity nahi

**Kya banega:** email + password, Google OAuth button, forgot password,
email confirm flow. Anonymous mode bhi rakhna chahiye — app bina login ke bhi
chale (abhi chalta hai, wahi behaviour bachana hai).

**Ek cheez pehle chahiye aapse:** Supabase dashboard pe Google OAuth ka
client ID aur secret configure kiya hai ya nahi? Nahi kiya to Google button
dabate hi error aayega — us case me main sirf email se shuru karunga.

---

## 2. Database schema + RLS

**Abhi kya hai:** Supabase project khali hai. Ek bhi table nahi.

**Kyun zaroori:** Notes abhi `pending` sync state pe atke rahenge kyunki
`love_notes` table hai hi nahi. Maine code aisa likha hai ki ye **crash nahi
karta** — note local pe safe rehta hai — par sync kabhi nahi hoga.

**Kya banega:** ek SQL migration jisme:
- `profiles`, `couples`, `love_notes`, `memories`, `sessions`, `reactions`,
  `rooms`, `keepalive`
- **Har table pe RLS** — bina iske aapka data public hai. Ye optional nahi hai.
- `pg_cron` cleanup: reactions 24h, room codes 24h, event log 1h
- `keepalive` table — 7-din wale auto-pause se bachne ke liye

**Chhupa hua khatra:** RLS bhoolna sabse aam Supabase galti hai. Table bana
lete hain, RLS enable nahi karte, aur anon key se koi bhi sabka data padh
leta hai. Main har table pe policy ke saath hi likhunga.

---

## 3. Partner connection

**Abhi kya hai:** `ctx.players.me()` hardcoded `'a'` return karta hai. Us screen
pe placeholder text hai.

**Kyun zaroori:** ye poore app ka core hai. 17 games "you aur them" maankar
likhe gaye hain, notes "ek dusre ke liye" hain — par abhi koi "dusra" hai hi
nahi.

**Kya banega:** invite code se pairing (room code jaisa hi), partner ka naam
aur avatar, anniversary date, "saath kitne din" counter.

---

# TIER 2 — ye na hue to app adhoora lagega

## 4. Memories

`MEMORIES.md` poora spec hai, `ui-memories` icon bana hua hai, `memories`
storage bucket configured hai — par screen nahi hai.

Notes ban gaye hain to memories bilkul wahi pattern hai plus photos. Photo
compression pehle se plan me hai (`browser-image-compression`), bucket 5MB
limit ke saath ready hai.

## 5. PWA / install

**Kyun important:** ye couple app hai, phone pe roz khulega. Browser tab me
rehna galat lagta hai.

`vite-plugin-pwa` plan me tha par install nahi hua. Isse milta hai:
- Home screen pe icon
- Full screen (browser chrome nahi)
- **Offline chalna** — poora content bundled hai, service worker se bina net
  ke bhi 17 games chalenge

Ye chhota kaam hai par bada farq daalta hai.

## 6. Sound settings ka asli control

Settings me On/Off buttons hain par volume slider nahi, aur toggle state
persist nahi hoti. `sound.setEnabled` mojood hai, bas UI se properly juda nahi.

## 7. Session summary screen

`ctx.finish()` har game me hai par **abhi kuch karta nahi** — khali function
hai. Matlab game khatam hone pe kuch nahi hota.

Chahiye: kitne round khele, kitne pass kiye, kitna time, phir "dobara khelo"
ya "library pe jao".

---

# TIER 3 — ye baad me, par soch lo

## 8. Streak / progress

`ui-copy.json` me `progress` nav key pehle se hai. Roz khelne ka streak,
kitne games try kiye, Between Us me kaun se base tak pahunche.

Careful rehna hoga: streak ko guilt-trip nahi banana. "Tumne 3 din miss kiya"
ek couple app me bura lagta hai.

## 9. Surprise / random pick

`ui-copy.json` me `surprises` key bhi hai. Ek button jo random game + random
band pick kare. Choice paralysis 17 games ke saath asli problem hai.

## 10. Content packs

Aap already jaante ho — JSON append-only hai, app update nahi chahiye.
Naya pack ka matlab bas nayi JSON file host karna.

## 11. Export / backup

Notes aur memories couple ke liye emotional data hai. "Sab download karo"
button — JSON ya simple HTML page. Bharosa banata hai, aur banane me aadha
ghanta lagta hai.

---

# Mera suggestion — kis order me

```
1. DB schema + RLS        ← foundation, iske bina auth bhi adhoora
2. Auth (email + Google)  ← aapki apni requirement
3. Partner connection     ← app ka core
4. Session summary        ← chhota, par abhi ek visible gap hai
5. PWA                    ← chhota, bada farq
6. Memories               ← bada, par pattern pata hai
```

1-3 saath me hi karne padenge — ek dusre pe depend karte hain.

**Ek sawaal jo pehle chahiye:** Google OAuth Supabase dashboard pe set kiya
hai ya nahi? Isse pata chalega ki main Google button banau ya sirf email se
shuru karun.

</details>
