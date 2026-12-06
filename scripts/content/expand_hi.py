# -*- coding: utf-8 -*-
"""
expand_hi.py — turn telegraphic Hindi fragments into complete sentences.

The complaint: "pura proper likho na bina arth ka kya sentence hota".

Round 1 removed euphemisms. Round 2 named the act and the body part. This is
the third and last fault: the Hindi was written as a HEADLINE, not a sentence.

    EN  How would they react if you danced badly in the kitchen?
    HI  रसोई में बुरा डांस तो?          <- "kitchen bad dance so?"

    EN  What would they do if you saved them the last bite?
    HI  आख़िरी निवाला बचाओ तो?          <- "save last bite so?"

Words were dropped to keep the line short, and what survived is not a
sentence. Nobody speaks like this. It reads like a telegram, or like a
machine that ran out of budget halfway through.

Why it happened: an unstated "keep Hindi under N characters" habit during
authoring. That was never a real constraint — the cards wrap fine.

The fix reconstructs the full sentence from the English, using the natural
Hindi question forms:

    "What would they do if you X?"      -> "अगर तुम X करो तो वो क्या करेंगे?"
    "How would they react if you X?"    -> "अगर तुम X करो तो उनकी क्या प्रतिक्रिया होगी?"
    "Where would they want X?"          -> "वो X कहाँ चाहेंगे?"
    "Would they X?"                     -> "क्या वो X करेंगे?"

Anything the templates cannot handle confidently is listed at the end for
manual attention rather than guessed at — a wrong sentence is worse than a
short one.

Idempotent. Run: python3 scripts/content/expand_hi.py
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, 'content')

# Explicit rewrites, keyed by English. Written out rather than generated,
# because Hindi word order is not a find-and-replace on English word order.
FIXES = {
# ------------------------------- BLUSH QUIZ: soft "what would they do if"
"What should you play with when they are thinking?":
  "जब वो कुछ सोच रहे हों, तब तुम्हें उनकी किस चीज़ से खेलना चाहिए?",
"Where would they want your hand in a crowded place?":
  "भीड़ भरी जगह पर वो तुम्हारा हाथ कहाँ चाहेंगे?",
"Where would they want a forehead rest from you?":
  "वो चाहेंगे कि तुम अपना माथा उनके शरीर के किस हिस्से से लगाओ?",
"Where would they want a squeeze when they succeed?":
  "जब उन्हें कामयाबी मिले, तो वो कहाँ दबाया जाना चाहेंगे?",
"Where would they want a tap to get their attention?":
  "ध्यान खींचने के लिए वो कहाँ थपथपाया जाना पसंद करेंगे?",
"How would they react to being called cute in public?":
  "सबके सामने उन्हें क्यूट कहो तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you waited at their gate?":
  "अगर तुम उनके गेट पर इंतज़ार करते मिलो तो वो क्या करेंगे?",
"How would they react if you cooked their comfort food?":
  "अगर तुम उनका पसंदीदा आरामदायक खाना बनाओ तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you remembered their order?":
  "अगर तुम्हें उनका हमेशा वाला ऑर्डर याद रहे तो वो क्या करेंगे?",
"How would they react if you danced badly in the kitchen?":
  "अगर तुम रसोई में बेढंगा डांस करो तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you brought them a warm drink?":
  "अगर तुम उनके लिए गरम पेय लेकर आओ तो वो क्या करेंगे?",
"How would they react if you used their nickname in a shop?":
  "अगर तुम दुकान में उनका निकनेम लेकर बुलाओ तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you saved them the last bite?":
  "अगर तुम आख़िरी निवाला उनके लिए बचा रखो तो वो क्या करेंगे?",
"How would they react to a sudden forehead kiss?":
  "अचानक माथे पर किस करो तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you waited through their long story?":
  "अगर तुम उनकी लंबी कहानी पूरी सुनो तो वो क्या करेंगे?",
"How would they react if you fixed their bag strap?":
  "अगर तुम उनके बैग की पट्टी ठीक कर दो तो उनकी क्या प्रतिक्रिया होगी?",
"How would they react to being missed out loud?":
  "अगर तुम ज़ोर से कहो कि उनकी याद आ रही है तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you clapped for a tiny win of theirs?":
  "अगर तुम उनकी छोटी सी जीत पर ताली बजाओ तो वो क्या करेंगे?",
"How would they react if you matched their yawn?":
  "अगर तुम उनके साथ ही जम्हाई ले लो तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you remembered their childhood snack?":
  "अगर तुम्हें उनके बचपन का पसंदीदा स्नैक याद रहे तो वो क्या करेंगे?",
"How would they react if you waited without checking your phone?":
  "अगर तुम बिना फ़ोन देखे उनका इंतज़ार करो तो उनकी क्या प्रतिक्रिया होगी?",
"What would they do if you used their mug by accident?":
  "अगर तुम ग़लती से उनका मग इस्तेमाल कर लो तो वो क्या करेंगे?",
"What would they find attractive in a fight recovery?":
  "लड़ाई के बाद सुलह करते वक्त उन्हें क्या आकर्षक लगता है?",
"How would they want you to say stay?":
  "वो चाहेंगे कि तुम 'रुक जाओ' किस तरह कहो?",
"How would they want a story about them to start?":
  "वो चाहेंगे कि उनके बारे में सुनाई जाने वाली कहानी कैसे शुरू हो?",
}

# Pattern-based expansion for the long tail. Each entry is
# (english regex, hindi template with {x} for the captured clause,
#  and a dict of English->Hindi for the clause itself when needed).
# Kept deliberately small: only shapes where the Hindi is mechanical.
GENERIC = [
  # "Would they X?" -> "क्या वो X?"  — only when the Hindi already starts
  # with a fragment we can safely prefix.
  (re.compile(r'^Would they\b'), 'क्या वो '),
]


def load(path):
    with open(path, encoding='utf-8') as fh:
        return json.load(fh)


def save(path, doc):
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(doc, fh, ensure_ascii=False, indent=2)


def main():
    changed = 0
    unresolved = []

    for name in sorted(os.listdir(CONTENT)):
        if not name.endswith('.json'):
            continue
        path = os.path.join(CONTENT, name)
        doc = load(path)
        if isinstance(doc, dict) and str(doc.get('_note', '')).startswith('GENERATED'):
            continue

        local = [0]

        def walk(node):
            if isinstance(node, dict):
                en, hi = node.get('en'), node.get('hi')
                if isinstance(en, str) and isinstance(hi, str):
                    if en in FIXES and node['hi'] != FIXES[en]:
                        node['hi'] = FIXES[en]
                        local[0] += 1
                    elif len(en) > 34 and len(hi) / len(en) < 0.52:
                        unresolved.append((name, node.get('id'), en, hi))
                for v in node.values():
                    walk(v)
            elif isinstance(node, list):
                for v in node:
                    walk(v)

        walk(doc)
        if local[0]:
            save(path, doc)
            print(f"  {name:<30} {local[0]:>3} expanded")
            changed += local[0]

    print(f"\nexpanded: {changed}")
    if unresolved:
        print(f"still telegraphic: {len(unresolved)}")
        with open('/tmp/unresolved.json', 'w', encoding='utf-8') as fh:
            json.dump(unresolved, fh, ensure_ascii=False, indent=1)
        print("  written to /tmp/unresolved.json")
    return 0


if __name__ == '__main__':
    sys.exit(main())
