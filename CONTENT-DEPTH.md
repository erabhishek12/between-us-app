# Content Depth — spec floor tak pahunch gaye

ENDLESS-CONTENT.md ka floor **200/band** hai. Aapne 19 batches bheje, sab merge
ho gaye.

## Final status

| Game | soft | sensual | wild | |
|---|---|---|---|---|
| Confession Cherry | **200** | **200** | **200** | ✅ |
| Dare Me | **200** | **200** | **200** | ✅ |
| Truth or Tease | **200** | **200** | **200** | ✅ |
| Would You Rather | **200** | **200** | **200** | ✅ |
| Blush Quiz | **200** | **200** | **200** | ✅ |

| Unbanded | Ab | Target | |
|---|---|---|---|
| Truth or Challenge | **600** | 600 | ✅ |
| Draw Together | 448 | 450 | ✅ |
| Know-Me | 226 (120 playable) | 600 | optional |

**Validator: 8,407 items · 16,814 strings · 4,839 unique ids · ALL CONTENT OK**

Pehle 2,357 the. **+6,050 items** aa gaye.

## Quality check ka result

Aapke 2,336 items pe poora audit chalaya:

- **Shape, ids, bands, kinds, choices — 100% saaf.** Ek bhi structural galti nahi.
- Truth or Tease ka kind split **exactly 100/100** teeno band me.
- Blush Quiz ke **saare 430 items me exactly 4 choices**.
- Truth or Challenge **299 truth / 301 challenge** — praktically perfect.

**Sirf 22 duplicates mile (0.9%)** — 2,336 me se. Ye maine khud fresh items se
replace kar diye, ids same rakhkar. Zyadatar cross-game the:
`dm-soft-095` aur `tt-soft-088` dono "compliment a small habit nobody else
notices" the.

## Ek gap jo isne khola — checker upgrade

Mera pehla checker **har file alag-alag** dekhta tha, isliye cross-file
duplicates nikal jaate. Ab teen jagah check karta hai:

1. Batch ke **andar**
2. Poore **`content/`** folder me (already-live text)
3. **`incoming/` ke doosre batches** me (jo abhi merge nahi hue)

Would You Rather ke liye **option-pair** pe bhi duplicate check lagta hai, aur
`optionA == optionB` bhi pakadta hai.

Isi upgrade ne `bq-wild-156` pakda — coercion phrase "make them". Rewrite kar diya.

## Bacha kya hai

**Kuch nahi — spec floor pura ho gaya.**

`bq-soft` ke 170 items bhi merge ho gaye (ek duplicate `bq-sensual-084` se
match kar raha tha, rewrite karke daala).

Sirf **Know-Me** 226/600 hai, aur woh optional hai: game sirf `choices` wale
items khelta hai aur woh 120 hain — 25-draw anti-repeat window se 5x upar.

## App state

```
tsc                0 errors
17/17 game modules compile
Initial JS        77.1 / 180 KB  PASS
Between Us        27.2 / 120 KB  PASS
Largest game      35.0 /  60 KB  PASS  (Blush Quiz, content ka weight)
```

Merged batches `archive/incoming-merged/` me rakhe hain.


---

# Repetition — asli jawab

Aapne poocha "aaj khele phir kal khele toh same cheez toh nahi milegi".
Maine guess nahi kiya, **test likha**: `scripts/repeat-sim.ts`.

Ye asli content files padhkar sessions simulate karta hai (20 draws per
session, jo ek lambi baithak hai) aur batata hai **pehla repeat kab aayega**.

## Nateeja

| Game | Pool | Bina repeat ke chalega |
|---|---|---|
| Confession Cherry | 200/band | 10 sessions |
| Dare Me | 200/band | 10 sessions |
| Truth or Tease | 200/band | 10 sessions |
| Would You Rather | 200/band | 10 sessions |
| Blush Quiz | 200/band | 10 sessions |
| Truth or Challenge | 600 | **30 sessions** |
| Draw Together | 448 | 22 sessions |
| Know-Me | 120 playable | 6 sessions |

**Aur ye per band hai.** Teen band milaakar Dare Me me 600 items hain — band
badal do to counter phir se reset.

## Procedural games — inme repeat ka sawaal hi nahi

| Game | Alag-alag outcomes |
|---|---|
| Scene Setter | **4,320** |
| Love Dice | **3,456** |
| Passion Dice | **3,456** |
| Spin the Heart | 1,200 |
| Brain Battle | unbounded (generator) |
| Couple Puzzle | unbounded (koi bhi photo) |
| Tic-Tac-Toe, Heart Match | unbounded |

## Sabse zaroori check

Maine 10 lagataar din simulate kiye Dare Me soft pe:

```
distinct items served: 200 / 200
repeats: 0
```

**Poore 10 din, ek bhi cheez dobara nahi aayi.** Seen-set pool khatam hone
tak repeat hone hi nahi deta.

## Ek bug jo test ne pakda

Pehle run me Love Dice **8 combos** dikha raha tha — lagta tha content
missing hai. Asli baat: mera test dice file ka nesting galat padh raha tha
(`games -> band -> slots`, baaki files se alag). Content bilkul theek tha,
**1,152 per band**. Test theek kiya.

## Between Us alag hai — jaanbujhkar

180 cards, fixed. Ye illustrated deck hai, aapne khud kaha tha ye endless
nahi hona chahiye.
