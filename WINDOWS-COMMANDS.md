# Windows par kaise chalayein

Aapke machine par jo 42 errors aa rahe the — **wo aapke code ki galti nahi thi.
Meri script ki galti thi.** Fix ho gaya. Neeche wajah aur naye commands hain.

---

## Wo 42 errors kyun aa rahe the

Meri `tools/audit.py` file paths ko aise check karti thi:

```python
f.startswith('src/games/')     # forward slash
```

Linux/Mac par `glob` deta hai `src/games/DiceGame.tsx` → match ho gaya.
**Windows par `glob` deta hai `src\games\DiceGame.tsx`** → backslash → match
**kabhi nahi hua**.

Isi ek line ki wajah se:

| Audit ne kaha | Asli sach |
|---|---|
| 42 errors | 0 errors |
| "0 lazy loaders registered" | saare 21 registered hain |
| "0/17 games sync" | saare sync karte hain |
| "screen exists but not routed" | sab routed hain |
| "0 routes wired" | 15 routes wired hain |

Aapka folder bilkul theek tha. Sirf mera checker Windows par andha tha.

**Fix:** har `glob` ab `_glob_norm()` se guzarta hai jo `\` ko `/` bana deta hai.
Ye `audit.py`, `check-batch.py`, `check-rls.py`, `check-sql.py` aur
`validate-content.py` — paanchon me lag gaya hai.

---

## `npm test` aur `tsc` kyun fail hue

**1. `'tsx' is not recognized`**
`tsx` kabhi `package.json` me tha hi nahi. Main use `--no-save` se install kar
raha tha, isliye mere yahan chalta tha aur aapke yahan nahi. Ab wo
`devDependencies` me hai — plain `npm install` se aa jayega.

**2. `./node_modules/.bin/tsc --noEmit` fail hua**
Ye POSIX path hai, cmd.exe ise nahi samajhta. Ab `npm run typecheck` use karein.

**3. `python3` not found**
Windows par launcher `python` hai, `python3` nahi. Ab `scripts/py.mjs` khud
`python3` → `python` → `py` try karta hai.

---

## Naye commands — ye sab cmd.exe aur PowerShell dono me chalte hain

```bat
npm install            :: ab tsx bhi aa jayega, --no-save ki zaroorat nahi
npm run typecheck      :: purana ./node_modules/.bin/tsc mat use karein
npm test               :: 16 steps
npm run audit          :: ab Windows par bhi 0 errors dikhayega
npm run validate:content
npm run sql-check
npm run build
npm run dev
```

**Purane commands jo ab mat use karein:**

```bat
npm install tsx --no-save        :: zaroorat nahi rahi
./node_modules/.bin/tsc --noEmit :: cmd.exe me fail hota hai
python3 tools/audit.py           :: Windows par python3 nahi hota
```

---

## Confirm karne ke liye

`npm run audit` chalayein. Ab aana chahiye:

```
NO ERRORS — 0 warnings
```

Agar abhi bhi errors aayein to mujhe **poora output** bhej dijiye — tab wo asli
bug hoga, phantom nahi.

`UI art present: 86/101` wali line ab bhi dikhegi kyunki icons aapke laptop par
hain, mere yahan nahi. Wo NOTE hai, error nahi.

---

## Round 2 — `vite.config.ts` error aur "connecting" wala bug

### `vite.config.ts:144` TS2769

Aapke `npm install` ne **rolldown-vite** utha liya (isi wajah se wo
`rolldownOptions` aur `oxc` warnings aa rahe the). Uske types me
`manualChunks` sirf **function** ho sakta hai, object nahi. Mera config object
form use kar raha tha — classic Vite 5 par chalta hai, rolldown par nahi.

Ab function form hai, jo **dono** par chalta hai. Chunk waisa hi banta hai
(`react-*.js`, 165 KB) — maine build karke check kiya.

Saath me `__dirname` bhi hata diya (`fileURLToPath` se derive hota hai), toh wo
`configLoader: 'native'` wali warning bhi chali jayegi.

### "Sirf connecting aur waiting" — **teen** alag bugs the

**Bug 1 — `join()` kabhi settle hi nahi hota tha.**
`channel.subscribe()` me `CHANNEL_ERROR` aur `TIMED_OUT` wali branch 12-second
timeout ko clear kar deti thi, lekin promise ko na resolve karti thi na reject.
Matlab `await room.join(...)` **hamesha ke liye latak jata tha** — na error
dikhta, na retry hota, na catch chalta. Sabse kharab combination: timeout bhi
maar diya jo galti ko dikhata.
Ab har state (`SUBSCRIBED`/`CHANNEL_ERROR`/`TIMED_OUT`/`CLOSED`) promise ko
exactly ek baar settle karti hai, aur Supabase ka asli error message bhi
dikhta hai.

**Bug 2 — `connected` kabhi update hi nahi hota tha.** *(ye main wajah thi)*
```ts
connected: rt?.status === 'open'
```
`rt` jaan-boojh kar referentially stable object hai (taaki `ctx.rng` reset na
ho), aur `status` uspar ek **getter** hai. Socket jab `connecting` se `open`
hota tha to object badalta nahi tha → koi re-render nahi → game pehle paint
wali value `connecting` hamesha dikhata rehta tha. Connection andar se bilkul
healthy tha, sirf UI ko khabar nahi milti thi.
Ab `onLink()` subscription hai, value asli React state me hai, toh change hone
par screen repaint hoti hai.

**Bug 3 — presence late subscriber ko miss ho jati thi.**
Supabase presence `sync` sirf ek baar join par fire hota hai. Ab cached value
naye subscriber ko turant replay hoti hai.

### Maine kya verify kiya

Aapke asli Supabase project se do client connect karke test kiya —
**presence dono taraf dikhi aur broadcast message deliver hua**. Toh aapka
Supabase, Realtime aur keys sab theek hain. Galti puri tarah client code me
thi.

Naya `npm test` step: **`link-sim`** — 19 checks, sirf isi tarah ke bugs ke
liye. Maine bug wapas daal kar confirm kiya ki test sach me fail hota hai.
Test suite ab **17 steps**.
