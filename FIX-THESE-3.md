# Teen problems — jad aur ilaaj

Teeno alag cheezein thin. Do meri galti, ek dashboard config.

| # | Problem | Kiski galti | Aapko kya karna hai |
|---|---|---|---|
| 1 | `invite_code is ambiguous` | **Mera bug** | Ek SQL file chalao — 2 min |
| 2 | Google `redirect_uri_mismatch` | Dashboard config | Google Console me ek URL paste karo — 3 min |
| 3 | Puzzle solve karne pe kuch nahi | **Mera bug** | Kuch nahi, fix ho gaya |

---

# 1. Invite code — `column reference "invite_code" is ambiguous`

## Kya hua tha

`create_couple()` function aise likha hai:

```sql
returns table (couple_id uuid, invite_code char(6))
```

PL/pgSQL me `RETURNS TABLE` ka column naam **function ke andar ek variable ban jaata hai**. Isliye is line me `invite_code` ka do matlab ho gaya:

```sql
exit when not exists (
  select 1 from public.couples where invite_code = code
);                          -- ^^^^^^^^^^^ ye column hai ya variable?
```

Postgres andaza nahi lagata — seedha error **42702** deta hai. App me wahi 400 ban ke aaya.

> **Ye pehle kyun nahi pakda gaya:** jis user ka couple pehle se bana hai, wo function ke shuru me hi `return` ho jaata hai aur is line tak pahunchta hi nahi. Bug sirf **naya code banane** ke raste pe hai — jo aapne abhi try kiya.

## Fix

Nayi file bani hai: **`supabase/migrations/0005_fix_ambiguous_invite_code.sql`**

Do cheezein ki hain:
1. Column ko qualify kiya — `c.invite_code` (alias ke saath). Isse ambiguity khatam.
2. Variables ka naam badla — `v_code`, `v_new_id`. Ab future me koi statement column naam se takra hi nahi sakta.

Return hone wale JSON keys **wahi hain**, isliye app ka code badalna nahi pada.

`join_couple()` bhi saath me theek kiya — usme ye bug nahi tha (wo scalar return karta hai), par uske SELECT unqualified the, ek edit door the isi galti se.

## Aapko kya karna hai

1. Supabase Dashboard → **SQL Editor** → New query
2. `supabase/migrations/0005_fix_ambiguous_invite_code.sql` ka poora content paste karo
3. **Run**

Confirm karne ke liye ye chalao:

```sql
select * from public.create_couple();
```

**`ERROR: not authenticated` aana chahiye — yahi PASS hai.** SQL editor me `auth.uid()` nahi hota, to yahan tak pahunchna hi saabit karta hai ki ambiguity gayi.

Agar phir bhi `42702 ambiguous` aaye — matlab migration apply nahi hui.

---

# 2. Google login — `Error 400: redirect_uri_mismatch`

## Kya hua tha

Aapne kaha sab sahi set hai — par maine live check kiya. Supabase Google ko **ye exact URL** bhejta hai:

```
https://buvqkqpubgutolklgysx.supabase.co/auth/v1/callback
```

Ye string Google Console ki allowed list me **nahi** hai. Google exact match maangta hai — ek character ka farq bhi chalega nahi.

> Sabse common galti: log yahan apni **app** ka URL daal dete hain (`localhost:5173` ya vercel wala). **Google ko app ka URL nahi chahiye — Supabase ka callback chahiye.** Browser ka safar hai: App → Google → **Supabase callback** → App.

## Fix — Google Cloud Console

1. [console.cloud.google.com](https://console.cloud.google.com) → apna project
2. **APIs & Services → Credentials**
3. Apna OAuth 2.0 Client ID kholo (`12301702859-fo2c25k2d2dcc180h5b4f3nvcfpptvhi...`)
4. **Authorised redirect URIs** me **Add URI**, aur bilkul ye paste karo:

```
https://buvqkqpubgutolklgysx.supabase.co/auth/v1/callback
```

5. **Authorised JavaScript origins** me ye do:

```
http://localhost:5173
https://your-app.vercel.app
```

6. **Save**

> Google ko badlav lagu karne me kabhi-kabhi 5 minute lag jaate hain. Turant kaam na kare to thoda ruko, aur browser me **incognito** window try karo (purana OAuth state cache ho jaata hai).

## Fix — Supabase Dashboard

Authentication → **URL Configuration**:

- **Site URL:** `https://your-app.vercel.app` (deploy ke baad; abhi `http://localhost:5173`)
- **Redirect URLs** me dono add karo:
  ```
  http://localhost:5173/**
  https://your-app.vercel.app/**
  ```

`/**` zaroori hai — app `origin + "/"` par wapas aati hai.

## Chhota sudhaar maine kiya

Pehle Google ka raw error dikhta tha jisme user kuch kar hi nahi sakta. Ab error message saaf hai:

> "Google sign in is not set up for this address yet. Use email for now."

Kyunki ye retry karne se theek nahi hota — dashboard ka kaam hai. **Email login abhi bhi poori tarah kaam kar raha hai**, to aap block nahi ho.

---

# 3. Puzzle solve karne ke baad kuch nahi dikhta

Ye sabse dilchasp nikla. Aapne socha "completion screen missing hai" — **wo to tha**. Asli problem ye thi ki **puzzle dikh hi nahi raha tha.**

## Jad

Default image ye thi:

```js
const STOCK = [12, 34, 56, 78];
const [src, setSrc] = useState(assets.card(STOCK[0]));   // /assets/between-us/cards/card-12.webp
```

Wo 180 card images **aap khud daalne wale hain** — abhi **0/180** hain.

Matlab: board ke saare tile **khaali** the. Aapne khaali dabbe idhar-udhar kiye, kuch samajh nahi aaya, aur lagा kuch hua hi nahi.

Maine win logic alag se simulate karke test kiya — **wo bilkul sahi tha**, 3x3 aur 4x4 dono me `done` sahi fire hota hai. Code galat nahi tha, **tasveer galat thi**.

## Fix 1 — asli default image

Nayi file: **`public/assets/puzzle/default-1.webp`** (820×820, 185 KB)

Jaanbujhkar bahut busy banayi hai — har kona alag: kite, sunflowers, jheel me naav, ped pe chidiya, titli, picnic basket, rainbow.

> Jigsaw tabhi solve hota hai jab har hissa dusre se alag dikhe. Bade flat area jigsaw ke dushman hain — isliye edge-to-edge detail bhari hai.

Ye ab app ke saath ship hoti hai, aapki 180 cards par depend nahi karti.

## Fix 2 — jeetne ka ehsaas

Pehle: aakhri tile jama → 260 ms → seedha stats card. Jo tasveer aapne abhi jodi, wo dikhti hi nahi thi.

Ab:

1. **Board pe hi celebration** — saare tile ek saath green highlight, gaps band ho jaate hain (poori tasveer ek ho jaati hai), halka scale pulse, `card-complete` sound, haptic buzz
2. **900 ms rukta hai** — aap dekh sakte ho ki kya banaya
3. **Phir summary** — `session-complete` sound ke saath

`prefers-reduced-motion` pe animation nahi chalti, par gaps phir bhi band hote hain.

## Fix 3 — live progress

Upar ab counter hai: **`7/16`** — kitne tukde sahi jagah hain.

Pehle sirf sahi tile pe halki green line thi, jo aasani se miss ho jaati hai. Ab hamesha pata rehta hai ki kitna paas ho.

## Summary screen me bhi

Ab likha aata hai: *"4x4 — that is 16 pieces back in place."*

---

# Karne ki list

**Abhi (5 minute):**

1. Supabase SQL Editor me `0005_fix_ambiguous_invite_code.sql` chalao
   → invite code kaam karne lagega
2. Google Console me `https://buvqkqpubgutolklgysx.supabase.co/auth/v1/callback` add karo
   → Google login kaam karne lagega

**Kuch nahi karna:**

3. Puzzle already theek hai — bas app refresh karo

---

```
tsc CLEAN · audit 0 errors · 5/5 tests PASS
budget PASS · 10/10 routes 200
```
