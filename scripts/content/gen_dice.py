# -*- coding: utf-8 -*-
"""gen_dice.py — expand the dice matrix for Love Dice and Passion Dice.

Every entry here MULTIPLIES. Ten new actions against ten new targets does not
add twenty lines, it adds hundreds of combinations. That is why the slot games
are done first.

THE JOINING RULE
----------------
The sentence is assembled as:

    EN:  "<action> <target> <modifier>."
    HI:  "<target> <action> <modifier>।"     (Hindi word order differs)

So every action must read correctly against EVERY target. Each list below was
written with that check applied: actions are verbs that take a body part,
targets are body parts with the right Hindi postposition already attached.

Hindi actions are bare verb forms because they land AFTER the target.
"""
import json

PATH = 'content/dice.matrix.json'

# ---------------------------------------------------------------------------
# LOVE DICE — the softer of the two. soft/sensual/wild all present.
# ---------------------------------------------------------------------------

LOVE = {
  'soft': {
    'actions': [
      ("Kiss slowly", "धीरे-धीरे किस करो"),
      ("Rest your hand on", "अपना हाथ रखो"),
      ("Trace a circle with one finger on", "एक उँगली से गोल घुमाओ"),
      ("Breathe warm air onto", "गर्म साँस छोड़ो"),
      ("Press your cheek against", "अपना गाल टिकाओ"),
      ("Kiss three times in a row on", "लगातार तीन बार किस करो"),
      ("Stroke gently with the back of your hand", "हाथ की पीठ से हल्के से सहलाओ"),
      ("Hold and squeeze softly", "पकड़कर हल्के से दबाओ"),
      ("Rub in slow circles", "धीरे-धीरे गोल-गोल मलो"),
      ("Whisper a compliment against", "पास जाकर तारीफ़ फुसफुसाओ"),
    ],
    'targets': [
      ("their forehead", "उनके माथे पर"),
      ("the back of their hand", "उनके हाथ की पीठ पर"),
      ("their shoulder", "उनके कंधे पर"),
      ("the top of their head", "उनके सिर के ऊपर"),
      ("their palm", "उनकी हथेली पर"),
      ("their wrist", "उनकी कलाई पर"),
      ("their cheek", "उनके गाल पर"),
      ("the back of their neck", "उनकी गर्दन के पीछे"),
      ("their fingertips", "उनकी उँगलियों के सिरों पर"),
      ("their upper arm", "उनकी बाँह पर"),
    ],
  },
  'sensual': {
    'actions': [
      ("Lick slowly", "धीरे-धीरे चाटो"),
      ("Suck gently", "हल्के से चूसो"),
      ("Bite softly", "हल्के से काटो"),
      ("Drag your tongue across", "जीभ फिराओ"),
      ("Kiss with an open mouth on", "खुले मुँह से किस करो"),
      ("Stroke with two fingers", "दो उँगलियों से सहलाओ"),
      ("Blow cool air across", "ठंडी फूँक मारो"),
      ("Grip firmly", "मजबूती से पकड़ो"),
      ("Scratch lightly with your nails", "नाखूनों से हल्के से खरोंचो"),
      ("Press your lips hard against", "होंठ ज़ोर से दबाओ"),
    ],
    'targets': [
      ("their neck", "उनकी गर्दन पर"),
      ("their collarbone", "उनकी हँसली पर"),
      ("their nipples", "उनके निपल पर"),
      ("the inside of their thigh", "उनकी जाँघ के अंदरूनी हिस्से पर"),
      ("their earlobe", "उनके कान की लौ पर"),
      ("their lower back", "उनकी कमर के निचले हिस्से पर"),
      ("their stomach", "उनके पेट पर"),
      ("their hip bone", "उनके कूल्हे की हड्डी पर"),
      ("the back of their knee", "उनके घुटने के पीछे"),
      ("their chest", "उनके सीने पर"),
    ],
  },
  'wild': {
    'actions': [
      ("Suck hard", "ज़ोर से चूसो"),
      ("Lick in slow circles", "धीरे-धीरे गोल घुमाते हुए चाटो"),
      ("Bite hard enough to leave a mark", "इतना ज़ोर से काटो कि निशान रह जाए"),
      ("Push two fingers into", "दो उँगलियाँ अंदर डालो"),
      ("Rub fast with your palm", "हथेली से तेज़ी से रगड़ो"),
      ("Take fully into your mouth", "पूरा मुँह में लो"),
      ("Hold down and kiss roughly", "दबाकर पकड़ो और ज़ोर से किस करो"),
      ("Stroke until they beg you to stop", "तब तक सहलाओ जब तक वो रोकने की मिन्नत न करें"),
      ("Suck without stopping, even if they squirm", "बिना रुके चूसो, चाहे वो तड़पें"),
      ("Grind against", "रगड़ते हुए दबाव डालो"),
    ],
    'targets': [
      ("their clitoris", "उनके भगशेफ पर"),
      ("their penis", "उनके लिंग पर"),
      ("their vagina", "उनकी योनि पर"),
      ("their nipples", "उनके निपल पर"),
      ("their inner thigh", "उनकी जाँघ के अंदरूनी हिस्से पर"),
      ("the base of their penis", "उनके लिंग की जड़ पर"),
      ("their perineum", "उनके मूलाधार पर"),
      ("their entrance", "उनकी योनि के मुहाने पर"),
      ("their testicles", "उनके अंडकोष पर"),
      ("their buttocks", "उनके नितंबों पर"),
    ],
  },
}

# ---------------------------------------------------------------------------
# PASSION DICE — starts hotter. Its soft band is Love Dice's sensual.
# ---------------------------------------------------------------------------

PASSION = {
  'soft': {
    'actions': [
      ("Kiss with your tongue on", "जीभ से किस करो"),
      ("Suck slowly", "धीरे-धीरे चूसो"),
      ("Nibble along", "हल्के-हल्के काटो"),
      ("Trail wet kisses down", "गीले चुंबन की लकीर बनाओ"),
      ("Massage with both hands", "दोनों हाथों से मालिश करो"),
      ("Press your teeth gently into", "दाँत हल्के से गड़ाओ"),
      ("Run your tongue along", "जीभ फिराओ"),
      ("Squeeze and release, three times", "तीन बार दबाओ और छोड़ो"),
      ("Kiss until they make a sound", "तब तक किस करो जब तक वो आवाज़ न निकालें"),
      ("Warm with your breath, then kiss", "साँस से गर्म करो, फिर किस करो"),
    ],
    'targets': [
      ("their neck", "उनकी गर्दन पर"),
      ("their nipples", "उनके निपल पर"),
      ("their stomach", "उनके पेट पर"),
      ("their inner thigh", "उनकी जाँघ के अंदरूनी हिस्से पर"),
      ("their shoulder blade", "उनके कंधे की हड्डी पर"),
      ("their waist", "उनकी कमर पर"),
      ("their earlobe", "उनके कान की लौ पर"),
      ("their wrist", "उनकी कलाई पर"),
      ("their lower belly", "उनके पेट के निचले हिस्से पर"),
      ("their throat", "उनके गले पर"),
    ],
  },
  'sensual': {
    'actions': [
      ("Lick until it is wet", "तब तक चाटो जब तक गीला न हो जाए"),
      ("Suck and hold", "चूसो और मुँह में रोके रखो"),
      ("Stroke with your fingertips", "उँगलियों के सिरों से सहलाओ"),
      ("Press your palm flat against", "हथेली सपाट दबाओ"),
      ("Bite and then kiss the same spot", "काटो, फिर उसी जगह किस करो"),
      ("Circle with your thumb", "अँगूठे से गोल घुमाओ"),
      ("Tease with your tongue, then pull away", "जीभ से छेड़ो, फिर हट जाओ"),
      ("Rub through their clothes", "कपड़ों के ऊपर से रगड़ो"),
      ("Kiss hard, then blow on it", "ज़ोर से किस करो, फिर फूँक मारो"),
      ("Grip and pull towards you", "पकड़कर अपनी तरफ़ खींचो"),
    ],
    'targets': [
      ("their nipples", "उनके निपल पर"),
      ("their inner thigh", "उनकी जाँघ के अंदरूनी हिस्से पर"),
      ("their hip", "उनके कूल्हे पर"),
      ("their lower back", "उनकी कमर के निचले हिस्से पर"),
      ("the back of their neck", "उनकी गर्दन के पीछे"),
      ("their chest", "उनके सीने पर"),
      ("their buttocks", "उनके नितंबों पर"),
      ("their navel", "उनकी नाभि पर"),
      ("the crease of their thigh", "उनकी जाँघ की सिकुड़न पर"),
      ("their ribs", "उनकी पसलियों पर"),
    ],
  },
  'wild': {
    'actions': [
      ("Suck until they orgasm", "तब तक चूसो जब तक वो ऑर्गैज़्म तक न पहुँच जाएँ"),
      ("Push three fingers into", "तीन उँगलियाँ अंदर डालो"),
      ("Lick fast and do not stop", "तेज़ी से चाटो और मत रुको"),
      ("Take deep into your throat", "गले तक अंदर लो"),
      ("Slap lightly, then rub", "हल्के से थपथपाओ, फिर मलो"),
      ("Hold their hips and thrust against", "उनके कूल्हे पकड़ो और धक्का दो"),
      ("Pinch and hold", "चिकोटी काटो और पकड़े रखो"),
      ("Rub until they are soaking wet", "तब तक रगड़ो जब तक वो पूरी तरह गीले न हो जाएँ"),
      ("Stop just before they orgasm, then start again", "ऑर्गैज़्म से ठीक पहले रुको, फिर शुरू करो"),
      ("Suck and use your hand at the same time", "एक साथ चूसो और हाथ भी चलाओ"),
    ],
    'targets': [
      ("their clitoris", "उनके भगशेफ पर"),
      ("their penis", "उनके लिंग पर"),
      ("their vagina", "उनकी योनि पर"),
      ("the head of their penis", "उनके लिंग के सिरे पर"),
      ("their testicles", "उनके अंडकोष पर"),
      ("their anus", "उनकी गुदा पर"),
      ("their nipples", "उनके निपल पर"),
      ("their perineum", "उनके मूलाधार पर"),
      ("their entrance", "उनकी योनि के मुहाने पर"),
      ("their inner thigh", "उनकी जाँघ के अंदरूनी हिस्से पर"),
    ],
  },
}

# ---------------------------------------------------------------------------
# MODIFIERS — shared by both games and all bands, so they must stay generic.
# ---------------------------------------------------------------------------
MODS = [
  ("for two full minutes", "पूरे दो मिनट तक"),
  ("until they ask you to stop", "जब तक वो रोकने को न कहें"),
  ("with your eyes locked on theirs", "उनकी आँखों में देखते हुए"),
  ("as slowly as you can bear", "जितना धीरे सह सको उतना धीरे"),
  ("three times, then stop", "तीन बार, फिर रुक जाओ"),
  ("while they stay completely still", "जब वो बिलकुल स्थिर रहें"),
  ("without using your hands", "बिना हाथ लगाए"),
  ("and do not let them make a sound", "और उन्हें आवाज़ मत निकालने दो"),
]


def build(prefix, band, kind, pairs, start):
    """kind is 'a' for actions or 't' for targets."""
    return [
        {"id": f"{prefix}-{band}-{kind}{start + i:02d}", "en": en, "hi": hi}
        for i, (en, hi) in enumerate(pairs)
    ]


def main():
    d = json.load(open(PATH, encoding='utf-8'))
    before = {}
    after = {}

    for game_id, spec in (('love-dice', LOVE), ('passion-dice', PASSION)):
        prefix = 'love' if game_id == 'love-dice' else 'passion'
        for band, lists in spec.items():
            slot = d['games'][game_id][band]
            before[(game_id, band)] = (len(slot['actions']), len(slot['targets']))

            slot['actions'] += build(prefix, band, 'a', lists['actions'],
                                     len(slot['actions']) + 1)
            slot['targets'] += build(prefix, band, 't', lists['targets'],
                                     len(slot['targets']) + 1)
            after[(game_id, band)] = (len(slot['actions']), len(slot['targets']))

    m_start = len(d['modifiers']) + 1
    d['modifiers'] += [
        {"id": f"mod-{m_start + i:02d}", "en": en, "hi": hi}
        for i, (en, hi) in enumerate(MODS)
    ]

    json.dump(d, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    total_before = total_after = 0
    for key in before:
        a0, t0 = before[key]
        a1, t1 = after[key]
        total_before += a0 * t0 * (m_start - 1)
        total_after += a1 * t1 * len(d['modifiers'])
        print(f"  {key[0]:14s} {key[1]:8s} {a0}x{t0} -> {a1}x{t1}")
    print(f"  modifiers {m_start - 1} -> {len(d['modifiers'])}")
    print(f"  COMBINATIONS {total_before:,} -> {total_after:,}")


if __name__ == '__main__':
    main()
