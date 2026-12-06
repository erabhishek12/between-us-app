# Long distance — aap sahi the, poora system toota hua tha

Aapne likha: *"may be all long distance logic is wrong"*.

**Aap sahi the.** Ek bug nahi, **paanch** the. Aur mere purane tests inhe pakad nahi paaye, kyunki wo galat cheez test kar rahe the.

---

## Mere test fail kyun hue

Purane `sync-sim.ts` ne check kiya: message pahunchta hai? echo to nahi? seed share hua?

Sab pass. Par unme se kisi ne bhi **do alag devices** model nahi kiye.

Asli farq ye hai ki har phone ka **apna localStorage** hai. Ek hi function do phone pe do alag jawab de sakta hai — aur yahi ho raha tha. Maine ab `ld-sim.ts` likha hai jo do device model karta hai; usne turant teeno bugs reproduce kar diye.

---

# Bug 1 — har phone pe alag card

**Sabse bada bug. Ye baaki sab ki jad tha.**

```js
draw(pool, seenRef.current, sessionRef.current, ctx.rng)
                 ↑
        localStorage se — HAR PHONE PE ALAG
```

`draw()` items ko weight deta hai is hisaab se ki **is phone pe** kaun se card pehle dekhe gaye. Aapne 40 card dekhe, partner ne 0 — to weight table alag, aur wahi seed alag jagah land karta hai.

> **Shared seed kaafi nahi hai jab function local state bhi padhta ho.** Ye poori galti ka core hai.

Test me reproduce hua:

```
OLD: 10 me se 0 draws match hue
NEW: 10/10 match, aur 10/10 alag-alag cards
```

### Fix — `drawShared()`

`src/domain/seenSet.ts` me naya function. Long distance me sirf teen input leta hai, jinpe dono devices **zaroor** sehmat hain:

| Input | Kyun bharosemand |
|---|---|
| `seed` | room code se banta hai |
| `turnIndex` | ek hi synced action pe dono badhte hain |
| `pool` | same JSON, same build |

localStorage bilkul nahi chhuta.

Repeat-avoidance khoya nahi — poore pool ka **seeded Fisher-Yates shuffle** hota hai, phir position se padha jaata hai. Turn 12 hamesha shuffle ka card 12. Isse pura pool bina repeat ke chalta hai (weighting se behtar), aur reconnect pe bhi wahi card milta hai.

Together mode me `draw()` hi chalta rahega — ek device, ek history, wahan weighting sach me behtar hai.

**Badla gaya:** PromptGame (4 games), Blush Quiz, Know-Me, Would You Rather.

---

# Bug 2 — "alag sawaal par matched"

Aapne likha: *"question why not different this is worst not understoodable"*.

Ye bilkul sahi observation thi, aur wajah dukhi karne wali hai.

Answers **index** ke roop me bhejte hain — `"0"`, `"1"`, `"2"`. Reveal bas itna karta tha:

```js
const matched = a === b;     // "2" === "2"  →  MATCHED
```

Dono alag sawaal dekh rahe the (Bug 1), dono ne teesra option chuna, aur app ne kaha **"You matched"**. Do bilkul alag sawaalon par.

### Do fix

Bug 1 theek hone se ab dono ko **same sawaal** milta hai.

Par maine ek guard bhi daala. Ab answer ke saath `roundId` bhi jaata hai:

```js
if (action.roundId !== roundIdRef.current) {
  setDesync(true);    // jhooth mat bolo
  return;
}
```

Agar kabhi devices alag ho jaayein to app **saaf-saaf** kehta hai:

> "You two fell out of step — you were on different questions, so that round could not be scored."

Jhootha "matched" dobara nahi aayega.

---

# Bug 3 — Tic Tac Toe me koi box click nahi hota

Do alag bugs ek saath the.

### 3a. Dono devices khud ko "B" samajh rahe the

Game hamesha turn `'A'` se shuru hota hai. Guard:

```js
const mine = sync.isHost ? 'A' : 'B';
if (turn !== mine) return;
```

Par lobby ka URL me `host=` param **tha hi nahi**. To `params.get('host') === '1'` **dono** phone pe false. Dono `'B'` ban gaye. Turn `'A'` hai. `'A' !== 'B'` — **dono taraf har tap ignore.** Board patthar.

Test me exactly yahi reproduce hua:
```
OLD: neither device could move — both were B, turn was A
```

### 3b. Stale closure

`applyPlace` partner ke message se bhi chalta hai. Wo handler ek hi baar register hota hai, to usne **pehle render ka** `board` aur `turn` pakad liya. Partner ki chaal purane board pe likhti thi.

Ab `boardRef` / `turnRef` / `roundRef` hain — call ke waqt live value padhi jaati hai.

### 3c. Aur ek UX baat

Pehle dono screen pe likha aata tha **"your turn"** — chahe aapki baari ho ya nahi. Ab:

- Aapki baari: **"Your turn"**
- Unki baari: **"Their turn"** + board halka pad jaata hai + cells disabled

> Pehle sahi tarah ignore kiya gaya tap aur toota hua game **dikhne me ek jaise the**. Yahi sabse zyada frustrate karta hai.

---

# Bug 4 — dice/spin hamesha wahi result

Ye aapne report nahi kiya par isi sweep me mila, aur agle hafte zaroor pareshan karta.

`useGameRoom` har render pe naya `realtime` object banata tha → `GameHost` ka `useMemo` invalidate → `ctx.rng = mulberry32(seed)` **naya generator**.

Naya generator hamesha apni **pehli value** deta hai:

```
rng bacha rahe:   [18,3] [16,7] [12,3] [15,11] ...
rng reset hota:   [18,3] [18,3] [18,3] [18,3] ...
```

Love Dice, Spin the Heart, Scene Setter hamesha same nikaalte. Fix: adapter ab ref me stable hai, aur `rng` bhi seed ke saath ref me rakha hai.

---

# Bug 5 — seed share hi nahi hota tha

Lobby me `makeSeed()` **har device pe alag** chalta tha. Ab room code se derive hota hai (FNV-1a) — jo dono ke paas pehle se hai.

20,000 room codes pe test kiya: **zero collisions**.

---

## Ab kya guarantee hai

| Game | Status |
|---|---|
| Between Us | same deck, same order |
| Tic Tac Toe | turns chalte hain, board sync |
| Blush Quiz | same sawaal, sacchi matching |
| Know-Me | same sawaal |
| Would You Rather | same dilemma |
| Confession Cherry / Dare Me / Truth or Tease / Truth or Challenge | same prompt |
| Love Dice / Passion Dice / Spin / Scene Setter | same outcome, aur ab varied |
| Couple Puzzle | same photo, same shuffle |
| Heart Match / Draw Together / Brain Battle | pehle se theek the |

---

## Puzzle image ka sawaal

> *"puzzle solving mai sirf single image hi hogi na"*

Nahi. Default ek hai (`default-1.webp`), par **apni photo daal sakte ho** — "Use my photo" button.

Long distance me photo compress hokar upload hoti hai aur **partner ko bhi wahi dikhti hai** — warna dono alag tasveer solve karte jabki chaalein sync rehti. Wo photo **24 ghante baad apne aap delete** ho jaati hai, aur app ye baat screen pe likh kar batata hai.

---

## Naye permanent guards

`tools/audit.py` me ab teen naye rule hain jo mere hi code ko rokte hain:

1. LD game `draw()` bina `drawShared()` branch ke — **error**
2. `SimultaneousReveal` bina `roundId` — **error**
3. Lobby me `makeSeed()` ya missing `host=` — **error**

Maine har rule ko revert-test kiya: teeno sach me pakadte hain.

Ek rule ne to turant **mera hi naya code** pakad liya — maine tic-tac-toe me `setRound` updater ke andar timer daal diya tha. Theek kiya.

```
tsc CLEAN · audit 0 errors · 7/7 test suites PASS
budget PASS · 9/9 routes · 6/6 LD games load
```
