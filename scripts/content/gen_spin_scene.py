# -*- coding: utf-8 -*-
"""gen_spin_scene.py — expand Spin The Heart and Scene Setter.

SPIN builds:  "<who>: <action> <place> <duration>."
              "<who>: <place> <action> <duration>।"

So spin actions are verbs that take a body part, and places ARE body parts
with the Hindi postposition attached. Same joining discipline as the dice.

SCENE builds a roleplay card from a role pair, a place and an opening line.
Every role pair must survive every place, so the places stay generic enough
that no pairing becomes nonsense.
"""
import json

# ===========================================================================
# SPIN THE HEART
# ===========================================================================
SPIN = {
  'soft': {
    'actions': [
      ("Kiss softly", "हल्के से किस करो"),
      ("Hold your hand on", "अपना हाथ रखे रहो"),
      ("Draw a slow circle on", "धीरे से गोल घुमाओ"),
      ("Press your lips to", "अपने होंठ लगाओ"),
      ("Warm with both hands", "दोनों हाथों से गर्म करो"),
      ("Stroke with one finger", "एक उँगली से सहलाओ"),
      ("Rest your forehead against", "अपना माथा टिकाओ"),
      ("Kiss twice, slowly", "दो बार, धीरे-धीरे किस करो"),
      ("Squeeze gently", "हल्के से दबाओ"),
      ("Brush your lips over", "होंठ हल्के से फिराओ"),
    ],
    'places': [
      ("their forehead", "उनके माथे पर"),
      ("their palm", "उनकी हथेली पर"),
      ("their shoulder", "उनके कंधे पर"),
      ("their wrist", "उनकी कलाई पर"),
      ("their cheek", "उनके गाल पर"),
      ("the back of their hand", "उनके हाथ की पीठ पर"),
      ("their upper arm", "उनकी बाँह पर"),
      ("their hair", "उनके बालों पर"),
      ("their knuckles", "उनकी उँगलियों की गाँठों पर"),
      ("the side of their neck", "उनकी गर्दन के किनारे पर"),
    ],
  },
  'sensual': {
    'actions': [
      ("Lick slowly", "धीरे-धीरे चाटो"),
      ("Suck gently", "हल्के से चूसो"),
      ("Bite softly", "हल्के से काटो"),
      ("Blow warm air on", "गर्म फूँक मारो"),
      ("Scratch lightly", "हल्के से खरोंचो"),
      ("Kiss with an open mouth on", "खुले मुँह से किस करो"),
      ("Massage in slow circles", "धीरे-धीरे गोल-गोल मालिश करो"),
      ("Drag your tongue along", "जीभ फिराओ"),
      ("Grip and hold", "पकड़कर रोके रखो"),
      ("Tease with your fingertips", "उँगलियों के सिरों से छेड़ो"),
    ],
    'places': [
      ("their neck", "उनकी गर्दन पर"),
      ("their nipples", "उनके निपल पर"),
      ("their inner thigh", "उनकी जाँघ के अंदरूनी हिस्से पर"),
      ("their stomach", "उनके पेट पर"),
      ("their collarbone", "उनकी हँसली पर"),
      ("their lower back", "उनकी कमर के निचले हिस्से पर"),
      ("their earlobe", "उनके कान की लौ पर"),
      ("their hip", "उनके कूल्हे पर"),
      ("their ribs", "उनकी पसलियों पर"),
      ("the back of their knee", "उनके घुटने के पीछे"),
    ],
  },
  'wild': {
    'actions': [
      ("Suck hard", "ज़ोर से चूसो"),
      ("Lick in fast circles", "तेज़ी से गोल घुमाते हुए चाटो"),
      ("Push two fingers into", "दो उँगलियाँ अंदर डालो"),
      ("Bite hard enough to mark", "इतना ज़ोर से काटो कि निशान बने"),
      ("Rub fast with your palm", "हथेली से तेज़ी से रगड़ो"),
      ("Take fully into your mouth", "पूरा मुँह में लो"),
      ("Stroke until they beg", "तब तक सहलाओ जब तक वो मिन्नत न करें"),
      ("Suck and do not stop", "चूसो और मत रुको"),
      ("Slap lightly, then rub", "हल्के से थपथपाओ, फिर मलो"),
      ("Grind hard against", "ज़ोर से रगड़ो"),
    ],
    'places': [
      ("their clitoris", "उनके भगशेफ पर"),
      ("their penis", "उनके लिंग पर"),
      ("their vagina", "उनकी योनि पर"),
      ("their nipples", "उनके निपल पर"),
      ("their testicles", "उनके अंडकोष पर"),
      ("their anus", "उनकी गुदा पर"),
      ("their perineum", "उनके मूलाधार पर"),
      ("the head of their penis", "उनके लिंग के सिरे पर"),
      ("their entrance", "उनकी योनि के मुहाने पर"),
      ("their buttocks", "उनके नितंबों पर"),
    ],
  },
}

# Extra wedges for the two shared wheels.
WHO = [
  ("Both of you at the same time", "तुम दोनों एक ही समय पर"),
  ("They choose who does it", "वो तय करें कि कौन करेगा"),
]
DURATION = [
  ("until they cannot stay quiet", "जब तक वो चुप न रह सकें"),
  ("for one whole minute without pausing", "बिना रुके पूरे एक मिनट तक"),
]

# ===========================================================================
# SCENE SETTER
# ===========================================================================
SCENE = {
  'soft': {
    'rolePairs': [
      (("a traveller who missed the last train", "जिसकी आख़िरी ट्रेन छूट गई"),
       ("the stranger who offers a place to wait", "जो इंतज़ार करने की जगह देता है")),
      (("someone writing a letter they will never send", "जो ऐसी चिट्ठी लिख रहा है जो कभी भेजेगा नहीं"),
       ("the person the letter is about", "जिसके बारे में वो चिट्ठी है")),
      (("a shy customer ordering for the first time", "पहली बार ऑर्डर करता शर्मीला ग्राहक"),
       ("the one behind the counter who noticed them", "काउंटर के पीछे वाला, जिसने उन्हें देख लिया")),
      (("someone who forgot their umbrella", "जो अपना छाता भूल गया"),
       ("the one who offers to share theirs", "जो अपना छाता बाँटने की पेशकश करता है")),
      (("a person who fell asleep on a shoulder", "जो किसी के कंधे पर सो गया")
       , ("the shoulder that did not move", "वो कंधा जो हिला ही नहीं")),
      (("someone returning something borrowed years ago", "जो सालों पहले ली हुई चीज़ लौटा रहा है"),
       ("the one who had forgotten about it", "जो उसे भूल चुका था")),
      (("a nervous person about to confess", "जो कुछ कहने वाला है और घबराया हुआ है"),
       ("the one who already guessed", "जो पहले ही समझ चुका है")),
      (("someone who saved a seat all evening", "जिसने पूरी शाम एक सीट रोके रखी"),
       ("the person it was saved for", "जिसके लिए वो सीट रखी थी")),
    ],
    'places': [
      ("on a bench nobody else is using", "ऐसी बेंच पर जिस पर और कोई नहीं"),
      ("in a kitchen at two in the morning", "रात दो बजे रसोई में"),
      ("under a staircase during a party", "पार्टी के दौरान सीढ़ियों के नीचे"),
      ("on a terrace with the city below", "छत पर, नीचे पूरा शहर"),
      ("in a car that has not started yet", "उस गाड़ी में जो अभी चली नहीं"),
      ("beside a window while it rains", "बारिश के वक़्त खिड़की के पास"),
    ],
    'openers': [
      ("Start with: I was hoping you would be here.", "इससे शुरू करो: मुझे उम्मीद थी कि तुम यहीं मिलोगे।"),
      ("Start with: Can I sit, or is this taken?", "इससे शुरू करो: बैठ जाऊँ, या जगह ली हुई है?"),
      ("Start with: You are not going to believe this.", "इससे शुरू करो: तुम्हें यक़ीन नहीं होगा।"),
      ("Start with: I have wanted to say this for a while.", "इससे शुरू करो: काफ़ी समय से ये कहना चाह रहा था।"),
      ("Start with: Stay a little longer.", "इससे शुरू करो: थोड़ी देर और रुक जाओ।"),
    ],
  },
  'sensual': {
    'rolePairs': [
      (("someone who booked one room by mistake", "जिसने ग़लती से एक ही कमरा बुक किया"),
       ("the one who is not complaining", "जिसे कोई शिकायत नहीं")),
      (("a photographer running out of light", "जिस फ़ोटोग्राफ़र की रोशनी ख़त्म हो रही है"),
       ("the person who agreed to one more shot", "जो एक और तस्वीर के लिए मान गया")),
      (("someone giving a massage they were not asked for", "जो बिना कहे मालिश कर रहा है"),
       ("the one who does not stop them", "जो उन्हें रोक नहीं रहा")),
      (("a person zipping up a dress", "जो ड्रेस की ज़िप बंद कर रहा है"),
       ("the one who takes their time turning around", "जो मुड़ने में जान-बूझकर देर लगा रहा है")),
      (("someone caught staring", "जो घूरते हुए पकड़ा गया"),
       ("the one who lets them keep looking", "जो उन्हें देखते रहने देता है")),
      (("a dance partner who moved too close", "जो नाचते हुए बहुत पास आ गया"),
       ("the one who did not step back", "जो पीछे नहीं हटा")),
      (("someone drying the other's hair", "जो दूसरे के बाल सुखा रहा है"),
       ("the one sitting perfectly still", "जो बिलकुल स्थिर बैठा है")),
      (("a person counting down from ten", "जो दस से उलटी गिनती कर रहा है"),
       ("the one who must not move until zero", "जो शून्य तक हिल नहीं सकता")),
    ],
    'places': [
      ("in a hotel room with the curtains open", "होटल के कमरे में, पर्दे खुले हुए"),
      ("in a bathroom filled with steam", "भाप से भरे बाथरूम में"),
      ("on a sofa with the television still on", "सोफ़े पर, टीवी अभी चालू है"),
      ("in a stairwell where footsteps echo", "उस सीढ़ीघर में जहाँ क़दमों की आवाज़ गूँजती है"),
      ("on a bed with the sheets pulled off", "उस बिस्तर पर जिसकी चादर खींच ली गई है"),
      ("in a changing room with a thin curtain", "पतले पर्दे वाले चेंजिंग रूम में"),
    ],
    'openers': [
      ("Start with: Hold still. I am not finished.", "इससे शुरू करो: रुके रहो। मेरा अभी हुआ नहीं।"),
      ("Start with: Tell me when you want me to stop.", "इससे शुरू करो: बता देना कब रुकूँ।"),
      ("Start with: You have been looking at me all night.", "इससे शुरू करो: तुम पूरी रात मुझे ही देख रहे हो।"),
      ("Start with: Take that off, slowly.", "इससे शुरू करो: उसे उतारो, धीरे-धीरे।"),
      ("Start with: Come closer. Closer than that.", "इससे शुरू करो: पास आओ। उससे भी पास।"),
    ],
  },
  'wild': {
    'rolePairs': [
      (("someone who agreed to follow every instruction", "जो हर हुक्म मानने को राज़ी हुआ"),
       ("the one giving them", "जो हुक्म दे रहा है")),
      (("a person who is not allowed to orgasm yet", "जिसे अभी ऑर्गैज़्म की इजाज़त नहीं"),
       ("the one deciding when", "जो तय करेगा कि कब")),
      (("someone blindfolded and waiting", "जिसकी आँखें बँधी हैं और जो इंतज़ार में है"),
       ("the one who will not say what comes next", "जो नहीं बताएगा कि आगे क्या होगा")),
      (("a person whose hands are tied behind them", "जिसके हाथ पीछे बँधे हैं"),
       ("the one who tied them", "जिसने बाँधे हैं")),
      (("someone who has to stay silent", "जिसे चुप रहना है"),
       ("the one trying to make them fail", "जो उन्हें चुप न रहने देने की कोशिश कर रहा है")),
      (("a person paying off a lost bet with their mouth", "जो हारी हुई शर्त मुँह से चुका रहा है"),
       ("the one collecting", "जो वसूल रहा है")),
      (("someone kneeling because they were told to", "जो कहने पर घुटनों के बल बैठा है"),
       ("the one who told them", "जिसने कहा था")),
      (("a person being counted down to their orgasm", "जिसके ऑर्गैज़्म तक उलटी गिनती हो रही है"),
       ("the one doing the counting", "जो गिनती कर रहा है")),
    ],
    'places': [
      ("on a bed with the lights fully on", "बिस्तर पर, सारी बत्तियाँ जली हुई"),
      ("against a wall with nowhere to move", "दीवार से लगकर, हिलने की जगह नहीं"),
      ("on a chair placed in the middle of the room", "कमरे के बीच रखी कुर्सी पर"),
      ("on the floor with a mirror in front", "फ़र्श पर, सामने आईना"),
      ("in a shower with the water running", "चलते पानी वाले शावर में"),
      ("across a table cleared for exactly this", "उस मेज़ पर जो ख़ास इसी के लिए ख़ाली की गई"),
    ],
    'openers': [
      ("Start with: Take everything off and wait.", "इससे शुरू करो: सब उतारो और इंतज़ार करो।"),
      ("Start with: You do not get to touch yourself.", "इससे शुरू करो: तुम्हें खुद को छूने की इजाज़त नहीं।"),
      ("Start with: Open your mouth.", "इससे शुरू करो: मुँह खोलो।"),
      ("Start with: You can orgasm when I say, not before.", "इससे शुरू करो: जब मैं कहूँ तभी ऑर्गैज़्म, उससे पहले नहीं।"),
      ("Start with: Turn around and bend over.", "इससे शुरू करो: पलटो और झुक जाओ।"),
    ],
  },
}


def add(lst, prefix, band, kind, pairs):
    start = len(lst) + 1
    for i, (en, hi) in enumerate(pairs):
        lst.append({"id": f"{prefix}-{band}-{kind}{start + i:02d}", "en": en, "hi": hi})
    return start - 1, len(lst)


def main():
    # ---------------------------------------------------------------- SPIN
    p = 'content/spin.wedges.json'
    d = json.load(open(p, encoding='utf-8'))
    tot0 = tot1 = 0
    for band, lists in SPIN.items():
        b = d['bands'][band]
        a0, a1 = add(b['actions'], 'spin', band, 'a', lists['actions'])
        p0, p1 = add(b['places'], 'spin', band, 'p', lists['places'])
        print(f"  spin {band:8s} {a0}x{p0} -> {a1}x{p1}")
        tot0 += a0 * p0
        tot1 += a1 * p1

    w0, dur0 = len(d['wheels']['who']), len(d['wheels']['duration'])
    for i, (en, hi) in enumerate(WHO):
        d['wheels']['who'].append({"id": f"who-{w0 + i + 1:02d}", "en": en, "hi": hi})
    for i, (en, hi) in enumerate(DURATION):
        d['wheels']['duration'].append({"id": f"dur-{dur0 + i + 1:02d}", "en": en, "hi": hi})
    w1, dur1 = len(d['wheels']['who']), len(d['wheels']['duration'])
    print(f"  spin wheels who {w0}->{w1}  duration {dur0}->{dur1}")
    print(f"  SPIN COMBINATIONS {tot0 * w0 * dur0:,} -> {tot1 * w1 * dur1:,}")
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    # --------------------------------------------------------------- SCENE
    p = 'content/scene-setter.slots.json'
    d = json.load(open(p, encoding='utf-8'))
    tot0 = tot1 = 0
    for band, lists in SCENE.items():
        b = d['bands'][band]
        r0 = len(b['rolePairs'])
        for i, (a, bb) in enumerate(lists['rolePairs']):
            b['rolePairs'].append({
                "id": f"scene-{band}-r{r0 + i + 1:02d}",
                "a": {"en": a[0], "hi": a[1]},
                "b": {"en": bb[0], "hi": bb[1]},
            })
        r1 = len(b['rolePairs'])
        pl0, pl1 = add(b['places'], 'scene', band, 'pl', lists['places'])
        o0, o1 = add(b['openers'], 'scene', band, 'op', lists['openers'])
        print(f"  scene {band:8s} roles {r0}->{r1}  places {pl0}->{pl1}  openers {o0}->{o1}")
        tot0 += r0 * pl0 * o0
        tot1 += r1 * pl1 * o1
    print(f"  SCENE COMBINATIONS {tot0:,} -> {tot1:,}")
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)


if __name__ == '__main__':
    main()
