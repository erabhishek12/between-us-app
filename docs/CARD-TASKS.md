# CARD-TASKS.md — Between Us · 180 Cards · Turn-Based Task Sheet

> पूरा टास्क कंटेंट, तीनों लेवल, दोनों पार्टनर के लिए बराबर बँटा हुआ।
> Complete task content for all three levels, split equally between both partners.

**Related:** [BETWEEN-US.md](./BETWEEN-US.md) · [CARD-SYSTEM.md](./CARD-SYSTEM.md) · [AGE-GATING.md](./AGE-GATING.md) · [CONTENT-SCHEMA.md](./CONTENT-SCHEMA.md)

---

## 1. What changed and why

पुरानी फाइल में हर टास्क एक ही इंसान के लिए लिखा था — "अपने पार्टनर को ऐसा करो"।
इससे गेम एकतरफ़ा हो जाता था: एक बंदा हमेशा करने वाला, दूसरा हमेशा झेलने वाला।

The previous sheet wrote every task for a single unnamed actor. In play that
makes one partner the permanent giver and the other the permanent receiver.

**अब हर बेस के 10 टास्क में से 5 लड़का करेगा और 5 लड़की करेगी।**
Now every base of 10 splits **5 tasks performed by him, 5 performed by her.**

---

## 2. Turn rule — कैसे खेलना है

```
Round 1  →  लड़का कार्ड पलटेगा   →  टास्क लड़की करेगी
Round 2  →  लड़की कार्ड पलटेगी   →  टास्क लड़का करेगा
Round 3  →  लड़का कार्ड पलटेगा   →  टास्क लड़की करेगी
...और ऐसे ही चलता रहेगा
```

| | |
|---|---|
| **Flipper / पलटने वाला** | जो कार्ड खोलेगा |
| **Performer / करने वाला** | दूसरा पार्टनर — जो टास्क पूरा करेगा |

> जो पलटेगा वो नहीं करेगा। जो नहीं पलटेगा वो करेगा।
> The person who flips is **not** the person who performs.

### Tags used below

| Tag | मतलब | Meaning |
|---|---|---|
| `[HE]` | लड़का ये टास्क करेगा (कार्ड लड़की ने पलटा) | He performs; she flipped |
| `[SHE]` | लड़की ये टास्क करेगी (कार्ड लड़के ने पलटा) | She performs; he flipped |
| `[BOTH]` | दोनों पर लागू — ये शर्तें हैं, टास्क नहीं | Shared rule, not a turn task |

Condition cards (Category 6 in each level) दोनों पर लागू होती हैं, इसलिए उन पर
`[BOTH]` है। बाकी 50 कार्ड हर लेवल में 25-25 बँटे हैं।

### Same-sex और किसी भी जोड़े के लिए

`[HE]` / `[SHE]` सिर्फ़ डिफ़ॉल्ट लेबल हैं। ऐप में दोनों पार्टनर सेटअप के वक़्त
अपना नाम चुनते हैं, और ये टैग **Player A / Player B** बन जाते हैं। टास्क वही
रहते हैं, सिर्फ़ नाम बदल जाता है। कोई भी जोड़ा खेल सकता है।

---

## 3. Card mapping

| Level | Mode | Card IDs | Image assets | Age |
|---|---|---|---|---|
| 01 | Soft Romance | `soft-01`…`soft-60` | `card-01`…`card-60` | 15+ |
| 02 | Sensual Passion | `sensual-01`…`sensual-60` | `card-61`…`card-120` | 18+ |
| 03 | Wild Intimacy | `wild-01`…`wild-60` | `card-121`…`card-180` | 21+ |

हर लेवल = 5 बेस × 10 टास्क (50) + 10 शर्तें = 60 कार्ड।

---

# LEVEL 1 — SOFT ROMANCE (सॉफ्ट रोमांस) · 15+

हल्का रोमांस, दिल की बातें, शुरुआती नज़दीकियाँ।

## Base 1 — Sweet Whispers (मीठी बातें)

**1. `[SHE]`** · `soft-01` · `card-01`
EN: Whisper into his ear what you like most about his smile.
HI: उसके कान में धीरे से बोलो कि उसकी स्माइल में तुम्हें सबसे अच्छा क्या लगता है।

**2. `[HE]`** · `soft-02` · `card-02`
EN: Whisper into her ear one thing about her that you can never stop noticing.
HI: उसके कान में बोलो कि उसकी ऐसी कौन सी बात है जिस पर तुम्हारी नज़र हमेशा जाती है।

**3. `[SHE]`** · `soft-03` · `card-03`
EN: Hold both his hands and look straight into his eyes for one full minute. No talking.
HI: उसके दोनों हाथ पकड़ो और पूरे एक मिनट सीधे आँखों में देखो। एक शब्द नहीं बोलना।

**4. `[HE]`** · `soft-04` · `card-04`
EN: Tell her the exact moment you realised you had real feelings for her.
HI: उसे बताओ कि वो कौन सा पल था जब तुम्हें पहली बार लगा कि बात सीरियस है।

**5. `[SHE]`** · `soft-05` · `card-05`
EN: Put on a slow song and pull him close for a dance.
HI: कोई धीमा गाना लगाओ और उसे पास खींचकर डांस करो।

**6. `[HE]`** · `soft-06` · `card-06`
EN: Lean into her neck, breathe in, and describe how she smells in one word.
HI: उसकी गर्दन के पास जाकर साँस लो और एक शब्द में बताओ कि खुशबू कैसी है।

**7. `[SHE]`** · `soft-07` · `card-07`
EN: Tell him three habits of his that you genuinely love.
HI: उसे उसकी तीन ऐसी आदतें बताओ जो तुम्हें सच में पसंद हैं।

**8. `[HE]`** · `soft-08` · `card-08`
EN: Bring your lips within an inch of hers and hold there for thirty seconds without touching.
HI: अपने होंठ उसके होंठों से एक इंच दूर लाओ और तीस सेकंड वहीं रोके रखो — छूना नहीं है।

**9. `[SHE]`** · `soft-09` · `card-09`
EN: Blow a soft warm breath on the side of his neck and watch his reaction.
HI: उसकी गर्दन पर हल्की गर्म फूँक मारो और देखो वो क्या रिएक्शन देता है।

**10. `[HE]`** · `soft-10` · `card-10`
EN: Trace her jawline slowly with one fingertip, from ear to chin.
HI: एक उँगली से उसके जॉलाइन पर कान से ठुड्डी तक धीरे-धीरे लकीर खींचो।

## Base 2 — Gentle Touches (कोमल स्पर्श)

**11. `[SHE]`** · `soft-11` · `card-11`
EN: Stand behind him and give his shoulders a two-minute massage.
HI: उसके पीछे खड़े होकर दो मिनट तक उसके कंधों की मालिश करो।

**12. `[HE]`** · `soft-12` · `card-12`
EN: Run your fingers slowly through her hair for a full minute.
HI: पूरे एक मिनट तक उसके बालों में धीरे-धीरे उँगलियाँ फिराओ।

**13. `[SHE]`** · `soft-13` · `card-13`
EN: Pick up his hand and kiss the back of it, then his wrist.
HI: उसका हाथ उठाओ और पहले हथेली के पीछे, फिर कलाई पर किस करो।

**14. `[HE]`** · `soft-14` · `card-14`
EN: Slide your hand along her upper back and rub slow circles between her shoulder blades.
HI: उसकी पीठ के ऊपरी हिस्से पर हाथ रखो और कंधों के बीच धीरे-धीरे गोल-गोल घुमाओ।

**15. `[SHE]`** · `soft-15` · `card-15`
EN: Curl up against him on the couch with your head on his shoulder for two minutes.
HI: सोफे पर उससे चिपककर बैठो और दो मिनट सिर उसके कंधे पर रखे रहो।

**16. `[HE]`** · `soft-16` · `card-16`
EN: Stroke her bare arm from shoulder to wrist, as slowly as you can.
HI: उसकी नंगी बाँह पर कंधे से कलाई तक जितना धीरे हो सके, हाथ फिराओ।

**17. `[SHE]`** · `soft-17` · `card-17`
EN: Hug him tightly, full body, for sixty seconds without letting go.
HI: उसे पूरी तरह कसकर गले लगाओ और साठ सेकंड तक छोड़ना मत।

**18. `[HE]`** · `soft-18` · `card-18`
EN: Put both hands on her waist and pull her flush against you.
HI: दोनों हाथ उसकी कमर पर रखो और उसे अपने साथ बिल्कुल चिपका लो।

**19. `[SHE]`** · `soft-19` · `card-19`
EN: Massage his feet for three minutes while he lies back.
HI: वो आराम से लेटे और तुम तीन मिनट तक उसके पैरों की मालिश करो।

**20. `[HE]`** · `soft-20` · `card-20`
EN: Draw a heart on her open palm with your fingertip and make her guess the shape.
HI: उसकी खुली हथेली पर उँगली से दिल बनाओ और उससे पूछो कि क्या बनाया।

## Base 3 — Warm Kisses (प्यारे किस)

**21. `[SHE]`** · `soft-21` · `card-21`
EN: Kiss his forehead, both cheeks, and the tip of his nose.
HI: उसके माथे, दोनों गालों और नाक की नोक पर किस करो।

**22. `[HE]`** · `soft-22` · `card-22`
EN: Kiss slowly along her collarbone from one shoulder to the other.
HI: उसकी कॉलरबोन पर एक कंधे से दूसरे कंधे तक धीरे-धीरे किस करते जाओ।

**23. `[SHE]`** · `soft-23` · `card-23`
EN: Ask him to close his eyes, then kiss each eyelid.
HI: उससे आँखें बंद करने को कहो और फिर दोनों पलकों पर किस करो।

**24. `[HE]`** · `soft-24` · `card-24`
EN: Give her one slow kiss on the lips that lasts thirty seconds.
HI: उसके होंठों पर एक धीमा किस करो जो पूरे तीस सेकंड चले।

**25. `[SHE]`** · `soft-25` · `card-25`
EN: Kiss the spot right behind his ear and see how he reacts.
HI: उसके कान के ठीक पीछे वाली जगह पर किस करो और देखो क्या होता है।

**26. `[HE]`** · `soft-26` · `card-26`
EN: Start at her chin and kiss upward until you reach her lower lip.
HI: उसकी ठुड्डी से शुरू करो और किस करते-करते नीचे वाले होंठ तक पहुँचो।

**27. `[SHE]`** · `soft-27` · `card-27`
EN: Kiss his bare shoulder from behind while resting your chin there after.
HI: पीछे से उसके नंगे कंधे पर किस करो और फिर वहीं ठुड्डी टिका दो।

**28. `[HE]`** · `soft-28` · `card-28`
EN: Interlock your fingers with hers and kiss her while your hands stay locked.
HI: उसकी उँगलियों में उँगलियाँ फँसाओ और हाथ पकड़े-पकड़े ही किस करो।

**29. `[SHE]`** · `soft-29` · `card-29`
EN: Place three separate kisses down the side of his neck.
HI: उसकी गर्दन के एक तरफ़ ऊपर से नीचे तीन अलग-अलग किस करो।

**30. `[HE]`** · `soft-30` · `card-30`
EN: Hold her face in both hands and kiss her properly, taking your time.
HI: उसका चेहरा दोनों हाथों में लो और आराम से, ठीक से किस करो।

## Base 4 — Close Embrace (नज़दीकियाँ)

**31. `[SHE]`** · `soft-31` · `card-31`
EN: Lie face to face with him and tangle your legs together.
HI: उसके सामने लेट जाओ और अपनी टाँगें उसकी टाँगों में फँसा लो।

**32. `[HE]`** · `soft-32` · `card-32`
EN: Pull her head onto your chest and let her listen to your heartbeat.
HI: उसका सिर अपने सीने पर रखो और उसे अपनी धड़कन सुनने दो।

**33. `[SHE]`** · `soft-33` · `card-33`
EN: Undo the top two buttons of his shirt while looking straight at him.
HI: उसकी आँखों में देखते हुए उसकी शर्ट के ऊपर के दो बटन खोलो।

**34. `[HE]`** · `soft-34` · `card-34`
EN: Wrap both of you inside one blanket so only your faces show.
HI: एक ही कंबल में दोनों ऐसे लिपट जाओ कि सिर्फ़ चेहरे बाहर रहें।

**35. `[SHE]`** · `soft-35` · `card-35`
EN: Press your forehead to his, close your eyes, and match his breathing for one minute.
HI: अपना माथा उसके माथे से लगाओ, आँखें बंद करो और एक मिनट उसकी साँस के साथ साँस लो।

**36. `[HE]`** · `soft-36` · `card-36`
EN: Feed her a piece of fruit or chocolate with your own hand.
HI: अपने हाथ से उसे फल या चॉकलेट का एक टुकड़ा खिलाओ।

**37. `[SHE]`** · `soft-37` · `card-37`
EN: Come up behind him, rest your chin on his shoulder, and whisper something in his ear.
HI: पीछे से आकर उसके कंधे पर ठुड्डी रखो और कान में कुछ फुसफुसाओ।

**38. `[HE]`** · `soft-38` · `card-38`
EN: Rest your palm flat on her stomach over her clothes and rub slow circles.
HI: कपड़ों के ऊपर से ही उसके पेट पर हथेली रखो और धीरे-धीरे गोल घुमाओ।

**39. `[SHE]`** · `soft-39` · `card-39`
EN: Hug him from behind around the waist and sway together for a minute.
HI: पीछे से उसकी कमर पकड़कर गले लगो और एक मिनट साथ में झूमो।

**40. `[HE]`** · `soft-40` · `card-40`
EN: Sit on the floor with her, shoulders touching, and share one hot drink.
HI: उसके साथ ज़मीन पर बैठो, कंधे से कंधा सटाकर, और एक ही कप से गरम ड्रिंक पियो।

## Base 5 — Heartfelt Connection (गहरा जुड़ाव)

**41. `[SHE]`** · `soft-41` · `card-41`
EN: Kiss him for one full minute without stopping.
HI: पूरे एक मिनट तक बिना रुके उसे किस करो।

**42. `[HE]`** · `soft-42` · `card-42`
EN: Hold both her hands against your chest and tell her one promise you mean.
HI: उसके दोनों हाथ अपने सीने से लगाओ और एक वादा करो जो तुम सच में निभाओगे।

**43. `[SHE]`** · `soft-43` · `card-43`
EN: Lie beside him on the pillow and just look at each other quietly for two minutes.
HI: तकिये पर उसके बगल में लेटो और दो मिनट बस चुपचाप एक-दूसरे को देखो।

**44. `[HE]`** · `soft-44` · `card-44`
EN: Kiss a slow line from her jaw down to the middle of her collarbone.
HI: उसके जबड़े से शुरू करके कॉलरबोन के बीच तक धीरे-धीरे किस करते जाओ।

**45. `[SHE]`** · `soft-45` · `card-45`
EN: Bury your face in his chest and let him hold you tight for a minute.
HI: अपना चेहरा उसके सीने में छुपा लो और उसे एक मिनट कसकर पकड़े रहने दो।

**46. `[HE]`** · `soft-46` · `card-46`
EN: Hug her with your whole body, chest to chest, and stay still.
HI: पूरे शरीर से उसे गले लगाओ, सीने से सीना, और बिल्कुल रुक जाओ।

**47. `[SHE]`** · `soft-47` · `card-47`
EN: Say "I love you" against his lips, so close that he feels the words.
HI: उसके होंठों से इतने पास होकर "आई लव यू" बोलो कि उसे लफ़्ज़ महसूस हों।

**48. `[HE]`** · `soft-48` · `card-48`
EN: Brush your closed lips across hers without actually kissing her.
HI: अपने बंद होंठ उसके होंठों पर हल्के से फिराओ, पर किस मत करो।

**49. `[SHE]`** · `soft-49` · `card-49`
EN: Let him put his head in your lap and stroke his hair until he relaxes.
HI: उसका सिर अपनी गोद में लो और बालों में हाथ फेरते रहो जब तक वो रिलैक्स न हो जाए।

**50. `[HE]`** · `soft-50` · `card-50`
EN: Kiss her neck softly while holding her waist with both hands.
HI: दोनों हाथों से उसकी कमर पकड़कर उसकी गर्दन पर हल्के किस करो।

## Category 6 — Playful Conditions (हल्की शर्तें) · `[BOTH]`

ये शर्तें हैं, टास्क नहीं। दोनों पर लागू होंगी।

**51.** · `soft-51` · `card-51`
EN: For the next three cards, both of you must smile every time your eyes meet.
HI: अगले तीन कार्ड तक जब भी नज़रें मिलें, दोनों को मुस्कुराना है।

**52.** · `soft-52` · `card-52`
EN: Hold hands and do not let go until two more cards are done.
HI: हाथ पकड़ लो और अगले दो कार्ड पूरे होने तक छोड़ना नहीं है।

**53.** · `soft-53` · `card-53`
EN: For the next five minutes, both of you can only talk in a whisper.
HI: अगले पाँच मिनट दोनों सिर्फ़ फुसफुसाकर बात करेंगे।

**54.** · `soft-54` · `card-54`
EN: Whenever one of you speaks, the other must hold eye contact.
HI: जब भी कोई एक बोले, दूसरे को आँखों में देखते रहना है।

**55.** · `soft-55` · `card-55`
EN: After every card from now on, give each other a kiss on the cheek.
HI: अब से हर कार्ड के बाद दोनों एक-दूसरे के गाल पर किस करेंगे।

**56.** · `soft-56` · `card-56`
EN: Phones face down and out of reach for the rest of this level.
HI: इस लेवल के खत्म होने तक दोनों के फ़ोन उल्टे और दूर रखे रहेंगे।

**57.** · `soft-57` · `card-57`
EN: Sit close enough that your shoulders and knees stay touching.
HI: इतने पास बैठो कि कंधे और घुटने लगातार टच होते रहें।

**58.** · `soft-58` · `card-58`
EN: Say a proper thank you every time your partner finishes a task.
HI: जब भी पार्टनर कोई टास्क पूरा करे, ठीक से थैंक यू बोलना है।

**59.** · `soft-59` · `card-59`
EN: The next task must be done with eyes fully closed.
HI: अगला टास्क पूरी तरह आँखें बंद करके करना है।

**60.** · `soft-60` · `card-60`
EN: Take three deep breaths together before the next card is flipped.
HI: अगला कार्ड पलटने से पहले दोनों साथ में तीन गहरी साँसें लो।

---

# LEVEL 2 — SENSUAL PASSION (सेंसुअल पैशन) · 18+

गहरी नज़दीकियाँ, बढ़ती गर्मी, खुलकर छूना।

## Base 1 — Seductive Tease (कातिलाना टीज़)

**61. `[SHE]`** · `sensual-01` · `card-61`
EN: Lean into his ear and tell him one thing you want him to do to you tonight.
HI: उसके कान में झुककर बोलो कि आज रात तुम उससे क्या करवाना चाहती हो।

**62. `[HE]`** · `sensual-02` · `card-62`
EN: Take her earlobe gently between your teeth and hold for a few seconds.
HI: उसके कान की लौ को हल्के से दाँतों में लो और कुछ सेकंड पकड़े रखो।

**63. `[SHE]`** · `sensual-03` · `card-63`
EN: Run an ice cube down his neck and chest, then follow the wet trail with your lips.
HI: बर्फ़ का टुकड़ा उसकी गर्दन से सीने तक फिराओ, फिर उसी गीली लकीर पर होंठ फिराओ।

**64. `[HE]`** · `sensual-04` · `card-64`
EN: Hold her face an inch from yours and stay there for forty-five seconds without kissing.
HI: उसका चेहरा अपने से एक इंच दूर पकड़ो और पैंतालीस सेकंड बिना किस किए वहीं रुके रहो।

**65. `[SHE]`** · `sensual-05` · `card-65`
EN: Change into something you know he likes and walk back in slowly.
HI: कुछ ऐसा पहनकर आओ जो तुम्हें पता है उसे पसंद है, और धीरे-धीरे चलकर वापस आओ।

**66. `[HE]`** · `sensual-06` · `card-66`
EN: Trace her jaw and neck using only your lips. Keep both hands behind your back.
HI: सिर्फ़ होंठों से उसके जबड़े और गर्दन पर लकीर खींचो। दोनों हाथ पीछे बाँधे रखो।

**67. `[SHE]`** · `sensual-07` · `card-67`
EN: Drag your fingertips up the inside of his arm, wrist to shoulder, until he reacts.
HI: उसकी बाँह के अंदरूनी हिस्से पर कलाई से कंधे तक उँगलियाँ फिराओ, जब तक वो रिएक्ट न करे।

**68. `[HE]`** · `sensual-08` · `card-68`
EN: Hold her gaze and bite your lower lip. Do not look away first.
HI: उसकी आँखों में देखते हुए अपना निचला होंठ काटो। पहले नज़र मत हटाना।

**69. `[SHE]`** · `sensual-09` · `card-69`
EN: Look him over slowly from head to toe, then tell him exactly what you liked.
HI: उसे सिर से पैर तक धीरे-धीरे देखो, फिर बताओ कि क्या-क्या अच्छा लगा।

**70. `[HE]`** · `sensual-10` · `card-70`
EN: Let her take your hand and place it wherever she wants it.
HI: अपना हाथ उसे दे दो और उसे जहाँ रखना है रखने दो।

## Base 2 — Deep Kisses (गहरे किस)

**71. `[SHE]`** · `sensual-11` · `card-71`
EN: Kiss him deeply with your fingers gripping the back of his hair.
HI: उसके बालों को पीछे से पकड़कर उसे गहरा किस करो।

**72. `[HE]`** · `sensual-12` · `card-72`
EN: While kissing her, catch her lower lip between your teeth and tug gently.
HI: किस करते हुए उसका निचला होंठ दाँतों में लो और हल्का सा खींचो।

**73. `[SHE]`** · `sensual-13` · `card-73`
EN: Kiss his neck hard enough to leave a mark, in a spot only you two will see.
HI: उसकी गर्दन पर ऐसी जगह निशान पड़ने तक किस करो जो सिर्फ़ तुम दोनों देखोगे।

**74. `[HE]`** · `sensual-14` · `card-74`
EN: Kiss every part of her face, then finish on her mouth.
HI: उसके चेहरे के हर हिस्से पर किस करो और आख़िर में होंठों पर आओ।

**75. `[SHE]`** · `sensual-15` · `card-75`
EN: Breathe warm air along his neck without your lips ever touching him.
HI: उसकी गर्दन पर गर्म साँसें छोड़ो, पर होंठ बिल्कुल मत छुआओ।

**76. `[HE]`** · `sensual-16` · `card-76`
EN: Undo her top using only your teeth. No hands allowed.
HI: सिर्फ़ दाँतों से उसका ऊपरी कपड़ा खोलो। हाथ नहीं लगाने हैं।

**77. `[SHE]`** · `sensual-17` · `card-77`
EN: Kiss down his stomach until you reach his waistband, then stop and look up.
HI: उसके पेट पर नीचे तक किस करते जाओ, कमरबंद तक पहुँचकर रुको और ऊपर देखो।

**78. `[HE]`** · `sensual-18` · `card-78`
EN: Alternate between deep kisses and short teasing pecks for one minute.
HI: एक मिनट तक बारी-बारी से गहरा किस और छोटे चिढ़ाने वाले किस करो।

**79. `[SHE]`** · `sensual-19` · `card-79`
EN: Grab the back of his neck and pull him into a kiss on your terms.
HI: उसकी गर्दन पीछे से पकड़ो और अपने हिसाब से खींचकर किस करो।

**80. `[HE]`** · `sensual-20` · `card-80`
EN: Kiss the inside of her wrist while keeping your eyes locked on hers.
HI: उसकी कलाई के अंदरूनी हिस्से पर किस करो और नज़र उसकी आँखों पर टिकाए रखो।

## Base 3 — Removing Layers (कपड़े उतरना)

**81. `[SHE]`** · `sensual-21` · `card-81`
EN: Slide one strap off your shoulder while holding his gaze.
HI: उसकी आँखों में देखते हुए अपने कंधे से एक स्ट्रैप नीचे सरकाओ।

**82. `[HE]`** · `sensual-22` · `card-82`
EN: Take her top off using one hand only.
HI: सिर्फ़ एक हाथ से उसका ऊपरी कपड़ा उतारो।

**83. `[SHE]`** · `sensual-23` · `card-83`
EN: Take off one item of his clothing and drop it on the floor.
HI: उसका कोई एक कपड़ा उतारो और ज़मीन पर गिरा दो।

**84. `[HE]`** · `sensual-24` · `card-84`
EN: Stand behind her in front of a mirror, hands on her hips, and watch her watch you.
HI: शीशे के सामने उसके पीछे खड़े हो, हाथ उसकी कमर पर रखो, और उसे तुम्हें देखते हुए देखो।

**85. `[SHE]`** · `sensual-25` · `card-85`
EN: Unhook his belt with your teeth if you can, hands if you cannot.
HI: दाँतों से उसकी बेल्ट खोलो, न हो पाए तो हाथ से खोल दो।

**86. `[HE]`** · `sensual-26` · `card-86`
EN: Slip your hand under her waistband and rest it on her bare hip.
HI: अपना हाथ उसके कमरबंद के अंदर डालो और नंगे कूल्हे पर रखो।

**87. `[SHE]`** · `sensual-27` · `card-87`
EN: Kiss him hard while pushing his shirt off his shoulders.
HI: उसे ज़ोर से किस करते हुए उसकी शर्ट कंधों से नीचे सरकाओ।

**88. `[HE]`** · `sensual-28` · `card-88`
EN: Ask her to walk across the room in what she is wearing while you just watch.
HI: उससे कहो कि वो जो पहने है उसी में कमरे में चलकर दिखाए, और तुम बस देखो।

**89. `[SHE]`** · `sensual-29` · `card-89`
EN: Drop the last layer you are wearing and hold his eyes while you do it.
HI: अपना आख़िरी कपड़ा उतारो और उतारते वक़्त उसकी आँखों में देखती रहो।

**90. `[HE]`** · `sensual-30` · `card-90`
EN: Help each other out of whatever is left, one piece at a time.
HI: जो कुछ बचा है, एक-एक करके दोनों एक-दूसरे का उतारने में मदद करो।

## Base 4 — Sensual Touch (सेंसुअल टच)

**91. `[SHE]`** · `sensual-31` · `card-91`
EN: Give his back a three-minute oil massage, pressing properly.
HI: तेल लगाकर तीन मिनट उसकी पीठ की ठीक से दबाकर मालिश करो।

**92. `[HE]`** · `sensual-32` · `card-92`
EN: Slide both hands under her top and stroke her bare waist and ribs.
HI: दोनों हाथ उसके टॉप के अंदर डालकर उसकी नंगी कमर और पसलियाँ सहलाओ।

**93. `[SHE]`** · `sensual-33` · `card-93`
EN: Stroke his inner thighs slowly, moving upward and stopping just short.
HI: उसकी अंदरूनी जाँघों को धीरे-धीरे ऊपर की तरफ़ सहलाओ और ऐन पहले रुक जाओ।

**94. `[HE]`** · `sensual-34` · `card-94`
EN: Blindfold her and alternate ice and your warm palm across her bare skin.
HI: उसकी आँखों पर पट्टी बाँधो और उसकी नंगी स्किन पर कभी बर्फ़, कभी गर्म हथेली रखो।

**95. `[SHE]`** · `sensual-35` · `card-95`
EN: Drag your hair slowly across his bare chest and stomach.
HI: अपने बाल उसके नंगे सीने और पेट पर धीरे-धीरे फिराओ।

**96. `[HE]`** · `sensual-36` · `card-96`
EN: Massage her hips and lower back firmly with oil.
HI: तेल लगाकर उसके कूल्हों और कमर के निचले हिस्से की अच्छी तरह मालिश करो।

**97. `[SHE]`** · `sensual-37` · `card-97`
EN: Sit on his lap facing him and move your hips slowly against his.
HI: उसकी गोद में उसके सामने बैठो और अपनी कमर धीरे-धीरे उसकी कमर से रगड़ो।

**98. `[HE]`** · `sensual-38` · `card-98`
EN: Place wet kisses around her navel and hip bones.
HI: उसकी नाभि और कूल्हे की हड्डियों के चारों तरफ़ गीले किस करो।

**99. `[SHE]`** · `sensual-39` · `card-99`
EN: Lie on top of him, skin to skin, and stay still for one minute.
HI: उसके ऊपर लेट जाओ, स्किन से स्किन, और एक मिनट बिल्कुल रुकी रहो।

**100. `[HE]`** · `sensual-40` · `card-100`
EN: Run your fingertips up the back of her thighs from knee to hip.
HI: उसकी जाँघों के पिछले हिस्से पर घुटने से कूल्हे तक उँगलियाँ फिराओ।

## Base 5 — Passionate Foreplay (हॉट फ़ोरप्ले)

**101. `[SHE]`** · `sensual-41` · `card-101`
EN: Tease him with your hand over his underwear until his breathing changes.
HI: अंडरवियर के ऊपर से ही हाथ से उसे तब तक छेड़ो जब तक उसकी साँस न बदल जाए।

**102. `[HE]`** · `sensual-42` · `card-102`
EN: Press your body against hers and move together while kissing, clothes still on.
HI: कपड़े पहने-पहने ही अपना शरीर उससे चिपकाओ और किस करते हुए साथ में हिलो।

**103. `[SHE]`** · `sensual-43` · `card-103`
EN: Whisper in his ear exactly how you want tonight to end.
HI: उसके कान में बताओ कि आज की रात तुम कैसे ख़त्म करना चाहती हो।

**104. `[HE]`** · `sensual-44` · `card-104`
EN: Kiss a continuous line from her lips, down her chest and stomach, to her thighs.
HI: उसके होंठों से शुरू करके सीने, पेट होते हुए जाँघों तक लगातार किस करते जाओ।

**105. `[SHE]`** · `sensual-45` · `card-105`
EN: Build him up with your hands, then stop completely right before he wants you to.
HI: हाथों से उसे चरम के क़रीब लाओ, फिर ऐन पहले पूरी तरह रुक जाओ।

**106. `[HE]`** · `sensual-46` · `card-106`
EN: Pin her wrists above her head and kiss her deeply while she cannot move.
HI: उसकी कलाइयाँ सिर के ऊपर दबा दो और जब वो हिल न सके तब गहरा किस करो।

**107. `[SHE]`** · `sensual-47` · `card-107`
EN: Let out the sounds you normally hold back, right against his ear.
HI: जो आवाज़ें तुम आम तौर पर रोक लेती हो, वो उसके कान के पास निकालो।

**108. `[HE]`** · `sensual-48` · `card-108`
EN: Lie together with nothing on, one candle lit, and touch nothing for a minute.
HI: बिना कपड़ों के साथ लेटो, एक मोमबत्ती जलाओ, और एक मिनट कुछ मत छुओ।

**109. `[SHE]`** · `sensual-49` · `card-109`
EN: Use only your lips and tongue on his chest and stomach. Hands behind your back.
HI: सिर्फ़ होंठ और ज़बान से उसके सीने और पेट पर काम करो। हाथ पीछे बाँधे रखो।

**110. `[HE]`** · `sensual-50` · `card-110`
EN: Pull the side of her underwear down with your teeth and kiss her hip.
HI: दाँतों से उसके अंडरवियर का किनारा नीचे खींचो और कूल्हे पर किस करो।

## Category 6 — Kinky Conditions (मस्त शर्तें) · `[BOTH]`

**111.** · `sensual-51` · `card-111`
EN: One of you wears a blindfold for the next two cards. Decide who.
HI: अगले दो कार्ड तक एक की आँखों पर पट्टी रहेगी। तय कर लो किसकी।

**112.** · `sensual-52` · `card-112`
EN: The next task must be done without using hands at all.
HI: अगला टास्क बिना हाथ लगाए पूरा करना है।

**113.** · `sensual-53` · `card-113`
EN: No words for the next three minutes. Sounds are allowed.
HI: अगले तीन मिनट कोई बात नहीं। आवाज़ें निकाल सकते हो।

**114.** · `sensual-54` · `card-114`
EN: Either of you can say "freeze" once, and the other must stop instantly.
HI: कोई भी एक बार "फ़्रीज़" बोल सकता है, दूसरे को उसी पल रुकना होगा।

**115.** · `sensual-55` · `card-115`
EN: Take a sip of something cold before the next kiss.
HI: अगला किस करने से पहले कुछ ठंडा एक घूँट पियो।

**116.** · `sensual-56` · `card-116`
EN: Before touching anywhere new, ask first and wait for a yes.
HI: किसी नई जगह छूने से पहले पूछो और हाँ का इंतज़ार करो।

**117.** · `sensual-57` · `card-117`
EN: The next task must be done at half speed.
HI: अगला टास्क आधी रफ़्तार से करना है।

**118.** · `sensual-58` · `card-118`
EN: Whatever one does to the other, the other repeats back exactly.
HI: एक जो भी करे, दूसरा हूबहू वही वापस करेगा।

**119.** · `sensual-59` · `card-119`
EN: Loser of the next playful bet removes one item of clothing.
HI: अगली छोटी शर्त जो हारे, वो एक कपड़ा उतारेगा।

**120.** · `sensual-60` · `card-120`
EN: For the next card, the receiver keeps their hands behind their back.
HI: अगले कार्ड में जो टास्क झेल रहा है, वो अपने हाथ पीछे रखेगा।

---

# LEVEL 3 — WILD INTIMACY (वाइल्ड इंटिमेसी) · 21+

पूरी खुलकर, बिना झिझक। यहाँ से आगे सिर्फ़ तभी बढ़ो जब दोनों पूरी तरह तैयार हों।

> **याद रहे:** कोई भी कार्ड किसी भी वक़्त पास किया जा सकता है। पास करने पर कुछ
> नहीं होता, कोई पॉइंट नहीं कटता, कोई ताना नहीं। दोनों की मर्ज़ी सबसे ऊपर है।

## Base 1 — Dirty Talk & Command (बेबाक बातें और हुक्म)

**121. `[SHE]`** · `wild-01` · `card-121`
EN: Hold his jaw, bring your mouth to his, and tell him plainly what you want.
HI: उसका जबड़ा पकड़ो, अपना मुँह उसके मुँह के पास लाओ और साफ़-साफ़ बोलो कि क्या चाहिए।

**122. `[HE]`** · `wild-02` · `card-122`
EN: Sit back, crook one finger, and tell her to come to you.
HI: पीछे बैठ जाओ, एक उँगली से इशारा करो और बोलो कि पास आए।

**123. `[SHE]`** · `wild-03` · `card-123`
EN: Bite down where his neck meets his shoulder, hard enough to leave a mark.
HI: जहाँ उसकी गर्दन कंधे से मिलती है, वहाँ इतना काटो कि निशान पड़ जाए।

**124. `[HE]`** · `wild-04` · `card-124`
EN: Run your tongue in one slow line from her collarbone down to her navel.
HI: उसकी कॉलरबोन से नाभि तक ज़बान से एक धीमी लकीर खींचो।

**125. `[SHE]`** · `wild-05` · `card-125`
EN: Lie tangled with him and tell him the wildest thing you have thought about.
HI: उससे लिपटकर लेटो और बताओ कि तुमने सबसे बेबाक क्या सोचा है।

**126. `[HE]`** · `wild-06` · `card-126`
EN: Fist your hand in her hair, tilt her head back, and kiss her hard.
HI: उसके बाल मुट्ठी में लो, सिर पीछे करो और ज़ोर से किस करो।

**127. `[SHE]`** · `wild-07` · `card-127`
EN: Look him over and tell him out loud which part you plan to taste first.
HI: उसे ऊपर से नीचे देखो और बोलकर बताओ कि सबसे पहले किस हिस्से का स्वाद लोगी।

**128. `[HE]`** · `wild-08` · `card-128`
EN: Take her hand and press it flat where you want it most.
HI: उसका हाथ पकड़ो और वहाँ रखो जहाँ तुम्हें सबसे ज़्यादा चाहिए।

**129. `[SHE]`** · `wild-09` · `card-129`
EN: Undress completely, slowly, while he stays on the bed and only watches.
HI: पूरे कपड़े धीरे-धीरे उतारो, वो बिस्तर पर बैठा सिर्फ़ देखेगा।

**130. `[HE]`** · `wild-10` · `card-130`
EN: Talk into her ear without stopping while she grips the sheets.
HI: उसके कान में बिना रुके बोलते रहो जब तक वो चादर मुट्ठी में न भींच ले।

## Base 2 — Oral Pleasure & Deep Tease (ओरल और गहरी छेड़)

**131. `[SHE]`** · `wild-11` · `card-131`
EN: Kiss and lick his inner thighs, getting close to the centre and stopping there.
HI: उसकी अंदरूनी जाँघों को चूमो और चाटो, बीच के क़रीब जाकर वहीं रुक जाओ।

**132. `[HE]`** · `wild-12` · `card-132`
EN: Pull her underwear off with your teeth and throw it across the room.
HI: दाँतों से उसका अंडरवियर उतारो और कमरे के उस पार फेंक दो।

**133. `[SHE]`** · `wild-13` · `card-133`
EN: Give him three minutes of oral, pausing each time his breathing breaks.
HI: उसे तीन मिनट ओरल दो, और जब भी उसकी साँस उखड़े, थोड़ा रुक जाओ।

**134. `[HE]`** · `wild-14` · `card-134`
EN: Use your fingers on her properly, watching her face the whole time.
HI: उँगलियों से उसे ठीक से सहलाओ, और पूरे वक़्त उसका चेहरा देखते रहो।

**135. `[SHE]`** · `wild-15` · `card-135`
EN: Push him flat, sit over him, and kiss every inch of him from neck to hip.
HI: उसे सीधा लिटाओ, ऊपर बैठो और गर्दन से कूल्हे तक हर इंच पर किस करो।

**136. `[HE]`** · `wild-16` · `card-136`
EN: Switch between warm breath, tongue, and blowing on her most sensitive spot.
HI: उसकी सबसे नाज़ुक जगह पर बारी-बारी से गर्म साँस, ज़बान और फूँक चलाओ।

**137. `[SHE]`** · `wild-17` · `card-137`
EN: Take his head in your hands and guide him exactly where you want him.
HI: उसका सिर अपने हाथों में लो और ठीक वहाँ ले जाओ जहाँ तुम्हें चाहिए।

**138. `[HE]`** · `wild-18` · `card-138`
EN: Bring her to the edge with your hand and stop. Do it twice.
HI: हाथ से उसे चरम के बिल्कुल क़रीब लाओ और रुक जाओ। दो बार ऐसा करो।

**139. `[SHE]`** · `wild-19` · `card-139`
EN: Kiss him deeply while both of you use your hands on each other at once.
HI: उसे गहरा किस करो और साथ-साथ दोनों एक-दूसरे पर हाथ चलाओ।

**140. `[HE]`** · `wild-20` · `card-140`
EN: Pour something sweet on her chest and stomach and lick it clean.
HI: उसके सीने और पेट पर कुछ मीठा डालो और ज़बान से साफ़ करो।

## Base 3 — Naked Dominance (नंगी हुकूमत)

**141. `[SHE]`** · `wild-21` · `card-141`
EN: Get him on all fours, smack once, and kiss down his spine.
HI: उसे घुटनों और हाथों के बल करो, एक बार थपकी दो और रीढ़ पर नीचे तक किस करो।

**142. `[HE]`** · `wild-22` · `card-142`
EN: Have her straddle you bare and move slowly while you hold her eyes.
HI: उसे अपने ऊपर बिना कपड़ों के बैठाओ और आँखों में देखते हुए धीरे-धीरे हिलने दो।

**143. `[SHE]`** · `wild-23` · `card-143`
EN: Put pillows under his hips and kneel between his legs.
HI: उसके कूल्हों के नीचे तकिये लगाओ और उसकी टाँगों के बीच घुटनों पर बैठो।

**144. `[HE]`** · `wild-24` · `card-144`
EN: Tie her wrists to the headboard with something soft and blindfold her.
HI: किसी मुलायम चीज़ से उसकी कलाइयाँ पलंग से बाँधो और आँखों पर पट्टी लगाओ।

**145. `[SHE]`** · `wild-25` · `card-145`
EN: Get into sixty-nine and take the lead on the pace.
HI: सिक्सटी-नाइन में आओ और रफ़्तार तुम तय करो।

**146. `[HE]`** · `wild-26` · `card-146`
EN: Pin both her hands down and tell her how to breathe and when to move.
HI: उसके दोनों हाथ दबा दो और बोलो कि कैसे साँस ले और कब हिले।

**147. `[SHE]`** · `wild-27` · `card-147`
EN: Oil both your bodies and slide against him on the sheets.
HI: दोनों के शरीर पर तेल लगाओ और चादर पर उससे रगड़ खाते हुए फिसलो।

**148. `[HE]`** · `wild-28` · `card-148`
EN: Get her ready slowly with your fingers, keeping eye contact throughout.
HI: उँगलियों से उसे आराम से तैयार करो, और पूरे वक़्त आँखों में देखते रहो।

**149. `[SHE]`** · `wild-29` · `card-149`
EN: Look up at him and ask him out loud for what you want next.
HI: उसकी तरफ़ देखो और बोलकर माँगो कि अब आगे क्या चाहिए।

**150. `[HE]`** · `wild-30` · `card-150`
EN: Stand her in front of the mirror and touch her from behind while you both watch.
HI: उसे शीशे के सामने खड़ा करो और पीछे से छुओ, दोनों देखते रहो।

## Base 4 — Positions (पोज़ीशन्स)

**151. `[SHE]`** · `wild-31` · `card-151`
EN: Go slow and face to face, and do not break eye contact once.
HI: आमने-सामने धीरे-धीरे करो, और एक बार भी नज़र मत हटाओ।

**152. `[HE]`** · `wild-32` · `card-152`
EN: Take her from behind, gripping her hips, and set a faster pace.
HI: पीछे से करो, कूल्हे पकड़े रखो और रफ़्तार तेज़ रखो।

**153. `[SHE]`** · `wild-33` · `card-153`
EN: Get on top and control everything — speed, depth, how long.
HI: ऊपर आओ और सब कुछ तुम कंट्रोल करो — रफ़्तार, गहराई, कितनी देर।

**154. `[HE]`** · `wild-34` · `card-154`
EN: Lift her against the wall with her legs around you.
HI: उसे दीवार से लगाकर उठाओ, उसकी टाँगें तुम्हारे चारों तरफ़ रहें।

**155. `[SHE]`** · `wild-35` · `card-155`
EN: Change position three times without stopping in between.
HI: बिना रुके तीन बार पोज़ीशन बदलो।

**156. `[HE]`** · `wild-36` · `card-156`
EN: Stop completely right at the edge, stay still, then start again.
HI: ऐन चरम पर पूरी तरह रुक जाओ, बिल्कुल स्थिर रहो, फिर दोबारा शुरू करो।

**157. `[SHE]`** · `wild-37` · `card-157`
EN: Hold his wrists above his head and take him hard.
HI: उसकी कलाइयाँ सिर के ऊपर दबाकर रखो और ज़ोर से करो।

**158. `[HE]`** · `wild-38` · `card-158`
EN: Lie behind her, wrap her up, and go slow and deep.
HI: उसके पीछे लेटो, उसे बाँहों में भर लो और धीरे-धीरे गहरा करो।

**159. `[SHE]`** · `wild-39` · `card-159`
EN: Put your legs over his shoulders and let him go as deep as he can.
HI: अपनी टाँगें उसके कंधों पर रखो और उसे जितना गहरा हो सके जाने दो।

**160. `[HE]`** · `wild-40` · `card-160`
EN: Hold her tight against you and move in slow circles instead of thrusts.
HI: उसे कसकर पकड़ो और धक्कों की जगह धीमे गोल घुमाव में हिलो।

## Base 5 — Explosive Climax (चरम)

**161. `[SHE]`** · `wild-41` · `card-161`
EN: Try to finish together, holding each other as tight as you can.
HI: साथ में ख़त्म करने की कोशिश करो, एक-दूसरे को जितना कसकर पकड़ सको पकड़ो।

**162. `[HE]`** · `wild-42` · `card-162`
EN: Kiss her throat while she lets herself be as loud as she wants.
HI: उसकी गर्दन पर किस करो और उसे जितनी तेज़ आवाज़ निकालनी है निकालने दो।

**163. `[SHE]`** · `wild-43` · `card-163`
EN: Turn every light off and finish in complete darkness.
HI: सारी लाइटें बंद करो और पूरे अँधेरे में ख़त्म करो।

**164. `[HE]`** · `wild-44` · `card-164`
EN: Stay inside her afterward, forehead to forehead, until both of you settle.
HI: बाद में उसी हालत में रहो, माथे से माथा लगाकर, जब तक दोनों की साँस न ठहरे।

**165. `[SHE]`** · `wild-45` · `card-165`
EN: Kiss him at the exact moment you finish.
HI: जिस पल तुम ख़त्म करो, ठीक उसी पल उसे किस करो।

**166. `[HE]`** · `wild-46` · `card-166`
EN: Tell her when to let go, and hold her through it.
HI: उसे बोलो कि कब छोड़ना है, और पूरे वक़्त उसे थामे रखो।

**167. `[SHE]`** · `wild-47` · `card-167`
EN: Dig your nails into his back and do not hold back.
HI: उसकी पीठ में नाख़ून गड़ा दो और बिल्कुल मत रुको।

**168. `[HE]`** · `wild-48` · `card-168`
EN: Collapse on the sheets together and lie there without moving.
HI: दोनों चादर पर गिर पड़ो और बिना हिले वहीं पड़े रहो।

**169. `[SHE]`** · `wild-49` · `card-169`
EN: Whisper something in his ear the second it is over.
HI: जैसे ही सब ख़त्म हो, उसके कान में कुछ फुसफुसाओ।

**170. `[HE]`** · `wild-50` · `card-170`
EN: Hold her skin to skin for ten minutes with nothing on and no phones.
HI: दस मिनट उसे बिना कपड़ों के, स्किन से स्किन थामे रहो — कोई फ़ोन नहीं।

## Category 6 — Hardcore Conditions (कड़ी शर्तें) · `[BOTH]`

**171.** · `wild-51` · `card-171`
EN: For the next card, whoever is receiving must stay completely silent.
HI: अगले कार्ड में जो झेल रहा है, उसे बिल्कुल चुप रहना है।

**172.** · `wild-52` · `card-172`
EN: The next card is done with one of you blindfolded throughout.
HI: अगला कार्ड पूरा होने तक एक की आँखों पर पट्टी बँधी रहेगी।

**173.** · `wild-53` · `card-173`
EN: The one who flipped this card must finish last, no matter what.
HI: जिसने ये कार्ड पलटा है, वो चाहे कुछ हो जाए, बाद में ख़त्म करेगा।

**174.** · `wild-54` · `card-174`
EN: Set a sixty-second timer. Change position when it goes off.
HI: साठ सेकंड का टाइमर लगाओ। बजते ही पोज़ीशन बदलनी है।

**175.** · `wild-55` · `card-175`
EN: Hands stay tied or held down for the whole of the next card.
HI: अगले पूरे कार्ड में हाथ बँधे या दबे रहेंगे।

**176.** · `wild-56` · `card-176`
EN: Whoever is giving must keep talking through the entire next card.
HI: अगले पूरे कार्ड में जो कर रहा है, वो बोलता रहेगा।

**177.** · `wild-57` · `card-177`
EN: Either of you can freeze the other mid-action once. Hold for ten seconds.
HI: कोई भी एक बार दूसरे को बीच में रोक सकता है। दस सेकंड रुकना होगा।

**178.** · `wild-58` · `card-178`
EN: For the next card, only one of you decides the pace. The other follows.
HI: अगले कार्ड में रफ़्तार सिर्फ़ एक तय करेगा। दूसरा उसी के हिसाब से चलेगा।

**179.** · `wild-59` · `card-179`
EN: No going further until at least five minutes of oral have happened.
HI: जब तक कम से कम पाँच मिनट ओरल न हो जाए, आगे नहीं बढ़ना।

**180.** · `wild-60` · `card-180`
EN: End the night with fifteen minutes of skin to skin, no phones, no talking about anything else.
HI: रात का अंत पंद्रह मिनट स्किन-टू-स्किन के साथ करो — कोई फ़ोन नहीं, कोई और बात नहीं।

---

## Balance check

| Level | `[HE]` | `[SHE]` | `[BOTH]` | Total |
|---|---|---|---|---|
| 01 Soft Romance | 25 | 25 | 10 | 60 |
| 02 Sensual Passion | 25 | 25 | 10 | 60 |
| 03 Wild Intimacy | 25 | 25 | 10 | 60 |
| **Total** | **75** | **75** | **30** | **180** |

हर बेस में ठीक 5 `[HE]` और 5 `[SHE]` हैं। कोई भी पार्टनर सिर्फ़ देने वाला या
सिर्फ़ लेने वाला नहीं है।

---

## Implementation notes

- टास्क का `performer` फ़ील्ड JSON में `"he"` / `"she"` / `"both"` रहेगा।
- ऐप रनटाइम पर इसे Player A / Player B में बदल देगा, couple setup के हिसाब से।
- Condition कार्ड्स (`performer: "both"`) turn rotation को नहीं तोड़ेंगे — वो
  शर्तें हैं, राउंड नहीं।
- Turn order: flipper और performer हमेशा अलग होंगे। देखो
  [BETWEEN-US.md](./BETWEEN-US.md) और [GAME-ENGINE.md](./GAME-ENGINE.md)।

```ts
interface CardTask {
  id: string;              // "wild-14"
  cardNumber: number;      // 134
  asset: string;           // "card-134"
  performer: 'he' | 'she' | 'both';
  en: string;
  hi: string;
}
```

## Acceptance criteria

- [ ] हर लेवल में ठीक 25 `[HE]` + 25 `[SHE]` + 10 `[BOTH]`।
- [ ] हर बेस में 5-5 का बँटवारा।
- [ ] कोई भी टास्क एक ही पार्टनर को लगातार दो बार नहीं देता।
- [ ] दोनों भाषाओं में एक ही मतलब, कोई घुमा-फिराकर बात नहीं।
- [ ] हिंदी बोलचाल की है, किताबी नहीं।
- [ ] हर कार्ड `card-01`…`card-180` से सही मैप है।
