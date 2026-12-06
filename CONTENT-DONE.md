# Content likh diya — 233,160 se 668,280 combinations

Aapne kaha generate nahi ho pa raha, to maine ख़ुद likh diya. Sab `CONTENT-RULES.md` ke hisaab se.

```
combinations   233,160  ->  668,280      (2.9x)
unique ids       6,000  ->    6,828
strings         20,674  ->   22,754
audit            0 errors, 0 warnings
```

---

# Kya-kya jud gaya

## Slot games — sabse zyada faayda

Yahan har entry **multiply** hoti hai. 10 action + 10 target jodne se sirf 20 lines likhni padti hain, par hazaaron combinations bante hain.

| Game | Pehle | Ab | Combinations |
|---|---|---|---|
| Love Dice | 20×20×12 | 30×30×20 | 4,800 → 18,000 |
| Passion Dice | 20×20×12 | 30×30×20 | 4,800 → 18,000 |
| **Dono milakar** | | | **28,800 → 108,000** |
| Spin The Heart | 30×30×8×8 | 40×40×10×10 | **172,800 → 480,000** |
| Scene Setter | 18×18×15 | 26×26×20 | **14,580 → 37,440** |

## Flat pools

| Game | Pehle | Ab |
|---|---:|---:|
| Dare Me | 750 | **898** |
| Truth or Tease | 750 | **824** |
| Confession Cherry | 750 | **825** |
| Would You Rather | 750 | **822** |
| Blush Quiz | 750 | **779** |
| Truth or Challenge | 659 | **707** |
| Draw Together | 534 | **623** |
| Know-Me | 276 | **320** |
| Between Us | 180 | **180** ⛔ |

---

# Kaise likha

## Wild band — koi pardah nahi

Jo aapne maanga tha, wahi hai. Kuch actual lines:

```
"Lick her clitoris in slow circles for five minutes and do not stop
 when she asks."
पाँच मिनट तक उसके भगशेफ को धीरे-धीरे गोल घुमाते हुए चाटो, और उसके
कहने पर भी मत रुको।

"Bend her over the edge of the bed and have sex with her from behind."
उसे बिस्तर के किनारे झुकाओ और पीछे से उसके साथ सेक्स करो।

"Stop three times just before he orgasms. Let him finish only on
 the fourth."
उसके ऑर्गैज़्म से ठीक पहले तीन बार रुको। सिर्फ़ चौथी बार पूरा होने दो।
```

Har line me kaam ka naam hai, ang ka naam hai, aur Hindi poora vaakya hai.

## Slot games me joining discipline

Ye sabse mushkil hissa tha. Dice me sentence aise banta hai:

```
EN:  "<action> <target> <modifier>"
HI:  "<target> <action> <modifier>"     ← Hindi word order ulta hai
```

To Hindi actions **bare verb** likhe (`चूसो`), aur targets me postposition pehle se laga di (`उनके लिंग पर`). Isliye:

```
"Suck" + "his penis" + "for two minutes"
→ दो मिनट तक उसका लिंग चूसो
```

Har action ko har target ke saath dimaag me jodkar check kiya. Jo bemel bane, wo hataye.

## Non-sexual games chhode

`CONTENT-RULES.md` me likha tha ki Truth or Challenge party game hai aur Know-Me shuruaati rishton ka. Dono bilkul saaf rakhe:

```
"Balance on one leg for thirty seconds with your eyes closed."
आँखें बंद करके तीस सेकंड तक एक पैर पर संतुलन बनाओ।

"Which side of the bed do they sleep on?"
वो बिस्तर के किस तरफ़ सोते हैं?
```

Between Us ko haath nahi lagaya — 180 fixed illustrated cards.

---

# Audit ne mujhe hi pakda

Ye batana zaroori hai. Pehle run me audit fail hua:

```
1 ERROR
  dm-sensual-277: say "sit with one leg on each side"
  — "Straddle them fully clothed and do not let either of you und"
```

Maine ख़ud `straddle` likh diya tha — wahi shabd jo `CONTENT-RULES.md` me banned list me hai. Rule ne pakad liya, maine line badli.

Ek aur cheez: script dobara chalane se duplicate ban gaya (alag EN tha isliye dedupe ne nahi pakda). Wo bhi hata diya, aur **generator source** bhi theek kiya taaki dobara chalane pe wapas na aaye.

Draw Together me 81 words apne aap skip hue kyunki pehle se maujood the.

---

# Verify

```
python3 tools/split-bands.py       ✓
python3 tools/validate-content.py  ✓ ALL CONTENT OK
python3 tools/audit.py             ✓ NO ERRORS, 0 warnings
tsc --noEmit                       ✓ CLEAN
8/8 sims                           ✓ PASS
```

---

# Scripts

Sab `scripts/content/` me hain, dobara chal sakte hain (duplicate-safe):

```
gen_dice.py         dice matrix — dono games, teeno band
gen_spin_scene.py   spin wedges + scene slots
gen_dare_me.py      dare-me teeno band
gen_tt_cc.py        truth-or-tease + confession-cherry
gen_wyr_bq.py       would-you-rather + blush-quiz
gen_km_toc.py       know-me + truth-or-challenge (non-sexual)
```

Aur likhwana ho to `PROMPT.md` me har game ka prompt hai — kisi bhi AI ko de sakte ho, format wahi rahega.

---

# Ab bacha kya hai

1. **Home page redesign** — aapne bola boring lag raha hai
2. **Us page** enhance karna
3. `0006_profiles_avatars.sql` Supabase me chalana (ye aapko karna hai)

Bolo, home aur us page pe lag jaaun?
