# SUPABASE SETUP — Step by Step (Zero Rupees)

> Ye guide aap ab bhi follow kar sakte ho — isse code se koi lena-dena nahi.
> Jab main build shuru karunga, mujhe sirf 2 values chahiye hongi (Step 5 me).

---

## 0. Pehle faisla: kya free tier kaafi hai?

**Haan. Aapke scale (20–50 users = ~25 couples) ke liye free tier kaafi hi nahi, bahut zyada hai.**

### Free plan me kya milta hai (verified, Aug 2026)

| Resource | Free limit | Aapki zaroorat | Bacha hua |
|---|---|---|---|
| Active projects | **2 per organization** | 1 | ✅ |
| Database (Postgres) | **500 MB per project** | ~50 MB | ✅ 90% khaali |
| File storage | **1 GB per project** | ~200 MB | ✅ |
| Max file upload | 50 MB | 5 MB (compress ke baad) | ✅ |
| Egress (bandwidth) | 5 GB + 5 GB cached / month | ~1 GB | ✅ |
| Auth users (MAU) | **50,000** | 50 | ✅ 1000× |
| Realtime concurrent | 200 connections | max 50 | ✅ |
| Realtime messages | 2,000,000 / month | ~100,000 | ✅ |
| Edge Functions | 500,000 calls / month | ~10,000 | ✅ |
| Commercial use | **Allowed** | — | ✅ |
| Credit card | **Nahi chahiye** | — | ✅ |

### Hisaab (kyun itna aaram se fit hota hai)

- **Database:** sab text hai. Ek memory row ~1 KB, ek game session ~2 KB. 25 couples × 1,000 sessions = **~50 MB**. Limit 500 MB.
- **Storage:** memory photos compress hoke ~200 KB. 1 GB ÷ 200 KB = **~5,000 photos** = 200 photos per couple. Kaafi hai.
- **Egress:** browser cache + IndexedDB cache ke saath month me ~1 GB. Limit 10 GB.

### ⚠️ Do asli catch (dono ka free solution hai)

**Catch 1 — 2 active projects ki limit.**
Aapke account me pehle se 2 projects hain, matlab **teesra nahi ban sakta**.
Teen raaste, teeno free:
- **(A) Purana project pause karo.** Paused project 2-ki-limit me count **nahi** hota, aur uska data safe rehta hai. Baad me ek click me wapas resume ho jaata hai. — *Sabse simple.*
- **(B) Nayi organization banao.** Ek hi Supabase login ke andar nayi free org bana sakte ho, usme 2 naye project slots milte hain. Naya email/account banane ki zaroorat nahi.
- **(C)** Purana project delete kar do (agar kaam ka nahi hai).

> **Mera suggestion: Option B.** Nayi org "Couple App" naam se bana lo — purane 2 projects bilkul chhue bina alag slot mil jaayega.

**Catch 2 — 7 din inactivity pe project auto-pause.**
7 din tak koi database query na aaye to project so jaata hai (data safe rehta hai, par app tab tak band jab tak dashboard se resume na karo).
**Free fix:** GitHub Actions ka ek chhota cron har 3 din me ek dummy query maar dega. Poora setup Step 8 me hai — 5 minute ka kaam, hamesha ke liye khatam.

### ⭐ Sabse important optimization

**180 card images Supabase Storage me MAT daalna.**
Woh `public/assets/` me rahenge aur **Vercel/Netlify se serve honge — jo unlimited free hai.**
Isse Supabase ka poora 1 GB storage aur 5 GB egress sirf couple ki apni memory photos ke liye bach jaata hai.

**Supabase Storage me sirf ye jaayega:** user avatars, memory photos, drawings.
**Static host pe ye jaayega:** 180 cards, 17 key art, saare icons, marks, patterns, backgrounds.

---

## 1. Organization banao

1. https://supabase.com/dashboard pe login karo (aapka existing account).
2. Top-left me organization ke naam pe click → **New organization**.
3. Name: `Couple App` · Plan: **Free** · Type: Personal.
4. Create.

> Ab isme 2 fresh project slots hain, aur aapke purane 2 projects safe hain.

---

## 2. Project banao

1. Nayi org ke andar → **New project**.
2. **Name:** `couple-app-prod`
3. **Database Password:** strong password generate karo → **isko password manager me save karo abhi**. Ye dobara nahi dikhega.
4. **Region:** `South Asia (Mumbai) ap-south-1` ← Patna ke liye sabse kam latency.
5. **Plan:** Free.
6. Create. Provisioning me ~2 minute lagenge.

> Dev/prod split abhi mat banao. Ek project se shuru karo — doosra slot baad ke liye bacha rahega.

---

## 3. Email auth on karo

1. Left sidebar → **Authentication** → **Sign In / Providers**.
2. **Email** already on hoga. Usme:
   - `Confirm email` → **ON** (fake signup rokta hai)
   - `Secure email change` → ON
3. **Authentication → URL Configuration**:
   - Site URL: abhi `http://localhost:5173` (Vite ka default)
   - Redirect URLs me add karo: `http://localhost:5173/**`
   - Deploy ke baad asli domain bhi add kar dena.

---

## 4. Google OAuth on karo (free, ~10 min)

### 4a. Google Cloud me client banao
1. https://console.cloud.google.com → **New Project** → naam `Couple App` → Create.
2. **APIs & Services → OAuth consent screen**:
   - User type: **External** → Create
   - App name: aapke app ka naam · Support email: aapka email
   - Developer contact: aapka email → Save and Continue
   - Scopes: kuch mat chhedo → Continue
   - Test users: **apna email add karo** (publish karne se pehle sirf test users hi login kar payenge)
   - Save
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Type: **Web application**
   - Name: `Couple App Web`
   - **Authorized redirect URIs** me ye paste karo:
     ```
     https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback
     ```
     (`<YOUR-PROJECT-REF>` = Supabase → Settings → General → Reference ID)
   - Create → **Client ID** aur **Client Secret** copy karo.

### 4b. Supabase me daalo
1. Supabase → **Authentication → Sign In / Providers → Google** → Enable.
2. Client ID aur Client Secret paste karo → Save.

> **Publish karna:** OAuth consent screen "Testing" me rahega to sirf added test users login kar payenge (100 tak). 20–50 users ke liye ye bilkul chalega — bas unke emails test users me add kar dena. Ya "Publish app" dabao (basic scopes hain, Google verification nahi maangta).

---

## ✅ LIVE STATUS — verified 20 Aug 2026

Project connect ho chuka hai aur chal raha hai.

| Check | Result |
|---|---|
| Project URL | `https://buvqkqpubgutolklgysx.supabase.co` |
| Publishable key | Valid, `.env.local` me saved |
| Auth API | ✅ Reachable |
| Email sign-in | ✅ ON |
| Email confirmation | ✅ Required (fake signup blocked) |
| **Google OAuth** | ✅ **Already enabled** |
| Signups | ✅ Allowed |
| Storage API | ✅ Reachable |
| Buckets | ⚠️ **0 — abhi banane hain (Step 6)** |
| Tables | ⚠️ 0 — schema Phase 1 me aayega |
| Ping latency | ~350ms |

### Ab sirf 2 kaam bache hain

1. **Step 6 ke 3 buckets banao** — `avatars`, `memories`, `drawings` (teeno **Private**).
   Ye main API se nahi bana sakta, dashboard se karna padega.
2. **URL Configuration check karo** — Authentication → URL Configuration me
   `http://localhost:5173` aur `http://localhost:5173/**` hona chahiye, warna
   local dev pe Google login redirect fail karega.

> **Key ke baare me:** aapne naya-format `sb_publishable_...` key diya hai — ye sahi hai.
> Ye purane `anon` JWT ki jagah leta hai aur **frontend me daalna safe hai** — RLS isko
> protect karta hai. Bas dhyaan rahe: `sb_secret_...` wali key **kabhi** frontend me
> ya mujhe mat bhejna.

---

## 5. Keys nikaalo — ye 2 values mujhe chahiye hongi

**Settings → API**:

| Value | Kahan milega | Safe hai? |
|---|---|---|
| **Project URL** | `https://xxxx.supabase.co` | ✅ Public, code me jaayega |
| **anon / public key** | Lambi JWT string | ✅ Public, code me jaayega (RLS isko protect karta hai) |
| ~~service_role key~~ | — | ❌ **Kabhi mat bhejna, kabhi frontend me mat daalna** |

Ye dono `.env.local` me jaayenge:
```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```
`.env.local` `.gitignore` me hoga.

---

## 6. Storage buckets banao

**Storage → New bucket** — teen bucket, teeno **Private** (Public toggle OFF):

| Bucket | Kya rakhega | File size limit |
|---|---|---|
| `avatars` | Profile pictures | 2 MB |
| `memories` | Memory photos | 5 MB |
| `drawings` | Draw Together se saved canvas | 2 MB |

> Private isliye ki file ka URL leak ho jaaye to bhi koi khol na sake. App short-lived **signed URLs** banayega. Ye PRIVACY-SECURITY.md ka hard requirement hai.

---

## 7. SQL schema

Ye main build ke Phase 1 me likhunga — ek hi migration file jo aap **SQL Editor** me paste karke run kar doge. Usme aayega:
- Saari tables (profiles, couples, memories, sessions, settings…)
- **Har table pe RLS policies** — koi couple doosre couple ka data padh hi na sake
- Auto-cleanup jobs (Step 9)

**Abhi kuch nahi karna.**

---

## 8. Auto-pause rokna (GitHub Actions cron — free)

Project ko 7 din so jaane se rokne ke liye.

1. GitHub pe apni repo me file banao: `.github/workflows/keep-alive.yml`
2. Content:

```yaml
name: Supabase Keep Alive
on:
  schedule:
    - cron: '0 6 */3 * *'   # har 3 din, 6:00 UTC
  workflow_dispatch:          # manually bhi chala sakte ho

jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - name: Ping Supabase
        run: |
          curl -sS -f \
            -H "apikey: ${{ secrets.SUPABASE_ANON_KEY }}" \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_ANON_KEY }}" \
            "${{ secrets.SUPABASE_URL }}/rest/v1/keepalive?select=id&limit=1"
```

3. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   - `SUPABASE_URL` = aapka project URL
   - `SUPABASE_ANON_KEY` = anon key
4. `keepalive` table main schema migration me bana dunga.

> GitHub Actions public repos pe unlimited free hai, private repos pe 2,000 min/month free. Ye job 5 second leti hai. Practically free.

---

## 9. Auto-cleanup (temp data khud साफ ho)

Aapki requirement thi ki reactions aur non-zaroori data apne aap delete ho. Ye `pg_cron` se hoga — **free tier me included hai**.

| Data | Kitna rukega | Kaise |
|---|---|---|
| Reactions | 24 ghante | Roz cron delete karega |
| Realtime event log | 1 ghanta | Cron |
| Abandoned game sessions | 7 din | Cron |
| Room codes (khatam hue) | 24 ghante | Cron |
| Orphan storage files (jinka DB row nahi) | 7 din | Weekly cron |
| Memories, profiles, dates, love notes | **Kabhi nahi** | User hi delete karega |

Ye bhi Phase 1 migration me aayega. Abhi kuch nahi karna.

---

## 10. Kharcha zero rakhne ke rules

1. **Spend cap ON rakho** — Organization → Billing → Spend cap **enabled**. Iske saath limit cross hone pe **bill nahi aayega, service bas rukegi**. Free plan pe by default on hota hai, par ek baar check kar lena.
2. **Card images kabhi Supabase Storage me mat daalna** (static host free hai).
3. **Upload se pehle compress** — app khud karega (canvas → WebP), lekin rule yaad rakho.
4. Mahine me ek baar **Organization → Usage** dekh lena.
5. Free tier me **backup nahi hai** — mahine me ek baar Dashboard → Database → Backups se manual download kar lena.

---

## Checklist — build shuru hone se pehle

- [ ] Nayi organization ban gayi (ya purana project pause ho gaya)
- [ ] Project `couple-app-prod` bana, region Mumbai
- [ ] Database password safe jagah save hai
- [ ] Email auth on, confirm-email on
- [ ] Google Cloud OAuth client bana, redirect URI daala
- [ ] Google provider Supabase me enable
- [ ] 3 private buckets bane: `avatars`, `memories`, `drawings`
- [ ] Project URL + anon key note kiye
- [ ] Spend cap ON

Ye 9 tick ho jaayein to backend taiyaar hai.

---

# ⚡ AB KYA KARNA HAI — 1 step

Code taiyaar hai. Sirf **database schema** chalana baaki hai.

## Migration chalao

1. Supabase dashboard kholo → **SQL Editor** → **New query**
2. `supabase/migrations/0001_init.sql` ka poora content copy karke paste karo
3. **Run** dabao

Ye bana dega:
- 14 tables (profiles, couples, love_notes, memories, game_sessions, rooms, etc.)
- **Har table pe RLS + policies**
- New-user trigger (signup pe profile + settings apne aap ban jaate hain)
- `create_couple()` aur `join_couple()` — invite code pairing
- `pg_cron` cleanup (har ghante: purane events, reactions, expired rooms)
- `keepalive` table — 7-din wale auto-pause se bachne ke liye

## Verify

Script ke aakhir me ek query hai jo **zero rows** return karni chahiye.
Agar koi row aayi, matlab koi table ya to unprotected hai ya unreachable —
woh output mujhe bhej dena.

## Ek zaroori baat RLS ke baare me

Sabse aam Supabase galti: table bana lena, RLS enable na karna. Phir anon key
se **koi bhi sabka data padh leta hai**.

Isliye is migration me har table pe RLS on hai aur har table pe explicit policy
hai. `couple_connections` pe policy ek `SECURITY DEFINER` helper se chalti hai —
agar seedha subquery lagate to **infinite recursion** ho jaati, jo is tarah ke
schema me sabse aam crash hai.

Sealed love notes DB level pe bhi enforce hain: partner ka sealed note
`open_at` se pehle database hi return nahi karta.


---

# 🔧 FIX — `0002` bhi chalao (zaroori)

`0001` chal gaya, par usme **mera ek bug tha**. Aapke `schedule 1` output ka
matlab tha migration complete hua — par maine live database pe test kiya to
do tables tooti hui nikleen:

```
room_members       500  infinite recursion detected in policy
realtime_events    500  infinite recursion detected in policy
```

## Kya galat tha

Maine `couple_connections` ko is galti se bachaya tha, par `room_members` pe
khud wahi galti kar di:

```sql
create policy rm_read on room_members for select using (
  room_id in (select room_id from room_members where user_id = auth.uid())
);                        -- ^^^^^^^^^^^^ yahi policy dobara chalti hai
```

Postgres subquery poori karne ke liye **usi policy me wapas ghusta hai**,
hamesha ke liye. Aur ye galti **migration ke waqt nahi dikhti** — SQL bina
error ke chal jaata hai, table tab tootta hai jab koi query kare.

`realtime_events` bhi isliye tooti kyunki uski policy `room_members` pe
subquery karti thi.

## Kya karna hai

SQL Editor me `supabase/migrations/0002_fix_room_recursion.sql` paste karke
**Run** karo. Wahi `SECURITY DEFINER` helper pattern lagata hai jo
`couple_connections` pe pehle se tha.

Iske aakhir me **do** verification hain:
- **(a)** structural — har table pe RLS + policy. Zero rows aani chahiye.
- **(b)** behavioural — har table pe asli query chalati hai `anon` role se.
  Neeche **Messages/Notices** tab me `ok` ki list dikhegi aur aakhir me
  `ALL TABLES QUERYABLE`. Koi table tooti to script **exception** phenkega.

Ye (b) wala part isliye add kiya kyunki (a) akela **is bug ko pakad nahi paya
tha** — recursion me RLS on bhi hai aur policy bhi hai, sab "sahi" dikhta hai.

## Aage aisa na ho

`tools/check-rls.py` bana diya. Ye migration files padhkar recursion pattern
pakad leta hai, database chhue bina:

```bash
python3 tools/check-rls.py
```

Maine ise verify kiya — 0002 hataakar chalaya to bilkul wahi bug pakda jo live
DB me tha.


---

# ✅ DATABASE VERIFIED — kuch aur nahi karna

`0001` ko dobara chalane ki **zaroorat nahi hai**. `0002` ne usi ki galti ko
upar se theek kar diya (policies drop karke naye banaye), isliye ab dono
milkar sahi state banate hain.

Maine live database pe khud test kiya:

## Saare 14 tables ab kaam kar rahe hain

```
profiles            200 ok      rooms               200 ok
couples             200 ok      room_members        200 ok   <- pehle 500
couple_connections  200 ok      realtime_events     200 ok   <- pehle 500
relationship_dates  200 ok      reactions           200 ok
love_notes          200 ok      user_settings       200 ok
memories            200 ok      keepalive           200 ok
memory_media        200 ok      game_sessions       200 ok
```

## RLS asli me rok raha hai

Sirf "table khali hai" kaafi nahi tha — maine **anon key se likhne ki koshish**
ki. Chaaron refuse hue:

```
POST profiles     401  refused (42501)
POST love_notes   401  refused (42501)
POST memories     401  refused (42501)
POST couples      401  refused (42501)
```

`42501` = insufficient privilege. Matlab bina login koi kuch likh nahi sakta.

## Pairing RPCs sahi

```
create_couple   400  "not authenticated"
join_couple     400  "not authenticated"
```

Dono maujood hain aur login maangte hain. App bhi inhe bilkul isi tarah call
karta hai.

## keepalive readable

```
[{"id":1}]
```

Ye zaroori hai — GitHub Actions ka cron isi ko ping karega taaki 7 din wala
auto-pause na lage.

---

## Dobara check karna ho to

`supabase/verify.sql` bana diya hai. Kabhi bhi SQL Editor me paste karke chala
sakte ho — read-only hai, kuch badalta nahi. Ye 5 cheezein check karta hai:
tables, RLS coverage, **har table pe asli query**, helpers + signup trigger,
aur cleanup cron.

Aakhir me saaf likhta hai `ALL CHECKS PASSED` ya kitni problem mili.


---

# 📦 STORAGE — `0003` chalao

Aapke screenshot me ek cheez dikhi jo main miss kar gaya tha:

```
NAME        POLICIES   FILE SIZE LIMIT
drawings       0            2 MB
memories       0            2 MB
avatars        0            2 MB
```

**POLICIES = 0.** Buckets bane hue hain par `storage.objects` pe RLS default
se ON hoti hai — aur zero policies ka matlab **koi upload nahi kar sakta**,
logged-in user bhi nahi.

Maine test kiya:
```
POST avatars/test.txt  ->  403  "new row violates row-level security policy"
```

Ye anon ke liye sahi hai. Par login karne ke baad bhi **yahi error aata**,
jo app ka bug lagta par asli wajah missing grant hai.

## Do aur cheezein jo theek karni thi

**memories bucket 2 MB pe tha.** Phone ki photo 4-8 MB hoti hai. 0003 ise
5 MB kar deta hai (aur upload se pehle compress bhi hoga, to asli file
~200 KB jaayegi).

**MIME type "Any" tha.** Matlab koi bhi file — video, zip, kuch bhi — chadh
sakti thi aur 1 GB quota kha jaati. Ab sirf image types.

## Path convention

0003 ki policies path se ownership check karti hain:

```
avatars/<user_id>/photo.webp
memories/<user_id>/<memory_id>/01.webp
drawings/<user_id>/<room_id>.webp
```

Pehla folder hamesha user id hoga. Kahin aur file rakhi to **database mana
kar dega**.

Partner ek doosre ki files **padh sakte hain** (couple hain, wahi to point
hai) par **likh sirf apni** sakte hain. **Delete sirf owner** kar sakta hai —
taaki jhagde me koi doosre ki yaadein na mita de.

## Kya karna hai

SQL Editor me `supabase/migrations/0003_storage_policies.sql` paste karke Run.

Aakhir me Messages tab me buckets ki list dikhegi aur
`uploads will work for signed-in users`.

## Client side

`src/services/upload.ts` bana diya. Ye path khud banata hai (user id prefix
ke saath), aur **upload se pehle compress** karta hai — canvas se WebP me,
bina kisi library ke.

6 MB ki photo ~200 KB ban jaati hai. Free tier ke 1 GB me ye farq
**160 photos vs 5,000 photos** ka hai.
