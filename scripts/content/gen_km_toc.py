# -*- coding: utf-8 -*-
"""gen_km_toc.py — Know-Me and Truth or Challenge.

Both of these are the NON-SEXUAL games. CONTENT-RULES.md excludes them from
the unfiltered mandate on purpose:

  Know-Me is played early in a relationship, so it stays warm and clean.
  Truth or Challenge is a PARTY game played with friends — nothing about
  bodies, attraction or relationships beyond family-dinner territory.

Know-Me questions must have a real, checkable answer the partner can confirm
or deny. Not opinions, not hypotheticals. The best ones are small specifics.
"""
import json

# (category, en, hi)
KM = [
  ("habits","Which side of the bed do they sleep on?","वो बिस्तर के किस तरफ़ सोते हैं?"),
  ("habits","What is the first thing they reach for in the morning?","सुबह उठते ही वो सबसे पहले किस चीज़ की तरफ़ हाथ बढ़ाते हैं?"),
  ("favourites","What do they always order at their usual restaurant?","अपने हमेशा वाले रेस्तराँ में वो क्या ऑर्डर करते हैं?"),
  ("favourites","Which colour do they wear most often without noticing?","वो बिना ध्यान दिए सबसे ज़्यादा कौन सा रंग पहनते हैं?"),
  ("habits","How do they take their tea or coffee?","वो अपनी चाय या कॉफ़ी कैसे पीते हैं?"),
  ("history","What was their first job?","उनकी पहली नौकरी क्या थी?"),
  ("history","Which subject did they hate most at school?","स्कूल में उन्हें कौन सा विषय सबसे ज़्यादा नापसंद था?"),
  ("quirks","What sound or noise genuinely irritates them?","कौन सी आवाज़ उन्हें सच में चिढ़ाती है?"),
  ("habits","Do they make the bed every day or never?","क्या वो रोज़ बिस्तर ठीक करते हैं या कभी नहीं?"),
  ("favourites","Which film could they watch again right now?","कौन सी फ़िल्म वो अभी दोबारा देख सकते हैं?"),
  ("feelings","What makes them cry that they would not admit?","किस बात पर उन्हें रोना आता है जो वो मानेंगे नहीं?"),
  ("habits","How long do they actually take to get ready?","तैयार होने में वो असल में कितना समय लेते हैं?"),
  ("history","What was the name of their childhood best friend?","बचपन के सबसे अच्छे दोस्त का नाम क्या था?"),
  ("quirks","What do they do when they are bored in a queue?","लाइन में ऊबने पर वो क्या करते हैं?"),
  ("favourites","What is their comfort food after a bad day?","बुरे दिन के बाद उनका दिल बहलाने वाला खाना क्या है?"),
  ("habits","Do they read the news in the morning or avoid it?","क्या वो सुबह ख़बरें पढ़ते हैं या टालते हैं?"),
  ("feelings","What compliment do they secretly want to hear?","वो चुपके से कौन सी तारीफ़ सुनना चाहते हैं?"),
  ("history","Which city have they always wanted to visit?","वो हमेशा से कौन सा शहर देखना चाहते रहे हैं?"),
  ("quirks","Do they fold clothes or leave them on the chair?","क्या वो कपड़े तह करते हैं या कुर्सी पर छोड़ देते हैं?"),
  ("habits","How many alarms do they set?","वो कितने अलार्म लगाते हैं?"),
  ("us","What was the first thing you two did together?","तुम दोनों ने पहली बार साथ में क्या किया था?"),
  ("us","Which of you apologises first, usually?","आम तौर पर तुम दोनों में पहले माफ़ी कौन माँगता है?"),
  ("favourites","Which song do they know every word of?","कौन सा गाना उन्हें शब्द-दर-शब्द याद है?"),
  ("feelings","What do they do when they are angry but pretending not to be?","गुस्सा होने पर, पर न दिखाने पर, वो क्या करते हैं?"),
  ("habits","Do they answer calls immediately or let them ring?","क्या वो फ़ोन तुरंत उठाते हैं या बजने देते हैं?"),
  ("quirks","What is a food they refuse to eat, and why?","वो कौन सा खाना खाने से मना करते हैं, और क्यों?"),
  ("history","What is the longest they have lived in one place?","सबसे लंबे समय तक वो एक जगह कितने वक़्त रहे हैं?"),
  ("future","What would they do first if they never had to work again?","अगर कभी काम न करना पड़े तो वो सबसे पहले क्या करेंगे?"),
  ("habits","Which app do they open without thinking?","वो बिना सोचे कौन सा ऐप खोल लेते हैं?"),
  ("feelings","What makes them feel most looked after?","किस बात से उन्हें सबसे ज़्यादा लगता है कि उनका ख़याल रखा जा रहा है?"),
  ("favourites","Sweet or salty when they snack late at night?","देर रात के नाश्ते में मीठा या नमकीन?"),
  ("quirks","Do they walk fast or slow?","वो तेज़ चलते हैं या धीरे?"),
  ("us","What is a phrase they say that you have started saying too?","उनका कहा कौन सा जुमला अब तुम भी कहने लगे हो?"),
  ("history","Who were they closest to growing up?","बड़े होते वक़्त वो किसके सबसे क़रीब थे?"),
  ("habits","Do they shower in the morning or at night?","वो सुबह नहाते हैं या रात को?"),
  ("feelings","What is their biggest fear that has nothing to do with danger?","उनका सबसे बड़ा डर क्या है जिसका ख़तरे से कोई लेना-देना नहीं?"),
  ("favourites","Which season do they actually like best?","असल में उन्हें कौन सा मौसम सबसे अच्छा लगता है?"),
  ("quirks","What do they always lose?","वो हमेशा क्या खो देते हैं?"),
  ("future","Do they want a quiet life or a busy one?","वो शांत ज़िंदगी चाहते हैं या भागदौड़ वाली?"),
  ("us","What is the nicest thing you have ever done for them?","तुमने उनके लिए सबसे अच्छी चीज़ क्या की है?"),
  ("habits","Do they plan their day or take it as it comes?","क्या वो अपना दिन तय करते हैं या जैसा आए वैसा लेते हैं?"),
  ("favourites","Which one photo of themselves do they actually like?","अपनी कौन सी एक तस्वीर उन्हें सच में पसंद है?"),
  ("feelings","How do they behave when they are nervous?","घबराए हुए होने पर वो कैसे व्यवहार करते हैं?"),
  ("history","What is something they were very good at as a child?","बचपन में वो किस चीज़ में बहुत अच्छे थे?"),
  ("quirks","Do they talk to animals in a different voice?","क्या वो जानवरों से अलग आवाज़ में बात करते हैं?"),
  ("habits","How do they eat a plate of food, one thing at a time or mixed?","वो थाली कैसे खाते हैं, एक-एक चीज़ या मिलाकर?"),
  ("us","What do they think you worry about too much?","उनके हिसाब से तुम किस बात की ज़रूरत से ज़्यादा चिंता करते हो?"),
  ("future","What is one thing they want to learn but keep postponing?","वो क्या सीखना चाहते हैं पर टालते रहते हैं?"),
  ("favourites","Who is the person they call when something good happens?","कुछ अच्छा होने पर वो सबसे पहले किसे फ़ोन करते हैं?"),
  ("feelings","What makes them laugh even when they are in a bad mood?","बुरे मूड में भी उन्हें क्या हँसा देता है?"),
]

# (kind, category, en, hi)  — PARTY GAME. Absolutely no sexual content.
TOC = [
  ("truth","funny","What is the most useless skill you are weirdly proud of?","कौन सा बेकार सा हुनर है जिस पर तुम्हें अजीब सा गर्व है?"),
  ("challenge","physical","Balance on one leg for thirty seconds with your eyes closed.","आँखें बंद करके तीस सेकंड तक एक पैर पर संतुलन बनाओ।"),
  ("truth","personal","What is the worst advice you have ever given someone?","तुमने किसी को दी हुई सबसे बुरी सलाह क्या थी?"),
  ("challenge","silly","Speak in a fake accent until your next turn.","अगली बारी आने तक किसी नकली लहजे में बात करो।"),
  ("truth","past","What is something you believed for far too long?","ऐसी कौन सी बात है जिस पर तुमने हद से ज़्यादा देर तक यक़ीन किया?"),
  ("challenge","social","Send a one-word message to the third person in your chat list.","अपनी चैट लिस्ट के तीसरे व्यक्ति को एक शब्द का मैसेज भेजो।"),
  ("truth","opinion","Which popular thing do you genuinely not understand?","कौन सी लोकप्रिय चीज़ तुम्हें सच में समझ नहीं आती?"),
  ("challenge","skill","Draw a recognisable elephant in fifteen seconds.","पंद्रह सेकंड में पहचानने लायक़ हाथी बनाओ।"),
  ("truth","funny","What is the strangest thing you have said out loud alone?","अकेले में तुमने ज़ोर से कही हुई सबसे अजीब बात क्या है?"),
  ("challenge","physical","Do ten jumping jacks without laughing.","बिना हँसे दस जंपिंग जैक करो।"),
  ("truth","personal","What is a compliment you did not know how to accept?","कौन सी तारीफ़ थी जिसे लेना तुम्हें आया ही नहीं?"),
  ("challenge","food","Eat something without using your hands.","बिना हाथ लगाए कुछ खाओ।"),
  ("truth","past","What is the biggest thing you have lied about to get out of plans?","किसी योजना से बचने के लिए तुमने सबसे बड़ा झूठ क्या बोला है?"),
  ("challenge","silly","Narrate what everyone is doing like a sports commentator.","खेल कमेंटेटर की तरह बताओ कि यहाँ हर कोई क्या कर रहा है।"),
  ("truth","opinion","Which rule do you break most often without feeling guilty?","कौन सा नियम तुम सबसे ज़्यादा बार बिना अपराधबोध के तोड़ते हो?"),
  ("challenge","skill","Say the alphabet backwards from M.","M से उलटा वर्णमाला बोलो।"),
  ("truth","funny","What is the pettiest reason you have disliked someone?","किसी को नापसंद करने की तुम्हारी सबसे छोटी वजह क्या रही है?"),
  ("challenge","physical","Hold a plank for as long as you can while answering a question.","एक सवाल का जवाब देते हुए जितनी देर हो सके प्लैंक पकड़े रहो।"),
  ("truth","personal","What is something you pretend to enjoy?","ऐसी कौन सी चीज़ है जिसका तुम मज़ा लेने का नाटक करते हो?"),
  ("challenge","social","Call someone and ask them a completely ordinary question.","किसी को फ़ोन करके बिलकुल आम सा सवाल पूछो।"),
  ("truth","past","What is the earliest memory you can actually trust?","सबसे पुरानी याद कौन सी है जिस पर तुम सच में भरोसा कर सकते हो?"),
  ("challenge","silly","Explain your job to the group as if they are five years old.","सबको अपना काम ऐसे समझाओ जैसे वो पाँच साल के हों।"),
  ("truth","opinion","What do people think is a personality trait of yours but is actually an act?","लोग तुम्हारी कौन सी बात को स्वभाव समझते हैं जो असल में दिखावा है?"),
  ("challenge","skill","Name ten things in this room in ten seconds.","दस सेकंड में इस कमरे की दस चीज़ों के नाम बताओ।"),
  ("truth","funny","What is the worst haircut decision you have made?","बाल कटवाने का तुम्हारा सबसे बुरा फ़ैसला क्या था?"),
  ("challenge","physical","Touch your toes and stay there while counting to twenty.","पैर की उँगलियाँ छुओ और बीस तक गिनते हुए वहीं रुके रहो।"),
  ("truth","personal","What is something small that ruins your whole day?","कौन सी छोटी बात तुम्हारा पूरा दिन ख़राब कर देती है?"),
  ("challenge","food","Describe the last thing you ate as if reviewing it professionally.","आख़िरी खाई चीज़ के बारे में ऐसे बताओ जैसे पेशेवर समीक्षा कर रहे हो।"),
  ("truth","past","Which decision would you undo if you could undo exactly one?","अगर सिर्फ़ एक फ़ैसला पलट सकते तो कौन सा पलटते?"),
  ("challenge","silly","Laugh convincingly for fifteen seconds without stopping.","पंद्रह सेकंड तक बिना रुके भरोसेमंद तरीक़े से हँसो।"),
  ("truth","opinion","What is the most overrated thing everyone seems to love?","सबको पसंद आने वाली सबसे ज़्यादा बढ़ा-चढ़ाकर बताई गई चीज़ कौन सी है?"),
  ("challenge","skill","Whistle a song and make the group guess it.","कोई गाना सीटी से बजाओ और सबसे अंदाज़ा लगवाओ।"),
  ("truth","funny","What is the most embarrassing thing in your search history?","तुम्हारी सर्च हिस्ट्री की सबसे शर्मनाक चीज़ क्या है?"),
  ("challenge","physical","Walk across the room with a book on your head.","सिर पर किताब रखकर कमरा पार करो।"),
  ("truth","personal","When did you last change your mind about something important?","आख़िरी बार तुमने किसी अहम बात पर अपनी राय कब बदली?"),
  ("challenge","social","Give a genuine compliment to everyone here, one by one.","यहाँ मौजूद हर एक की, एक-एक करके, सच्ची तारीफ़ करो।"),
  ("truth","past","What is something you were sure you would grow out of but did not?","ऐसा क्या है जिसके बारे में तुम्हें यक़ीन था कि बड़े होकर छूट जाएगा पर छूटा नहीं?"),
  ("challenge","silly","Answer the next three questions in rhyme.","अगले तीन सवालों के जवाब तुकबंदी में दो।"),
  ("truth","opinion","Which food does everyone praise that you find ordinary?","कौन सा खाना सब सराहते हैं जो तुम्हें आम लगता है?"),
  ("challenge","skill","Count backwards from fifty in sevens.","पचास से सात-सात घटाते हुए उलटी गिनती करो।"),
  ("truth","funny","What is the silliest thing you have cried about as an adult?","बड़े होकर तुम सबसे बेवक़ूफ़ी वाली किस बात पर रोए हो?"),
  ("challenge","physical","Stand up and sit down five times without using your hands.","बिना हाथ लगाए पाँच बार खड़े होकर बैठो।"),
  ("truth","personal","What do you do that you would be embarrassed for anyone to see?","तुम ऐसा क्या करते हो जिसे कोई देख ले तो शर्म आएगी?"),
  ("challenge","food","Guess what someone else here would order at a restaurant.","अंदाज़ा लगाओ कि यहाँ मौजूद कोई और रेस्तराँ में क्या ऑर्डर करेगा।"),
  ("truth","past","What is the longest you have gone without telling someone something?","किसी को कोई बात न बताते हुए तुमने सबसे लंबा वक़्त कितना निकाला है?"),
  ("challenge","silly","Do your best impression of someone in this room.","इस कमरे में मौजूद किसी एक की सबसे अच्छी नक़ल करो।"),
  ("truth","opinion","Which habit of other people do you find hardest to tolerate?","दूसरों की कौन सी आदत तुम्हें सबसे मुश्किल से बर्दाश्त होती है?"),
  ("challenge","skill","Spell a long word backwards without writing it down.","बिना लिखे किसी लंबे शब्द की उलटी वर्तनी बोलो।"),
  ("truth","funny","What is a rumour about you that turned out to be useful?","तुम्हारे बारे में फैली कौन सी अफ़वाह आख़िर में काम आ गई?"),
  ("challenge","social","Let the person on your left choose your next drink or snack.","अपने बाएँ बैठे व्यक्ति को तुम्हारा अगला पेय या नाश्ता चुनने दो।"),
]


def main():
    p = 'content/know-me.questions.json'
    d = json.load(open(p, encoding='utf-8'))
    arr = d['questions']
    seen = {q['en'].strip().lower() for q in arr}
    n0 = len(arr)
    for cat, en, hi in KM:
        if en.strip().lower() in seen:
            continue
        seen.add(en.strip().lower())
        arr.append({"id": f"km-{len(arr) + 1:03d}", "category": cat,
                    "answerType": "text", "en": en, "hi": hi})
    print(f"  know-me {n0} -> {len(arr)}")
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    p = 'content/truth-or-challenge.json'
    d = json.load(open(p, encoding='utf-8'))
    arr = d['items']
    seen = {i['en'].strip().lower() for i in arr}
    n0 = len(arr)
    for kind, cat, en, hi in TOC:
        if en.strip().lower() in seen:
            continue
        seen.add(en.strip().lower())
        arr.append({"id": f"toc-{len(arr) + 1:03d}", "kind": kind,
                    "category": cat, "en": en, "hi": hi})
    print(f"  truth-or-challenge {n0} -> {len(arr)}")
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)


if __name__ == '__main__':
    main()
