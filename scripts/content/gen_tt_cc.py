# -*- coding: utf-8 -*-
"""gen_tt_cc.py — new items for Truth or Tease and Confession Cherry.

TRUTH OR TEASE
  kind "truth" — a QUESTION one partner asks the other, in first person
  kind "tease" — a COMMAND performed immediately
  The speaker is one partner talking to the other: "me" and "you", not "them".
  That first-person voice is what separates this game from Dare Me.

CONFESSION CHERRY
  Every item is a STATEMENT the speaker admits about themselves. Nobody
  performs anything; the point is honesty. Hindi verbs are gendered, so where
  the speaker is unknown the form is written "चाहता/चाहती".

Both follow CONTENT-RULES.md: name the act, no euphemism, full sentences in
both languages.
"""
import json

# ===========================================================================
# TRUTH OR TEASE   (category, kind, en, hi)
# ===========================================================================
TT = {
'soft': [
  ("words","truth","What is the first thing you noticed about me?","मेरे बारे में तुमने सबसे पहले क्या देखा था?"),
  ("us","truth","When did you first realise you wanted something more with me?","तुम्हें पहली बार कब लगा कि तुम मेरे साथ कुछ और चाहते हो?"),
  ("deep","truth","What is one thing about me you have never told anyone?","मेरे बारे में एक बात जो तुमने कभी किसी को नहीं बताई?"),
  ("care","tease","Hold my hand and do not let go until I finish my next sentence.","मेरा हाथ पकड़ो और जब तक मेरा अगला वाक्य पूरा न हो, मत छोड़ो।"),
  ("touch","tease","Put your head in my lap and stay there for two minutes.","अपना सिर मेरी गोद में रखो और दो मिनट तक वहीं रहो।"),
  ("past","truth","What is a memory of us you replay when you are alone?","हम दोनों की कौन सी याद तुम अकेले में बार-बार दोहराते हो?"),
  ("words","tease","Tell me three things you like about my face, one at a time.","मेरे चेहरे की तीन बातें बताओ जो तुम्हें पसंद हैं, एक-एक करके।"),
  ("habits","truth","What is something I do that annoys you but you never say?","मैं ऐसा क्या करता हूँ जो तुम्हें खलता है पर तुम कभी कहते नहीं?"),
  ("kiss","tease","Kiss me somewhere that is not my mouth.","मुझे कहीं चूमो, बस होंठों पर नहीं।"),
  ("deep","truth","What do you need from me that you have been too shy to ask for?","तुम्हें मुझसे क्या चाहिए जो माँगने में तुम झिझकते रहे हो?"),
  ("first","truth","What were you thinking during our first kiss?","हमारे पहले चुंबन के वक़्त तुम क्या सोच रहे थे?"),
  ("gaze","tease","Look at me for thirty seconds and tell me what you see.","तीस सेकंड तक मुझे देखो और बताओ तुम्हें क्या दिखता है।"),
  ("care","truth","When was the last time I made you feel completely safe?","आख़िरी बार कब मैंने तुम्हें पूरी तरह सुरक्षित महसूस कराया था?"),
  ("us","tease","Describe our relationship in one sentence, without using the word love.","हमारे रिश्ते को एक वाक्य में बताओ, पर प्यार शब्द इस्तेमाल किए बिना।"),
  ("funny","truth","What is the most embarrassing thing you have done to impress me?","मुझे प्रभावित करने के लिए तुमने सबसे शर्मनाक काम क्या किया है?"),
  ("touch","tease","Trace my name on my back with one finger and let me guess when you finish.","एक उँगली से मेरी पीठ पर मेरा नाम लिखो और मुझे बताने दो कि कब पूरा हुआ।"),
  ("future","truth","Where do you picture us five years from now, exactly?","पाँच साल बाद तुम हमें ठीक कहाँ देखते हो?"),
  ("words","truth","What compliment from me do you remember word for word?","मेरी कौन सी तारीफ़ तुम्हें शब्द-दर-शब्द याद है?"),
  ("play","tease","Do the worst impression of me you can manage, right now.","अभी मेरी सबसे बेकार नक़ल करके दिखाओ।"),
  ("deep","truth","What is one fear about us that you have not said out loud?","हमारे बारे में कौन सा डर है जो तुमने ज़ोर से कभी नहीं कहा?"),
  ("care","tease","Rub my shoulders until I tell you to stop.","मेरे कंधे तब तक दबाओ जब तक मैं रुकने को न कहूँ।"),
  ("past","truth","Which version of me did you fall for, the one then or the one now?","तुम मेरे किस रूप पर मरे थे, तब वाले पर या अब वाले पर?"),
  ("habits","tease","Copy the way I sit, right now, and hold it.","अभी जैसे मैं बैठा हूँ वैसे बैठकर दिखाओ, और वैसे ही रहो।"),
  ("us","truth","What is the smallest thing I do that makes your whole day better?","मेरी कौन सी सबसे छोटी बात तुम्हारा पूरा दिन बेहतर कर देती है?"),
  ("words","tease","Say my name the way you say it when you are happy with me.","मेरा नाम उसी तरह बोलो जैसे तुम मुझसे ख़ुश होने पर बोलते हो।"),
],
'sensual': [
  ("desire","truth","Where on my body do you most want to put your mouth right now?","अभी तुम मेरे शरीर पर सबसे ज़्यादा कहाँ अपना मुँह लगाना चाहते हो?"),
  ("tease","tease","Take off one piece of my clothing and then stop.","मेरे कपड़े का एक हिस्सा उतारो और फिर रुक जाओ।"),
  ("touch","truth","What is the one place I touch you that you never expected to like?","मैं तुम्हें कहाँ छूता हूँ जो तुमने कभी सोचा नहीं था कि अच्छा लगेगा?"),
  ("control","tease","Sit on your hands and let me touch you for one minute.","अपने हाथों पर बैठ जाओ और मुझे एक मिनट तुम्हें छूने दो।"),
  ("desire","truth","Have you ever gotten hard or wet just from hearing my voice?","क्या कभी सिर्फ़ मेरी आवाज़ सुनकर तुम कड़े या गीले हुए हो?"),
  ("clothes","tease","Undress me down to my underwear and go no further.","मुझे सिर्फ़ अंतर्वस्त्र तक निर्वस्त्र करो, उससे आगे मत जाओ।"),
  ("kissing","truth","Do you prefer when I kiss you slowly or when I do not hold back?","तुम्हें ज़्यादा अच्छा तब लगता है जब मैं धीरे चूमूँ या जब बिलकुल न रुकूँ?"),
  ("marks","tease","Leave one mark on me where my clothes will hide it.","मुझ पर एक निशान छोड़ो, ऐसी जगह जहाँ कपड़े उसे छुपा लें।"),
  ("sound","truth","What sound do I make that you think about later?","मैं कौन सी आवाज़ निकालता हूँ जिसके बारे में तुम बाद में सोचते हो?"),
  ("touch","tease","Put my hand where you want it and hold it there.","मेरा हाथ वहाँ रखो जहाँ तुम चाहते हो और वहीं पकड़े रहो।"),
  ("gaze","truth","What do you look at first when I take my clothes off?","जब मैं कपड़े उतारता हूँ तो तुम सबसे पहले किस पर नज़र डालते हो?"),
  ("tease","tease","Kiss my neck for one minute and do not touch me anywhere else.","एक मिनट तक मेरी गर्दन चूमो और कहीं और मत छुओ।"),
  ("desire","truth","What have you imagined doing to me that you have not done yet?","तुमने मेरे साथ क्या करने की कल्पना की है जो अब तक किया नहीं?"),
  ("control","truth","Do you like being told what to do, or telling me?","तुम्हें हुक्म सुनना अच्छा लगता है या हुक्म देना?"),
  ("clothes","tease","Wear only what I choose for you for the next ten minutes.","अगले दस मिनट सिर्फ़ वही पहनो जो मैं तुम्हारे लिए चुनूँ।"),
  ("touch","truth","Which part of my body do you think I underrate?","मेरे शरीर का कौन सा हिस्सा है जिसकी क़ीमत मैं ख़ुद कम आँकता हूँ?"),
  ("frequency","truth","How many times this week did you want me and not say anything?","इस हफ़्ते कितनी बार तुम्हें मेरी चाहत हुई और तुमने कुछ नहीं कहा?"),
  ("kissing","tease","Kiss down my body and stop wherever I say stop.","मेरे शरीर पर नीचे तक चूमते जाओ और जहाँ मैं कहूँ वहीं रुक जाओ।"),
  ("sound","tease","Whisper in my ear what you want to do, in full detail.","मेरे कान में फुसफुसाओ कि तुम क्या करना चाहते हो, पूरे विस्तार से।"),
  ("marks","truth","Do you like seeing marks on me the next day?","क्या तुम्हें अगले दिन मुझ पर निशान देखना अच्छा लगता है?"),
  ("place","truth","Where outside the bedroom do you most want me?","बेडरूम के बाहर तुम मुझे सबसे ज़्यादा कहाँ चाहते हो?"),
  ("desire","tease","Show me with your hands exactly how you want to be touched.","अपने हाथों से दिखाओ कि तुम बिलकुल कैसे छुआ जाना चाहते हो।"),
  ("touch","truth","Would you rather I use my hands or my mouth on you first?","तुम चाहोगे कि मैं पहले हाथ इस्तेमाल करूँ या मुँह?"),
  ("control","tease","Do not move at all while I undress you completely.","जब मैं तुम्हारे सारे कपड़े उतारूँ, तुम बिलकुल मत हिलना।"),
  ("deep","truth","What turns you on that you have never admitted to anyone?","तुम्हें क्या उत्तेजित करता है जो तुमने कभी किसी के सामने माना नहीं?"),
],
'wild': [
  ("oral","truth","What do you want me to do with my tongue that I have never done?","तुम चाहते हो कि मैं अपनी जीभ से क्या करूँ जो मैंने कभी नहीं किया?"),
  ("position","truth","Which position makes you orgasm fastest, honestly?","सच बताओ, कौन सी पोज़ीशन तुम्हें सबसे जल्दी ऑर्गैज़्म तक पहुँचाती है?"),
  ("control","tease","Take everything off and lie down. Do not touch yourself until I say.","सब उतारकर लेट जाओ। जब तक मैं न कहूँ, ख़ुद को मत छुओ।"),
  ("oral","tease","Suck me for two minutes without using your hands at all.","दो मिनट तक मुझे चूसो, हाथ बिलकुल इस्तेमाल मत करो।"),
  ("desire","truth","How many times can you orgasm in one night before you have to stop?","एक रात में तुम कितनी बार ऑर्गैज़्म तक पहुँच सकते हो, उसके बाद रुकना पड़ता है?"),
  ("position","tease","Get on your hands and knees and stay there until I tell you to move.","हाथों और घुटनों के बल बैठो और जब तक मैं न कहूँ, वहीं रहो।"),
  ("solo","truth","What do you think about when you touch yourself and I am not there?","जब मैं नहीं होता और तुम ख़ुद को छूते हो, तब क्या सोचते हो?"),
  ("control","truth","Do you want me to stop you just before you orgasm, or let you finish?","तुम चाहते हो कि मैं तुम्हें ऑर्गैज़्म से ठीक पहले रोक दूँ, या पूरा होने दूँ?"),
  ("oral","tease","Lick me until I tell you to stop, and I will not tell you soon.","मुझे तब तक चाटो जब तक मैं रोकने को न कहूँ, और मैं जल्दी नहीं कहूँगा।"),
  ("fantasy","truth","What is the filthiest thing you want to say to me during sex?","सेक्स के दौरान तुम मुझसे सबसे गंदी बात क्या कहना चाहते हो?"),
  ("position","tease","Sit on top of me and control everything for five minutes.","मेरे ऊपर बैठो और पाँच मिनट तक सब कुछ अपने नियंत्रण में रखो।"),
  ("marks","tease","Bite me hard enough that I will still feel it tomorrow.","मुझे इतना ज़ोर से काटो कि कल भी महसूस हो।"),
  ("risk","truth","Have you ever wanted to be caught having sex with me?","क्या तुम्हें कभी लगा कि हम सेक्स करते हुए पकड़े जाएँ?"),
  ("oral","truth","Do you prefer finishing in my mouth or somewhere else?","तुम्हें मेरे मुँह में पूरा होना पसंद है या कहीं और?"),
  ("control","tease","Ask me for permission before you are allowed to orgasm.","ऑर्गैज़्म से पहले मुझसे इजाज़त माँगो।"),
  ("toys","truth","Which toy do you want me to use on you next?","तुम चाहते हो कि अगली बार मैं तुम पर कौन सा खिलौना इस्तेमाल करूँ?"),
  ("position","truth","Do you want me deeper, or slower, or both at once?","तुम चाहते हो मैं और गहरा जाऊँ, या और धीरे, या दोनों एक साथ?"),
  ("sound","tease","Say out loud exactly what you want, and do not soften a single word.","ज़ोर से बोलो कि तुम्हें असल में क्या चाहिए, और एक भी शब्द नरम मत करो।"),
  ("oral","tease","Use only your mouth on me until I orgasm.","सिर्फ़ अपना मुँह मुझ पर इस्तेमाल करो जब तक मैं ऑर्गैज़्म तक न पहुँच जाऊँ।"),
  ("place","truth","Where in this house have you thought about having sex with me?","इस घर में तुमने कहाँ-कहाँ मेरे साथ सेक्स करने के बारे में सोचा है?"),
  ("control","tease","Hold my wrists down and do not let me move for two minutes.","मेरी कलाइयाँ दबाकर रखो और दो मिनट तक मुझे हिलने मत दो।"),
  ("frequency","truth","If nothing else mattered, how often would you want sex?","अगर कुछ और मायने न रखता, तो तुम कितनी बार सेक्स चाहते?"),
  ("desire","tease","Touch yourself in front of me and let me watch until I stop you.","मेरे सामने ख़ुद को छुओ और मुझे देखने दो जब तक मैं रोक न दूँ।"),
  ("position","tease","Bend over and let me decide everything that happens next.","झुक जाओ और आगे जो कुछ होगा वो मुझे तय करने दो।"),
  ("deep","truth","What is one thing during sex you have wanted but never asked for?","सेक्स के दौरान ऐसी कौन सी चीज़ है जो तुमने चाही पर कभी माँगी नहीं?"),
],
}

# ===========================================================================
# CONFESSION CHERRY   (category, en, hi)
# ===========================================================================
CC = {
'soft': [
  ("us","I have re-read our old messages more times than I would admit.","मैंने हमारे पुराने मैसेज इतनी बार पढ़े हैं कि मानने में शर्म आती है।"),
  ("first","I decided I liked you before our first conversation ended.","हमारी पहली बातचीत ख़त्म होने से पहले ही मैंने तय कर लिया था कि तुम मुझे पसंद हो।"),
  ("habits","I have copied one of your habits without telling you.","मैंने तुम्हारी एक आदत चुपचाप अपना ली है और बताया नहीं।"),
  ("deep","I have never told you how much your opinion of me matters.","मैंने तुम्हें कभी नहीं बताया कि मेरे बारे में तुम्हारी राय मेरे लिए कितनी मायने रखती है।"),
  ("past","I have kept something you gave me that you probably forgot about.","तुम्हारी दी हुई एक चीज़ मैंने सँभालकर रखी है जो शायद तुम भूल चुके हो।"),
  ("words","I have practised what to say to you before calling.","फ़ोन करने से पहले मैंने सोचा है कि तुमसे क्या कहूँगा।"),
  ("care","I have changed my plans for you and pretended it was no trouble.","मैंने तुम्हारे लिए अपने कार्यक्रम बदले हैं और दिखाया कि कोई परेशानी नहीं थी।"),
  ("funny","I have laughed at a joke of yours that I did not understand.","मैं तुम्हारे उस मज़ाक पर हँसा हूँ जो मुझे समझ ही नहीं आया था।"),
  ("us","I have imagined introducing you to people who matter to me.","मैंने कल्पना की है कि मैं तुम्हें अपने ख़ास लोगों से मिलवा रहा हूँ।"),
  ("deep","I have felt jealous about something small and said nothing.","मुझे किसी छोटी सी बात पर जलन हुई है और मैंने कुछ नहीं कहा।"),
  ("habits","I check my phone more often when I am waiting for you to reply.","जब मैं तुम्हारे जवाब का इंतज़ार करता हूँ तो बार-बार फ़ोन देखता हूँ।"),
  ("past","I have thought about you at a moment when I should have been paying attention.","मैंने ऐसे वक़्त तुम्हारे बारे में सोचा है जब मुझे कहीं और ध्यान देना चाहिए था।"),
  ("care","I have worried about you without telling you I was worried.","मुझे तुम्हारी चिंता हुई है और मैंने तुम्हें बताया तक नहीं।"),
  ("words","I have written something about you that I never showed you.","मैंने तुम्हारे बारे में कुछ लिखा है जो कभी तुम्हें दिखाया नहीं।"),
  ("future","I have thought about what our home would look like.","मैंने सोचा है कि हमारा घर कैसा दिखेगा।"),
  ("first","I remember what you were wearing the first time we met.","मुझे याद है पहली मुलाक़ात में तुमने क्या पहना था।"),
  ("us","I have told someone about you in more detail than was necessary.","मैंने किसी को तुम्हारे बारे में ज़रूरत से ज़्यादा विस्तार से बताया है।"),
  ("deep","I am more afraid of losing you than I let on.","मुझे तुम्हें खोने का उतना डर है जितना मैं दिखाता नहीं।"),
  ("habits","I have taken a longer route just to stay with you a little more.","मैंने सिर्फ़ थोड़ी देर और साथ रहने के लिए लंबा रास्ता लिया है।"),
  ("funny","I have googled something you mentioned so I would not sound clueless.","तुमने जो बात कही थी, मैंने उसे गूगल किया ताकि अनजान न लगूँ।"),
  ("care","I have noticed when you were sad and pretended not to notice.","मैंने देखा है कि तुम उदास हो और अनजान बनने का नाटक किया।"),
  ("past","I have compared other people to you without meaning to.","मैंने बिना चाहे दूसरों की तुलना तुमसे की है।"),
  ("words","I have deleted a message to you and written a safer one.","मैंने तुम्हारे लिए लिखा मैसेज मिटाकर एक सुरक्षित मैसेज भेजा है।"),
  ("future","I have thought about growing old with you specifically.","मैंने ख़ास तौर पर तुम्हारे ही साथ बूढ़े होने के बारे में सोचा है।"),
  ("us","I keep a photo of you that you do not know about.","मेरे पास तुम्हारी एक तस्वीर है जिसके बारे में तुम्हें पता नहीं।"),
],
'sensual': [
  ("desire","I have thought about you while getting dressed, on purpose.","कपड़े पहनते वक़्त मैंने जान-बूझकर तुम्हारे बारे में सोचा है।"),
  ("touch","I have wanted you to touch me somewhere and not said where.","मैं चाहता था कि तुम मुझे कहीं छुओ और मैंने बताया नहीं कहाँ।"),
  ("clothes","I have chosen what to wear based entirely on what you would think.","मैंने सिर्फ़ इस आधार पर कपड़े चुने हैं कि तुम क्या सोचोगे।"),
  ("fantasy","I have imagined you undressing me somewhere we should not be.","मैंने कल्पना की है कि तुम मुझे ऐसी जगह निर्वस्त्र कर रहे हो जहाँ हमें नहीं होना चाहिए।"),
  ("kissing","I have thought about your mouth at completely inappropriate times.","मैंने बिलकुल ग़लत वक़्तों पर तुम्हारे होंठों के बारे में सोचा है।"),
  ("sound","I have replayed a sound you made in my head afterwards.","तुमने जो आवाज़ निकाली थी, वो बाद में मेरे दिमाग़ में बजती रही है।"),
  ("desire","I have been aroused by you when you were doing something ordinary.","तुम कोई आम काम कर रहे थे और मैं उत्तेजित हो गया था।"),
  ("touch","I have wanted to pull you closer in front of other people.","मुझे दूसरों के सामने तुम्हें अपने पास खींचने का मन हुआ है।"),
  ("marks","I have liked seeing a mark you left on me more than I said.","तुम्हारा छोड़ा हुआ निशान मुझे उससे ज़्यादा अच्छा लगा था जितना मैंने कहा।"),
  ("tease","I have made you wait on purpose just to see your face.","मैंने जान-बूझकर तुम्हें इंतज़ार कराया है, सिर्फ़ तुम्हारा चेहरा देखने के लिए।"),
  ("control","I have wanted you to tell me exactly what to do.","मैं चाहता था कि तुम मुझे साफ़-साफ़ बताओ कि क्या करना है।"),
  ("gaze","I have watched you undress without letting you know.","मैंने तुम्हें कपड़े उतारते देखा है और तुम्हें पता नहीं चलने दिया।"),
  ("place","I have thought about doing something with you in a place with other people nearby.","मैंने सोचा है कि हम कहीं ऐसी जगह कुछ करें जहाँ पास में लोग हों।"),
  ("frequency","I have wanted you more often than I have ever said.","मुझे तुम्हारी चाहत उससे कहीं ज़्यादा बार हुई है जितना मैंने कभी कहा।"),
  ("desire","I have stayed awake thinking about the last time we touched.","आख़िरी बार जब हमने एक-दूसरे को छुआ था, उसी के बारे में सोचते हुए मैं जागता रहा हूँ।"),
  ("clothes","I have kept something of yours because it smelled like you.","मैंने तुम्हारी एक चीज़ सिर्फ़ इसलिए रखी है क्योंकि उसमें तुम्हारी ख़ुशबू थी।"),
  ("touch","I have guided your hand and pretended it was accidental.","मैंने तुम्हारा हाथ ख़ुद उधर किया है और दिखाया कि अनजाने में हुआ।"),
  ("fantasy","I have imagined a version of us that is much less careful.","मैंने हमारा एक ऐसा रूप सोचा है जो कहीं कम सँभला हुआ है।"),
  ("kissing","I have wanted to kiss you in a moment when it would have been wrong.","मुझे ऐसे पल में तुम्हें चूमने का मन हुआ है जब वो ग़लत होता।"),
  ("sound","I have made less noise than I wanted to, because of where we were.","हम जहाँ थे उसकी वजह से मैंने चाहत से कम आवाज़ निकाली है।"),
  ("tease","I have touched you in a way I knew would leave you wanting more.","मैंने तुम्हें ऐसे छुआ है कि मुझे पता था तुम और चाहोगे।"),
  ("control","I have liked being held in place more than I admitted.","मुझे पकड़कर रोके जाना उससे ज़्यादा पसंद आया जितना मैंने माना।"),
  ("desire","I have been thinking about tonight since this morning.","मैं आज सुबह से आज की रात के बारे में सोच रहा हूँ।"),
  ("gaze","I have looked at a part of your body for longer than I should have.","मैंने तुम्हारे शरीर के एक हिस्से को ज़रूरत से ज़्यादा देर तक देखा है।"),
  ("marks","I have wanted to leave a mark on you where others could see it.","मैंने चाहा है कि तुम पर ऐसी जगह निशान छोड़ूँ जहाँ दूसरे देख सकें।"),
],
'wild': [
  ("solo","I have touched myself thinking about you more than once this week.","इस हफ़्ते एक से ज़्यादा बार मैंने तुम्हारे बारे में सोचते हुए ख़ुद को छुआ है।"),
  ("control","I have never told you that I want you to hold me down during sex.","मैंने तुम्हें कभी नहीं बताया कि सेक्स के दौरान मैं चाहता/चाहती हूँ कि तुम मुझे दबाकर रखो।"),
  ("oral","I have wanted you to finish in my mouth and never asked.","मैं चाहता/चाहती था कि तुम मेरे मुँह में पूरा हो और मैंने कभी कहा नहीं।"),
  ("fantasy","I have imagined you having sex with me somewhere we could be caught.","मैंने कल्पना की है कि हम ऐसी जगह सेक्स कर रहे हैं जहाँ कोई हमें पकड़ सकता है।"),
  ("position","There is a position I want to try that I have never named out loud.","एक पोज़ीशन है जो मैं आज़माना चाहता/चाहती हूँ और जिसका नाम मैंने कभी ज़ोर से नहीं लिया।"),
  ("control","I have wanted you to tell me I am not allowed to orgasm yet.","मैंने चाहा है कि तुम मुझसे कहो कि अभी मुझे ऑर्गैज़्म की इजाज़त नहीं।"),
  ("oral","I have thought about your mouth on me during a completely normal day.","एक बिलकुल आम दिन में मैंने सोचा है कि तुम्हारा मुँह मुझ पर है।"),
  ("solo","I have finished thinking about something we have never actually done.","मैं ऐसी बात सोचते हुए पूरा हुआ हूँ जो हमने असल में कभी की ही नहीं।"),
  ("marks","I have wanted you to be rougher than you have ever been with me.","मैंने चाहा है कि तुम मेरे साथ उससे कहीं ज़्यादा सख़्त हो जितने कभी रहे हो।"),
  ("sound","I have held back a sound during sex because I was embarrassed.","सेक्स के दौरान मैंने शर्म की वजह से एक आवाज़ रोक ली थी।"),
  ("desire","I have faked being tired when I actually wanted you.","मैंने थका होने का बहाना किया है जबकि असल में मुझे तुम्हारी चाहत थी।"),
  ("risk","I have wanted to have sex somewhere completely public.","मैंने चाहा है कि हम किसी बिलकुल खुली जगह सेक्स करें।"),
  ("toys","I have wanted to use something on you that I have not mentioned.","मैंने चाहा है कि तुम पर कुछ ऐसा इस्तेमाल करूँ जिसका ज़िक्र मैंने नहीं किया।"),
  ("oral","I have wanted to do it to you for much longer than you let me.","मैं तुम्हारे साथ वो उससे कहीं ज़्यादा देर करना चाहता/चाहती था जितना तुमने करने दिया।"),
  ("position","I have pretended a position was comfortable when it was not.","मैंने दिखाया है कि एक पोज़ीशन आरामदायक है जबकि वो नहीं थी।"),
  ("control","I have wanted to be the one giving all the orders for once.","मैंने चाहा है कि एक बार सारे हुक्म मैं ही दूँ।"),
  ("frequency","I would want sex far more often than I have ever asked for.","मुझे उससे कहीं ज़्यादा बार सेक्स चाहिए जितना मैंने कभी माँगा है।"),
  ("solo","I have touched myself right after you left, more than once.","तुम्हारे जाने के तुरंत बाद मैंने एक से ज़्यादा बार ख़ुद को छुआ है।"),
  ("fantasy","There is something I want that I am still not sure how to say.","एक चीज़ है जो मैं चाहता/चाहती हूँ और अब भी नहीं जानता कि उसे कैसे कहूँ।"),
  ("desire","I have been wet or hard for you when you had no idea.","मैं तुम्हारे लिए गीला या कड़ा हुआ हूँ और तुम्हें भनक तक नहीं थी।"),
  ("oral","I have wanted you to not stop even after I said stop.","मैंने चाहा है कि मेरे रुकने को कहने के बाद भी तुम न रुको।"),
  ("place","I have thought about having sex in every room of this house.","मैंने इस घर के हर कमरे में सेक्स करने के बारे में सोचा है।"),
  ("control","I have liked being told exactly what to do more than I let on.","मुझे ठीक-ठीक बताया जाना कि क्या करना है, उससे ज़्यादा पसंद है जितना मैं दिखाता हूँ।"),
  ("sound","I have wanted to hear you say something filthy and never asked.","मैंने चाहा है कि तुम कुछ गंदा कहो और मैंने कभी माँगा नहीं।"),
  ("risk","I have thought about someone hearing us and not minded the idea.","मैंने सोचा है कि कोई हमें सुन ले, और मुझे वो ख़याल बुरा नहीं लगा।"),
],
}


def append(path, spec, prefix, with_kind):
    d = json.load(open(path, encoding='utf-8'))
    for band, items in spec.items():
        arr = d['bands'][band]
        seen = {i['en'].strip().lower() for i in arr}
        n0 = len(arr)
        for row in items:
            if with_kind:
                cat, kind, en, hi = row
            else:
                cat, en, hi = row
                kind = None
            if en.strip().lower() in seen:
                continue
            seen.add(en.strip().lower())
            it = {"id": f"{prefix}-{band}-{len(arr) + 1:03d}", "band": band}
            if kind:
                it["kind"] = kind
            it["category"] = cat
            it["en"] = en
            it["hi"] = hi
            arr.append(it)
        print(f"  {prefix} {band:8s} {n0} -> {len(arr)}")
    json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)


if __name__ == '__main__':
    append('content/truth-or-tease.json', TT, 'tt', True)
    append('content/confession-cherry.json', CC, 'cc', False)
