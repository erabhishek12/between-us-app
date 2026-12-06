# -*- coding: utf-8 -*-
"""
clarify.py — rewrite every vague, euphemistic or calqued line into plain speech.

The complaint, verbatim: "what is this nonsence senetnce nothing to
understable ... say proper and clearly which is understodabele properly".

Three separate faults were mixed together:

  1. ENGLISH EUPHEMISM. "allowed to come", "go down on", "edge them",
     "finish", "work on", "do it to them". These name an act by refusing to
     name it. A reader who does not already know the code cannot follow.

  2. HINDI LITERAL CALQUE. The worst offenders were word-for-word renderings
     of the English euphemism, which produce actual nonsense:
        "आने की बात कब हो"   <- literal "when to come"
        "कुर्सी पर सवार"      <- "riding a chair"
        "चरम पर रोको"         <- abstract "peak"
        "नक्शे से बाहर"        <- "off the map"
     None of these mean anything to a Hindi speaker.

  3. DANGLING PRONOUNS. "Do the thing", "the thing itself", "that way",
     "it happens" — no antecedent anywhere on screen.

Rule applied throughout: say the actual thing, in ordinary words, with a
concrete object. Direct is not the same as crude; every line below is plainer
AND less lurid than what it replaces, because vagueness was doing the work
that clarity should.

Idempotent. Run: python3 scripts/content/clarify.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, 'content')

# Exact (en, hi) replacements, keyed by the old English string.
# Where an id is needed to disambiguate, the key is "id::english".
REPLACEMENTS = {

# ---------------------------------------------------------------- BETWEEN US
"Build him up with your hands, then stop completely right before he wants you to.": (
  "Touch him with your hands until he is close, then stop completely and wait.",
  "हाथों से उसे तब तक छुओ जब तक वो बहुत करीब न आ जाए, फिर पूरी तरह रुक जाओ और इंतज़ार करो।"),
"Bring her to the edge with your hand and stop. Do it twice.": (
  "Touch her with your hand until she is very close, then stop. Repeat once more.",
  "हाथ से उसे तब तक छुओ जब तक वो बहुत करीब न आ जाए, फिर रुक जाओ। एक बार और दोहराओ।"),
"Have her straddle you bare and move slowly while you hold her eyes.": (
  "Ask her to sit on top of you with no clothes on and move slowly, looking at you the whole time.",
  "उससे कहो कि बिना कपड़ों के तुम्हारे ऊपर बैठे और धीरे-धीरे हिले, पूरे समय तुम्हें देखते हुए।"),
"Stop completely right at the edge, stay still, then start again.": (
  "Stop the moment you are about to finish, stay completely still, then start again.",
  "जैसे ही लगे कि पूरा होने वाला है, रुक जाओ, बिल्कुल स्थिर रहो, फिर दोबारा शुरू करो।"),
"Kiss every part of her face, then finish on her mouth.": (
  "Kiss every part of her face one by one, and kiss her mouth last.",
  "उसके चेहरे के हर हिस्से पर बारी-बारी किस करो, और सबसे आखिर में होंठों पर।"),
"Drop the last layer you are wearing and hold his eyes while you do it.": (
  "Take off the last piece of clothing you are wearing, looking into his eyes the whole time.",
  "अपना आखिरी कपड़ा उतारो, और उतारते समय पूरे वक्त उसकी आँखों में देखते रहो।"),

# --------------------------------------------------------------- BLUSH QUIZ
"Car ride": ("A drive in the car", "कार में घूमना"),
"Call a ride": ("Book a taxi", "टैक्सी बुलाना"),
"Pin them down": ("Hold their wrists down", "उनकी कलाइयाँ पकड़कर रोकना"),
"Go down on them": ("Use your mouth between their legs", "उनकी टाँगों के बीच मुँह से करना"),
"Who should decide when they are allowed to come?": (
  "Who should decide the moment they are allowed to finish?",
  "यह कौन तय करे कि वो कब पूरा कर सकते हैं?"),
"Would they want you to edge them until they ask nicely?": (
  "Would they want you to stop them just before they finish, again and again, until they ask you properly?",
  "क्या वो चाहेंगे कि तुम उन्हें पूरा होने से ठीक पहले बार-बार रोको, जब तक वो ढंग से न माँगें?"),
"Ride facing you or facing away?": (
  "Sit on top facing you, or facing away from you?",
  "ऊपर बैठें तो तुम्हारी तरफ मुँह करके या पीठ करके?"),
"Straddle a chair or bend over the sofa?": (
  "Sit on a chair with one leg on each side, or lean forward over the sofa?",
  "कुर्सी पर दोनों तरफ टाँग करके बैठना, या सोफे पर आगे झुकना?"),
"They will do it to you": ("They will do it to you", "वो तुम्हारे साथ करेंगे"),
"Where is off the map for them?": (
  "Which part of their body is completely out of bounds?",
  "उनके शरीर का कौन सा हिस्सा बिल्कुल मना है?"),

# ---------------------------------------------------------- CONFESSION CHERRY
"I have never been more turned on by anticipation than the thing itself.": (
  "I have never enjoyed the waiting more than what actually happened afterwards.",
  "बाद में जो हुआ, उससे ज़्यादा मज़ा मुझे कभी इंतज़ार में नहीं आया।"),
"I have never been edged until I could not take it.": (
  "I have never been stopped just before finishing so many times that I could not bear it.",
  "मुझे कभी पूरा होने से ठीक पहले इतनी बार नहीं रोका गया कि बर्दाश्त ही न हो।"),
"I have never asked them to tell me when I am allowed to come.": (
  "I have never asked them to decide the moment I am allowed to finish.",
  "मैंने कभी उनसे नहीं कहा कि वो तय करें कि मैं कब पूरा कर सकता/सकती हूँ।"),
"I have never wanted them sitting while I rode slow.": (
  "I have never wanted them to sit while I move slowly on top of them.",
  "मैंने कभी नहीं चाहा कि वो बैठें और मैं उनके ऊपर धीरे-धीरे हिलूँ।"),
"I want to be touched somewhere we treat as off the map.": (
  "I want to be touched on a part of my body we both treat as out of bounds.",
  "मैं चाहता/चाहती हूँ कि मुझे शरीर के उस हिस्से पर छुआ जाए जिसे हम दोनों मना मानते हैं।"),
"I have never started something on the couch that we finished later.": (
  "We have never started on the couch and moved to the bed to finish.",
  "हमने कभी सोफे पर शुरू करके बिस्तर पर जाकर पूरा नहीं किया।"),
"I have finished a conversation early because of what I was thinking.": (
  "I have ended a conversation early because I was thinking about touching you.",
  "मैंने बातचीत जल्दी खत्म की है क्योंकि मैं तुम्हें छूने के बारे में सोच रहा/रही था।"),
"I have never finished before my partner and pretended otherwise.": (
  "I have never finished before my partner and pretended that I had not.",
  "मैं कभी पार्टनर से पहले पूरा होकर यह दिखावा नहीं किया कि नहीं हुआ।"),

# ------------------------------------------------------------------ DARE ME
"Use your mouth on them for five full minutes.": (
  "Kiss and lick them between their legs for five full minutes.",
  "पूरे पाँच मिनट उनकी टाँगों के बीच किस करो और जीभ लगाओ।"),
"Go down on them until they tell you to stop.": (
  "Use your mouth between their legs until they ask you to stop.",
  "उनकी टाँगों के बीच मुँह से तब तक करो जब तक वो रोकने को न कहें।"),
"Edge them three times before letting them finish.": (
  "Stop three times just before they finish, then let them finish on the fourth.",
  "उन्हें पूरा होने से ठीक पहले तीन बार रोको, चौथी बार पूरा होने दो।"),
"Make them finish using only your hands.": (
  "Use only your hands until they finish.",
  "सिर्फ अपने हाथों से करो जब तक वो पूरा न कर लें।"),
"Blindfold them and use your mouth wherever you want.": (
  "Cover their eyes with a cloth, then kiss them anywhere on their body you like.",
  "उनकी आँखों पर कपड़ा बाँधो, फिर उनके शरीर पर जहाँ चाहो किस करो।"),
"Use your mouth until they are shaking.": (
  "Kiss and lick them between their legs until their body starts shaking.",
  "उनकी टाँगों के बीच किस करो और जीभ लगाओ जब तक उनका शरीर काँपने न लगे।"),
"Make them finish, then start again immediately.": (
  "Let them finish, then start touching them again straight away.",
  "उन्हें पूरा होने दो, फिर तुरंत दोबारा छूना शुरू करो।"),
"Ask them to say when you are allowed to come.": (
  "Ask them to tell you the exact moment you are allowed to finish.",
  "उनसे कहो कि वो बताएँ कि तुम ठीक कब पूरा कर सकते हो।"),
"Go down on them until their legs shake.": (
  "Use your mouth between their legs until their legs start shaking.",
  "उनकी टाँगों के बीच मुँह से तब तक करो जब तक उनकी टाँगें काँपने न लगें।"),
"Ride them slow while they sit.": (
  "Ask them to sit, then sit on top of them and move slowly.",
  "उनसे बैठने को कहो, फिर उनके ऊपर बैठकर धीरे-धीरे हिलो।"),
"Straddle the chair and pull them close.": (
  "Sit on the chair with one leg on each side of them and pull them close.",
  "कुर्सी पर उनके दोनों तरफ एक-एक टाँग करके बैठो और उन्हें पास खींचो।"),
"Do the thing they mentioned once and you never forgot.": (
  "Do the one thing they asked for once, months ago, that you still remember.",
  "वो एक चीज़ करो जो उन्होंने महीनों पहले एक बार माँगी थी और तुम्हें अब भी याद है।"),
"Describe out loud what you are about to do, then do it.": (
  "Say out loud exactly what you are going to do to them, then do exactly that.",
  "ज़ोर से बताओ कि तुम उनके साथ ठीक क्या करने वाले हो, फिर बिल्कुल वही करो।"),
"Ask them for permission to do one thing, then do it well.": (
  "Ask their permission for one specific thing, then take your time doing it.",
  "एक खास चीज़ के लिए उनकी इजाज़त माँगो, फिर आराम से वो करो।"),
"Ask what they need right now and actually do it.": (
  "Ask what they need right now, then give them exactly that.",
  "पूछो कि उन्हें अभी क्या चाहिए, फिर ठीक वही दो।"),
"Tell them your fantasy while it happens.": (
  "Describe your fantasy out loud while you are touching each other.",
  "एक-दूसरे को छूते हुए अपनी कल्पना ज़ोर से बताओ।"),

# ------------------------------------------------------------- TRUTH OR TEASE
"Straddle me and just look at me for thirty seconds.": (
  "Sit on top of me with one leg on each side and just look at me for thirty seconds.",
  "मेरे ऊपर दोनों तरफ एक-एक टाँग करके बैठो और तीस सेकंड बस मुझे देखो।"),
"When did you first think about me that way?": (
  "When did you first imagine having sex with me?",
  "पहली बार कब सोचा था कि तुम मेरे साथ सेक्स करना चाहते हो?"),
"Do the thing I always tell you not to do.": (
  "Do the one thing I always tell you not to do.",
  "वो एक काम करो जिसके लिए मैं हमेशा मना करता/करती हूँ।"),
"Do you want to decide when I am allowed to come?": (
  "Do you want to be the one who decides when I am allowed to finish?",
  "क्या तुम वो बनना चाहते हो जो तय करे कि मैं कब पूरा कर सकता/सकती हूँ?"),
"Invent a two-move handshake and do it twice.": (
  "Invent a handshake with two moves in it, then do it twice with me.",
  "दो हरकतों वाला एक हैंडशेक बनाओ, फिर मेरे साथ दो बार करो।"),

# --------------------------------------------------------- WOULD YOU RATHER
"Ask to come": ("Ask permission to finish", "पूरा करने की इजाज़त माँगना"),
"Straddle the chair": ("Sit on the chair facing them", "कुर्सी पर उनकी तरफ मुँह करके बैठना"),
"Finish the plate": ("Eat everything on the plate", "प्लेट का सारा खाना खत्म करना"),
"Be woken up that way": ("Be woken up by them touching you", "उनके छूने से जागना"),
"Finish and stay awake talking": (
  "Finish, then stay awake talking", "पूरा होने के बाद जागकर बातें करना"),
"Finish and fall asleep tangled": (
  "Finish, then fall asleep holding each other", "पूरा होने के बाद एक-दूसरे से लिपटकर सो जाना"),
"Finish it": ("Finish what you started", "जो शुरू किया वो पूरा करना"),
}

# Slot fragments: (old_en) -> (new_en, new_hi). These are sentence pieces that
# a template joins, so they must stay short but can no longer be vague.
SLOTS = {
# dice + spin actions
"Pin down and kiss": ("Hold their wrists down and kiss them", "उनकी कलाइयाँ पकड़कर किस करो"),
"Kiss your way down to": ("Kiss slowly downwards until you reach", "धीरे-धीरे नीचे किस करते जाओ"),
"Use your mouth on": ("Kiss and lick", "किस करो और जीभ लगाओ"),
"Use only your mouth on": ("Use only your lips and tongue on", "सिर्फ होंठ और जीभ लगाओ"),
"Straddle and kiss": ("Sit on top of them and kiss", "उनके ऊपर बैठकर किस करो"),
"Do whatever you want to": ("Choose anything you like and do it to", "जो चाहो चुनो और करो"),
"Blindfold them and work on": ("Cover their eyes, then slowly touch", "उनकी आँखें बाँधो, फिर धीरे-धीरे छुओ"),
"Go down on": ("Use your mouth between the legs of", "टाँगों के बीच मुँह से करो"),
"Take them fully in": ("Take them all the way into your mouth", "उन्हें पूरा मुँह में लो"),
"Pin them down and take over": ("Hold their wrists down and take control", "उनकी कलाइयाँ पकड़कर कंट्रोल लो"),
"Edge them and stop right before": ("Stop them just before they finish, at", "पूरा होने से ठीक पहले रोको"),
"Tie their hands, then work on": ("Tie their hands, then slowly touch", "उनके हाथ बाँधो, फिर धीरे-धीरे छुओ"),
"Make them finish using only": ("Make them finish using only", "सिर्फ इसी से उन्हें पूरा करवाओ"),
"Edge them using": ("Stop them just before they finish, using", "इससे उन्हें पूरा होने से ठीक पहले रोको"),
"Finish what you start on": ("Do not stop until you finish, on", "जब तक पूरा न हो, रुको मत"),
"Pin down and take": ("Hold their wrists down and take", "कलाइयाँ पकड़कर लो"),
"Ride while kissing": ("Sit on top and move while kissing", "ऊपर बैठकर हिलो और किस करो"),
"Edge, then stop at": ("Bring them close, then stop at", "करीब लाओ, फिर रुक जाओ"),
"Slow and deep on": ("Slowly and firmly on", "धीरे और मजबूती से"),
"No stopping until they say so": ("Do not stop until they tell you to", "जब तक वो न कहें, रुको मत"),
"Take instructions from them on": ("Do exactly what they tell you, on", "जो वो कहें ठीक वही करो"),
"Make them beg before touching": ("Wait until they ask you properly, then touch", "जब तक वो ढंग से न माँगें, मत छुओ"),
"Hold them down by": ("Hold them still by", "इससे उन्हें स्थिर पकड़ो"),
"Use both hands and mouth on": ("Use both hands and your mouth on", "दोनों हाथ और मुँह लगाओ"),
"Work slowly on": ("Touch slowly and steadily", "धीरे और लगातार छुओ"),
"Do not stop at": ("Do not stop touching", "छूना बंद मत करो"),
"Make them beg before": ("Wait until they ask properly, before", "ढंग से माँगने तक रुको"),
"Use your tongue on": ("Use your tongue on", "जीभ लगाओ"),
"Hold them down and take": ("Hold them still and take", "स्थिर पकड़कर लो"),
"Edge and stop at": ("Bring them close, then stop at", "करीब लाकर रुक जाओ"),
"Follow their instructions on": ("Do exactly what they ask, on", "जो वो कहें वही करो"),
"Both hands and mouth on": ("Both hands and your mouth on", "दोनों हाथ और मुँह"),
# dice targets
"anywhere below the waist": ("anywhere between their waist and knees", "कमर और घुटनों के बीच कहीं भी"),
# spin wheel "who"
"You do it to them": ("You do it to them", "यह तुम उनके साथ करो"),
"They do it to you": ("They do it to you", "यह वो तुम्हारे साथ करें"),
# scene setter
"the only passenger": ("the only passenger in the car", "गाड़ी में इकलौता यात्री"),
"the winner collecting": ("the winner claiming the prize", "इनाम वसूलता जीतने वाला"),
"a body being taken apart slowly": ("someone being undressed very slowly", "जिसके कपड़े बहुत धीरे उतारे जा रहे हैं"),
"a servant for the night": ("someone doing whatever they are told tonight", "जो आज रात हर कहा मानेगा"),
"Start with: You are not finishing until I let you.": (
  "Start with: You do not finish until I say so.",
  "इससे शुरू करो: जब तक मैं न कहूँ, तुम पूरा नहीं करोगे।"),
}


def apply_to(node, stats):
    """Walk the JSON and swap any matching en/hi pair."""
    if isinstance(node, dict):
        en = node.get('en')
        if isinstance(en, str):
            table = REPLACEMENTS if en in REPLACEMENTS else (SLOTS if en in SLOTS else None)
            if table:
                new_en, new_hi = table[en]
                if node.get('en') != new_en or node.get('hi') != new_hi:
                    node['en'] = new_en
                    node['hi'] = new_hi
                    stats['changed'] += 1
        for v in node.values():
            apply_to(v, stats)
    elif isinstance(node, list):
        for v in node:
            apply_to(v, stats)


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
        stats = {'changed': 0}
        apply_to(doc, stats)
        if stats['changed']:
            with open(path, 'w', encoding='utf-8') as fh:
                json.dump(doc, fh, ensure_ascii=False, indent=2)
            print(f"  {name:<34} {stats['changed']:>3} rewritten")
            total += stats['changed']
    print(f"\ntotal rewritten: {total}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
