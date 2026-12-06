# `0009` ko ek baar aur chalao — ab sach me theek hai

Supabase → SQL Editor → `0009_chat_media_and_push.sql` poora paste karke Run.

Is baar migration ke aakhir me **khud check** karta hai. Agar constraint abhi
bhi sticker reject kare to migration **fail hoke error dega** —
"Success. No rows returned" bolkar jhooth nahi bolega.

---

## Kyun "Success" aane ke baad bhi error aa raha tha

Ye meri galti thi, aur kaafi chalak wali.

`0007` me constraint aise likha tha:

```sql
body text check (
  (kind = 'nudge' and body is null) or
  (kind = 'text'  and char_length(body) between 1 and 1000)
)
```

Ye `body` column par likha hai, **lekin expression me `kind` aur `body` dono
hain**. PostgreSQL ka niyam:

| Check kitne column use karta hai | Naam |
|---|---|
| sirf 1 | `{table}_{column}_check` |
| **2 ya zyada** | **`{table}_check`** |

Toh asli naam tha **`chat_messages_check`**, aur maine drop kiya tha
`chat_messages_body_check` — **jo kabhi tha hi nahi.**

`IF EXISTS` ne chup-chaap ignore kar diya (sirf ek NOTICE), purana
text/nudge-only constraint table par baitha raha, aur migration ne "Success"
bol diya. Ussi ne aapke stickers reject kiye.

**Maine ye asli PostgreSQL 17 install karke reproduce kiya**, andaaze se nahi:

```
NOTICE:  constraint "chat_messages_body_check" ... does not exist, skipping
ERROR:   new row violates check constraint "chat_messages_check"
```

Bilkul aapka error.

**Fix:** ab naam guess hi nahi karta. `pg_constraint` se dhoondhta hai ki
kaunsa bhi check `body` mention karta hai, aur usko drop karta hai — naam kuch
bhi ho. Phir do baar chalakar confirm kiya: duplicate constraint nahi bante,
data safe rehta hai, aur chaaron kind (text/sticker/image/nudge) insert hote
hain.

---

## Delete for everyone — add ho gaya

Apne message par **dabakar rakho (long press)** → "Delete for everyone".

- sirf **apne** message delete kar sakte ho
- message gayab nahi hota, "This message was deleted" ban jata hai — kyunki
  chup-chaap gayab hona sync bug jaisa lagta hai
- photo delete karo to **storage se file bhi hat jati hai**, warna partner ke
  paas purana signed URL bacha reh jata
- partner ki screen par turant update hota hai

---

## Memories — aapka shak sahi tha, DB me ja hi nahi rahi thi

Teen alag bug the:

**1. Kabhi DB se padha hi nahi jaata tha.**
`load()` sirf localStorage padhta tha. Rows DB me *bheji* jaati thi, lekin
kabhi *wapas laayi* nahi jaati. Isliye dusre phone par kuch nahi dikhta tha —
data DB me tha hi, bas kabhi maanga nahi gaya. Ab `pull()` hai jo screen
khulte hi DB se le aata hai.

**2. Har sync ek duplicate banata tha.**
Local id `m_lz4k2p_a3f9x` jaisa hota hai, DB column `uuid` hai. Code
`id: undefined` bhejta tha, DB naya uuid banata tha, aur wo **response phenk
diya jata tha**. Local copy purani id ke saath pending rehti thi → agli baar
phir naya row. Ek memory teen baar edit karo to chaar rows. Ab server uuid
`remoteId` me save hota hai.

**3. Delete DB par kabhi kaam nahi karta tha.**
`delete().eq('id', 'm_lz4k...')` — uuid column me string. Postgres 22P02 se
reject karta tha. Phone se hat jati thi, DB me padi rehti thi, aur agle pull
par wapas aa jati thi. Ab asli uuid use hota hai.

**Bonus:** photos kabhi `memory_media` table me register hi nahi hote the.
File storage me chali jaati thi par koi row uski taraf ishara nahi karta tha —
toh partner ko memory bina photo dikhti thi, **aur 0003 ka orphan sweep ek din
baad file delete kar deta tha.** Ab register hoti hain.

**Compression pehle se thi** aur chal rahi hai: 1600px, WebP q82.

### Ab memories me kya kar sakte ho

- **Edit** — pencil button. Title, date, jagah, description
- **Delete** — cross button, pehle poochta hai ("dono ke liye hat jayegi")
- **Favourite** — ab wo bhi dusre phone tak jata hai (pehle sirf local tha)

---

## Verify

```
typecheck   clean
build       zero warnings
npm test    21 steps · all pass
audit       0 errors · 0 warnings
SQL         9/9 parse
```

Is baar maine **asli PostgreSQL 17 chalakar** test kiya, sirf padhkar nahi:
- purana bug reproduce kiya (wahi error mila jo aapko aaya)
- fix lagakar chaaron kind insert karke dekhe
- migration do baar chalayi — idempotent, data safe

Naya test: `memories-sim` (35 checks).

---

## Honest baat

Jo verify nahi kar paya: asli do phone par memory sync hoti hui, aur asli
notification. Uske liye do device chahiye. SQL aur logic asli Postgres par
proven hai, par end-to-end aap hi dekh paoge.

Agar `0009` chalane par ab bhi kuch aaye to wo ab **saaf error hoga**, chup
"Success" nahi — wo mujhe bhej dena.
