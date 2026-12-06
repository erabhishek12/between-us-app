# -*- coding: utf-8 -*-
"""gen_wyr_bq.py — Would You Rather and Blush Quiz.

WOULD YOU RATHER
  Two options, both genuinely appealing. If one is obviously better it is not
  a dilemma. They are short clauses, not sentences: the game prints
  "Would you rather..." in front of them, so no leading capital and no stop.

BLUSH QUIZ
  One partner GUESSES what the other would answer, so every question is about
  the partner. Exactly four choices, all plausible — a filler option wastes a
  quarter of the card.

Both follow CONTENT-RULES.md.
"""
import json

# ===========================================================================
# WOULD YOU RATHER  (category, aEn, aHi, bEn, bHi)
# ===========================================================================
WYR = {
'soft': [
  ("touch","fall asleep holding hands","हाथ थामे हुए सो जाना","wake up already holding each other","पहले से एक-दूसरे को थामे हुए जागना"),
  ("words","hear me say what I love about you","सुनना कि मुझे तुममें क्या पसंद है","read it in a letter I wrote","मेरी लिखी चिट्ठी में पढ़ना"),
  ("us","have one long evening every week","हर हफ़्ते एक लंबी शाम मिलना","have ten short moments every day","हर दिन दस छोटे-छोटे पल मिलना"),
  ("care","be looked after when you are ill","बीमार होने पर देखभाल पाना","be left alone until you feel better","ठीक होने तक अकेला छोड़ दिया जाना"),
  ("kiss","be kissed on the forehead every morning","हर सुबह माथे पर चूमा जाना","be kissed goodbye every evening","हर शाम विदा लेते वक़्त चूमा जाना"),
  ("past","relive our first meeting","हमारी पहली मुलाक़ात दोबारा जीना","relive our best day so far","अब तक का सबसे अच्छा दिन दोबारा जीना"),
  ("play","spend a rainy day indoors together","बारिश का दिन साथ घर में बिताना","spend a clear night outside together","साफ़ रात साथ बाहर बिताना"),
  ("deep","always know what I am thinking","हमेशा जानना कि मैं क्या सोच रहा हूँ","always be surprised by me","हमेशा मुझसे चौंकते रहना"),
  ("words","be praised in front of others","दूसरों के सामने तारीफ़ पाना","be praised only when we are alone","सिर्फ़ अकेले में तारीफ़ पाना"),
  ("future","plan every trip together in detail","हर सफ़र मिलकर विस्तार से तय करना","leave with no plan at all","बिना किसी योजना के निकल पड़ना"),
  ("touch","have my hand on your back all evening","पूरी शाम मेरा हाथ तुम्हारी पीठ पर हो","have my fingers in your hair all evening","पूरी शाम मेरी उँगलियाँ तुम्हारे बालों में हों"),
  ("habits","share every meal","हर खाना साथ खाना","share every night","हर रात साथ बिताना"),
  ("funny","be laughed with about your worst habit","अपनी सबसे बुरी आदत पर साथ हँसना","never have it mentioned again","उसका ज़िक्र फिर कभी न होना"),
  ("care","get a long message every morning","हर सुबह एक लंबा संदेश मिलना","get an unexpected call every night","हर रात एक अचानक फ़ोन आना"),
  ("us","be the one who says it first","पहले कहने वाले तुम हो","be the one who hears it first","पहले सुनने वाले तुम हो"),
  ("first","remember every detail of our first day","हमारे पहले दिन की हर बात याद रहना","forget it and make a better one","उसे भूलकर उससे बेहतर दिन बनाना"),
  ("deep","be understood without explaining","बिना समझाए समझ लिया जाना","be asked about everything","हर बात पर पूछा जाना"),
  ("play","dance badly in the kitchen with me","रसोई में मेरे साथ बेढंगा नाचना","sit in silence on the terrace with me","छत पर मेरे साथ चुपचाप बैठना"),
  ("touch","get a two-hour massage from me","मुझसे दो घंटे की मालिश पाना","give me one and watch me enjoy it","मुझे देना और मुझे मज़ा लेते देखना"),
  ("future","live somewhere new together","साथ किसी नई जगह रहना","stay where all our memories are","वहीं रहना जहाँ हमारी सारी यादें हैं"),
  ("words","be told the truth every time","हर बार सच सुनना","be protected from it sometimes","कभी-कभी सच से बचा लिया जाना"),
  ("care","be surprised with a gift you never mentioned","बिना कहे मिला हुआ तोहफ़ा पाना","get exactly what you asked for","ठीक वही मिलना जो तुमने माँगा था"),
  ("habits","be woken up gently by me","मेरे हाथों धीरे से जगाया जाना","be allowed to sleep in undisturbed","बिना खलल के देर तक सोने दिया जाना"),
  ("us","have a song that is only ours","एक गाना जो सिर्फ़ हमारा हो","have a place that is only ours","एक जगह जो सिर्फ़ हमारी हो"),
  ("deep","know how our story ends","जानना कि हमारी कहानी कैसे ख़त्म होती है","find out as it happens","जैसे-जैसे हो, वैसे-वैसे जानना"),
],
'sensual': [
  ("touch","be undressed slowly by me","मेरे हाथों धीरे-धीरे निर्वस्त्र होना","undress me slowly yourself","ख़ुद मुझे धीरे-धीरे निर्वस्त्र करना"),
  ("kissing","be kissed everywhere except your mouth","होंठों को छोड़कर हर जगह चूमा जाना","be kissed only on your mouth for an hour","एक घंटे तक सिर्फ़ होंठों पर चूमा जाना"),
  ("control","be told exactly what to do","ठीक-ठीक बताया जाना कि क्या करना है","decide everything yourself","सब कुछ ख़ुद तय करना"),
  ("tease","be teased for an hour with no relief","एक घंटे तक बिना राहत के छेड़े जाना","get everything you want in ten minutes","दस मिनट में सब कुछ पा जाना"),
  ("marks","leave marks on me","मुझ पर निशान छोड़ना","wear the marks I leave on you","मेरे छोड़े निशान पहनना"),
  ("gaze","watch me undress","मुझे कपड़े उतारते देखना","be watched while you undress","कपड़े उतारते हुए देखा जाना"),
  ("sound","hear exactly what I am thinking during it","उस वक़्त सुनना कि मैं क्या सोच रहा हूँ","say exactly what you are thinking","ठीक-ठीक कहना कि तुम क्या सोच रहे हो"),
  ("touch","have my hands on you for an hour","एक घंटे तक मेरे हाथ तुम पर हों","have my mouth on you for ten minutes","दस मिनट तक मेरा मुँह तुम पर हो"),
  ("clothes","stay dressed the whole time","पूरे समय कपड़ों में रहना","be naked from the first minute","पहले मिनट से ही निर्वस्त्र रहना"),
  ("desire","be wanted loudly","ज़ोर से चाहा जाना","be wanted quietly and constantly","चुपचाप और लगातार चाहा जाना"),
  ("place","be taken on the sofa","सोफ़े पर लिया जाना","be taken against the wall","दीवार से लगाकर लिया जाना"),
  ("control","have your hands tied","अपने हाथ बँधवाना","have mine tied instead","इसके बजाय मेरे हाथ बाँधना"),
  ("tease","be brought close and stopped three times","तीन बार क़रीब लाकर रोका जाना","get there immediately with no build-up","बिना किसी तैयारी के तुरंत पहुँच जाना"),
  ("kissing","be bitten softly all over","पूरे शरीर पर हल्के से काटा जाना","be licked slowly in one place","एक ही जगह धीरे-धीरे चाटा जाना"),
  ("touch","be massaged with oil for an hour","एक घंटे तक तेल से मालिश पाना","be touched with only fingertips for an hour","एक घंटे तक सिर्फ़ उँगलियों के सिरों से छुआ जाना"),
  ("gaze","keep the lights on","बत्तियाँ जली रखना","keep them off and use your hands","बुझा देना और हाथों से काम लेना"),
  ("sound","be told what is about to happen","बताया जाना कि अब क्या होने वाला है","be surprised every time","हर बार चौंकाया जाना"),
  ("clothes","wear what I choose for you","वो पहनना जो मैं चुनूँ","choose what I wear for you","चुनना कि मैं तुम्हारे लिए क्या पहनूँ"),
  ("desire","be wanted first thing in the morning","सुबह उठते ही चाहा जाना","be wanted last thing at night","रात को सोने से ठीक पहले चाहा जाना"),
  ("control","be held still while I touch you","जब मैं तुम्हें छुऊँ तब स्थिर पकड़े जाना","be free to move however you want","जैसे चाहो वैसे हिलने की छूट होना"),
  ("marks","have a mark somewhere hidden","किसी छुपी जगह निशान होना","have one somewhere visible","किसी दिखने वाली जगह निशान होना"),
  ("place","be taken in the shower","शावर में लिया जाना","be taken on the kitchen counter","रसोई के काउंटर पर लिया जाना"),
  ("frequency","have one long night a month","महीने में एक लंबी रात","have ten short times a month","महीने में दस छोटे-छोटे मौक़े"),
  ("touch","be undressed with teeth only","सिर्फ़ दाँतों से निर्वस्त्र किया जाना","be undressed with eyes closed","आँखें बंद करके निर्वस्त्र किया जाना"),
  ("tease","make me beg","मुझसे मिन्नत करवाना","be the one begging","ख़ुद मिन्नत करना"),
],
'wild': [
  ("oral","have me use my mouth on you for an hour","एक घंटे तक मेरा मुँह तुम पर हो","use your mouth on me for an hour","एक घंटे तक अपना मुँह मुझ पर लगाना"),
  ("position","have sex in complete silence","पूरी तरह चुपचाप सेक्स करना","have sex where the neighbours can hear","ऐसी जगह सेक्स करना जहाँ पड़ोसी सुन सकें"),
  ("control","be stopped just before you orgasm, four times","ऑर्गैज़्म से ठीक पहले चार बार रोका जाना","orgasm immediately and be finished","तुरंत ऑर्गैज़्म तक पहुँचकर ख़त्म हो जाना"),
  ("oral","finish in my mouth","मेरे मुँह में पूरा होना","finish while looking at my face","मेरा चेहरा देखते हुए पूरा होना"),
  ("position","be on top the whole time","पूरे समय ऊपर रहना","be underneath the whole time","पूरे समय नीचे रहना"),
  ("control","be tied down and unable to move","बाँध दिया जाना और हिल न पाना","be free but forbidden to touch me","आज़ाद रहना पर मुझे छूने की मनाही"),
  ("frequency","have sex three times in one night","एक रात में तीन बार सेक्स करना","have it once but for three hours","एक ही बार, पर तीन घंटे तक"),
  ("place","have sex on the floor with the lights on","बत्तियाँ जलाकर फ़र्श पर सेक्स करना","have sex in the dark in the shower","अँधेरे में शावर में सेक्स करना"),
  ("oral","be licked until you cannot take it","तब तक चाटा जाना जब तक सह न सको","be sucked until you cannot take it","तब तक चूसा जाना जब तक सह न सको"),
  ("position","be taken from behind","पीछे से लिया जाना","be taken face to face","आमने-सामने लिया जाना"),
  ("sound","have me say filthy things the whole time","पूरे समय मुझसे गंदी बातें सुनना","have me stay completely silent","मुझे बिलकुल चुप रखना"),
  ("marks","be bitten hard enough to bruise","इतना ज़ोर से काटा जाना कि नील पड़ जाए","be scratched down your whole back","पूरी पीठ पर खरोंचा जाना"),
  ("control","decide when I orgasm","तय करना कि मैं कब ऑर्गैज़्म तक पहुँचूँ","have me decide when you do","मुझे तय करने देना कि तुम कब पहुँचो"),
  ("toys","use a toy on me while I watch","मुझ पर खिलौना इस्तेमाल करना और मैं देखूँ","have me use one on you while you watch","मैं तुम पर इस्तेमाल करूँ और तुम देखो"),
  ("risk","have sex somewhere we could be caught","ऐसी जगह सेक्स करना जहाँ पकड़े जा सकें","have sex somewhere completely private for a whole day","पूरी तरह एकांत जगह पूरा दिन सेक्स करना"),
  ("oral","be woken up by my mouth on you","अपने ऊपर मेरे मुँह से जागना","fall asleep right after with me still there","उसके तुरंत बाद मेरे वहीं रहते सो जाना"),
  ("position","try a position neither of us has done","ऐसी पोज़ीशन आज़माना जो हम दोनों ने कभी नहीं की","perfect the one that already works","जो पहले से काम करती है उसे और बेहतर करना"),
  ("solo","watch me touch myself","मुझे ख़ुद को छूते देखना","have me watch you","मुझे तुम्हें देखने देना"),
  ("control","be blindfolded the entire time","पूरे समय आँखें बँधी रहना","watch everything in a mirror","आईने में सब कुछ देखना"),
  ("sound","have to stay silent throughout","पूरे समय चुप रहना पड़े","be told to be as loud as possible","कहा जाए कि जितना हो सके ज़ोर से आवाज़ करो"),
  ("frequency","be wanted by me every single night","हर रात मेरी चाहत का पात्र बनना","be wanted intensely twice a week","हफ़्ते में दो बार, पर बेहद तीव्रता से"),
  ("place","have sex on a chair in the middle of the room","कमरे के बीच कुर्सी पर सेक्स करना","have sex bent over the table","मेज़ पर झुककर सेक्स करना"),
  ("oral","have me use only my tongue on you","मुझसे सिर्फ़ जीभ का इस्तेमाल करवाना","have me use only my hands","मुझसे सिर्फ़ हाथों का इस्तेमाल करवाना"),
  ("position","go slow for an hour","एक घंटे तक धीरे-धीरे चलना","go hard for fifteen minutes","पंद्रह मिनट तक ज़ोर से चलना"),
  ("control","have me do everything to you","सब कुछ मुझसे करवाना","do everything to me yourself","सब कुछ ख़ुद मुझ पर करना"),
],
}

# ===========================================================================
# BLUSH QUIZ  (category, en, hi, [(cEn,cHi) x4])
# ===========================================================================
BQ = {
'soft': [
  ("habits","What do they always do first when they get home?","घर पहुँचते ही वो सबसे पहले हमेशा क्या करते हैं?",
   [("Take their shoes off","जूते उतारते हैं"),("Check their phone","फ़ोन देखते हैं"),
    ("Drink water","पानी पीते हैं"),("Change their clothes","कपड़े बदलते हैं")]),
  ("us","What would they say is the best thing about us?","उनके हिसाब से हम दोनों में सबसे अच्छी बात क्या है?",
   [("How easy it is","कि सब कितना आसान है"),("How much we laugh","कि हम कितना हँसते हैं"),
    ("How honest we are","कि हम कितने सच्चे हैं"),("How safe it feels","कि कितना सुरक्षित लगता है")]),
  ("care","How do they most want to be comforted when upset?","परेशान होने पर वो सबसे ज़्यादा कैसे सँभाला जाना चाहते हैं?",
   [("Held without talking","बिना बोले थामा जाना"),("Talked through it","बात करके सुलझाना"),
    ("Distracted completely","पूरी तरह ध्यान बँटाना"),("Left alone for a while","थोड़ी देर अकेला छोड़ा जाना")]),
  ("words","Which compliment would land best with them?","उन्हें कौन सी तारीफ़ सबसे ज़्यादा छू जाएगी?",
   [("You are kind","तुम दयालु हो"),("You are funny","तुम मज़ेदार हो"),
    ("You are beautiful","तुम सुंदर हो"),("You are dependable","तुम पर भरोसा किया जा सकता है")]),
  ("play","What would they choose for a free Sunday?","खाली रविवार के लिए वो क्या चुनेंगे?",
   [("Sleep all morning","पूरी सुबह सोना"),("Go somewhere new","कहीं नई जगह जाना"),
    ("Cook something slowly","आराम से कुछ पकाना"),("See friends","दोस्तों से मिलना")]),
  ("habits","What is their most predictable habit?","उनकी सबसे पहचानी जा सकने वाली आदत क्या है?",
   [("Always late by ten minutes","हमेशा दस मिनट देर"),("Re-reading messages","मैसेज दोबारा पढ़ना"),
    ("Losing their keys","चाबियाँ खोना"),("Overordering food","ज़्यादा खाना मँगाना")]),
  ("deep","What do they worry about most, honestly?","सच में वो सबसे ज़्यादा किस बात की चिंता करते हैं?",
   [("Money","पैसे की"),("Their family","अपने परिवार की"),
    ("Losing you","तुम्हें खोने की"),("Not doing enough","काफ़ी न कर पाने की")]),
  ("first","What did they think of you on day one?","पहले दिन उन्होंने तुम्हारे बारे में क्या सोचा था?",
   [("Too quiet","बहुत चुप"),("Too much","हद से ज़्यादा"),
    ("Interesting","दिलचस्प"),("Not their type","उनके टाइप के नहीं")]),
  ("care","What small thing makes their whole day better?","कौन सी छोटी बात उनका पूरा दिन बेहतर कर देती है?",
   [("A good cup of tea","एक अच्छी चाय"),("A message from you","तुम्हारा एक मैसेज"),
    ("Finishing a task","कोई काम पूरा होना"),("Being told well done","शाबाशी मिलना")]),
  ("future","Where do they actually want to live?","असल में वो कहाँ रहना चाहते हैं?",
   [("Near the sea","समंदर के पास"),("In the hills","पहाड़ों में"),
    ("In a big city","बड़े शहर में"),("Wherever you are","जहाँ तुम हो")]),
],
'sensual': [
  ("touch","Where do they most want to be touched first?","वो सबसे पहले कहाँ छुआ जाना चाहते हैं?",
   [("The back of the neck","गर्दन के पीछे"),("The inner thigh","जाँघ के अंदर"),
    ("The lower back","कमर के नीचे"),("The stomach","पेट पर")]),
  ("kissing","What kind of kiss do they actually prefer?","उन्हें असल में किस तरह का चुंबन पसंद है?",
   [("Slow and long","धीमा और लंबा"),("Hard and sudden","ज़ोरदार और अचानक"),
    ("Barely touching","बस छूता हुआ"),("With teeth involved","दाँतों के साथ")]),
  ("clothes","What do they most like seeing you in?","तुम्हें किसमें देखना उन्हें सबसे ज़्यादा पसंद है?",
   [("Their shirt","अपनी शर्ट में"),("Nothing at all","बिलकुल कुछ नहीं"),
    ("Something formal","कुछ औपचारिक"),("Whatever you sleep in","जो तुम सोते वक़्त पहनते हो")]),
  ("control","Which do they actually want?","असल में वो क्या चाहते हैं?",
   [("To be told what to do","कि उन्हें बताया जाए"),("To do the telling","कि वो बताएँ"),
    ("To take turns","कि बारी-बारी हो"),("To not decide at all","कि तय ही न करना पड़े")]),
  ("tease","How long can they be teased before they break?","कितनी देर छेड़े जाने पर वो टूट जाते हैं?",
   [("Under a minute","एक मिनट से कम"),("About five minutes","लगभग पाँच मिनट"),
    ("Fifteen minutes","पंद्रह मिनट"),("They never break first","वो कभी पहले नहीं टूटते")]),
  ("gaze","What do they look at first when you undress?","जब तुम कपड़े उतारते हो तो वो पहले क्या देखते हैं?",
   [("Your face","तुम्हारा चेहरा"),("Your chest","तुम्हारा सीना"),
    ("Your hips","तुम्हारे कूल्हे"),("Your hands","तुम्हारे हाथ")]),
  ("marks","How do they feel about marks the next day?","अगले दिन निशानों के बारे में वो क्या सोचते हैं?",
   [("Love them","बहुत पसंद"),("Hide them carefully","सावधानी से छुपाते हैं"),
    ("Secretly proud","चुपके से गर्व"),("Prefer none","कोई न हो तो बेहतर")]),
  ("sound","What sound of yours do they like most?","तुम्हारी कौन सी आवाज़ उन्हें सबसे ज़्यादा पसंद है?",
   [("Your breathing changing","तुम्हारी साँस का बदलना"),("Their name","उनका नाम"),
    ("A quiet gasp","हल्की सिसकी"),("Anything at all","कुछ भी हो")]),
  ("desire","When are they most likely to want you?","वो तुम्हें सबसे ज़्यादा कब चाहते हैं?",
   [("First thing in the morning","सुबह उठते ही"),("Late at night","देर रात"),
    ("Right after a shower","नहाने के तुरंत बाद"),("When you are busy","जब तुम व्यस्त हो")]),
  ("place","Where outside the bedroom do they want you most?","बेडरूम के बाहर वो तुम्हें सबसे ज़्यादा कहाँ चाहते हैं?",
   [("The shower","शावर में"),("The sofa","सोफ़े पर"),
    ("The kitchen","रसोई में"),("A car","गाड़ी में")]),
],
'wild': [
  ("position","Which position do they actually enjoy most?","असल में उन्हें कौन सी पोज़ीशन सबसे ज़्यादा पसंद है?",
   [("On top, facing you","ऊपर, तुम्हारी तरफ़ मुँह करके"),("On their back, legs up","पीठ के बल, टाँगें ऊपर"),
    ("From behind, kneeling","घुटनों के बल, पीछे से"),("Standing against a wall","दीवार से लगकर खड़े-खड़े")]),
  ("oral","Where do they most want to finish?","वो सबसे ज़्यादा कहाँ पूरा होना चाहते हैं?",
   [("Inside you","तुम्हारे अंदर"),("In your mouth","तुम्हारे मुँह में"),
    ("On your chest","तुम्हारे सीने पर"),("Wherever you say","जहाँ तुम कहो")]),
  ("control","What do they want you to do when they say stop?","जब वो रुकने को कहें तो वो क्या चाहते हैं तुम करो?",
   [("Stop immediately","तुरंत रुक जाओ"),("Slow down only","सिर्फ़ धीरे हो जाओ"),
    ("Keep going","चालू रखो"),("Ask them again","फिर से पूछो")]),
  ("oral","How do they prefer to be licked?","उन्हें कैसे चाटा जाना पसंद है?",
   [("Slow circles","धीमे गोल घुमाव"),("Fast and steady","तेज़ और लगातार"),
    ("With fingers too","साथ में उँगलियाँ भी"),("Changing constantly","लगातार बदलते हुए")]),
  ("solo","What do they think about when alone?","अकेले में वो किसके बारे में सोचते हैं?",
   [("A memory of you","तुम्हारी कोई याद"),("Something you have not done","जो तुमने किया नहीं"),
    ("Being watched","देखे जाने के बारे में"),("Not being in control","नियंत्रण में न होने के बारे में")]),
  ("marks","How rough do they actually want it?","असल में वो कितना सख़्त चाहते हैं?",
   [("Much rougher than now","अभी से कहीं ज़्यादा"),("Exactly as now","बिलकुल अभी जैसा"),
    ("Rough then gentle","पहले सख़्त फिर नरम"),("Depends on the day","दिन पर निर्भर")]),
  ("toys","Which would they say yes to first?","वो सबसे पहले किसके लिए हाँ कहेंगे?",
   [("A vibrator","वाइब्रेटर"),("Something to tie with","बाँधने के लिए कुछ"),
    ("A blindfold","आँखों की पट्टी"),("Nothing, just hands","कुछ नहीं, बस हाथ")]),
  ("risk","How do they feel about being heard?","सुने जाने के बारे में वो क्या सोचते हैं?",
   [("Terrified","बहुत डरे हुए"),("Secretly likes it","चुपके से पसंद"),
    ("Does not care","परवाह नहीं"),("Wants it, will not say","चाहते हैं, कहेंगे नहीं")]),
  ("frequency","How often would they want it if nothing stopped them?","अगर कुछ न रोके तो वो कितनी बार चाहेंगे?",
   [("Every day","हर दिन"),("A few times a week","हफ़्ते में कुछ बार"),
    ("Twice a day","दिन में दो बार"),("Less than you think","तुम्हारी सोच से कम")]),
  ("desire","What have they wanted but never asked for?","उन्होंने क्या चाहा पर कभी माँगा नहीं?",
   [("To be in control","नियंत्रण में रहना"),("To give up control","नियंत्रण छोड़ देना"),
    ("Something much slower","कुछ बहुत धीमा"),("Something much rougher","कुछ बहुत सख़्त")]),
],
}


def main():
    # ------------------------------------------------------------------ WYR
    p = 'content/would-you-rather.json'
    d = json.load(open(p, encoding='utf-8'))
    for band, items in WYR.items():
        arr = d['bands'][band]
        seen = {i['optionA']['en'].strip().lower() for i in arr}
        n0 = len(arr)
        for cat, ae, ah, be, bh in items:
            if ae.strip().lower() in seen:
                continue
            seen.add(ae.strip().lower())
            arr.append({
                "id": f"wyr-{band}-{len(arr) + 1:03d}", "band": band, "category": cat,
                "optionA": {"en": ae, "hi": ah},
                "optionB": {"en": be, "hi": bh},
            })
        print(f"  wyr {band:8s} {n0} -> {len(arr)}")
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

    # ------------------------------------------------------------------- BQ
    p = 'content/blush-quiz.json'
    d = json.load(open(p, encoding='utf-8'))
    for band, items in BQ.items():
        arr = d['bands'][band]
        seen = {i['en'].strip().lower() for i in arr}
        n0 = len(arr)
        for cat, en, hi, choices in items:
            if en.strip().lower() in seen:
                continue
            assert len(choices) == 4, en
            seen.add(en.strip().lower())
            arr.append({
                "id": f"bq-{band}-{len(arr) + 1:03d}", "band": band, "category": cat,
                "en": en, "hi": hi,
                "choices": [{"en": ce, "hi": ch} for ce, ch in choices],
            })
        print(f"  bq  {band:8s} {n0} -> {len(arr)}")
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)


if __name__ == '__main__':
    main()
