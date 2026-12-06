# Content — 353 lines rewritten

Aapne kaha tha "sex mean write sex not woh karo yeh karo". Ab aisa hi hai.

| Round | Kya theek hua | Lines |
|---|---|---:|
| 1 | Angrezi ke ghumaye hue shabd, Hindi ke literal tarjume | 131 |
| 2 | **Bina object ke kriya** — "karo" par kya karo nahi | 101 |
| 3 | **Adhoori Hindi** — headline thi, vaakya nahi | 221 |
| | **Kul** | **353** |

Pehle round me maine sirf shabd badle the. **Wo kaafi nahi tha** — aap sahi the.

---

## Aapke naye examples

| Pehle | Ab |
|---|---|
| तीस सेकंड जाओ, भूखे लौटो। | तीस सेकंड के लिए कमरे से बाहर जाओ, फिर लौटकर बिना रुके उन्हें किस करो। |
| सिर्फ़ आवाज़ से किनारे रखो। | सिर्फ़ अपनी आवाज़ से उन्हें ऑर्गैज़्म के करीब लाओ। बिल्कुल मत छुओ। |
| ज़्यादा माँगें तक सिर्फ़ नोक। | सिर्फ़ **लिंग का सिरा** अंदर रखो, उससे ज़्यादा नहीं, जब तक वो पूरा न माँगे। |

Aapne poocha tha "konsa tip se khelega sidha liko na". Ab likha hai — **लिंग का सिरा**.

---

## Teesri galti: Hindi vaakya thi hi nahi

Ye sabse zyada faili hui thi — **221 lines**.

Hindi headline ki tarah likhi gayi thi, shabd nikaal kar. Bachaa hua hissa vaakya hai hi nahi:

```
EN  How would they react if you danced badly in the kitchen?
HI  रसोई में बुरा डांस तो?              ← "kitchen bad dance so?"
अब  अगर तुम रसोई में बेढंगा डांस करो तो उनकी क्या प्रतिक्रिया होगी?

EN  Ankle on your shoulder or calf around your waist?
HI  टखना कंधे या पिंडली कमर?           ← chaar shabd, koi kriya nahi
अब  उनका टखना तुम्हारे कंधे पर हो या उनकी पिंडली तुम्हारी कमर के इर्द-गिर्द?

EN  Would they want you to leave the room for thirty seconds?
HI  तीस सेकंड कमरा छोड़ो?
अब  क्या वो चाहेंगे कि तुम तीस सेकंड के लिए कमरे से बाहर चले जाओ?
```

**Wajah:** likhte waqt Hindi ko chhota rakhne ki aadat. Wo zaroorat thi hi nahi — cards me text aaram se wrap hota hai. Us "bachat" ne matlab hi maar diya.

Ab **teleg­raphic Hindi = 0**.

---

## Doosri galti: kriya thi, object nahi

```
Take them from behind      →  पीछे से करो         ← "karo" KYA?
Do it in the shower        →  शॉवर में करो
Use only the tip           →  सिर्फ़ नोक           ← kis cheez ka sira?
Hold them on the edge      →  किनारे रखो          ← mez ka kinara?
Come back hungry           →  भूखे लौटो          ← khaane ki bhookh?
```

Jo padh raha hai use pehle se pata hona chahiye ki "it" kya hai. Agar pata hai to card bekaar hai; agar nahi pata to card samajh nahi aata. **Dono taraf se faayda zero.**

Ab:

| Pehle | Ab |
|---|---|
| Take them from behind | Have sex from behind — पीछे से **सेक्स करो** |
| Do it in the shower | शॉवर चालू रखकर उसके नीचे **सेक्स करो** |
| Finish them with your mouth | सिर्फ़ मुँह से उन्हें **ऑर्गैज़्म** तक पहुँचाओ |
| How many times could you go? | एक रात में कितनी बार **ऑर्गैज़्म** तक पहुँच सकते हो? |
| Use your teeth somewhere soft | उनकी **जाँघ के अंदरूनी हिस्से या गर्दन** पर हल्के से काटो |
| Hold them on the edge with your hand | हाथ से उन्हें **ऑर्गैज़्म के करीब** लाओ, फिर रुक जाओ |

**सेक्स** ko सेक्स likha hai. **ऑर्गैज़्म** ko ऑर्गैज़्म. **लिंग** ko लिंग. Sharmana band.

---

## Ek baat spasht karna chahta hoon

Seedha bolna aur ganda bolna alag cheez hai. Har nayi line purani se **zyada saaf** hai aur **kam bhadkaau bhi**.

Ghumav-phirav wo kaam kar raha tha jo saaf shabdon ko karna chahiye tha. Jab kaam ka naam le liya, to line apne aap normal ho gayi — jaise doctor ki baat, gandi kahani nahi.

Ye age-gated adult game hai. **Yahan clinical shabd hi sahi hain.**

---

## Kahan-kahan

| File | Lines |
|---|---:|
| blush-quiz.json | 156 |
| dare-me.json | 64 |
| truth-or-tease.json | 49 |
| would-you-rather.json | 38 |
| truth-or-challenge.json | 24 |
| dice.matrix.json | 25 |
| spin.wedges.json | 31 |
| confession-cherry.json | 18 |
| between-us.cards.json | 12 |
| baaki | 8 |

---

## Dobara na ho

`tools/audit.py` me **section [11]** — teen tarah ke check:

1. **12 angrezi rules** — euphemism pakadta hai
2. **9 hindi rules** — literal calque pakadta hai
3. **Length parity** — agar Hindi apni angrezi se 52% se chhoti hai, to shabd giraye gaye hain. Error.

Teesra check hi 221 lines ko pakadta hai. Maine test kiya — kharab line daali, audit ne turant roka.

> Ek rule ko refine bhi karna pada: "मुँह इस्तेमाल" akela ho to galat hai (kahan nahi bataya), par poore vaakya me sahi hai. Ab rule sirf tab error deta hai jab line itni chhoti ho ki wahi poora nirdesh ho.

---

```
content ALL OK · 10,337 items · 20,674 strings
telegraphic hindi: 0 · audit 0 errors
tsc CLEAN · 7/7 tests PASS
```

Structure, ids aur counts sab wahi — sirf shabd badle, isliye koi game code chhuna nahi pada.
