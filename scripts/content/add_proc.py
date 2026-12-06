# -*- coding: utf-8 -*-
import json

# ============ DICE ============
DICE = {
 'love-dice': {
  'soft': {'actions':[("Nuzzle","नाक रगड़ो"),("Trace a circle on","गोल घेरा बनाओ"),("Press your lips to","होंठ लगाओ"),("Rest your hand on","हाथ रखो"),("Breathe softly on","धीरे से साँस छोड़ो"),("Hold and do not let go","पकड़ो और मत छोड़ो"),("Kiss twice on","दो बार किस करो"),("Gently pinch","हल्के से चिकोटी काटो")],
           'targets':[("their palm","उनकी हथेली पर"),("their thumb","उनके अंगूठे पर"),("their temple","उनकी कनपटी पर"),("the back of their neck","उनकी गर्दन के पीछे"),("their eyebrow","उनकी भौंह पर"),("their collar","उनके कॉलर पर"),("their shin","उनकी पिंडली पर"),("wherever they point","जहाँ वो इशारा करें")]},
  'sensual': {'actions':[("Kiss along","किस करते जाओ"),("Graze your teeth over","दाँत फिराओ"),("Warm with your breath","साँस से गर्म करो"),("Press slowly into","धीरे से दबाओ"),("Circle with your thumb","अंगूठे से गोल घुमाओ"),("Drag your lips across","होंठ फिराओ"),("Hold down and kiss","दबाकर किस करो"),("Do not touch, only look at","छुओ मत, सिर्फ देखो")],
           'targets':[("their ribs","उनकी पसलियों पर"),("their navel","उनकी नाभि पर"),("their inner arm","उनकी बाँह के अंदर"),("their calf","उनकी पिंडली पर"),("the dip of their back","उनकी कमर के गड्ढे पर"),("their pulse point","उनकी नब्ज़ पर"),("their shoulder line","उनके कंधे की रेखा पर"),("wherever they blush first","जहाँ वो पहले शरमाएँ")]},
  'wild': {'actions':[("Use only your mouth on","सिर्फ मुँह इस्तेमाल करो"),("Hold them still and work","स्थिर रखकर काम करो"),("Make them count while you touch","छूते वक्त गिनवाओ"),("Stop and start three times on","तीन बार रुको और शुरू करो"),("Go slower than they want on","उनकी चाहत से धीमे करो"),("Take instructions for","निर्देश लेकर करो"),("Do not stop until told, on","जब तक न कहें, रुको मत"),("Blindfold them and work on","आँखें बाँधकर करो")],
           'targets':[("their inner thigh","उनकी जाँघ के अंदर"),("their lower stomach","उनके पेट के निचले हिस्से पर"),("the back of their thigh","उनकी जाँघ के पीछे"),("their hip crease","उनके कूल्हे की सिलवट पर"),("anywhere below the waist","कमर से नीचे कहीं भी"),("wherever they beg for","जहाँ वो गिड़गिड़ाएँ"),("two places at once","एक साथ दो जगह"),("their whole front","उनके पूरे अगले हिस्से पर")]},
 },
 'passion-dice': {
  'soft': {'actions':[("Compliment while touching","छूते हुए तारीफ करो"),("Count to twenty on","बीस तक गिनो"),("Smile and touch","मुस्कुराकर छुओ"),("Trace their name on","उनका नाम लिखो"),("Hum against","गुनगुनाओ"),("Cover with your hand","हाथ से ढको"),("Kiss and pull back from","किस करके पीछे हटो"),("Tap three times on","तीन बार थपथपाओ")],
           'targets':[("their knuckles","उनकी उंगलियों के जोड़ों पर"),("their jawline","उनके जबड़े की रेखा पर"),("their earlobe","उनके कान की लौ पर"),("their upper back","उनकी ऊपरी पीठ पर"),("their forearm","उनकी बाँह पर"),("their nose tip","उनकी नाक की नोक पर"),("their heel","उनकी एड़ी पर"),("their favourite spot","उनकी पसंदीदा जगह")]},
  'sensual': {'actions':[("Trail kisses down","नीचे तक किस करते जाओ"),("Grip and release","पकड़ो और छोड़ो"),("Whisper against","सटकर फुसफुसाओ"),("Slide slowly along","धीरे-धीरे फिराओ"),("Nip lightly at","हल्के से काटो"),("Press your palm flat on","हथेली सपाट रखो"),("Trace with an ice cube on","बर्फ फिराओ"),("Kiss everywhere but","हर जगह किस करो, सिवाय")],
           'targets':[("their throat","उनके गले पर"),("their waistline","उनकी कमर की रेखा पर"),("the back of their arm","उनकी बाँह के पीछे"),("their sternum","उनकी छाती की हड्डी पर"),("their side","उनके बगल में"),("their knee crease","उनके घुटने की सिलवट पर"),("their shoulder tip","उनके कंधे की नोक पर"),("wherever their breath catches","जहाँ उनकी साँस अटके")]},
  'wild': {'actions':[("Pin and take your time with","दबाकर आराम से करो"),("Edge them using","इससे कगार तक ले जाओ"),("Use both hands on","दोनों हाथ इस्तेमाल करो"),("Make them ask twice for","दो बार माँगवाओ"),("Do it in front of the mirror on","आईने के सामने करो"),("Keep going past their limit on","उनकी हद के आगे तक जाओ"),("Switch pace every ten seconds on","हर दस सेकंड रफ्तार बदलो"),("Finish what you start on","जो शुरू किया पूरा करो")],
           'targets':[("their most sensitive place","उनकी सबसे संवेदनशील जगह"),("wherever they cannot stay still","जहाँ वो स्थिर न रह पाएँ"),("their entire back","उनकी पूरी पीठ पर"),("the inside of their knees","उनके घुटनों के अंदर"),("their hips and lower","उनके कूल्हों और नीचे"),("their chest and throat","उनके सीने और गले पर"),("a place they choose","जो जगह वो चुनें"),("everywhere in one pass","एक ही बार में हर जगह")]},
 },
}
MODS=[("without using your hands","बिना हाथ लगाए"),("with the lights off","बत्तियाँ बुझाकर"),("while they keep their eyes closed","जब वो आँखें बंद रखें"),("twice as slow","दोगुना धीरे")]

d=json.load(open('content/dice.matrix.json',encoding='utf-8'))
for gid,bands in DICE.items():
    for band,slots in bands.items():
        tgt=d['games'][gid][band]
        pfx = 'love' if gid=='love-dice' else 'passion'
        for slot,key,ltr in (('actions','actions','a'),('targets','targets','t')):
            arr=tgt[key]; s=len(arr)
            for i,(en,hi) in enumerate(slots[slot]):
                arr.append({"id":f"{pfx}-{band}-{ltr}{s+i+1:02d}","en":en,"hi":hi})
ms=len(d['modifiers'])
for i,(en,hi) in enumerate(MODS):
    d['modifiers'].append({"id":f"mod-{ms+i+1:02d}","en":en,"hi":hi})
json.dump(d,open('content/dice.matrix.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
a=len(d['games']['love-dice']['soft']['actions']); t=len(d['games']['love-dice']['soft']['targets']); m=len(d['modifiers'])
print(f"dice: {a} actions x {t} targets x {m} mods = {a*t*m:,} per band")

# ============ SPIN ============
SPIN={
 'soft':{'actions':[("Kiss slowly on","धीरे से किस करो"),("Cup with your hand","हाथ से थामो"),("Draw a star on","तारा बनाओ"),("Rest your cheek on","गाल टिकाओ"),("Say something true while touching","छूते हुए कुछ सच कहो"),("Give three quick kisses to","तीन झटपट किस दो"),("Hold for a full minute","पूरा एक मिनट थामो"),("Breathe in against","सटकर साँस लो"),("Smooth your palm over","हथेली फिराओ"),("Kiss and then hug","किस करके गले लगाओ")],
        'places':[("their thumb","उनके अंगूठे पर"),("their temple","उनकी कनपटी पर"),("their upper arm","उनकी ऊपरी बाँह पर"),("their heel","उनकी एड़ी पर"),("the back of their hand","उनके हाथ के पीछे"),("their eyebrow","उनकी भौंह पर"),("their calf","उनकी पिंडली पर"),("their shoulder blade","उनके कंधे की हड्डी पर"),("their jaw","उनके जबड़े पर"),("wherever they ask","जहाँ वो कहें")]},
 'sensual':{'actions':[("Trail your mouth along","होंठ फिराते जाओ"),("Squeeze and release","दबाओ और छोड़ो"),("Warm with your breath","साँस से गर्म करो"),("Kiss without stopping on","बिना रुके किस करो"),("Scratch lightly down","हल्के से खरोंचो"),("Press your body against","अपना बदन सटाओ"),("Undo one thing near","पास की एक चीज़ खोलो"),("Circle slowly on","धीरे-धीरे गोल घुमाओ"),("Hold their gaze while touching","छूते वक्त नज़र मिलाए रखो"),("Two minutes only on","सिर्फ दो मिनट यहीं")],
        'places':[("their ribs","उनकी पसलियों पर"),("their navel","उनकी नाभि पर"),("their pulse point","उनकी नब्ज़ पर"),("the dip of their back","उनकी कमर के गड्ढे पर"),("their inner forearm","उनकी बाँह के अंदर"),("their knee crease","उनके घुटने की सिलवट पर"),("their sternum","उनकी छाती की हड्डी पर"),("their side","उनके बगल में"),("their shoulder line","उनके कंधे की रेखा पर"),("wherever they shiver","जहाँ वो सिहरें")]},
 'wild':{'actions':[("Work slowly on","धीरे-धीरे करो"),("Do not stop at","यहाँ मत रुको"),("Make them beg before","इससे पहले गिड़गिड़वाओ"),("Use your tongue on","जीभ इस्तेमाल करो"),("Hold them down and take","दबाकर ले लो"),("Change pace every ten seconds on","हर दस सेकंड रफ्तार बदलो"),("Edge and stop at","कगार पर लाकर रुको"),("Follow their instructions on","उनके निर्देश मानकर करो"),("Do it with the lights on at","रोशनी में करो"),("Both hands and mouth on","दोनों हाथ और मुँह")],
        'places':[("their inner thigh","उनकी जाँघ के अंदर"),("their lower stomach","उनके पेट के निचले हिस्से पर"),("the back of their thigh","उनकी जाँघ के पीछे"),("their hipbone","उनकी कूल्हे की हड्डी पर"),("their entire back","उनकी पूरी पीठ पर"),("wherever they cannot stay still","जहाँ वो स्थिर न रह पाएँ"),("two places at once","एक साथ दो जगह"),("a place they choose","जो जगह वो चुनें"),("their throat and lower","उनके गले और नीचे"),("everywhere, one pass","हर जगह, एक बार में")]},
}
WHO=[("Both at the same time","दोनों एक साथ"),("Loser of the last round","पिछले दौर का हारा हुआ")]
DUR=[("for two full minutes","पूरे दो मिनट"),("until they say stop","जब तक वो रुकने को न कहें"),("three separate times","तीन अलग-अलग बार")]

s=json.load(open('content/spin.wedges.json',encoding='utf-8'))
for band,slots in SPIN.items():
    for key,ltr in (('actions','a'),('places','p')):
        arr=s['bands'][band][key]; n=len(arr)
        for i,(en,hi) in enumerate(slots[key]):
            arr.append({"id":f"spin-{band}-{ltr}{n+i+1:02d}","en":en,"hi":hi})
for key,rows,pfx in (('who',WHO,'who'),('duration',DUR,'dur')):
    arr=s['wheels'][key]; n=len(arr)
    for i,(en,hi) in enumerate(rows):
        arr.append({"id":f"{pfx}-{n+i+1:02d}","en":en,"hi":hi})
json.dump(s,open('content/spin.wedges.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
a=len(s['bands']['soft']['actions']); p=len(s['bands']['soft']['places'])
w=len(s['wheels']['who']); u=len(s['wheels']['duration'])
print(f"spin: {a} x {p} x {w} who x {u} dur = {a*p*w*u:,} per band")

# ============ SCENE SETTER ============
SCENE={
 'soft':{'rolePairs':[(("an old friend visiting after years","सालों बाद आया पुराना दोस्त"),("the one who never left town","जो कभी शहर से गया ही नहीं")),
                      (("someone stuck in a lift","लिफ्ट में फँसा हुआ कोई"),("the only other person in it","उसमें मौजूद इकलौता दूसरा शख्स")),
                      (("a photographer","एक फोटोग्राफर"),("someone who hates being photographed","जिसे फोटो खिंचवाना पसंद नहीं")),
                      (("a new neighbour","नया पड़ोसी"),("the one who knocked first","जिसने पहले दस्तक दी")),
                      (("a language tutor","भाषा सिखाने वाला"),("a hopeless student","एक नाकाम छात्र")),
                      (("someone at a wedding they did not want to attend","शादी में आया अनिच्छुक मेहमान"),("the only other bored guest","इकलौता दूसरा ऊबा मेहमान"))],
         'places':[("in a bookshop that is about to close","बंद होने वाली किताब की दुकान में"),("on a bench in the rain","बारिश में एक बेंच पर"),("in a queue that is not moving","न सरकती हुई कतार में"),("at a bus stop at dawn","सुबह-सुबह बस स्टॉप पर"),("in a kitchen full of guests","मेहमानों से भरी रसोई में"),("on a rooftop with the city below","नीचे शहर वाली छत पर")],
         'openers':[("Start with: I did not think you would come.","इससे शुरू करो: मुझे नहीं लगा था तुम आओगे।"),
                    ("Start with: Can I ask you something odd?","इससे शुरू करो: कुछ अजीब सा पूछ सकता हूँ?"),
                    ("Start with a laugh at nothing.","बेवजह हँसकर शुरू करो।"),
                    ("Start with: You look different.","इससे शुरू करो: तुम अलग लग रहे हो।"),
                    ("Start by offering them something.","उन्हें कुछ देकर शुरू करो।")]},
 'sensual':{'rolePairs':[(("a photographer at a private shoot","निजी शूट का फोटोग्राफर"),("the subject who keeps moving closer","जो बार-बार पास आ जाता है")),
                         (("a stranger who bought your drink","जिसने तुम्हारा पेय खरीदा"),("the one who said yes to sitting down","जो बैठने को मान गया")),
                         (("someone stranded overnight","रातभर फँसा हुआ कोई"),("the host with one spare room","एक खाली कमरे वाला मेज़बान")),
                         (("a dance instructor","नृत्य सिखाने वाला"),("a student who cannot stop laughing","जिसकी हँसी नहीं रुकती")),
                         (("an artist who needs a model","मॉडल ढूँढता कलाकार"),("someone who said yes too fast","जिसने बहुत जल्दी हाँ कह दी")),
                         (("a returning traveller","लौटा हुआ यात्री"),("the one who waited","जो इंतज़ार करता रहा"))],
            'places':[("in a studio after everyone left","सबके जाने के बाद स्टूडियो में"),("in a guest room with thin walls","पतली दीवारों वाले मेहमान कमरे में"),("on a night train with the lights off","बत्तियाँ बुझी रात की ट्रेन में"),("in a garden after a party","पार्टी के बाद बगीचे में"),("in a lift stuck between floors","मंज़िलों के बीच अटकी लिफ्ट में"),("in a room where the rain is loud","जहाँ बारिश की आवाज़ तेज़ है")],
            'openers':[("Start with: Come closer, I cannot hear you.","इससे शुरू करो: पास आओ, सुनाई नहीं दे रहा।"),
                       ("Start with: How long do we have?","इससे शुरू करो: हमारे पास कितना वक्त है?"),
                       ("Start with: I have wanted to do this since we met.","इससे शुरू करो: मिलने के बाद से यही करना चाहता था।"),
                       ("Start with: Do not say anything yet.","इससे शुरू करो: अभी कुछ मत कहो।"),
                       ("Start by turning off the light.","बत्ती बुझाकर शुरू करो।")]},
 'wild':{'rolePairs':[(("someone who signed up for one hour","एक घंटे के लिए राज़ी हुआ कोई"),("the one keeping time","जो वक्त गिन रहा है")),
                      (("a rival finally cornered","आखिरकार घिरा हुआ प्रतिद्वंद्वी"),("the one who cornered them","जिसने घेरा")),
                      (("someone forbidden from speaking","बोलने से मना किया गया"),("the one who set that rule","जिसने नियम बनाया")),
                      (("a body on loan for the night","रातभर के लिए उधार दिया बदन"),("the one who borrowed it","जिसने उधार लिया")),
                      (("someone about to break a promise","वादा तोड़ने वाला कोई"),("the one who made them promise","जिसने वादा करवाया")),
                      (("a stranger who will not be seen again","फिर कभी न मिलने वाला अजनबी"),("the one who chose them","जिसने उन्हें चुना"))],
         'places':[("in a room with a chair in the middle","बीच में कुर्सी वाले कमरे में"),("wherever the door does not lock","जहाँ दरवाज़ा बंद नहीं होता"),("in a bed with the curtains open","खुले पर्दों वाले बिस्तर पर"),("on a floor with one lamp on","एक दीये वाले फर्श पर"),("in a place with a mirror on every wall","हर दीवार पर आईने वाली जगह"),("wherever there is no clock","जहाँ कोई घड़ी न हो")],
         'openers':[("Start with: You have one chance to say no.","इससे शुरू करो: मना करने का एक मौका है।"),
                    ("Start with: Sit down. Do not talk.","इससे शुरू करो: बैठो। बोलो मत।"),
                    ("Start with: Say the word and I stop.","इससे शुरू करो: शब्द बोलो और मैं रुक जाऊँगा।"),
                    ("Start with: You knew what tonight was.","इससे शुरू करो: तुम्हें पता था आज रात क्या है।"),
                    ("Start with: Show me.","इससे शुरू करो: दिखाओ।")]},
}
sc=json.load(open('content/scene-setter.slots.json',encoding='utf-8'))
for band,slots in SCENE.items():
    tgt=sc['bands'][band]
    n=len(tgt['rolePairs'])
    for i,(a,b) in enumerate(slots['rolePairs']):
        tgt['rolePairs'].append({"id":f"scene-{band}-r{n+i+1:02d}","a":{"en":a[0],"hi":a[1]},"b":{"en":b[0],"hi":b[1]}})
    for key,ltr in (('places','pl'),('openers','op')):
        arr=tgt[key]; n=len(arr)
        for i,(en,hi) in enumerate(slots[key]):
            arr.append({"id":f"scene-{band}-{ltr}{n+i+1:02d}","en":en,"hi":hi})
json.dump(sc,open('content/scene-setter.slots.json','w',encoding='utf-8'),ensure_ascii=False,indent=2)
r=len(sc['bands']['soft']['rolePairs']); p=len(sc['bands']['soft']['places']); o=len(sc['bands']['soft']['openers'])
print(f"scene: {r} roles x {p} places x {o} openers = {r*p*o:,} per band")
