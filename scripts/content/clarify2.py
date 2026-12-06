# -*- coding: utf-8 -*-
"""
clarify2.py — name the act and name the body part. No more "करो" with no object.

The complaint, verbatim:
    "like sex mean write sex not woh karo yeh karo"
    "jaise uske tip se khelo konsa tip se khelega sidha liko na
     penis ke tip se khelo ya breast ke tip se khelo"
    "तीस सेकंड जाओ, भूखे लौटो ... in sab ka kya arth hai"

Round 1 (clarify.py) removed English euphemisms. It did not go far enough:
the sentences were still built on verbs with no object.

    "Take them from behind"        -> take WHAT? "पीछे से करो" -> करो KYA?
    "Use only the tip"             -> tip of WHAT?
    "Hold them on the edge"        -> which edge? A table edge?
    "Come back hungry"             -> hungry for FOOD?
    "Do it in the shower"          -> do WHAT?

A player reading "पीछे से करो" has to already know what "it" is. If they
already knew, the card would be pointless. So the card is either redundant or
incomprehensible — never useful.

Rules applied:
  1. "Take them / do it" (meaning sex) -> "have sex" / "सेक्स करो".
  2. "the tip" -> name the organ: penis / nipples.
  3. "on the edge" -> "just before they orgasm".
  4. "finish / come" -> "orgasm" / "ऑर्गैज़्म".
  5. "somewhere soft" -> name the place.
  6. Every Hindi line must be a complete sentence with its object, not a
     telegraphic fragment.

This is a wild-band adult game with an age gate. Clinical words are correct
here; coyness was actively making it unusable.

Idempotent. Run: python3 scripts/content/clarify2.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, 'content')

R = {

# ============================ BETWEEN US CARDS ============================
"Take her earlobe gently between your teeth and hold for a few seconds.": (
  "Hold her earlobe gently between your teeth for a few seconds.",
  "उसके कान की लौ को कुछ सेकंड हल्के से दाँतों के बीच पकड़े रखो।"),
"Take her top off using one hand only.": (
  "Take off her top using one hand only.",
  "सिर्फ़ एक हाथ से उसकी ऊपर वाली शर्ट उतारो।"),
"Take her hand and press it flat where you want it most.": (
  "Take her hand and place it flat on the part of your body you most want touched.",
  "उसका हाथ पकड़ो और अपने शरीर के उस हिस्से पर रखो जहाँ तुम सबसे ज़्यादा छुआ जाना चाहते हो।"),
"Take her from behind, gripping her hips, and set a faster pace.": (
  "Have sex with her from behind, holding her hips, and go faster.",
  "उसके साथ पीछे से सेक्स करो, उसके कूल्हे पकड़े रखो और रफ़्तार तेज़ करो।"),
"Get on top and control everything — speed, depth, how long.": (
  "Sit on top of him during sex and control the speed, the depth and how long it lasts.",
  "सेक्स के दौरान उसके ऊपर बैठो और रफ़्तार, गहराई और कितनी देर चलेगा — सब तुम तय करो।"),
"Hold his wrists above his head and take him hard.": (
  "Hold his wrists above his head and have sex with him hard.",
  "उसकी कलाइयाँ सिर के ऊपर पकड़कर रखो और उसके साथ ज़ोर से सेक्स करो।"),

# ================================ BLUSH QUIZ ==============================
"They do it themselves": ("They undress themselves", "वो ख़ुद अपने कपड़े उतारें"),
"Where would they most want to do it outside the bed?": (
  "Where outside the bedroom would they most want to have sex?",
  "बेडरूम के बाहर वो सबसे ज़्यादा कहाँ सेक्स करना चाहेंगे?"),
"Take them from behind": ("Have sex from behind", "पीछे से सेक्स करना"),
"Should they keep your name in their mouth while you take them?": (
  "Should they say your name out loud while you are having sex?",
  "सेक्स के दौरान क्या वो तुम्हारा नाम ज़ोर से लेते रहें?"),
"Would they want you to keep them on the edge with your hand?": (
  "Would they want you to use your hand to bring them close to orgasm, then stop, again and again?",
  "क्या वो चाहेंगे कि तुम हाथ से उन्हें ऑर्गैज़्म के करीब लाओ, फिर रोको, और बार-बार यही करो?"),
"Hands in hair or on thighs while they go down?": (
  "While they use their mouth on you, should your hands be in their hair or on their thighs?",
  "जब वो तुम पर मुँह इस्तेमाल कर रहे हों, तुम्हारे हाथ उनके बालों में हों या जाँघों पर?"),
"Use only the tip until they ask for more?": (
  "Should he put in only the tip of his penis until she asks for more?",
  "क्या वो सिर्फ़ अपने लिंग का सिरा अंदर रखे, जब तक वो और न माँगे?"),
"Go down in a locked bathroom if you are alone there?": (
  "Would they use their mouth on you in a locked bathroom if you were alone there?",
  "अगर तुम अकेले हो तो क्या वो बंद बाथरूम में तुम पर मुँह इस्तेमाल करेंगे?"),
"Finish them with your mouth after your hands start it?": (
  "Should you start with your hands and then make them orgasm with your mouth?",
  "क्या तुम हाथों से शुरू करके फिर मुँह से उन्हें ऑर्गैज़्म तक पहुँचाओ?"),
"Would they do it with the lights fully on?": (
  "Would they have sex with all the lights on?",
  "क्या वो पूरी रोशनी जलाकर सेक्स करेंगे?"),
"Would they go again immediately?": (
  "Would they want to have sex again straight after finishing?",
  "क्या वो ऑर्गैज़्म के तुरंत बाद दोबारा सेक्स करना चाहेंगे?"),

# ============================ CONFESSION CHERRY ===========================
"I have never wanted to do it again immediately after finishing.": (
  "I have never wanted to have sex again straight after an orgasm.",
  "मुझे कभी ऑर्गैज़्म के तुरंत बाद दोबारा सेक्स करने की चाहत नहीं हुई।"),
"I have never asked them to use me the way they had been thinking all day.": (
  "I have never told them to have sex with me exactly the way they had imagined all day.",
  "मैंने कभी नहीं कहा कि दिन भर जैसा सोचा है, ठीक वैसे ही मेरे साथ सेक्स करो।"),
"I have never asked them to take me apart slowly then all at once.": (
  "I have never asked them to touch me slowly for a long time and then go fast without warning.",
  "मैंने कभी नहीं कहा कि पहले देर तक धीरे-धीरे छुओ, फिर अचानक तेज़ हो जाओ।"),
"I have never asked them to keep my name in their mouth while they take me.": (
  "I have never asked them to keep saying my name while we have sex.",
  "मैंने कभी नहीं कहा कि सेक्स के दौरान मेरा नाम लेते रहो।"),
"I have never asked them to take me from behind against the wall.": (
  "I have never asked them to have sex with me from behind while I lean on a wall.",
  "मैंने कभी नहीं कहा कि दीवार के सहारे झुककर मेरे साथ पीछे से सेक्स करो।"),
"I have never done it on the edge of the bed so they could stand.": (
  "We have never had sex with me at the edge of the bed and them standing on the floor.",
  "हमने कभी ऐसे सेक्स नहीं किया कि मैं बिस्तर के किनारे पर रहूँ और वो फ़र्श पर खड़े हों।"),
"I have never asked to go again in the shower after the bed.": (
  "I have never asked to have sex again in the shower after we had already finished in bed.",
  "बिस्तर पर हो जाने के बाद मैंने कभी नहीं कहा कि चलो शॉवर में दोबारा करते हैं।"),
"I want it slower than we usually do it.": (
  "I want us to have sex more slowly than we usually do.",
  "मैं चाहता/चाहती हूँ कि हम आमतौर से ज़्यादा धीरे सेक्स करें।"),

# ================================= DARE ME ================================
"Whisper what you want to do to them. Do not do it yet.": (
  "Whisper exactly what you want to do to their body. Do not touch them yet.",
  "फुसफुसाकर ठीक-ठीक बताओ कि उनके शरीर के साथ क्या करना चाहते हो। अभी छुओ मत।"),
"Tell them one thing to do and they must do it.": (
  "Name one thing you want them to do to you, and they must do it.",
  "एक चीज़ बताओ जो तुम चाहते हो वो तुम्हारे साथ करें, और उन्हें वो करनी होगी।"),
"Describe out loud what you are doing as you do it.": (
  "Say out loud which part of their body you are touching, while you touch it.",
  "जब उनके शरीर का जो हिस्सा छू रहे हो, बोलकर उसका नाम लेते जाओ।"),
"Take them from behind, in front of a mirror.": (
  "Have sex from behind, standing in front of a mirror so both of you can watch.",
  "आईने के सामने खड़े होकर पीछे से सेक्स करो, ताकि दोनों देख सकें।"),
"Take them against the wall.": (
  "Have sex standing up, with them leaning against the wall.",
  "खड़े होकर सेक्स करो, वो दीवार के सहारे टिके रहें।"),
"Let them use you however they want.": (
  "Let them decide everything about the sex for the next ten minutes.",
  "अगले दस मिनट सेक्स के बारे में सब कुछ उन्हें तय करने दो।"),
"Finish them with your mouth, no hands.": (
  "Make them orgasm using only your mouth. Keep your hands off them.",
  "सिर्फ़ अपने मुँह से उन्हें ऑर्गैज़्म तक पहुँचाओ। हाथ बिल्कुल मत लगाओ।"),
"Do it fully clothed, nothing comes off.": (
  "Have sex with all your clothes still on. Nothing comes off.",
  "पूरे कपड़े पहने हुए सेक्स करो। कुछ नहीं उतरेगा।"),
"Make them come twice before you do anything for yourself.": (
  "Give them two orgasms before you take anything for yourself.",
  "अपने लिए कुछ भी लेने से पहले उन्हें दो बार ऑर्गैज़्म दो।"),
"Take them slowly for ten minutes, no rushing allowed.": (
  "Have sex slowly for ten minutes. No speeding up, even if asked.",
  "दस मिनट तक धीरे-धीरे सेक्स करो। माँगने पर भी तेज़ नहीं करना।"),
"Do it somewhere in the house that is not the bed.": (
  "Have sex somewhere in the house other than the bed.",
  "घर में बिस्तर के अलावा कहीं और सेक्स करो।"),
"Take them from behind with a hand in their hair.": (
  "Have sex from behind while holding a fistful of their hair.",
  "उनके बाल मुट्ठी में पकड़कर पीछे से सेक्स करो।"),
"Kiss every part of them before touching anything else.": (
  "Kiss their face, neck, chest and stomach before you touch anything between their legs.",
  "उनकी टाँगों के बीच कुछ भी छूने से पहले उनका चेहरा, गर्दन, सीना और पेट चूमो।"),
"Take them in the shower.": (
  "Have sex in the shower with the water running.",
  "शॉवर चालू रखकर उसके नीचे सेक्स करो।"),
"Take them slowly until they ask you to go faster, then do not.": (
  "Have sex slowly. When they ask you to go faster, keep the same slow speed.",
  "धीरे-धीरे सेक्स करो। जब वो तेज़ करने को कहें, उसी धीमी रफ़्तार पर बने रहो।"),
"Use your teeth somewhere soft.": (
  "Bite them gently on the inner thigh or the neck.",
  "उनकी जाँघ के अंदरूनी हिस्से या गर्दन पर हल्के से काटो।"),
"Do it with the lights fully on and watch each other.": (
  "Have sex with every light on, looking at each other the whole time.",
  "सारी लाइटें जलाकर सेक्स करो, और पूरे वक्त एक-दूसरे को देखते रहो।"),
"Do it on the floor.": (
  "Have sex on the floor instead of the bed.",
  "बिस्तर के बजाय फ़र्श पर सेक्स करो।"),
"Take them so slowly it is almost cruel.": (
  "Have sex so slowly that they start begging you to speed up.",
  "इतना धीरे सेक्स करो कि वो तेज़ करने के लिए गिड़गिड़ाने लगें।"),
"Take them from every angle you can manage in ten minutes.": (
  "Change sex position as many times as you can in ten minutes.",
  "दस मिनट में जितनी बार हो सके, सेक्स की पोज़ीशन बदलो।"),
"Keep them on the edge with your hand until they ask.": (
  "Use your hand to bring them close to orgasm, then stop. Repeat until they ask you to let them finish.",
  "हाथ से उन्हें ऑर्गैज़्म के करीब लाओ, फिर रुक जाओ। तब तक दोहराओ जब तक वो पूरा करने देने को न कहें।"),
"Use only the tip until they ask for more.": (
  "Put in only the tip of his penis, and no more, until she asks for the rest.",
  "सिर्फ़ लिंग का सिरा अंदर रखो, उससे ज़्यादा नहीं, जब तक वो पूरा न माँगे।"),
"Go down in a locked bathroom if you are alone there.": (
  "Lock the bathroom door and use your mouth on them in there.",
  "बाथरूम का दरवाज़ा बंद करो और वहीं उन पर मुँह इस्तेमाल करो।"),
"Finish them with your mouth after your hands start it.": (
  "Start with your hands, then make them orgasm with your mouth.",
  "हाथों से शुरू करो, फिर मुँह से उन्हें ऑर्गैज़्म तक पहुँचाओ।"),
"Take them from behind against the wall.": (
  "Have sex from behind while they lean against the wall.",
  "वो दीवार के सहारे झुकें और तुम पीछे से सेक्स करो।"),
"Do it standing because the bed is too far.": (
  "Have sex standing up, without moving to the bed.",
  "बिस्तर तक गए बिना, खड़े होकर सेक्स करो।"),
"Leave the room for thirty seconds and come back hungry.": (
  "Leave the room for thirty seconds, then come back and kiss them without stopping.",
  "तीस सेकंड के लिए कमरे से बाहर जाओ, फिर लौटकर बिना रुके उन्हें किस करो।"),
"Hold them on the edge with your voice only.": (
  "Bring them close to orgasm using only your voice. No touching at all.",
  "सिर्फ़ अपनी आवाज़ से उन्हें ऑर्गैज़्म के करीब लाओ। बिल्कुल मत छुओ।"),
"Do it on the floor because the bed is unmade.": (
  "Have sex on the floor next to the bed.",
  "बिस्तर के बगल में, फ़र्श पर सेक्स करो।"),
"Do it in the hallway light only.": (
  "Have sex with the bedroom light off and only the hallway light on.",
  "कमरे की लाइट बंद करके, सिर्फ़ गलियारे की रोशनी में सेक्स करो।"),
"Take them on the couch with the show still paused.": (
  "Have sex on the couch without turning the paused show off.",
  "रुका हुआ शो बंद किए बिना, सोफ़े पर सेक्स करो।"),

# ============================== TRUTH OR TEASE ============================
"How many times could you go in one night?": (
  "How many times could you orgasm in one night?",
  "एक रात में तुम कितनी बार ऑर्गैज़्म तक पहुँच सकते हो?"),
"Would you rather I ask first or just do it?": (
  "Would you rather I ask before starting sex, or just start?",
  "तुम चाहते हो कि मैं सेक्स शुरू करने से पहले पूछूँ, या बस शुरू कर दूँ?"),
"Finish me with only your hands.": (
  "Make me orgasm using only your hands.",
  "सिर्फ़ अपने हाथों से मुझे ऑर्गैज़्म तक पहुँचाओ।"),
"Get on top and do not let me move.": (
  "Sit on top of me during sex and hold me down so I cannot move.",
  "सेक्स के दौरान मेरे ऊपर बैठो और मुझे दबाकर रखो ताकि मैं हिल न सकूँ।"),
"Take me from behind, right now.": (
  "Have sex with me from behind, right now.",
  "अभी, मेरे साथ पीछे से सेक्स करो।"),
"Take me against the wall, no talking.": (
  "Have sex with me standing against the wall, without saying a word.",
  "मुझे दीवार से लगाकर खड़े-खड़े सेक्स करो, एक शब्द बोले बिना।"),
"Do it in front of the mirror so I can watch.": (
  "Have sex in front of the mirror so I can watch us.",
  "आईने के सामने सेक्स करो ताकि मैं हमें देख सकूँ।"),
"Take me slowly for ten minutes. No rushing.": (
  "Have sex with me slowly for ten minutes. Do not speed up.",
  "दस मिनट तक मेरे साथ धीरे-धीरे सेक्स करो। तेज़ मत करो।"),
"Bite me somewhere soft.": (
  "Bite me gently on my inner thigh or my neck.",
  "मेरी जाँघ के अंदरूनी हिस्से या गर्दन पर हल्के से काटो।"),
"Keep me on the edge with your hand until I ask.": (
  "Use your hand to bring me close to orgasm and then stop, again and again, until I ask you to let me finish.",
  "हाथ से मुझे ऑर्गैज़्म के करीब लाकर रोको, बार-बार, जब तक मैं पूरा करने देने को न कहूँ।"),
"Take me from behind against the wall.": (
  "Have sex with me from behind while I lean against the wall.",
  "मैं दीवार के सहारे झुकूँ और तुम पीछे से सेक्स करो।"),
"Hands in hair, or on thighs, while you go down?": (
  "While you use your mouth on me, should my hands be in your hair or on your thighs?",
  "जब तुम मुझ पर मुँह इस्तेमाल करो, मेरे हाथ तुम्हारे बालों में हों या जाँघों पर?"),
"Leave for thirty seconds and come back hungry.": (
  "Leave the room for thirty seconds, then come back and kiss me without stopping.",
  "तीस सेकंड के लिए बाहर जाओ, फिर लौटकर बिना रुके मुझे किस करो।"),
"Faster or slower than we do it?": (
  "Do you want sex faster or slower than we usually have it?",
  "जितना हम आमतौर पर करते हैं, उससे तेज़ सेक्स चाहिए या धीमा?"),
"Where is the riskiest place you would do it?": (
  "What is the riskiest place you would agree to have sex?",
  "सबसे जोखिम भरी कौन सी जगह है जहाँ तुम सेक्स करने को तैयार हो?"),
"Pick something we have never done. Do it now.": (
  "Name one sex position we have never tried, then try it now.",
  "सेक्स की एक ऐसी पोज़ीशन बताओ जो हमने कभी नहीं आज़माई, फिर अभी आज़माओ।"),
"Would you do it again right now?": (
  "Would you want to have sex again right now?",
  "क्या तुम अभी दोबारा सेक्स करना चाहोगे?"),
"Describe where you would take me if we left right now.": (
  "If we walked out right now, describe where you would take me.",
  "अगर हम अभी निकल पड़ें, तो बताओ मुझे कहाँ ले जाओगे।"),

# ============================ WOULD YOU RATHER ============================
"They just do it": ("They start without asking", "वो बिना पूछे शुरू कर दें"),
"Do it in daylight": ("Have sex in daylight", "दिन के उजाले में सेक्स करना"),
"Do it at four in the morning": ("Have sex at four in the morning", "सुबह चार बजे सेक्स करना"),
"Finish and go again immediately": (
  "Orgasm, then start again immediately", "ऑर्गैज़्म के तुरंत बाद दोबारा शुरू करना"),
"Do it with a rule you cannot break": (
  "Have sex with one rule neither of you may break", "एक ऐसे नियम के साथ सेक्स करना जिसे कोई तोड़ न सके"),
"Do it with no rules at all": ("Have sex with no rules at all", "बिल्कुल बिना किसी नियम के सेक्स करना"),
"Do it where you might get caught": (
  "Have sex somewhere you might be caught", "ऐसी जगह सेक्स करना जहाँ पकड़े जा सकते हो"),
"Do it and film nothing but remember everything": (
  "Have sex and record nothing, but remember all of it",
  "सेक्स करो, रिकॉर्ड कुछ मत करो, पर सब याद रखो"),
"Do it after a fight": ("Have sex after a fight", "लड़ाई के बाद सेक्स करना"),
"Do it after laughing until you cry": (
  "Have sex after laughing until you both cry", "हँसते-हँसते रो पड़ने के बाद सेक्स करना"),
"You go down first": ("You use your mouth on them first", "पहले तुम उन पर मुँह इस्तेमाल करो"),
"They go down first": ("They use their mouth on you first", "पहले वो तुम पर मुँह इस्तेमाल करें"),
"Use only the tip": ("Only the tip of his penis goes in", "सिर्फ़ लिंग का सिरा अंदर जाए"),
"Do it after coffee": ("Have sex after morning coffee", "सुबह की कॉफ़ी के बाद सेक्स करना"),
"Do it with no warning": ("Have sex with no warning at all", "बिना किसी चेतावनी के सेक्स करना"),
"Hold them on the edge": (
  "Bring them close to orgasm and stop, again and again",
  "उन्हें ऑर्गैज़्म के करीब लाकर बार-बार रोकना"),

# ============================ DICE / SPIN SLOTS ===========================
"Choose anything you like and do it to": ("Choose any one thing and do it to", "कोई एक चीज़ चुनकर करो"),
"Do it in front of a mirror on": ("Do this in front of a mirror, on", "आईने के सामने यह करो"),
"Do it in front of the mirror on": ("Do this in front of the mirror, on", "आईने के सामने यह करो"),
"Do it with the lights on at": ("Do this with the lights on, at", "रोशनी जलाकर यह करो"),
"their nose tip": ("the tip of their nose", "उनकी नाक के सिरे पर"),
"their shoulder tip": ("the top of their shoulder", "उनके कंधे के ऊपरी हिस्से पर"),

# ============================== GAME GUIDES ===============================
"Read the whole line out loud, then do it.": (
  "Read the whole line out loud, then do exactly what it says.",
  "पूरी लाइन ज़ोर से पढ़ो, फिर ठीक वही करो जो उसमें लिखा है।"),
"If they match, they stay open and you go again.": (
  "If the two cards match, they stay face up and you get another turn.",
  "अगर दोनों कार्ड एक जैसे हुए तो वो खुले रहेंगे और तुम्हें एक और बारी मिलेगी।"),
}


def walk(node, stats):
    if isinstance(node, dict):
        en = node.get('en')
        if isinstance(en, str) and en in R:
            new_en, new_hi = R[en]
            if node.get('en') != new_en or node.get('hi') != new_hi:
                node['en'] = new_en
                node['hi'] = new_hi
                stats[0] += 1
        for v in node.values():
            walk(v, stats)
    elif isinstance(node, list):
        for v in node:
            walk(v, stats)


def main():
    total = 0
    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith('.json'):
            continue
        path = os.path.join(CONTENT, name)
        with open(path, encoding='utf-8') as fh:
            doc = json.load(fh)
        if isinstance(doc, dict) and str(doc.get('_note', '')).startswith('GENERATED'):
            continue
        stats = [0]
        walk(doc, stats)
        if stats[0]:
            with open(path, 'w', encoding='utf-8') as fh:
                json.dump(doc, fh, ensure_ascii=False, indent=2)
            print(f"  {name:<32} {stats[0]:>3} rewritten")
            total += stats[0]
    print(f"\ntotal rewritten: {total}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
