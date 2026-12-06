# -*- coding: utf-8 -*-
"""
expand_hi2.py — the remaining 221 telegraphic Hindi lines, written out in full.

Continues expand_hi.py. Same fault, wider net: the Hindi was written as a
headline with words removed, so it is not a sentence and does not parse.

    EN  Would they want you to leave the room for thirty seconds?
    HI  तीस सेकंड कमरा छोड़ो?              <- "thirty second room leave?"
    now क्या वो चाहेंगे कि तुम तीस सेकंड के लिए कमरे से बाहर चले जाओ?

    EN  Ankle on your shoulder or calf around your waist?
    HI  टखना कंधे या पिंडली कमर?           <- four nouns, no verb
    now उनका टखना तुम्हारे कंधे पर हो या उनकी पिंडली तुम्हारी कमर के इर्द-गिर्द?

Every line below is a complete Hindi sentence with subject, object and verb.
Where the English was itself vague, the Hindi says the concrete thing rather
than mirroring the vagueness.

Idempotent. Run: python3 scripts/content/expand_hi2.py
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CONTENT = os.path.join(ROOT, 'content')

HI = {
# ============================== BLUSH QUIZ: soft ==============================
"How would they want good night to sound?": "वो चाहेंगे कि गुड नाइट किस अंदाज़ में कहा जाए?",
"How would they want you to say their name?": "वो चाहेंगे कि तुम उनका नाम किस तरह पुकारो?",
"What would they do with a shared blanket?": "एक ही कंबल दोनों के बीच हो तो वो क्या करेंगे?",
"What would they do if it started raining?": "अगर अचानक बारिश शुरू हो जाए तो वो क्या करेंगे?",
"What would they do with unread messages?": "बिना पढ़े पड़े मैसेज का वो क्या करते हैं?",
"What would they do at 2 a.m. if awake?": "अगर रात दो बजे नींद न आए तो वो क्या करेंगे?",
"How would they handle being late together?": "अगर तुम दोनों साथ में लेट हो जाओ तो वो कैसे सँभालेंगे?",
"What would they do with one umbrella?": "अगर दोनों के पास सिर्फ़ एक छाता हो तो वो क्या करेंगे?",
"What would they do after a long call with family?": "परिवार से लंबी बात करने के बाद वो क्या करते हैं?",
"How would they treat a shared playlist?": "दोनों की साझा प्लेलिस्ट के साथ वो कैसा बर्ताव करेंगे?",
"How would they describe us to a stranger in one word?": "किसी अजनबी को वो हम दोनों के रिश्ते को एक शब्द में कैसे बताएँगे?",
"Where would they want our next ordinary date?": "वो चाहेंगे कि हमारी अगली आम सी डेट कहाँ हो?",
"What would they keep if we could keep one thing?": "अगर हम सिर्फ़ एक चीज़ रख सकें तो वो क्या रखना चाहेंगे?",
"Where would they want to be in five ordinary years?": "पाँच साधारण सालों के बाद वो खुद को कहाँ देखना चाहेंगे?",
"What would they call our kind of love in one word?": "हमारे जैसे प्यार को वो एक शब्द में क्या नाम देंगे?",

# ============================ BLUSH QUIZ: sensual =============================
"What look from you would they take as come here?": "तुम्हारी कौन सी नज़र को वो 'इधर आओ' समझेंगे?",
"Would they rather the door locked first or a kiss first?": "वो चाहेंगे कि पहले दरवाज़ा बंद हो या पहले किस?",
"How would they want to be pulled closer?": "वो चाहेंगे कि तुम उन्हें किस तरह अपने पास खींचो?",
"What would they want you to notice without being told?": "वो चाहेंगे कि तुम बिना बताए उनकी कौन सी बात नोटिस कर लो?",
"Where would they want a hidden touch at dinner?": "डिनर की मेज़ पर वो चाहेंगे कि तुम उन्हें चुपके से कहाँ छुओ?",
"Would they rather be wanted in the morning or at night?": "वो चाहेंगे कि तुम उन्हें सुबह चाहो या रात में?",
"How would they want a weekday want to happen?": "हफ़्ते के आम दिन में वो चाहेंगे कि शुरुआत किस तरह हो?",
"Would they want you to stay dressed a little longer?": "क्या वो चाहेंगे कि तुम थोड़ी देर और कपड़े पहने रहो?",
"What would they want instead of a full kiss at first?": "शुरुआत में पूरे किस की जगह वो क्या चाहेंगे?",
"How obvious would they want their wanting to be?": "वो चाहेंगे कि उनकी चाहत कितनी साफ़ दिखाई दे?",
"Would they want a hand under the shirt or over it first?": "वो चाहेंगे कि पहले हाथ शर्ट के नीचे जाए या ऊपर से ही रहे?",
"Where would they want your hand in a cinema?": "सिनेमा हॉल में वो तुम्हारा हाथ कहाँ रखा चाहेंगे?",
"How would they want their neck touched?": "वो चाहेंगे कि उनकी गर्दन किस तरह छुई जाए?",
"Where would they want a thumb instead of a kiss?": "किस की जगह वो चाहेंगे कि तुम्हारा अंगूठा कहाँ फिरे?",
"Where would they want your chest against them?": "वो चाहेंगे कि तुम्हारा सीना उनके शरीर के किस हिस्से से सटे?",
"How long should a hand stay on their thigh?": "उनकी जाँघ पर तुम्हारा हाथ कितनी देर टिका रहना चाहिए?",
"Where would they want a line drawn with one finger?": "वो चाहेंगे कि तुम एक उँगली से लकीर कहाँ खींचो?",
"Would they want to sit in your lap without a word?": "क्या वो बिना एक शब्द बोले तुम्हारी गोद में बैठना चाहेंगे?",
"Where would they want warmth from your palms?": "वो चाहेंगे कि तुम्हारी हथेलियों की गरमाहट कहाँ महसूस हो?",
"How would they want their lower lip touched?": "वो चाहेंगे कि उनका निचला होंठ किस तरह छुआ जाए?",
"Would they want your hand in a back pocket?": "क्या वो चाहेंगे कि तुम्हारा हाथ उनकी पिछली जेब में रहे?",
"How would they want their pulse touched?": "वो चाहेंगे कि उनकी कलाई की नब्ज़ किस तरह छुई जाए?",
"Would they rather your palm or your fingertips?": "उन्हें तुम्हारी पूरी हथेली पसंद आएगी या सिर्फ़ उँगलियों के पोर?",
"Where would they want you when they cook?": "जब वो खाना बना रहे हों, तब वो तुम्हें कहाँ खड़ा देखना चाहेंगे?",
"Would they want you to sit farther on purpose?": "क्या वो चाहेंगे कि तुम जानबूझकर थोड़ा दूर बैठो?",
"Would they want a countdown before a kiss?": "क्या वो चाहेंगे कि किस से पहले तुम उल्टी गिनती गिनो?",
"What should you take instead of a kiss?": "किस की जगह तुम्हें उनसे क्या लेना चाहिए?",
"Would they want you to leave the room for thirty seconds?": "क्या वो चाहेंगे कि तुम तीस सेकंड के लिए कमरे से बाहर चले जाओ?",
"Would they want music louder so you have to get closer?": "क्या वो चाहेंगे कि गाना तेज़ हो ताकि बात करने के लिए तुम्हें पास आना पड़े?",
"Would they like a note instead of a touch, once?": "क्या एक बार छूने की जगह उन्हें एक लिखा हुआ नोट अच्छा लगेगा?",
"Would they want you to start a kiss and stop?": "क्या वो चाहेंगे कि तुम किस शुरू करके बीच में रुक जाओ?",
"Would they rather a look across the table or a note under the plate?": "उन्हें मेज़ के उस पार से एक नज़र अच्छी लगेगी या प्लेट के नीचे रखा नोट?",
"Would they want you to play with a zipper and stop?": "क्या वो चाहेंगे कि तुम ज़िप से खेलो और फिर रुक जाओ?",
"Would they want the lights on while a layer goes?": "जब एक कपड़ा उतरे, तब क्या वो चाहेंगे कि लाइट जली रहे?",
"Would they want to keep a necklace or chain on?": "क्या वो चाहेंगे कि उनका हार या चेन पहना ही रहे?",
"Would they want a zipper halfway on purpose?": "क्या वो चाहेंगे कि ज़िप जानबूझकर आधी खुली छोड़ दी जाए?",
"How would they want you to change in front of them?": "वो चाहेंगे कि तुम उनके सामने किस तरह कपड़े बदलो?",
"Would they want their watch off or left on?": "क्या वो चाहेंगे कि उनकी घड़ी उतर जाए या पहनी रहे?",
"Would they want you to dress them again after a kiss?": "क्या वो चाहेंगे कि किस के बाद तुम उन्हें दोबारा कपड़े पहनाओ?",
"Would they want a collar left open?": "क्या वो चाहेंगे कि शर्ट का कॉलर खुला छोड़ दिया जाए?",
"What should you do with their shirt after it is off?": "उनकी शर्ट उतरने के बाद तुम्हें उसका क्या करना चाहिए?",
"Would they want one clothing swap for ten minutes?": "क्या वो चाहेंगे कि दस मिनट के लिए तुम दोनों एक-एक कपड़ा आपस में बदल लो?",
"Would they rather buttons or a zipper tonight?": "आज रात उन्हें बटन वाले कपड़े पसंद आएँगे या ज़िप वाले?",
"What should you ask them to take off while looking at you?": "तुम्हें उनसे क्या उतारने को कहना चाहिए, वो भी तुम्हारी आँखों में देखते हुए?",
"Would they want perfume before or after a layer comes off?": "वो चाहेंगे कि परफ़्यूम कपड़ा उतरने से पहले लगे या बाद में?",
"Where would they want tonight to start?": "वो चाहेंगे कि आज रात की शुरुआत घर के किस हिस्से से हो?",
"Where would they want a kitchen moment?": "रसोई में वो चाहेंगे कि तुम उन्हें कहाँ पकड़ो?",
"Would they want a mirror in the room or not?": "क्या वो चाहेंगे कि कमरे में आईना हो या नहीं?",
"Would they want a shared hoodie on the sofa?": "क्या वो चाहेंगे कि सोफ़े पर तुम दोनों एक ही हुडी में बैठो?",
"Would they want early still-sleepy closeness or late wide awake?": "वो सुबह अधूरी नींद में पास आना चाहेंगे या देर रात पूरी तरह जागकर?",
"Where would they want a blanket fort tonight?": "आज रात वो कंबल का किला घर में कहाँ बनाना चाहेंगे?",
"Would they want you distracting them while they cook?": "क्या वो चाहेंगे कि खाना बनाते वक्त तुम उन्हें छेड़कर उनका ध्यान भटकाओ?",
"Would they want you to stop a kiss first?": "क्या वो चाहेंगे कि किस पहले तुम रोको?",
"What should a collarbone kiss mean to them?": "उनकी हँसली पर किया गया किस उनके लिए क्या मायने रखना चाहिए?",
"Would they want to be kissed while still talking?": "क्या वो चाहेंगे कि बात करते-करते ही उन्हें किस कर लिया जाए?",
"How should you come back after pulling away?": "पीछे हटने के बाद तुम्हें किस तरह वापस उनके पास आना चाहिए?",
"Would they want a kiss on the smile until it becomes a sigh?": "क्या वो चाहेंगे कि तुम उनकी मुस्कान को तब तक चूमो जब तक वो गहरी साँस में न बदल जाए?",
"Where would they want the first kiss of the night?": "वो चाहेंगे कि रात का पहला किस उनके शरीर के किस हिस्से पर हो?",
"Would they want you to kiss along the shirt buttons?": "क्या वो चाहेंगे कि तुम शर्ट के बटनों की लकीर के साथ-साथ किस करते जाओ?",
"What should you do after kissing their throat?": "उनका गला चूमने के बाद तुम्हें क्या करना चाहिए?",
"Would they rather many tiny kisses or one long one?": "उन्हें कई छोटे-छोटे किस पसंद आएँगे या एक लंबा वाला?",
"Would they want a night with no clock?": "क्या वो ऐसी रात चाहेंगे जिसमें कोई घड़ी न देखी जाए?",
"Would they pick kitchen, shower, or couch in their head lately?": "पिछले कुछ दिनों में उनके मन में रसोई थी, शॉवर था या सोफ़ा?",
"What should you ask them to describe, setting or feeling?": "तुम्हें उनसे क्या बताने को कहना चाहिए, जगह या एहसास?",
"How quiet should you say their name?": "तुम्हें उनका नाम कितनी धीमी आवाज़ में लेना चाहिए?",
"What should you say while kissing their shoulder?": "उनका कंधा चूमते वक्त तुम्हें क्या कहना चाहिए?",
"Would they want you to narrate or go quiet?": "क्या वो चाहेंगे कि तुम बोलते रहो या बिल्कुल चुप हो जाओ?",
"Would they want you to keep talking during a kiss?": "क्या वो चाहेंगे कि किस के दौरान भी तुम बोलते रहो?",
"Would they want one dirty compliment or one sweet?": "उन्हें एक बेबाक तारीफ़ चाहिए या एक प्यारी वाली?",
"What should you ask next, where or when?": "तुम्हें आगे क्या पूछना चाहिए, कहाँ या कब?",
"Would they want you to repeat after them?": "क्या वो चाहेंगे कि वो जो कहें, तुम उसे दोहराओ?",
"Would they want you to describe last time or tonight?": "क्या वो चाहेंगे कि तुम पिछली बार के बारे में बताओ या आज रात के बारे में?",

# ============================== BLUSH QUIZ: wild ==============================
"Where would they want you to finish?": "वो चाहेंगे कि तुम्हारा ऑर्गैज़्म कहाँ हो?",
"Would they want to be filled until they cannot think?": "क्या वो चाहेंगे कि सेक्स इतना गहरा हो कि उनसे सोचा भी न जाए?",
"Should you keep going after they already came?": "उनका ऑर्गैज़्म हो जाने के बाद भी क्या तुम्हें जारी रखना चाहिए?",
"Would they want filthy talk while you are still inside?": "क्या वो चाहेंगे कि सेक्स के दौरान तुम बेबाक बातें करते रहो?",
"Should you come without warning to watch their face?": "क्या तुम्हें बिना बताए ऑर्गैज़्म तक पहुँचना चाहिए, सिर्फ़ उनका चेहरा देखने के लिए?",
"What would they want your voice alone to do?": "वो चाहेंगे कि सिर्फ़ तुम्हारी आवाज़ से उन्हें क्या महसूस हो?",
"Would they want you inside before the door is locked?": "क्या वो चाहेंगे कि दरवाज़ा बंद होने से पहले ही सेक्स शुरू हो जाए?",
"What should you do with their legs when they want you?": "जब उन्हें तुम्हारी चाहत हो, तब तुम्हें उनकी टाँगों के साथ क्या करना चाहिए?",
"Would they want you to stay ready while they finish a thought?": "क्या वो चाहेंगे कि उनकी बात पूरी होने तक तुम तैयार खड़े रहो?",
"Would they want you to use them the way they thought all day?": "क्या वो चाहेंगे कि तुम उनके साथ ठीक वैसे सेक्स करो जैसा उन्होंने दिन भर सोचा है?",
"Would they want you to pull them down by the belt?": "क्या वो चाहेंगे कि तुम उनकी बेल्ट पकड़कर उन्हें अपनी ओर खींचो?",
"What would they want you to say when they are close?": "जब वो ऑर्गैज़्म के करीब हों, तब वो चाहेंगे कि तुम क्या कहो?",
"Would they want their hands above their head?": "क्या वो चाहेंगे कि उनके हाथ सिर के ऊपर पकड़े रहें?",
"Should they ask first or take the lead from the first kiss?": "क्या उन्हें पहले पूछना चाहिए, या पहले किस से ही कमान अपने हाथ ले लेनी चाहिए?",
"Would they want a light hand on their throat?": "क्या वो चाहेंगे कि तुम्हारा हाथ हल्के से उनके गले पर हो?",
"Would they want to stay on their knees until you say up?": "क्या वो चाहेंगे कि जब तक तुम उठने को न कहो, वो घुटनों पर रहें?",
"Would they want their wrists pinned gently?": "क्या वो चाहेंगे कि उनकी कलाइयाँ हल्के से दबाकर पकड़ी जाएँ?",
"Would they want one rule for the rest of the night?": "क्या वो चाहेंगे कि बाकी रात के लिए एक नियम तय हो जाए?",
"Would they want you to take the lead from the first kiss?": "क्या वो चाहेंगे कि पहले किस से ही कमान तुम्हारे हाथ में आ जाए?",
"Should they stay dressed from the waist if they want control?": "अगर कमान उनके हाथ हो, तो क्या उन्हें कमर के नीचे कपड़े पहने रहने चाहिए?",
"Would they want you to use their mouth first tonight?": "क्या वो चाहेंगे कि आज रात सबसे पहले उनका मुँह इस्तेमाल हो?",
"How should a safe word be treated tonight?": "आज रात सुरक्षित शब्द के साथ कैसा बर्ताव होना चाहिए?",
"Should they stay on top so you can watch, or under?": "क्या उन्हें ऊपर रहना चाहिए ताकि तुम देख सको, या नीचे?",
"Would they want you to set the pace with their hips held still?": "क्या वो चाहेंगे कि तुम उनके कूल्हे थामकर रफ़्तार खुद तय करो?",
"Would they want you from behind against the wall?": "क्या वो चाहेंगे कि दीवार के सहारे झुककर तुम पीछे से सेक्स करो?",
"On top so they can watch everything?": "क्या वो ऊपर रहना चाहेंगे ताकि सब कुछ देख सकें?",
"Would they want to be kept on their stomach?": "क्या वो चाहेंगे कि उन्हें पेट के बल लिटाकर रखा जाए?",
"Would they want you to lift them even a little?": "क्या वो चाहेंगे कि तुम उन्हें थोड़ा सा भी ऊपर उठाओ?",
"Keep them seated or keep them standing?": "उन्हें बैठाकर सेक्स करना चाहिए या खड़ा रखकर?",
"Ankle on your shoulder or calf around your waist?": "उनका टखना तुम्हारे कंधे पर हो या उनकी पिंडली तुम्हारी कमर के इर्द-गिर्द?",
"Would they want to stay in one position until it hurts a little?": "क्या वो चाहेंगे कि एक ही पोज़ीशन में तब तक रहें जब तक हल्का दर्द न होने लगे?",
"Should you stay inside a little longer just to hold them?": "क्या तुम्हें सिर्फ़ उन्हें बाँहों में रखने के लिए थोड़ी देर और जुड़े रहना चाहिए?",
"Would they want your forehead against theirs the whole time?": "क्या वो चाहेंगे कि पूरे समय तुम्हारा माथा उनके माथे से सटा रहे?",
"Do they want to cry if it comes, or laugh?": "अगर भावना उमड़ आए तो वो रोना चाहेंगे या हँसना?",
"Would they want thank you whispered after, still close?": "क्या वो चाहेंगे कि बाद में पास लेटे हुए तुम धीरे से शुक्रिया कहो?",
"Share what felt like home, or what felt like too much?": "वो ये बताएँ कि क्या अपनापन लगा, या ये कि क्या ज़रूरत से ज़्यादा लगा?",
"Stay and breathe together after you finish?": "क्या ऑर्गैज़्म के बाद साथ लेटकर एक साथ साँस लेनी चाहिए?",
"Would they want you to see them after, messy and honest?": "क्या वो चाहेंगे कि बाद में तुम उन्हें बिखरे और बिल्कुल सच्चे रूप में देखो?",
"Would they want you to lick them clean after?": "क्या वो चाहेंगे कि बाद में तुम उन्हें जीभ से साफ़ करो?",
"Should they hold your hair while you work?": "जब तुम मुँह इस्तेमाल कर रहे हो, तब क्या उन्हें तुम्हारे बाल पकड़ने चाहिए?",
"Would they want the idea of being walked in on, by nobody?": "क्या उन्हें सिर्फ़ यह ख्याल पसंद आएगा कि कोई आ सकता है, भले असल में कोई न आए?",
"Would they want a night where you do not check the time?": "क्या वो ऐसी रात चाहेंगे जिसमें तुम एक बार भी घड़ी न देखो?",
"Every time you shower together, or only when you miss them?": "हर बार जब तुम साथ नहाओ, या सिर्फ़ तब जब उनकी याद आए?",
"Keep making that sound they made last time?": "क्या वो वही आवाज़ दोबारा निकालें जो पिछली बार निकाली थी?",

# ================================== DARE ME ===================================
"Give them a warm hug from behind for thirty seconds.": "पीछे से जाकर उन्हें तीस सेकंड तक कसकर गले लगाओ।",
"Press your shoulder against theirs and stay there.": "अपना कंधा उनके कंधे से सटाओ और वैसे ही टिके रहो।",
"Pat the seat next to you until they move closer.": "अपने बगल वाली सीट थपथपाते रहो जब तक वो पास आकर न बैठ जाएँ।",
"Sit back to back and match their breathing.": "पीठ से पीठ सटाकर बैठो और अपनी साँस उनकी साँस से मिलाओ।",
"Press your forehead to theirs and stay quiet.": "अपना माथा उनके माथे से लगाओ और चुपचाप वैसे ही रहो।",
"Walk across the room like you are on a runway.": "कमरे के एक सिरे से दूसरे सिरे तक ऐसे चलो जैसे फ़ैशन शो के रैंप पर हो।",
"Kiss their temple while they are looking at their phone.": "जब वो फ़ोन देख रहे हों, तब उनकी कनपटी पर किस करो।",
"Bring them a glass of water and wait until they drink.": "उनके लिए पानी का गिलास लाओ और तब तक खड़े रहो जब तक वो पी न लें।",
"Sit with them in silence for one minute on purpose.": "जानबूझकर एक मिनट तक उनके साथ बिना कुछ बोले बैठे रहो।",
"Kiss along the line of their shirt, button by button.": "उनकी शर्ट के एक-एक बटन के साथ-साथ ऊपर से नीचे तक किस करते जाओ।",
"Kiss their throat while they swallow.": "जब वो कुछ निगलें, ठीक उसी वक्त उनका गला चूमो।",
"Warm your hands, then put them on their stomach over the shirt.": "अपने हाथ रगड़कर गर्म करो, फिर शर्ट के ऊपर से उनके पेट पर रखो।",
"Rest your forehead on theirs and breathe together for one minute.": "अपना माथा उनके माथे पर टिकाओ और एक मिनट तक साथ में साँस लो।",
"Hold their hip while they walk past you.": "जब वो तुम्हारे पास से गुज़रें, तब उनका कूल्हा पकड़ लो।",
"Hold their waist from behind while they wash a cup.": "जब वो कप धो रहे हों, तब पीछे से जाकर उनकी कमर पकड़ लो।",
"Almost kiss them, then kiss their cheek instead.": "किस करने जितने पास जाओ, फिर होंठों के बजाय उनका गाल चूम लो।",
"Fold their shirt after you take it off.": "उनकी शर्ट उतारने के बाद उसे तह करके रख दो।",
"Untie or unlace something they are wearing.": "उन्होंने जो पहना है, उसकी कोई एक गाँठ या फीता खोलो।",
"Say you have been thinking about their collarbone all day.": "उनसे कहो कि तुम दिन भर उनकी हँसली के बारे में सोचते रहे हो।",
"Ask them to hold still while you kiss their neck.": "उनसे कहो कि बिल्कुल स्थिर रहें, और फिर उनकी गर्दन चूमो।",
"Find yesterday's faded mark if there is one and kiss it.": "अगर कल का कोई मिटता हुआ निशान बचा हो तो उसे ढूँढकर चूमो।",
"Ask them to tell you where they want your mouth.": "उनसे पूछो कि वो तुम्हारा मुँह अपने शरीर पर कहाँ चाहते हैं।",
"Tell them to stay dressed from the waist if they want control.": "उनसे कहो कि अगर कमान उनके हाथ चाहिए तो कमर के नीचे कपड़े पहने रहें।",
"Wake them with your mouth already on them.": "उन्हें जगाओ, लेकिन जगाने से पहले ही अपना मुँह उनके शरीर पर लगा दो।",
"Use ice, then your mouth, on the same spot.": "एक ही जगह पर पहले बर्फ़ फिराओ, फिर वहीं अपना मुँह लगाओ।",
"Hum around them just to feel them twitch.": "उन पर मुँह लगाए हुए गुनगुनाओ, ताकि तुम्हें उनकी सिहरन महसूस हो।",
"Talk with your mouth busy, just a muffled yes.": "मुँह इस्तेमाल करते हुए ही बोलो, बस एक दबी हुई 'हाँ'।",
"Lie on your side and pull them in tight.": "करवट लेकर लेटो और उन्हें कसकर अपनी ओर खींच लो।",
"Pull away from a kiss when they chase your mouth.": "जब वो किस के लिए आगे बढ़ें, ठीक उसी वक्त पीछे हट जाओ।",
"Slide a hand between you while they are still inside.": "सेक्स के दौरान ही अपना एक हाथ दोनों के बीच ले जाओ।",
"Hold them after they come until they twitch again.": "उनके ऑर्गैज़्म के बाद उन्हें तब तक थामे रखो जब तक वो दोबारा न सिहर उठें।",
"Wrap a hand around them and match their breathing.": "अपना एक हाथ उनके चारों ओर लपेटो और अपनी साँस उनकी साँस से मिलाओ।",
"Keep a steady rhythm for one whole song.": "पूरे एक गाने भर एक ही रफ़्तार बनाए रखो।",
"Pull them into a fitting room for a kiss, then more if it is empty.": "उन्हें फ़िटिंग रूम में खींचकर किस करो, और अगर आसपास कोई न हो तो आगे बढ़ो।",
"Say their name when you come, on purpose.": "अपने ऑर्गैज़्म के वक्त जानबूझकर उनका नाम लो।",
"Kiss a bruise you left the night before, if there is one.": "अगर कल रात का छोड़ा हुआ कोई निशान बचा हो तो उसे चूमो।",
"Keep the heels or shoes on as a joke if they are wearing them.": "अगर उन्होंने हील या जूते पहने हैं तो मज़ाक में उन्हें पहने ही रहने दो।",

# ================================ TRUTH OR TEASE ==============================
"What kind of hug do you want when you have had a long day?": "लंबे थका देने वाले दिन के बाद तुम्हें किस तरह का गले लगना चाहिए?",
"Do you like sitting so our knees stay touching?": "क्या तुम्हें ऐसे बैठना पसंद है कि हमारे घुटने आपस में छूते रहें?",
"Press your forehead to mine and stay there.": "अपना माथा मेरे माथे से लगाओ और वैसे ही टिके रहो।",
"Do you want me closer when we watch something or more space?": "जब हम कुछ देख रहे हों, तब तुम मुझे और पास चाहते हो या थोड़ी जगह?",
"What should we protect more, mornings or nights?": "हमें अपनी सुबहें ज़्यादा बचानी चाहिए या रातें?",
"Line up our shoes neatly next to each other.": "हम दोनों के जूते उठाकर एक-दूसरे के बगल में करीने से लगाओ।",
"Kiss the air next to my ear, not the ear.": "मेरे कान को नहीं, कान के ठीक बगल की हवा को चूमो।",
"When did you first save my number under a soft name?": "तुमने पहली बार मेरा नंबर किसी प्यारे नाम से कब सेव किया था?",
"What is something you are working on about yourself?": "अपने अंदर तुम इस वक्त किस चीज़ को सुधारने की कोशिश कर रहे हो?",
"Where do you want to be kissed when the lights are still on?": "जब लाइट जली हो, तब तुम कहाँ किस किया जाना चाहते हो?",
"Do you like being wanted quietly or obviously?": "तुम्हें चुपचाप चाहा जाना पसंद है या खुलकर?",
"What is the last thing you wanted and did not say?": "आख़िरी बार तुमने क्या चाहा था और कहा नहीं?",
"Do you want the door locked first or a kiss first?": "तुम चाहते हो कि पहले दरवाज़ा बंद हो या पहले किस?",
"What kiss should I give when you are still talking?": "जब तुम बोल रहे हो, तब मुझे तुम्हें किस तरह का किस देना चाहिए?",
"Who should choose where we stay in the room?": "कमरे में हम कहाँ रहेंगे, ये कौन तय करे?",
"Do you want the lights on while we lose a layer?": "जब एक कपड़ा उतरे, तब तुम चाहते हो कि लाइट जली रहे?",
"What should stay on when everything else comes off?": "जब बाकी सब उतर जाए, तब क्या पहना रहना चाहिए?",
"Do you want your watch off or left on?": "तुम चाहते हो कि तुम्हारी घड़ी उतर जाए या पहनी रहे?",
"What should I say while I kiss your shoulder?": "तुम्हारा कंधा चूमते वक्त मुझे क्या कहना चाहिए?",
"Should there be one rule for the rest of the night?": "क्या बाकी रात के लिए एक नियम तय होना चाहिए?",
"Should I skip being gentle at the start?": "क्या मुझे शुरुआत में नरमी छोड़ देनी चाहिए?",
"Do you want to be filled until you cannot think?": "क्या तुम चाहते हो कि सेक्स इतना गहरा हो कि तुमसे सोचा भी न जाए?",
"Pick a song that belongs to that scene.": "उस पूरे नज़ारे पर जो गाना जँचता है, वो चुनो।",
"Wake me with your mouth already on me.": "मुझे जगाओ, लेकिन जगाने से पहले ही अपना मुँह मेरे शरीर पर लगा दो।",
"Do you want me to stop right before you come?": "क्या तुम चाहते हो कि मैं तुम्हारे ऑर्गैज़्म से ठीक पहले रुक जाऊँ?",
"Do not break eye contact for two minutes.": "पूरे दो मिनट तक मुझसे नज़र मत हटाओ।",

# ============================= TRUTH OR CHALLENGE =============================
"If your mood had a ringtone, what would it play today?": "अगर तुम्हारे मूड की कोई रिंगटोन होती, तो आज वो कौन सी बजती?",
"Repeat a tongue twister I invent: red lorry yellow lorry, twice.": "मेरा बनाया टंग ट्विस्टर दो बार बोलो: रेड लॉरी येलो लॉरी।",
"Are you more of a walk-it-out or sit-it-out person?": "परेशानी में तुम टहलकर सुलझाते हो या एक जगह बैठकर?",
"Hold a wall sit for ten seconds if you can, or sit and laugh.": "दस सेकंड दीवार के सहारे कुर्सी वाली मुद्रा में रुको, या बैठकर हँस दो।",
"Say one thing you unlearned that you are glad about.": "एक ऐसी बात बताओ जो तुमने भुला दी और अच्छा हुआ कि भुला दी।",
"Which dance would you do only if the lights were off?": "कौन सा डांस तुम सिर्फ़ तभी करोगे जब लाइट बंद हो?",
"Give three rhymes for the word kettle.": "'केटल' शब्द के साथ तुक मिलाने वाले तीन शब्द बताओ।",
"How do your shoulders announce that you are done pretending?": "तुम्हारे कंधे कैसे बता देते हैं कि अब नाटक करना बंद?",
"Are you a stairs person or a wait-for-the-lift person when tired?": "थके हुए हो तो तुम सीढ़ी चढ़ते हो या लिफ़्ट का इंतज़ार करते हो?",
"Describe the ceiling as if it is a tourist attraction.": "इस छत का ऐसे वर्णन करो जैसे वो कोई मशहूर पर्यटन स्थल हो।",
"Give three rhymes for the word button.": "'बटन' शब्द के साथ तुक मिलाने वाले तीन शब्द बताओ।",
"Wiggle your toes inside your shoes or on the floor, ten seconds.": "दस सेकंड तक पैर की उँगलियाँ हिलाओ, जूतों के अंदर या फ़र्श पर।",
"Are you a sit-near-the-fan person or a window person?": "तुम पंखे के पास बैठने वाले हो या खिड़की के पास?",
"Turn your head slowly as if watching a tennis ball, four times.": "टेनिस की गेंद देखने जैसे धीरे-धीरे चार बार सिर इधर-उधर घुमाओ।",
"When does walking start to feel like thinking?": "चलना कब सोचने जैसा लगने लगता है?",
"When do you feel most like a neighbor to yourself?": "कब तुम्हें लगता है कि तुम खुद से ही अजनबी हो गए हो?",
"Give a silent round of applause to the ceiling fan.": "सीलिंग फैन के लिए बिना आवाज़ की तालियाँ बजाओ।",
"Name a patience you did not know you had until recently.": "अपने अंदर का एक ऐसा सब्र बताओ जिसका पता तुम्हें हाल ही में चला।",
"Tell me a staircase you remember for no plot reason.": "कोई ऐसी सीढ़ी बताओ जो बिना किसी खास वजह के तुम्हें याद रह गई।",
"What does being gently interrupted well feel like?": "जब कोई प्यार से तुम्हारी बात बीच में काटता है, तो कैसा लगता है?",
"Speak ten seconds using only words that start with s.": "दस सेकंड तक सिर्फ़ 'स' से शुरू होने वाले शब्दों में बोलो।",
"Turn your wrists as if winding a very old clock, six times.": "बहुत पुरानी घड़ी में चाबी भरने जैसे छह बार कलाई घुमाओ।",
"Shake your hands out as if drying them without a towel.": "हाथों को ऐसे झटको जैसे बिना तौलिये के सुखा रहे हो।",

# ================================== OTHERS ====================================
"First thing they remember about my home?": "मेरे घर के बारे में उन्हें सबसे पहले क्या याद आता है?",
"The second picks the action, the third picks the place.": "दूसरा पहिया काम बताएगा, और तीसरा पहिया जगह बताएगा।",
"They cannot keep their hands off you": "वो अपने हाथ तुमसे रोक ही न पाएँ",
"Silent and forbidden to make a sound": "बिल्कुल चुप, एक आवाज़ निकालने की भी मनाही",
}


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

        n = [0]

        def walk(node):
            if isinstance(node, dict):
                en = node.get('en')
                if isinstance(en, str) and en in HI and node.get('hi') != HI[en]:
                    node['hi'] = HI[en]
                    n[0] += 1
                for v in node.values():
                    walk(v)
            elif isinstance(node, list):
                for v in node:
                    walk(v)

        walk(doc)
        if n[0]:
            with open(path, 'w', encoding='utf-8') as fh:
                json.dump(doc, fh, ensure_ascii=False, indent=2)
            print(f"  {name:<32} {n[0]:>3} expanded")
            total += n[0]

    print(f"\ntotal expanded: {total}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
