# -*- coding: utf-8 -*-
"""gen_draw_words.py — 266 new words for Draw Together (534 -> 800).

Every word must be drawable with a finger, on a phone, in sixty seconds.

difficulty 1 — a child could draw it
difficulty 2 — needs a moment's thought
difficulty 3 — hard but possible; abstract ideas allowed here only

The Hindi is the SAME WORD, not a description of it. This game is played by
couples and by friends, so it stays clean throughout.
"""
import json

# (category, difficulty, en, hi)
WORDS = [
  # ---------------------------------------------------------- difficulty 1
  ("object", 1, "Kite", "पतंग"),
  ("object", 1, "Umbrella", "छाता"),
  ("object", 1, "Ladder", "सीढ़ी"),
  ("object", 1, "Bucket", "बाल्टी"),
  ("object", 1, "Comb", "कंघी"),
  ("object", 1, "Candle", "मोमबत्ती"),
  ("object", 1, "Bell", "घंटी"),
  ("object", 1, "Broom", "झाड़ू"),
  ("object", 1, "Envelope", "लिफ़ाफ़ा"),
  ("object", 1, "Pillow", "तकिया"),
  ("object", 1, "Spoon", "चम्मच"),
  ("object", 1, "Bottle", "बोतल"),
  ("object", 1, "Chair", "कुर्सी"),
  ("object", 1, "Drum", "ढोल"),
  ("object", 1, "Flag", "झंडा"),
  ("animal", 1, "Snail", "घोंघा"),
  ("animal", 1, "Duck", "बत्तख़"),
  ("animal", 1, "Goat", "बकरी"),
  ("animal", 1, "Crab", "केकड़ा"),
  ("animal", 1, "Parrot", "तोता"),
  ("animal", 1, "Cow", "गाय"),
  ("animal", 1, "Frog", "मेंढक"),
  ("animal", 1, "Bee", "मधुमक्खी"),
  ("food", 1, "Banana", "केला"),
  ("food", 1, "Samosa", "समोसा"),
  ("food", 1, "Egg", "अंडा"),
  ("food", 1, "Watermelon", "तरबूज़"),
  ("food", 1, "Ice cream cone", "आइसक्रीम कोन"),
  ("food", 1, "Roti", "रोटी"),
  ("food", 1, "Carrot", "गाजर"),
  ("food", 1, "Chai glass", "चाय का गिलास"),
  ("nature", 1, "Cloud", "बादल"),
  ("nature", 1, "Mountain", "पहाड़"),
  ("nature", 1, "Leaf", "पत्ता"),
  ("nature", 1, "Rainbow", "इंद्रधनुष"),
  ("nature", 1, "Star", "तारा"),
  ("nature", 1, "River", "नदी"),
  ("place", 1, "Tent", "तंबू"),
  ("place", 1, "Bridge", "पुल"),
  ("place", 1, "Well", "कुआँ"),
  ("place", 1, "Hut", "झोपड़ी"),
  ("romance", 1, "Heart", "दिल"),
  ("romance", 1, "Rose", "गुलाब"),
  ("romance", 1, "Ring", "अँगूठी"),
  ("romance", 1, "Love letter", "प्रेम पत्र"),
  ("action", 1, "Running", "दौड़ना"),
  ("action", 1, "Sleeping", "सोना"),
  ("action", 1, "Jumping", "कूदना"),
  ("action", 1, "Clapping", "ताली बजाना"),
  ("action", 1, "Waving", "हाथ हिलाना"),

  # ---------------------------------------------------------- difficulty 2
  ("object", 2, "Telescope", "दूरबीन"),
  ("object", 2, "Sewing machine", "सिलाई मशीन"),
  ("object", 2, "Wheelbarrow", "ठेला"),
  ("object", 2, "Hourglass", "रेत घड़ी"),
  ("object", 2, "Typewriter", "टाइपराइटर"),
  ("object", 2, "Chandelier", "झूमर"),
  ("object", 2, "Microscope", "सूक्ष्मदर्शी"),
  ("object", 2, "Accordion", "अकॉर्डियन"),
  ("object", 2, "Padlock", "ताला"),
  ("object", 2, "Compass", "दिशा-सूचक"),
  ("object", 2, "Windmill", "पवनचक्की"),
  ("object", 2, "Fire extinguisher", "अग्निशामक"),
  ("object", 2, "Vending machine", "वेंडिंग मशीन"),
  ("object", 2, "Rocking chair", "झूलती कुर्सी"),
  ("object", 2, "Sundial", "धूप घड़ी"),
  ("object", 2, "Stethoscope", "स्टेथोस्कोप"),
  ("object", 2, "Weighing scale", "तराज़ू"),
  ("object", 2, "Treadmill", "ट्रेडमिल"),
  ("animal", 2, "Octopus", "ऑक्टोपस"),
  ("animal", 2, "Peacock", "मोर"),
  ("animal", 2, "Flamingo", "राजहंस"),
  ("animal", 2, "Porcupine", "साही"),
  ("animal", 2, "Chameleon", "गिरगिट"),
  ("animal", 2, "Seahorse", "समुद्री घोड़ा"),
  ("animal", 2, "Hedgehog", "कँटीला चूहा"),
  ("animal", 2, "Woodpecker", "कठफोड़वा"),
  ("animal", 2, "Jellyfish", "जेलीफ़िश"),
  ("animal", 2, "Rhinoceros", "गैंडा"),
  ("animal", 2, "Squirrel", "गिलहरी"),
  ("animal", 2, "Bat hanging upside down", "उल्टा लटका चमगादड़"),
  ("food", 2, "Pineapple", "अनानास"),
  ("food", 2, "Dosa", "डोसा"),
  ("food", 2, "Birthday cake", "जन्मदिन का केक"),
  ("food", 2, "Popcorn bucket", "पॉपकॉर्न की बाल्टी"),
  ("food", 2, "Sushi roll", "सुशी रोल"),
  ("food", 2, "Gol gappa", "गोलगप्पा"),
  ("food", 2, "Cutting chai", "कटिंग चाय"),
  ("food", 2, "Thali", "थाली"),
  ("food", 2, "Kulfi", "कुल्फ़ी"),
  ("food", 2, "Jalebi", "जलेबी"),
  ("place", 2, "Lighthouse", "प्रकाश स्तंभ"),
  ("place", 2, "Railway platform", "रेलवे प्लेटफ़ॉर्म"),
  ("place", 2, "Bus stop in the rain", "बारिश में बस स्टॉप"),
  ("place", 2, "Rooftop at night", "रात में छत"),
  ("place", 2, "Petrol pump", "पेट्रोल पंप"),
  ("place", 2, "Barber shop", "नाई की दुकान"),
  ("place", 2, "Temple bell", "मंदिर की घंटी"),
  ("place", 2, "Cinema hall", "सिनेमा हॉल"),
  ("place", 2, "Rickshaw stand", "रिक्शा स्टैंड"),
  ("place", 2, "Terrace garden", "छत का बग़ीचा"),
  ("nature", 2, "Waterfall", "झरना"),
  ("nature", 2, "Cactus in a pot", "गमले में नागफनी"),
  ("nature", 2, "Sunflower field", "सूरजमुखी का खेत"),
  ("nature", 2, "Lightning bolt", "बिजली की कड़क"),
  ("nature", 2, "Volcano", "ज्वालामुखी"),
  ("nature", 2, "Bird nest with eggs", "अंडों वाला घोंसला"),
  ("nature", 2, "Full moon behind clouds", "बादलों के पीछे पूरा चाँद"),
  ("nature", 2, "Falling leaves", "गिरते पत्ते"),
  ("action", 2, "Riding a bicycle", "साइकिल चलाना"),
  ("action", 2, "Flying a kite", "पतंग उड़ाना"),
  ("action", 2, "Washing clothes", "कपड़े धोना"),
  ("action", 2, "Blowing out candles", "मोमबत्तियाँ बुझाना"),
  ("action", 2, "Carrying too many bags", "बहुत सारे थैले उठाना"),
  ("action", 2, "Slipping on a banana peel", "केले के छिलके पर फिसलना"),
  ("action", 2, "Taking a selfie", "सेल्फ़ी लेना"),
  ("action", 2, "Cooking on a stove", "चूल्हे पर खाना बनाना"),
  ("action", 2, "Watering plants", "पौधों को पानी देना"),
  ("action", 2, "Reading under a blanket", "कंबल के नीचे पढ़ना"),
  ("romance", 2, "Holding hands", "हाथ थामना"),
  ("romance", 2, "Sharing an umbrella", "एक छाते में दो"),
  ("romance", 2, "Two cups of tea", "चाय के दो कप"),
  ("romance", 2, "A shared headphone", "बँटा हुआ हेडफ़ोन"),
  ("romance", 2, "First date nerves", "पहली मुलाक़ात की घबराहट"),
  ("romance", 2, "Slow dancing", "धीमा नाच"),
  ("romance", 2, "A goodbye at a station", "स्टेशन पर विदाई"),
  ("romance", 2, "Falling asleep together", "साथ सो जाना"),

  # ---------------------------------------------------------- difficulty 3
  ("feeling", 3, "Nostalgia", "पुरानी यादों की टीस"),
  ("feeling", 3, "Awkward silence", "असहज चुप्पी"),
  ("feeling", 3, "Relief", "राहत"),
  ("feeling", 3, "Stage fright", "मंच का डर"),
  ("feeling", 3, "Jealousy", "जलन"),
  ("feeling", 3, "Homesickness", "घर की याद"),
  ("feeling", 3, "Second thoughts", "दुबारा सोचना"),
  ("feeling", 3, "Impatience", "बेसब्री"),
  ("feeling", 3, "Overconfidence", "हद से ज़्यादा भरोसा"),
  ("feeling", 3, "Guilty pleasure", "चोरी का सुख"),
  ("feeling", 3, "Disappointment", "मायूसी"),
  ("feeling", 3, "Butterflies in the stomach", "पेट में तितलियाँ"),
  ("nature", 3, "Solar eclipse", "सूर्य ग्रहण"),
  ("nature", 3, "The smell of first rain", "पहली बारिश की ख़ुशबू"),
  ("nature", 3, "Gravity", "गुरुत्वाकर्षण"),
  ("nature", 3, "Echo", "प्रतिध्वनि"),
  ("nature", 3, "A mirage", "मृगतृष्णा"),
  ("nature", 3, "Northern lights", "ध्रुवीय प्रकाश"),
  ("action", 3, "Procrastinating", "टालमटोल करना"),
  ("action", 3, "Eavesdropping", "छुपकर सुनना"),
  ("action", 3, "Pretending to work", "काम करने का नाटक"),
  ("action", 3, "Losing an argument", "बहस हारना"),
  ("action", 3, "Missing the last bus", "आख़िरी बस छूटना"),
  ("action", 3, "Forgetting a name", "नाम भूल जाना"),
  ("action", 3, "Overthinking a message", "मैसेज पर बहुत सोचना"),
  ("action", 3, "Getting caught in a lie", "झूठ पकड़ा जाना"),
  ("object", 3, "Time zone difference", "समय क्षेत्र का अंतर"),
  ("object", 3, "Wi-Fi signal", "वाई-फ़ाई सिग्नल"),
  ("object", 3, "A dead phone battery", "फ़ोन की ख़त्म बैटरी"),
  ("object", 3, "Traffic jam", "जाम"),
  ("object", 3, "Monday morning", "सोमवार की सुबह"),
  ("object", 3, "The last slice", "आख़िरी टुकड़ा"),
  ("romance", 3, "Long distance", "दूर का रिश्ता"),
  ("romance", 3, "An inside joke", "अपने बीच का मज़ाक"),
  ("romance", 3, "Saying it first", "पहले कह देना"),
  ("romance", 3, "A reunion at an airport", "हवाई अड्डे पर दोबारा मिलना"),
  ("romance", 3, "Waiting for a reply", "जवाब का इंतज़ार"),
  ("romance", 3, "Almost kissing", "क़रीब आकर रुक जाना"),
  ("place", 3, "The middle of nowhere", "बीचोंबीच सुनसान जगह"),
  ("place", 3, "A childhood home", "बचपन का घर"),
  ("place", 3, "The edge of a cliff", "चट्टान का किनारा"),
  ("place", 3, "A crowded market", "भीड़ भरा बाज़ार"),
  ("feeling", 3, "Being late but calm", "देर हो जाने पर भी शांत"),
  ("feeling", 3, "Pretending to be fine", "ठीक होने का दिखावा"),
]


def main():
    p = 'content/draw-together.words.json'
    d = json.load(open(p, encoding='utf-8'))
    arr = d['words']
    start = len(arr)

    seen = {w['en'].strip().lower() for w in arr}
    added = skipped = 0
    for cat, diff, en, hi in WORDS:
        if en.strip().lower() in seen:
            skipped += 1
            continue
        seen.add(en.strip().lower())
        arr.append({
            "id": f"dw-{len(arr) + 1:03d}",
            "category": cat,
            "difficulty": diff,
            "en": en,
            "hi": hi,
        })
        added += 1

    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    from collections import Counter
    c = Counter(w['difficulty'] for w in arr)
    print(f"  draw words {start} -> {len(arr)}  (+{added}, {skipped} dupes skipped)")
    print(f"  difficulty spread: 1={c[1]}  2={c[2]}  3={c[3]}")


if __name__ == '__main__':
    main()
