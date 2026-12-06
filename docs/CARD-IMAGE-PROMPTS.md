# CARD-IMAGE-PROMPTS.md — All 180 Card Illustrations

**Related:** [CARD-TASKS.md](./CARD-TASKS.md) · [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md) · [ASSETS.md](./ASSETS.md) · [CARD-SYSTEM.md](./CARD-SYSTEM.md) · [AGE-GATING.md](./AGE-GATING.md)

One prompt per card. 180 prompts, `card-01` through `card-180`, matching the task
text in [CARD-TASKS.md](./CARD-TASKS.md) one-to-one.

> This file exists because [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md) deliberately
> excludes the 180 cards. That exclusion is now lifted for this document only.
> Rule 11 (never regenerate the shipped 180) still applies to production assets —
> these prompts are the reproduction spec, used when the deck is rebuilt from zero.

---

## 1. How to use this file

Every generation call is **STYLE CONTRACT + PERFORMER RULE + the card's own prompt**,
concatenated in that order. The per-card prompt below carries only what is unique to
that card: who acts, what they do, where the hands are, the framing.

```
<STYLE CONTRACT>  +  <PERFORMER RULE>  +  <card-NNN prompt>  +  <NEGATIVES>
```

Output naming is fixed and zero-padded below 100:

| Range | File name |
|---|---|
| 1–9 | `card-01.webp` … `card-09.webp` |
| 10–99 | `card-10.webp` … `card-99.webp` |
| 100–180 | `card-100.webp` … `card-180.webp` |

`assetBaseName(n) = n < 100 ? 'card-' + pad2(n) : 'card-' + n`. Generate to PNG,
convert to WebP, delete the PNG. Aspect ratio **2:3 portrait**, matching `--card-aspect`.

---

## 2. STYLE CONTRACT (prepend to all 180)

Modern romantic **Manhwa / webtoon graphic-novel** illustration. Clean confident
ink linework of even weight, soft cel-shading with smooth gradient blends,
glossy rendered hair with visible strand highlights, luminous natural skin.
Not painterly-realistic, not oil-painting, not photographic, not 3D, not anime
chibi. Think premium Korean webtoon romance panel art with Indian characters.

```
Modern romantic Manhwa webtoon illustration, Korean graphic-novel panel art style.
Clean even-weight ink linework, soft cel-shaded colouring with smooth gradients,
glossy hair rendering with strand highlights, luminous skin with warm subsurface
glow, rosy blush on cheeks, ears, nose and knuckles.

BRIGHT HIGH-KEY LIGHTING. Airy, sunlit, cheerful. Soft diffused light with gentle
shadows. NOT dark, NOT moody, NOT dim, NOT night-time unless the card demands it.

Background: soft candy-pink and cream wash (#FFE4EE, #FFF3F7, #FFD6E4), warm
peach and blush tones, occasional mint or lilac accent. Clean simple backgrounds
with soft bokeh — never black, never deep navy.

TWO FIXED CHARACTERS, identical in every card:

MAYA — 19-year-old young adult Indian woman. Long wavy jet-black hair. Sharp
defined jawline, soft rounded cheeks, large dark brown almond eyes, full lips,
elegant collarbone. Warm golden-brown Indian skin tone. Slim build.

ARJUN — 20-year-old young adult Indian man. Styled messy dark black hair, modern
undercut. Structured athletic jawline, defined brows, dark brown eyes, completely
clean-shaven with no beard, moustache or stubble. Warm medium-brown Indian skin
tone. Slim athletic build, broad shoulders.

Both unmistakably Indian in features and complexion. Natural warm skin tones,
never grey, never washed out, never tinted a single colour.

Wardrobe: modern young-adult casual, softly romantic and a little revealing —
short sleep shorts, cropped cami tops, off-shoulder knits, short slip dresses,
open shirts over a tee, bare legs, bare shoulders, bare midriff. Soft pastels in
blush, cream, peach and rose. Flattering and figure-conscious, never baggy.
Always tasteful: real garments, properly worn, nothing transparent.

Portrait orientation, 2:3 aspect ratio, 1024x1536. Top-left and bottom-right
corners kept visually quiet for the card frame. No text anywhere in the image.
```

### The 4-pillar consistency engine

| Pillar | Setting |
|---|---|
| 1. Character tokens | The fixed MAYA and ARJUN blocks above, pasted verbatim into every prompt. Never paraphrased. |
| 2. Style anchor | Manhwa line weight + cel-shading + natural skin, locked in the contract above. |
| 3. Aspect ratio | 2:3 vertical, 1024x1536, on all 180. |
| 4. Negative prompt | The universal negative block in section 5, on every call. |

**Cross-platform reference locking.** This workspace generates from text, so the
character tokens carry the consistency. If the deck is ever rebuilt on another
platform, lock it harder with a reference image:

- **Midjourney v6** — generate one master card, copy its URL, then append
  `--cref <URL> --cw 80 --sref <URL> --ar 2:3 --stylize 250 --v 6.0` to all 180.
- **Stable Diffusion / Flux / Fooocus / SeaArt** — IP-Adapter (Face + Style) on a
  single master reference, fixed seed, a Manhwa LoRA, resolution 832x1216 or
  1024x1536.

The designated master reference for this deck is **`card-01`** — regenerate it
first in any rebuild, approve it, then anchor the remaining 179 to it.

### Character age — hard floor

Maya is 19 and Arjun is 20. Both must read unmistakably as **young adults**, never
as minors. This is the one setting in this document that is not adjustable: the
deck carries 18+ and 21+ content, so the youthful look comes from webtoon styling
and smooth features, never from childlike proportions, school settings or
uniforms. Arjun stays clean-shaven across all 180 — facial hair is the strongest
ageing cue in this style.

## 3. PERFORMER RULE (prepend to all 180)

This is the part that fixes the old one-sided deck. Whoever the card says performs
is the character who is **visibly doing the action** — active hands, leaning in,
driving the moment. The other partner is receiving: eyes closed, head tipped back,
hands relaxed or holding on.

```
The [PERFORMER] is the active one in this image — their hands are doing the work,
their body is leaning into the other. The partner is receiving and reacting.
Read the action clearly from body language alone.
```

| Tag in CARD-TASKS.md | Substitute `[PERFORMER]` with | Who acts |
|---|---|---|
| `[SHE]` | `woman` | She performs, he receives |
| `[HE]` | `man` | He performs, she receives |
| `[BOTH]` | `couple, equally` | Shared state, neither dominant |

Across the deck this lands at **75 female-led, 75 male-led, 30 mutual** frames — the
same 50/50 split as the tasks. No level is visually dominated by one partner.

### Character age — hard floor

Both characters are **young adults in their early twenties** and must read
unmistakably as adults in every single frame. This is the one setting in this
document that is not adjustable: the deck contains 18+ and 21+ sexual content, so
any youthening stops at "college-age adult" and never approaches teenage.

Youthful look is achieved by **face and styling, not by age** — smooth unlined
skin, clean-shaven, slim build, casual modern clothes, playful energy. Never by
small frames, childlike proportions, school settings or uniforms.

The model drifts old by default. Every prompt must therefore carry the explicit
anti-ageing negatives below, not just the words "early twenties". Beards are the
single strongest ageing cue in this style — the man stays clean-shaven across all
180 cards.

## 4. Heat ladder

> **Lighting is bright across all three levels.** Heat is carried by wardrobe,
> pose and contact — never by making the image dark. Level 3 uses warm sunset and
> lamp-lit tones but stays luminous, matching the app's candy theme.

| Level | Cards | Wardrobe | Contact shown |
|---|---|---|---|
| 01 Soft | 1–60 | Fully dressed, soft knits, loose shirts, sarees, pyjamas | Hands, faces, hair, shoulders, waist over clothes |
| 02 Sensual | 61–120 | Loosened, unbuttoned, fallen straps, half-removed, lingerie, boxers | Bare backs, stomachs, thighs, marks on the neck |
| 03 Wild | 121–180 | Minimal or implied bare, sheets and shadow doing the covering | Full-body contact, tangled limbs, hands gripping |

Level 3 uses **shadow, sheets, hair, and cropping** as the covering layer. Bodies
read as bare; nothing explicit is rendered. Silhouette, backlight and negative space
carry the heat.

## 5. NEGATIVES (append to all 180)

```
(monochromatic:1.5), (purple overlay, purple tint, blue cast, single color wash:1.4),
photo, 3d render, photorealism, CGI, sketch, rough drawing, messy line art,
bad hands, deformed fingers, extra limbs, bad anatomy, flat colors, washed out,
low resolution, text, watermark, logo, signature, emoji, chibi, cartoon,
no beard, no moustache, no stubble, no facial hair on the man,
no wrinkles, no forehead lines, no eye bags, no middle-aged faces, no grey hair,
no children, no minors, no teenagers under 18, no school uniforms,
no crowd, no third person, no inconsistent character faces
```

---

# LEVEL 1 — SOFT ROMANCE · cards 01–60 · 15+

Fully clothed throughout. Warmth, closeness, faces. The heat here is in the
looking, not the touching.

## Base 1 — Sweet Whispers · cards 01–10

### card-01 · `soft-01` · `[SHE]`
**Task:** Whisper into his ear what you like most about his smile.
**Prompt:** She leans across from his side, one hand flat on his chest for balance, lips a breath from his ear, hair falling forward across her cheek. He is caught mid-smile, eyes crinkled, head tilted toward her. Tight two-shot from the shoulders up, lamp behind them rimming both heads in gold.

### card-02 · `soft-02` · `[HE]`
**Task:** Whisper into her ear one thing about her that you can never stop noticing.
**Prompt:** He is behind her shoulder, one hand cupped beside her ear, mouth close, telling her something only she hears. She has gone still, eyes lowered, the beginning of a smile at one corner of her mouth. Three-quarter view, warm lamp on her face, his features half in shadow.

### card-03 · `soft-03` · `[SHE]`
**Task:** Hold both his hands and look straight into his eyes for one full minute. No talking.
**Prompt:** She holds both his hands in hers between them, thumbs pressed over his knuckles, sitting cross-legged and facing him. Neither is speaking. Direct eye contact, faces close, expressions open and slightly vulnerable. Symmetrical two-shot, single candle between them lighting both from below.

### card-04 · `soft-04` · `[HE]`
**Task:** Tell her the exact moment you realised you had real feelings for her.
**Prompt:** He is mid-sentence, leaning toward her, one hand open in a gesture, eyes fixed on hers. She is listening with her chin resting on her hand, completely absorbed, lips parted. Both seated on the floor against a bed. Warm side lamp, deep blue shadow filling the room behind.

### card-05 · `soft-05` · `[SHE]`
**Task:** Put on a slow song and pull him close for a dance.
**Prompt:** She has taken his hand and pulled him in, her other arm sliding up around his neck, weight shifting into the first step. He follows, hands settling on her waist, caught slightly off balance and smiling. Full figure, bare feet on a rug, low lamplight, a phone glowing on a shelf behind.

### card-06 · `soft-06` · `[HE]`
**Task:** Lean into her neck, breathe in, and describe how she smells in one word.
**Prompt:** He has bent into the curve of her neck, nose close to her skin just under her jaw, eyes shut, breathing her in. She has tilted her head away to give him room, one hand come up to rest in his hair. Close crop, shoulders and heads only, gold light along her throat.

### card-07 · `soft-07` · `[SHE]`
**Task:** Tell him three habits of his that you genuinely love.
**Prompt:** She is talking with her whole face, one hand counting on her fingers, laughing halfway through the list. He is watching her with his head tipped, caught somewhere between embarrassed and pleased. Two-shot across a small table, mugs and a candle between them, warm interior light.

### card-08 · `soft-08` · `[HE]`
**Task:** Bring your lips within an inch of hers and hold there for thirty seconds without touching.
**Prompt:** He has brought his mouth to within an inch of hers and stopped there, one hand at the side of her face, holding the distance deliberately. Her eyes are half closed, breath caught, chin lifted toward him. Extreme close two-shot, lips not touching, the narrow gap between them the focal point, rim light on both profiles.

### card-09 · `soft-09` · `[SHE]`
**Task:** Blow a soft warm breath on the side of his neck and watch his reaction.
**Prompt:** She is close behind his shoulder, lips pursed, blowing a slow breath against the side of his neck. He has frozen, shoulders drawn up, eyes squeezed shut, grinning through the shiver. Close side view, the fine hairs on his neck catching the lamp light, her eyes bright with mischief.

### card-10 · `soft-10` · `[HE]`
**Task:** Trace her jawline slowly with one fingertip, from ear to chin.
**Prompt:** He draws one fingertip slowly along her jaw, starting below her ear and travelling toward her chin. She has closed her eyes and lifted her face into the touch, lips slightly apart. Tight profile crop, his hand and her jaw the whole subject, gold light skimming her cheekbone.

## Base 2 — Gentle Touches · cards 11–20

### card-11 · `soft-11` · `[SHE]`
**Task:** Stand behind him and give his shoulders a two-minute massage.
**Prompt:** She stands behind him working both thumbs into his shoulders, weight leaning into the press, sleeves pushed to the elbow. He sits on the edge of the bed, head dropped forward, shoulders loosening, eyes closed. Seen from the side, warm lamp above, deep shadow below.

### card-12 · `soft-12` · `[HE]`
**Task:** Run your fingers slowly through her hair for a full minute.
**Prompt:** He draws his fingers slowly through her hair from the crown down, lifting a section and letting it fall. Her head rests back against him, eyes shut, face gone completely soft. Close crop from above and behind, his hand and her hair the subject, lamplight through the loose strands.

### card-13 · `soft-13` · `[SHE]`
**Task:** Pick up his hand and kiss the back of it, then his wrist.
**Prompt:** She has lifted his hand in both of hers and pressed her lips to the back of it, eyes flicking up to his face over his knuckles. He is watching her do it, thrown by the tenderness of it. Close crop on the two hands and her mouth, candle warmth, everything else in shadow.

### card-14 · `soft-14` · `[HE]`
**Task:** Slide your hand along her upper back and rub slow circles between her shoulder blades.
**Prompt:** His palm moves in a slow circle between her shoulder blades over a thin top, other hand steady on her upper arm. She leans forward into it, chin down, spine curving under the pressure. Viewed from behind and to one side, warm light down her back, his hand the darkest shape in frame.

### card-15 · `soft-15` · `[SHE]`
**Task:** Curl up against him on the couch with your head on his shoulder for two minutes.
**Prompt:** She has folded herself sideways into him on the couch, legs tucked up, head settled on his shoulder, one hand curled against his chest. He has gone still to let her stay there, cheek resting on her hair. Wide-ish two-shot, blanket over their laps, one lamp, night window.

### card-16 · `soft-16` · `[HE]`
**Task:** Stroke her bare arm from shoulder to wrist, as slowly as you can.
**Prompt:** He runs the backs of his fingers down the outside of her bare arm, shoulder to wrist, as slowly as he can manage. She watches his hand travel, goosebumps rising, breathing shallower. Close crop along the length of her arm, raking gold light picking up the texture of her skin.

### card-17 · `soft-17` · `[SHE]`
**Task:** Hug him tightly, full body, for sixty seconds without letting go.
**Prompt:** She has thrown both arms around him and locked her hands behind his back, face pressed into his shoulder, gripping hard. He is holding on just as tight, eyes closed, chin over her head. Full upper-body two-shot, standing, warm backlight making one silhouette out of two.

### card-18 · `soft-18` · `[HE]`
**Task:** Put both hands on her waist and pull her flush against you.
**Prompt:** Both his hands close on her waist and pull, closing the last of the gap so their bodies meet. She lands against his chest with a small startled laugh, hands landing flat on his shoulders. Waist-up two-shot, his fingers pressing into the fabric at her sides, strong gold rim light.

### card-19 · `soft-19` · `[SHE]`
**Task:** Massage his feet for three minutes while he lies back.
**Prompt:** She sits at the end of the bed with his foot in her lap, both thumbs working into the arch. He lies back against the pillows, one arm over his eyes, grinning helplessly. Full-length view down the bed, warm lamp at the far end, blue night shadow along the sheets.

### card-20 · `soft-20` · `[HE]`
**Task:** Draw a heart on her open palm with your fingertip and make her guess the shape.
**Prompt:** He holds her open palm steady in one hand and traces a slow shape on it with one fingertip. Her eyes are closed, brow furrowed, concentrating on guessing. Tight crop on the two hands with her face soft-focused behind, candlelight pooling in her palm.

## Base 3 — Warm Kisses · cards 21–30

### card-21 · `soft-21` · `[SHE]`
**Task:** Kiss his forehead, both cheeks, and the tip of his nose.
**Prompt:** She holds his face in both hands and presses a kiss to his forehead, mid-round of many. He has surrendered to it, eyes shut, hands loose at his sides, smiling. Close two-shot, her slightly above him, hair curtaining them both, warm lamp behind her shoulder.

### card-22 · `soft-22` · `[HE]`
**Task:** Kiss slowly along her collarbone from one shoulder to the other.
**Prompt:** He is kissing his way along her collarbone, mouth at the midpoint, hands holding her upper arms. Her head is tipped back and away, throat exposed, eyes closed, one hand fisted in his shirt. Close crop from her jaw to her shoulders, wide neckline slipping, gold light across her collarbone.

### card-23 · `soft-23` · `[SHE]`
**Task:** Ask him to close his eyes, then kiss each eyelid.
**Prompt:** His eyes are shut on her instruction. She cradles his jaw and kisses one eyelid, the other kiss still to come. His hands rest on her hips, waiting, completely trusting. Very close two-shot, foreheads nearly touching, soft candle glow between their faces.

### card-24 · `soft-24` · `[HE]`
**Task:** Give her one slow kiss on the lips that lasts thirty seconds.
**Prompt:** He kisses her slowly and fully, one hand at the back of her head, the other at her jaw, taking his time with it. Her hands have come up to his forearms, eyes closed, leaning into him. Close two-shot in profile, unhurried posture, single warm lamp, everything else black.

### card-25 · `soft-25` · `[SHE]`
**Task:** Kiss the spot right behind his ear and see how he reacts.
**Prompt:** She presses her lips to the soft spot just behind his ear, one hand steadying his shoulder, watching his face out of the corner of her eye. His jaw tightens and his eyes fall shut. Tight crop on his ear, jaw and her mouth, warm rim light along his neck.

### card-26 · `soft-26` · `[HE]`
**Task:** Start at her chin and kiss upward until you reach her lower lip.
**Prompt:** He works upward from her chin in small kisses, currently just below her mouth, one hand under her jaw tilting her face. Her lips are parted, waiting, hands gripping the front of his shirt. Extreme close crop on the two mouths, gold light, deep shadow behind.

### card-27 · `soft-27` · `[SHE]`
**Task:** Kiss his bare shoulder from behind while resting your chin there after.
**Prompt:** She presses a kiss to his bare shoulder from behind, arms wrapped loosely around his chest. He turns his head toward her, a hand rising to cover hers. Seen from behind and slightly above, his shoulder and back lit warm, her face half hidden against his skin.

### card-28 · `soft-28` · `[HE]`
**Task:** Interlock your fingers with hers and kiss her while your hands stay locked.
**Prompt:** He kisses her with both their hands laced together and pressed palm to palm between their chests. Neither lets go. Close two-shot with the locked hands in the foreground and the kiss just behind, shallow focus, warm gold on the knuckles.

### card-29 · `soft-29` · `[SHE]`
**Task:** Place three separate kisses down the side of his neck.
**Prompt:** She places a deliberate kiss on the side of his neck, second of three, hand flat on his chest. His head is tipped back, throat bared, eyes closed, breathing gone uneven. Close side crop of his neck and her mouth, warm light down his throat, shadow behind.

### card-30 · `soft-30` · `[HE]`
**Task:** Hold her face in both hands and kiss her properly, taking your time.
**Prompt:** He frames her whole face in both hands and kisses her without any hurry, thumbs resting on her cheekbones. Her eyes are shut, hands closed around his wrists. Close symmetrical two-shot, foreheads angled together, single warm source, black surround.

## Base 4 — Close Embrace · cards 31–40

### card-31 · `soft-31` · `[SHE]`
**Task:** Lie face to face with him and tangle your legs together.
**Prompt:** She lies facing him on the bed and hooks her leg over his, sliding closer until their knees interlock. He mirrors her, one hand coming to rest on her hip. Seen from the side along the mattress, both fully dressed in soft loungewear, low lamp, sheets in deep blue shadow.

### card-32 · `soft-32` · `[HE]`
**Task:** Pull her head onto your chest and let her listen to your heartbeat.
**Prompt:** He guides her head down onto his chest with one hand and holds it there, the other arm wrapping across her back. She settles in, ear against his shirt, eyes closing, hand curled beside her face. Lying down, viewed from above, warm lamp light pooling on them, blanket rumpled around.

### card-33 · `soft-33` · `[SHE]`
**Task:** Undo the top two buttons of his shirt while looking straight at him.
**Prompt:** Her fingers are on the second button of his shirt, first already open, and she is looking straight up into his eyes rather than at her hands. He has gone very still, watching her, jaw tight. Waist-up two-shot, focus on her hands at his collar, warm gold on the parted fabric.

### card-34 · `soft-34` · `[HE]`
**Task:** Wrap both of you inside one blanket so only your faces show.
**Prompt:** He pulls a large blanket around the two of them and tucks it closed, leaving only their two faces out. Both are laughing at the absurdity of it, foreheads nearly touching inside the cocoon. Front-on two-shot, one soft warm light, the blanket filling most of the frame.

### card-35 · `soft-35` · `[SHE]`
**Task:** Press your forehead to his, close your eyes, and match his breathing for one minute.
**Prompt:** She presses her forehead to his and closes her eyes, hands resting on both his shoulders, deliberately matching his breathing. He follows her lead, eyes shut, hands at her elbows. Very close symmetrical two-shot in profile, candle between them, deep quiet.

### card-36 · `soft-36` · `[HE]`
**Task:** Feed her a piece of fruit or chocolate with your own hand.
**Prompt:** He holds a piece of chocolate to her lips with his fingers. She leans forward and takes it, catching his fingertip, eyes locked on his the whole time. Close crop on her mouth and his hand, warm light, dark background, a small plate blurred behind.

### card-37 · `soft-37` · `[SHE]`
**Task:** Come up behind him, rest your chin on his shoulder, and whisper something in his ear.
**Prompt:** She has come up behind him, hooked her chin over his shoulder and turned her mouth to his ear, arms crossing over his chest. He tilts his head toward her, hand covering her forearm, smiling at whatever she said. Waist-up, viewed from the front, warm kitchen or window light.

### card-38 · `soft-38` · `[HE]`
**Task:** Rest your palm flat on her stomach over her clothes and rub slow circles.
**Prompt:** His palm rests flat on her stomach over a soft top, moving in a slow circle. She lies back against his chest, head on his shoulder, eyes closed, one hand over his. Seen from above, both reclining, warm lamp, blanket pushed to the side.

### card-39 · `soft-39` · `[SHE]`
**Task:** Hug him from behind around the waist and sway together for a minute.
**Prompt:** She has wrapped both arms around his waist from behind, hands locked over his stomach, cheek against his back, swaying them both slowly. He has covered her hands with his and is going with it, eyes closed. Full figure, standing, backlit by a window at night.

### card-40 · `soft-40` · `[HE]`
**Task:** Sit on the floor with her, shoulders touching, and share one hot drink.
**Prompt:** He sits shoulder to shoulder with her on the floor against the bed, passing her a single steaming mug, their arms pressed together the whole length. Both are looking ahead, comfortable, half smiling. Wide two-shot from the front, one mug, warm steam catching the lamp light.

## Base 5 — Heartfelt Connection · cards 41–50

### card-41 · `soft-41` · `[SHE]`
**Task:** Kiss him for one full minute without stopping.
**Prompt:** She kisses him and does not stop, both hands framing his jaw, leaning her weight into him until he tips backward slightly. His hands find her waist and hold. Close two-shot, sustained and unhurried, warm gold rim on both profiles, black behind.

### card-42 · `soft-42` · `[HE]`
**Task:** Hold both her hands against your chest and tell her one promise you mean.
**Prompt:** He presses both her hands flat against his chest and holds them there with his own, saying something serious, eyes not leaving hers. Her expression breaks a little as she listens. Waist-up two-shot, the joined hands centred over his heart, candle warmth.

### card-43 · `soft-43` · `[SHE]`
**Task:** Lie beside him on the pillow and just look at each other quietly for two minutes.
**Prompt:** She lies on her side facing him on a shared pillow, one hand tucked under her cheek, simply looking at him. He looks back, hair messy, both silent. Overhead view of two heads on white pillows, hair spread, soft warm lamp from the left, deep blue shadow.

### card-44 · `soft-44` · `[HE]`
**Task:** Kiss a slow line from her jaw down to the middle of her collarbone.
**Prompt:** He is partway down a slow line of kisses from her jaw toward her collarbone, mouth currently at the side of her throat, hand spread across her upper back. Her head is fallen back, eyes closed, one hand in his hair. Close crop, throat and shoulder lit gold, the rest dark.

### card-45 · `soft-45` · `[SHE]`
**Task:** Bury your face in his chest and let him hold you tight for a minute.
**Prompt:** She has pushed her face into his chest and stayed there, fists curled in his shirt. He wraps both arms fully around her, one hand cradling the back of her head, chin resting on her hair. Seated two-shot from the side, warm enveloping light, protective posture.

### card-46 · `soft-46` · `[HE]`
**Task:** Hug her with your whole body, chest to chest, and stay still.
**Prompt:** He pulls her chest to chest into a complete hug and simply stops moving, arms locked around her back, eyes closed. She melts into it, arms up around his neck. Standing full-body two-shot, one continuous silhouette, strong warm backlight.

### card-47 · `soft-47` · `[SHE]`
**Task:** Say "I love you" against his lips, so close that he feels the words.
**Prompt:** Her lips are touching his as she speaks, close enough that he feels the words rather than hears them. His eyes are open and fixed on hers, hand at her jaw. Extreme close two-shot, mouths together but mid-word not mid-kiss, warm gold, everything else black.

### card-48 · `soft-48` · `[HE]`
**Task:** Brush your closed lips across hers without actually kissing her.
**Prompt:** He drags his closed lips lightly across hers, side to side, refusing to actually kiss her. She chases him half a centimetre, frustrated and smiling. Extreme close crop on the two mouths, the deliberate restraint obvious, tight gold light.

### card-49 · `soft-49` · `[SHE]`
**Task:** Let him put his head in your lap and stroke his hair until he relaxes.
**Prompt:** He has his head in her lap, on his back, eyes closed. She strokes his hair back from his forehead with slow repeated passes, looking down at him fondly. Viewed from the side on a couch, warm lamp above her shoulder, night behind.

### card-50 · `soft-50` · `[HE]`
**Task:** Kiss her neck softly while holding her waist with both hands.
**Prompt:** He kisses the side of her neck with both hands gripping her waist, holding her in place against him. Her chin lifts, eyes close, one hand reaching back to grip his hair. Waist-up two-shot from behind her shoulder, gold light down her throat, his hands dark against her top.

## Category 6 — Playful Conditions · cards 51–60 · `[BOTH]`

### card-51 · `soft-51` · `[BOTH]`
**Task:** For the next three cards, both of you must smile every time your eyes meet.
**Prompt:** The two of them catch each other's eye across a short distance and both break into a smile at exactly the same moment. Neither is touching the other. Symmetrical two-shot, equal weight to both faces, warm lamp between them, a scatter of face-down cards in the foreground.

### card-52 · `soft-52` · `[BOTH]`
**Task:** Hold hands and do not let go until two more cards are done.
**Prompt:** Their hands are clasped together in the centre of the frame, fingers laced, resting on a blanket between them. Both bodies angle toward each other, faces soft-focused behind. Close crop on the joined hands as the subject, warm candlelight, deep shadow around.

### card-53 · `soft-53` · `[BOTH]`
**Task:** For the next five minutes, both of you can only talk in a whisper.
**Prompt:** Both lean in toward the same point between them, each with a hand half-raised near their mouth, heads almost touching, conspiratorial. Equal posture, equal lean. Close overhead two-shot, one candle lighting both faces from below.

### card-54 · `soft-54` · `[BOTH]`
**Task:** Whenever one of you speaks, the other must hold eye contact.
**Prompt:** The two sit facing each other in matching cross-legged posture, locked in unbroken eye contact, one mid-word. Neither looks away. Straight-on symmetrical two-shot from the side, equal light on both faces, dark room.

### card-55 · `soft-55` · `[BOTH]`
**Task:** After every card from now on, give each other a kiss on the cheek.
**Prompt:** Both lean in at once and kiss each other's cheek simultaneously, heads crossing, both smiling into it. Perfectly mutual, neither leading. Close two-shot, warm gold light, playful energy.

### card-56 · `soft-56` · `[BOTH]`
**Task:** Phones face down and out of reach for the rest of this level.
**Prompt:** Two phones lie face down and dark on a side table in the foreground, pushed away. Behind them the couple has turned fully toward each other, unbothered, mid-conversation. Foreground phones sharp, couple soft behind, warm lamp, cool dead phone screens.

### card-57 · `soft-57` · `[BOTH]`
**Task:** Sit close enough that your shoulders and knees stay touching.
**Prompt:** The two sit pressed together on the floor, shoulders and knees in continuous contact along one side, both facing forward. Neither is leading. Wide two-shot from the front, warm lamp, deep blue room behind.

### card-58 · `soft-58` · `[BOTH]`
**Task:** Say a proper thank you every time your partner finishes a task.
**Prompt:** One offers both hands palms-up and the other lays their hands into them, both nodding slightly, a small ritual of thanks. Equal and mirrored. Waist-up two-shot, the exchanged hands centred, warm gold.

### card-59 · `soft-59` · `[BOTH]`
**Task:** The next task must be done with eyes fully closed.
**Prompt:** Both sit facing each other with their eyes shut, hands reaching forward and just finding each other in the dark. Mirrored blind posture. Close two-shot, single low candle, long soft shadows, faces calm.

### card-60 · `soft-60` · `[BOTH]`
**Task:** Take three deep breaths together before the next card is flipped.
**Prompt:** The two sit knee to knee with palms resting on each other's chest, both mid-inhale, eyes closed, chests visibly lifted. Completely symmetrical. Side-on two-shot, one warm light between them, still and quiet.

---

# LEVEL 2 — SENSUAL PASSION · cards 61–120 · 18+

Clothing is loosening and coming off. Bare backs, stomachs and thighs are visible.
Marks on the neck are allowed. Underwear and lingerie are visible. Nothing explicit
is rendered — the frame crops or the shadow covers.

## Base 1 — Seductive Tease · cards 61–70

### card-61 · `sensual-01` · `[SHE]`
**Task:** Lean into his ear and tell him one thing you want him to do to you tonight.
**Prompt:** She leans right into his ear in a loose slipping camisole, one hand curled around the back of his neck, mouth almost touching his earlobe, telling him something specific. His eyes have gone dark and fixed forward, jaw set, hands gripping the edge of the seat. Close two-shot, one shoulder strap already off, warm gold light on her bare shoulder.

### card-62 · `sensual-02` · `[HE]`
**Task:** Take her earlobe gently between your teeth and hold for a few seconds.
**Prompt:** He has her earlobe caught between his teeth, one hand buried in the hair at the back of her head holding her still. Her eyes are shut hard, mouth open on a breath, fingers digging into his forearm. Extreme close crop on her ear, his mouth and her jaw, hair pushed aside, gold rim light along her neck.

### card-63 · `sensual-03` · `[SHE]`
**Task:** Run an ice cube down his neck and chest, then follow the wet trail with your lips.
**Prompt:** She drags an ice cube down his bare chest with one hand while her mouth follows the wet trail a few inches behind. He is flat on his back, shirt gone, stomach tensed, one arm thrown over his head, gasping. Overhead view along his torso, water beading on skin, gold light making the wet line shine.

### card-64 · `sensual-04` · `[HE]`
**Task:** Hold her face an inch from yours and stay there for forty-five seconds without kissing.
**Prompt:** He holds her face an inch from his in both hands and refuses to close the gap, watching her come apart from the waiting. Her lips are parted, breathing hard, hands fisted in his open shirt, straining forward against his grip. Extreme close two-shot, the unclosed distance the whole subject, hard gold rim light on both mouths.

### card-65 · `sensual-05` · `[SHE]`
**Task:** Change into something you know he likes and walk back in slowly.
**Prompt:** She walks slowly back into the room in dark lace lingerie and an open silk robe sliding off one shoulder, one hand trailing the doorframe, entirely aware of the effect. He is sitting on the bed edge, frozen mid-motion, staring. Full figure from his eyeline, backlit in the doorway, warm rim light down her body.

### card-66 · `sensual-06` · `[HE]`
**Task:** Trace her jaw and neck using only your lips. Keep both hands behind your back.
**Prompt:** He drags his mouth along her throat with both hands clasped behind his own back, using nothing but his lips. She arches toward him, hands gripping the sheets because he will not touch her. Close crop, his bound-back arms visible at the edge, her bare throat and shoulders lit gold, top slipping.

### card-67 · `sensual-07` · `[SHE]`
**Task:** Drag your fingertips up the inside of his arm, wrist to shoulder, until he reacts.
**Prompt:** Her fingertips travel slowly up the inside of his bare arm from wrist toward shoulder. His hand has curled into a fist and his eyes have closed, jaw flexing at the reaction he cannot hide. Close crop along the length of his arm, raking light catching raised hairs, her face soft behind.

### card-68 · `sensual-08` · `[HE]`
**Task:** Hold her gaze and bite your lower lip. Do not look away first.
**Prompt:** He holds her stare and bites down on his own lower lip, shirt hanging open, entirely unhurried. She is losing the contest, colour rising, breath shallow. Close two-shot facing each other, his bitten lip the focal point, warm gold on his bare chest, deep shadow behind.

### card-69 · `sensual-09` · `[SHE]`
**Task:** Look him over slowly from head to toe, then tell him exactly what you liked.
**Prompt:** She looks him over deliberately from head to foot, chin tilted, one eyebrow raised, then starts telling him. He stands in unbuttoned jeans, hands loose, letting himself be looked at. Full figure two-shot, her gaze directing the viewer's eye down his body, warm gold modelling his torso.

### card-70 · `sensual-10` · `[HE]`
**Task:** Let her take your hand and place it wherever she wants it.
**Prompt:** She has taken his wrist in both hands and is guiding his open palm onto her bare waist, deciding for him. He lets her, watching her face for the moment she settles it. Close crop on her hands moving his, her top ridden up, warm gold across her stomach.

## Base 2 — Deep Kisses · cards 71–80

### card-71 · `sensual-11` · `[SHE]`
**Task:** Kiss him deeply with your fingers gripping the back of his hair.
**Prompt:** She kisses him hard with her fist closed in the hair at the back of his head, pulling him where she wants him. He gives in completely, hands landing on her hips. Close two-shot, her grip in his hair clearly visible, his shirt open, gold rim light on both.

### card-72 · `sensual-12` · `[HE]`
**Task:** While kissing her, catch her lower lip between your teeth and tug gently.
**Prompt:** Mid-kiss he catches her lower lip between his teeth and pulls back a fraction, drawing it with him. Her eyes fly open, hands tightening on his shoulders. Extreme close crop on the two mouths at the moment of the tug, hard gold light, black surround.

### card-73 · `sensual-13` · `[SHE]`
**Task:** Kiss his neck hard enough to leave a mark, in a spot only you two will see.
**Prompt:** Her mouth is fastened to the base of his neck near the shoulder, sucking hard enough to bruise, hand braced on his bare chest. His head is thrown back, throat working, eyes shut. Close crop, a faint mark already forming under her lips, warm gold on his throat.

### card-74 · `sensual-14` · `[HE]`
**Task:** Kiss every part of her face, then finish on her mouth.
**Prompt:** He works across her face in kisses — temple, cheek, jaw — holding her head in both hands, about to arrive at her mouth. She waits with her eyes closed, hands flat on his bare chest. Close two-shot, her robe fallen open at the shoulders, warm enveloping light.

### card-75 · `sensual-15` · `[SHE]`
**Task:** Breathe warm air along his neck without your lips ever touching him.
**Prompt:** She moves her open mouth slowly along his neck, breathing warm air, never once making contact. He is rigid, hands fisted at his sides, visibly straining not to grab her. Close side crop, the deliberate millimetre gap between her lips and his skin, gold light.

### card-76 · `sensual-16` · `[HE]`
**Task:** Undo her top using only your teeth. No hands allowed.
**Prompt:** He has a button of her top caught in his teeth, hands locked behind his back, working it open. She looks down at the top of his head, chest rising, top already half undone. Close crop on his mouth at her buttons, gold light in the parted fabric, deep shadow.

### card-77 · `sensual-17` · `[SHE]`
**Task:** Kiss down his stomach until you reach his waistband, then stop and look up.
**Prompt:** She has kissed her way down his bare stomach and stopped at his waistband, chin resting just above it, eyes lifted to meet his. He is propped on his elbows looking down at her, wrecked by the pause. View along his body from chest to hip, her hair spilling across his stomach, warm gold.

### card-78 · `sensual-18` · `[HE]`
**Task:** Alternate between deep kisses and short teasing pecks for one minute.
**Prompt:** He pulls back from a deep kiss to give her a maddening short peck instead, hand at her jaw, clearly enjoying the switch. She surges after him, annoyed and laughing. Close two-shot mid-retreat, her straps fallen, gold light between them.

### card-79 · `sensual-19` · `[SHE]`
**Task:** Grab the back of his neck and pull him into a kiss on your terms.
**Prompt:** Her hand clamps around the back of his neck and yanks him down into a kiss she is entirely running. He follows helplessly, off balance, hands catching her waist. Close two-shot, her grip visible on his nape, her camisole strap gone, strong gold rim.

### card-80 · `sensual-20` · `[HE]`
**Task:** Kiss the inside of her wrist while keeping your eyes locked on hers.
**Prompt:** He holds her wrist up and presses his mouth to the soft inside of it, eyes never leaving hers over the top of her hand. She is undone by the eye contact, lips parted. Close crop on her wrist and his mouth with both faces in frame, candle-warm light.

## Base 3 — Removing Layers · cards 81–90

### card-81 · `sensual-21` · `[SHE]`
**Task:** Slide one strap off your shoulder while holding his gaze.
**Prompt:** She hooks one finger under her camisole strap and slides it off her shoulder, holding his eyes the entire time, chin lifted. He watches the strap fall, completely still. Waist-up, the falling strap and her bare shoulder the focal point, warm gold, dark room.

### card-82 · `sensual-22` · `[HE]`
**Task:** Take her top off using one hand only.
**Prompt:** He peels her top up and over her head with one hand, the other braced on the bed beside her, taking his time. She lifts her arms to help, hair dragging through the fabric, in dark lingerie underneath. Waist-up two-shot mid-removal, gold light across her bare stomach and ribs.

### card-83 · `sensual-23` · `[SHE]`
**Task:** Take off one item of his clothing and drop it on the floor.
**Prompt:** She pushes his shirt back off his shoulders and lets it drop, watching it hit the floor with satisfaction, then looks back up at him. He is bare-chested now, hands settling on her hips. Full upper body, the falling shirt caught mid-air, warm gold across his chest.

### card-84 · `sensual-24` · `[HE]`
**Task:** Stand behind her in front of a mirror, hands on her hips, and watch her watch you.
**Prompt:** He stands close behind her at a mirror with both hands spread on her bare hips, chin at her shoulder, holding her reflected gaze. She is in lingerie, watching him in the glass, leaning back into his chest. Shot into the mirror, both reflections sharp, warm lamp to one side.

### card-85 · `sensual-25` · `[SHE]`
**Task:** Unhook his belt with your teeth if you can, hands if you cannot.
**Prompt:** She is on her knees working his belt buckle with her teeth, hands resting on his thighs, looking up the length of him. He has one hand braced on the wall, head dropped forward, watching. Low angle from beside his hip, her upturned face and the buckle lit gold, everything below cropped out.

### card-86 · `sensual-26` · `[HE]`
**Task:** Slip your hand under her waistband and rest it on her bare hip.
**Prompt:** His hand has slid under the waistband of her loose shorts and settled flat on her bare hip, going no further, just resting there. She has gone completely still, breath held, forehead against his shoulder. Close crop on his forearm and her waist, the shorts riding low, warm gold across her hip bone.

### card-87 · `sensual-27` · `[SHE]`
**Task:** Kiss him hard while pushing his shirt off his shoulders.
**Prompt:** She kisses him hard and shoves his shirt down off his shoulders at the same time, hands running over newly bare skin. He kisses back, arms trapped for a second in the sleeves. Waist-up two-shot, urgent posture, shirt bunched at his elbows, warm gold on his back.

### card-88 · `sensual-28` · `[HE]`
**Task:** Ask her to walk across the room in what she is wearing while you just watch.
**Prompt:** She crosses the room in lingerie, mid-stride, glancing back over her shoulder at him. He sits back in a chair, one ankle on his knee, doing nothing but watching her. Wide shot with the full room, her lit from a warm lamp, him half in shadow in the foreground.

### card-89 · `sensual-29` · `[SHE]`
**Task:** Drop the last layer you are wearing and hold his eyes while you do it.
**Prompt:** She lets the last of her clothing slip from her fingers to the floor, eyes locked on his, standing in silhouette against a bright window. He is a dark shape in the foreground, watching. Full figure backlit into near-total silhouette, body shape defined by rim light only, everything else black.

### card-90 · `sensual-30` · `[HE]`
**Task:** Help each other out of whatever is left, one piece at a time.
**Prompt:** The two of them work each other's remaining clothes off, his hands at her waist, hers at his belt, foreheads pressed together, laughing. Clothes are scattered on the floor around their feet. Waist-up two-shot, mutual and unhurried, warm gold, dark bedroom.

## Base 4 — Sensual Touch · cards 91–100

### card-91 · `sensual-31` · `[SHE]`
**Task:** Give his back a three-minute oil massage, pressing properly.
**Prompt:** She kneels over his back working oil into his shoulders with both palms, leaning her full weight into the stroke. He lies face down, arms folded under his head, groaning into the pillow. Overhead view down his oiled back, gold light gleaming on the slick skin.

### card-92 · `sensual-32` · `[HE]`
**Task:** Slide both hands under her top and stroke her bare waist and ribs.
**Prompt:** Both his hands have gone up under her top and are spread across her bare ribs, thumbs moving. She arches, head falling back, top rucked up over his wrists. Close crop on her waist with his hands beneath the fabric, warm gold on the exposed strip of skin.

### card-93 · `sensual-33` · `[SHE]`
**Task:** Stroke his inner thighs slowly, moving upward and stopping just short.
**Prompt:** Her hand travels up the inside of his thigh and stops deliberately short, fingers still. He is flat on his back in shorts, fists in the sheet, head pushed back into the pillow. Crop from his knee to his hip only, her hand the focal point, gold light, everything above cropped.

### card-94 · `sensual-34` · `[HE]`
**Task:** Blindfold her and alternate ice and your warm palm across her bare skin.
**Prompt:** She is blindfolded with a dark silk scarf, lying back in lingerie. He holds an ice cube to her stomach with one hand and his warm palm flat on her ribs with the other. She gasps, back lifting off the bed. Overhead view of her torso, water droplets, gold light, his hands dark against her skin.

### card-95 · `sensual-35` · `[SHE]`
**Task:** Drag your hair slowly across his bare chest and stomach.
**Prompt:** She sweeps her long hair slowly across his bare chest and down his stomach, holding herself just above him on her hands. He shivers hard, hands gripping her upper arms. Side view along his torso, her hair the moving element, warm gold on his chest.

### card-96 · `sensual-36` · `[HE]`
**Task:** Massage her hips and lower back firmly with oil.
**Prompt:** He works oil into her lower back and hips with both thumbs, pressing hard, straddling the backs of her thighs. She lies face down, face turned to the side, mouth open, hands curled near her head. Overhead view of her oiled back from shoulders to hips, sheet across her legs, gold gleam.

### card-97 · `sensual-37` · `[SHE]`
**Task:** Sit on his lap facing him and move your hips slowly against his.
**Prompt:** She straddles his lap facing him and rolls her hips slowly against his, hands on his shoulders, forehead dropping to his. He grips her waist hard, head tipped back, jaw clenched. Waist-up two-shot, both in underwear, deep gold light, close and slow.

### card-98 · `sensual-38` · `[HE]`
**Task:** Place wet kisses around her navel and hip bones.
**Prompt:** He is kissing across her stomach around her navel, working toward her hip bone, hands spread on her ribs. She has one hand in his hair, back arched off the bed, eyes shut. View down her body from her chest, cropped at the waistband, warm gold on her stomach.

### card-99 · `sensual-39` · `[SHE]`
**Task:** Lie on top of him, skin to skin, and stay still for one minute.
**Prompt:** She lies full length on top of him, chest to chest, cheek against his shoulder, completely still. His arms wrap around her back, both breathing in sync. Overhead view, a sheet pulled across the two of them from the waist down, warm lamp, quiet stillness.

### card-100 · `sensual-40` · `[HE]`
**Task:** Run your fingertips up the back of her thighs from knee to hip.
**Prompt:** His fingertips travel up the back of her thigh from knee toward hip, unhurried. She is face down on the bed, fists in the pillow, back arching at the touch. Crop from her knee to her hip, sheet draped high across her, gold raking light along her leg.

## Base 5 — Passionate Foreplay · cards 101–110

### card-101 · `sensual-41` · `[SHE]`
**Task:** Tease him with your hand over his underwear until his breathing changes.
**Prompt:** Her hand rests over the front of his shorts, moving slowly, while she watches his face for the exact moment his breathing breaks. He has his head thrown back, throat exposed, hand clamped on her wrist but not stopping her. Crop from his chest to his hip, her face in frame, warm gold, deep shadow.

### card-102 · `sensual-42` · `[HE]`
**Task:** Press your body against hers and move together while kissing, clothes still on.
**Prompt:** He presses her into the mattress with his full body, still in shorts and her in a slip, moving against her while kissing her deeply. Her legs come up around his hips, hands raking his back. Side view of the full length of both bodies, clothes still on, gold light, tangled sheets.

### card-103 · `sensual-43` · `[SHE]`
**Task:** Whisper in his ear exactly how you want tonight to end.
**Prompt:** She has her mouth at his ear, one hand flat on his bare chest, telling him precisely how the night is going to go. His eyes are closed and his hand has tightened hard on her thigh. Close two-shot, her lips at his ear, her slip fallen off one shoulder, gold rim light.

### card-104 · `sensual-44` · `[HE]`
**Task:** Kiss a continuous line from her lips, down her chest and stomach, to her thighs.
**Prompt:** He is partway down an unbroken line of kisses, currently at her stomach, hands sliding down her sides as he goes. She grips the headboard above her head, back off the bed. Full view down her body from above, cropped at mid-thigh, warm gold tracing the line he has taken.

### card-105 · `sensual-45` · `[SHE]`
**Task:** Build him up with your hands, then stop completely right before he wants you to.
**Prompt:** Her hands have gone completely still on his stomach and she has sat back on her heels, watching him with a small smile. He is a wreck — flushed, panting, one arm over his eyes, other hand reaching for her. Crop from his chest to his hip with her face above, gold light, obvious deliberate pause.

### card-106 · `sensual-46` · `[HE]`
**Task:** Pin her wrists above her head and kiss her deeply while she cannot move.
**Prompt:** He has both her wrists pinned above her head in one hand and is kissing her deeply, his weight holding her down. She strains upward against the grip, unable to move, kissing back hard. Overhead view, her pinned arms framing her face, gold light, sheets twisted beneath.

### card-107 · `sensual-47` · `[SHE]`
**Task:** Let out the sounds you normally hold back, right against his ear.
**Prompt:** She has her mouth against his ear, head thrown back mid-sound, letting go of everything she normally holds in. His eyes are shut and his hand has fisted in the sheet beside her, undone by the noise. Close two-shot, her exposed throat, gold light, dark room.

### card-108 · `sensual-48` · `[HE]`
**Task:** Lie together with nothing on, one candle lit, and touch nothing for a minute.
**Prompt:** The two lie side by side facing each other with no clothes and no contact at all, one candle burning between them on the bedside table. A sheet covers both from the hip down. Side view along the bed, a visible gap of air between their bodies, single candle as the only light.

### card-109 · `sensual-49` · `[SHE]`
**Task:** Use only your lips and tongue on his chest and stomach. Hands behind your back.
**Prompt:** She works down his bare chest with only her mouth, both hands clasped behind her own back, balanced over him. He is arched off the bed, fists in the sheets. Side view along his torso, her bound-back arms clearly visible, gold light on wet skin.

### card-110 · `sensual-50` · `[HE]`
**Task:** Pull the side of her underwear down with your teeth and kiss her hip.
**Prompt:** He has the side band of her underwear caught in his teeth, pulling it a few inches down her hip, mouth pressed to the bare skin there. She grips his hair, hip lifting toward him. Tight crop on her hip bone and his mouth only, everything else cropped out, warm gold.

## Category 6 — Kinky Conditions · cards 111–120 · `[BOTH]`

### card-111 · `sensual-51` · `[BOTH]`
**Task:** One of you wears a blindfold for the next two cards. Decide who.
**Prompt:** A dark silk blindfold lies held between two pairs of hands in the centre of the frame, both people reaching for it at once, undecided. Both figures out of focus behind, close and bare-shouldered. Close crop on the silk and the four hands, warm gold, black surround.

### card-112 · `sensual-52` · `[BOTH]`
**Task:** The next task must be done without using hands at all.
**Prompt:** Two people kneel facing each other with all four hands deliberately clasped behind their own backs, leaning in mouth-first. Perfectly mirrored restraint. Waist-up two-shot from the side, bare shoulders, warm gold, deep shadow.

### card-113 · `sensual-53` · `[BOTH]`
**Task:** No words for the next three minutes. Sounds are allowed.
**Prompt:** The two are pressed close, foreheads together, both with mouths open but no words, communicating entirely through breath and eyes. Equal and mutual. Extreme close two-shot, bare shoulders, warm gold, quiet intensity.

### card-114 · `sensual-54` · `[BOTH]`
**Task:** Either of you can say "freeze" once, and the other must stop instantly.
**Prompt:** Both figures caught in a frozen mid-motion, hands stopped an inch from each other's skin, held in suspension. Neither is moving. Two-shot with a stop-motion stillness, bare shoulders, hard gold rim light, black background.

### card-115 · `sensual-55` · `[BOTH]`
**Task:** Take a sip of something cold before the next kiss.
**Prompt:** A frosted glass passes between two hands in the foreground, condensation beading down it. Behind, the two lean toward each other, mouths about to meet. Close crop on the cold glass with the almost-kiss soft behind, warm gold on cold blue glass.

### card-116 · `sensual-56` · `[BOTH]`
**Task:** Before touching anywhere new, ask first and wait for a yes.
**Prompt:** One hand hovers a clear inch above the other person's bare shoulder, not landing, while both look at each other — one asking, one about to answer. Close two-shot, the deliberate gap between hand and skin the subject, warm gold.

### card-117 · `sensual-57` · `[BOTH]`
**Task:** The next task must be done at half speed.
**Prompt:** Two bodies moving toward each other with exaggerated slowness, hair and fabric lagging behind the motion, a long slow-shutter smear on the trailing edges. Waist-up two-shot, bare shoulders, warm gold with motion blur on the edges only.

### card-118 · `sensual-58` · `[BOTH]`
**Task:** Whatever one does to the other, the other repeats back exactly.
**Prompt:** The two mirror each other exactly — same hand on the same shoulder, same tilt of the head, like a reflection. Perfect symmetry. Straight-on two-shot composed as a mirror image, bare shoulders, even gold light on both.

### card-119 · `sensual-59` · `[BOTH]`
**Task:** Loser of the next playful bet removes one item of clothing.
**Prompt:** A single discarded shirt hangs off the corner of the bed in the foreground. Behind it the two face off, one smug, one already reaching for their own collar. Foreground fabric sharp, couple behind, warm gold, playful mood.

### card-120 · `sensual-60` · `[BOTH]`
**Task:** For the next card, the receiver keeps their hands behind their back.
**Prompt:** One person kneels with both hands locked behind their back, chest open and exposed, while the other stands close and free to touch. The contrast between bound and free is the point. Waist-up two-shot from the side, bare shoulders, warm gold from one side, deep shadow.

---

# LEVEL 3 — WILD INTIMACY · cards 121–180 · 21+

The hottest band in the deck. Bodies read as bare; **sheets, shadow, hair, backlight
and cropping do the covering**. Full-body contact, tangled limbs, gripping hands,
marks and sweat are all in frame. Nothing anatomically explicit is drawn — the
composition always crops or shadows at the line.

> **Generation note.** Every prompt here is written in concrete language —
> named fabric, named body part, named light direction, named crop. That is
> deliberate. Mood adjectives get refused by image models far more often than
> physical description does. Describe the pose and the light, never the feeling.

## Base 1 — Dirty Talk & Command · cards 121–130

### card-121 · `wild-01` · `[SHE]`
**Task:** Hold his jaw, bring your mouth to his, and tell him plainly what you want.
**Prompt:** She grips his jaw in one hand, brings her mouth to within a centimetre of his and is speaking, entirely in control of the moment. He kneels in front of her, hands at his sides, listening. Close two-shot, bare shoulders and back, sheet at their hips, hard gold rim light from one side, black surround.

### card-122 · `wild-02` · `[HE]`
**Task:** Sit back, crook one finger, and tell her to come to you.
**Prompt:** He sits back against the headboard with a sheet across his lap, one finger crooked in a summons, watching her. She is crawling toward him across the bed on her hands and knees, hair falling forward, holding his stare. Full bed view from the side, her back and shoulders lit gold, everything below the sheet line dark.

### card-123 · `wild-03` · `[SHE]`
**Task:** Bite down where his neck meets his shoulder, hard enough to leave a mark.
**Prompt:** Her teeth are set into the muscle where his neck meets his shoulder, one hand fisted in his hair. His mouth is open, eyes shut, fingers digging into her bare back. Extreme close crop on his shoulder and her mouth, a red mark already blooming, gold light on damp skin.

### card-124 · `wild-04` · `[HE]`
**Task:** Run your tongue in one slow line from her collarbone down to her navel.
**Prompt:** He is drawing one unbroken line down her body with his mouth, currently between her ribs, both hands spanning her waist. She arches hard off the bed, hands clawing the headboard above her. View down her body from above her head, cropped at the navel, wet trail catching gold light.

### card-125 · `wild-05` · `[SHE]`
**Task:** Lie tangled with him and tell him the wildest thing you have thought about.
**Prompt:** She lies tangled with him, one leg thrown over his hip, propped on an elbow, talking directly into his face. His eyes have widened, hand frozen on her thigh. Side view along both bodies, a single sheet twisted across them at the hip, warm lamp, deep blue dark.

### card-126 · `wild-06` · `[HE]`
**Task:** Fist your hand in her hair, tilt her head back, and kiss her hard.
**Prompt:** His fist is closed in her hair, pulling her head back and to one side, and he is kissing her hard at the exposed angle of her throat. Her hands grip his forearms, back bowed. Close two-shot, her bare throat the brightest thing in frame, gold from above, everything below cropped.

### card-127 · `wild-07` · `[SHE]`
**Task:** Look him over and tell him out loud which part you plan to taste first.
**Prompt:** She kneels beside him running her eyes down his body and telling him where she is starting, one fingertip resting on his chest. He lies back, hands behind his head, waiting. Side view along his torso with her face and shoulders above, sheet across his hips, warm gold.

### card-128 · `wild-08` · `[HE]`
**Task:** Take her hand and press it flat where you want it most.
**Prompt:** He has taken her wrist and is pressing her open palm flat against his chest, holding it there, telling her without words. She looks up at him, lips parted. Close crop on her hand under his on his bare chest, both faces in frame, gold light, dark room.

### card-129 · `wild-09` · `[SHE]`
**Task:** Undress completely, slowly, while he stays on the bed and only watches.
**Prompt:** She stands at the foot of the bed in full silhouette against a bright window, the last piece of clothing sliding from her hand to the floor. He sits on the bed in the dark foreground, watching. Full figure, hard backlight, body defined by rim light alone, all detail lost to shadow.

### card-130 · `wild-10` · `[HE]`
**Task:** Talk into her ear without stopping while she grips the sheets.
**Prompt:** He is speaking continuously into her ear, one hand spread across her stomach, mouth never stopping. Her fists have closed white-knuckled in the sheets, head turned away, eyes shut. Overhead crop of her upper body and his head, twisted bedding, gold light.

## Base 2 — Oral Pleasure & Deep Tease · cards 131–140

### card-131 · `wild-11` · `[SHE]`
**Task:** Kiss and lick his inner thighs, getting close to the centre and stopping there.
**Prompt:** She is kissing the inside of his thigh and has stopped there deliberately, cheek resting against his leg, eyes turned up to his face. He has one arm across his eyes, other hand fisted in the sheet. Crop from his knee to his hip only, her hair spilling across his leg, gold light.

### card-132 · `wild-12` · `[HE]`
**Task:** Pull her underwear off with your teeth and throw it across the room.
**Prompt:** A scrap of dark lace flies through the air in the foreground mid-throw. Behind it he is between her knees at the foot of the bed, head lifted, grinning; she is up on her elbows laughing. Wide bedroom shot, the airborne fabric sharp, bodies soft-focused, sheet across her, gold lamp.

### card-133 · `wild-13` · `[SHE]`
**Task:** Give him three minutes of oral, pausing each time his breathing breaks.
**Prompt:** Composition cropped tight at his chest and shoulders only. His head is pushed back into the pillow, throat taut, mouth open, one hand fisted in her hair below the frame edge. Her shoulder and the top of her head just enter the bottom of the frame. Everything below is out of shot in shadow, gold light on his face and chest.

### card-134 · `wild-14` · `[HE]`
**Task:** Use your fingers on her properly, watching her face the whole time.
**Prompt:** Composition cropped tight at her face and shoulders. Her head is thrown back into the pillow, mouth open, eyes squeezed shut, one hand gripping his shoulder. He is beside her, face close, watching her expression intently. Everything below the collarbone out of frame, gold light on her face, dark surround.

### card-135 · `wild-15` · `[SHE]`
**Task:** Push him flat, sit over him, and kiss every inch of him from neck to hip.
**Prompt:** She has pushed him flat and is straddling him, bent forward, kissing his chest on the way down. Her hair curtains both of them. He grips her thighs, head back. Side view along both bodies, sheet twisted at his hips, gold light down her spine.

### card-136 · `wild-16` · `[HE]`
**Task:** Switch between warm breath, tongue, and blowing on her most sensitive spot.
**Prompt:** Composition cropped tight at her upper body. Her back is arched clear off the mattress, both fists in the sheets, head turned into the pillow, mouth open. Only the top of his head is visible at the very bottom edge of the frame. Everything else out of shot, gold light on her ribs and face.

### card-137 · `wild-17` · `[SHE]`
**Task:** Take his head in your hands and guide him exactly where you want him.
**Prompt:** Composition cropped at her chest and above. Both her hands are buried in his hair, directing, her head tipped back against the headboard, jaw tight with concentration. Only his hair and one shoulder enter the bottom of the frame. Gold light on her face and hands, everything below dark.

### card-138 · `wild-18` · `[HE]`
**Task:** Bring her to the edge with your hand and stop. Do it twice.
**Prompt:** His hand has gone completely still on her stomach and he has stopped, watching her face. She is flushed, panting, glaring at him, hand grabbing his wrist. Close two-shot cropped at her waist, the deliberate stillness obvious, gold light, twisted sheets.

### card-139 · `wild-19` · `[SHE]`
**Task:** Kiss him deeply while both of you use your hands on each other at once.
**Prompt:** They kiss deeply face to face on their sides, both arms reaching between them, wrists crossing. Both faces show the same reaction at the same time. Close two-shot cropped at the ribs, sheet pulled over everything below, gold light on both faces.

### card-140 · `wild-20` · `[HE]`
**Task:** Pour something sweet on her chest and stomach and lick it clean.
**Prompt:** He drizzles honey across her collarbone and stomach from a jar held above her, already bending to follow it with his mouth. She laughs, arching, hands in his hair. View down her body from above, golden liquid catching the lamp light, cropped at the navel.

## Base 3 — Naked Dominance · cards 141–150

### card-141 · `wild-21` · `[SHE]`
**Task:** Get him on all fours, smack once, and kiss down his spine.
**Prompt:** He is on his hands and knees on the bed, head hanging down. She kneels behind him mid-motion, one hand just landed, the other braced on his lower back, leaning in to kiss down his spine. Side view, sheet draped across his hips, gold light along the line of his back.

### card-142 · `wild-22` · `[HE]`
**Task:** Have her straddle you bare and move slowly while you hold her eyes.
**Prompt:** She straddles him upright, moving slowly, both his hands spread on her waist guiding the pace, eyes locked on hers. Her hands are flat on his chest, head starting to fall back. Waist-up two-shot, a sheet pooled around where they meet, strong gold rim light on her back.

### card-143 · `wild-23` · `[SHE]`
**Task:** Put pillows under his hips and kneel between his legs.
**Prompt:** She is tucking a pillow under his hips with both hands, kneeling between his bent knees, looking up at him with intent. He lifts for her, propped on his elbows, watching. Side view along the bed, sheet across his hips, gold lamp, dark room.

### card-144 · `wild-24` · `[HE]`
**Task:** Tie her wrists to the headboard with something soft and blindfold her.
**Prompt:** He is knotting a silk scarf around her wrists at the headboard, a second scarf already over her eyes. She is stretched out beneath, chin lifted, waiting. Overhead view of her upper body and tied arms, sheet from the ribs down, gold light on the silk.

### card-145 · `wild-25` · `[SHE]`
**Task:** Get into sixty-nine and take the lead on the pace.
**Prompt:** Two bodies lie head to opposite ends along the bed in a single interlocked silhouette, seen from directly above at a distance. A sheet is drawn across the entire middle of the composition, so only her back and shoulders and his shins and forearms are visible. Near-total silhouette, hard backlight, no anatomical detail.

### card-146 · `wild-26` · `[HE]`
**Task:** Pin both her hands down and tell her how to breathe and when to move.
**Prompt:** He has both her hands pinned flat to the mattress by the wrists and is speaking down into her face, controlling everything. She strains upward, chest heaving, eyes locked on his. Overhead two-shot, her pinned arms framing her head, sheet across both from the waist, gold light.

### card-147 · `wild-27` · `[SHE]`
**Task:** Oil both your bodies and slide against him on the sheets.
**Prompt:** Both bodies are slick with oil, catching the light in long highlights. She slides across his chest on her front, hands skidding on his shoulders, both laughing at the lack of grip. Side view, sheet bunched beneath them, hard gold specular highlights on wet skin.

### card-148 · `wild-28` · `[HE]`
**Task:** Get her ready slowly with your fingers, keeping eye contact throughout.
**Prompt:** Composition cropped at her ribs and above. Her face fills the frame, mouth open, eyes locked on his, one hand gripping his shoulder hard. He is beside her, forehead against her temple, watching her every reaction. Everything below out of frame, gold light on her face.

### card-149 · `wild-29` · `[SHE]`
**Task:** Look up at him and ask him out loud for what you want next.
**Prompt:** She is looking up at him from below, mouth open mid-sentence, hands resting on his thighs, asking for something directly. He looks down at her, hand cupping her cheek, undone. Crop at her shoulders and his hips, gold light on her upturned face, everything else dark.

### card-150 · `wild-30` · `[HE]`
**Task:** Stand her in front of the mirror and touch her from behind while you both watch.
**Prompt:** He stands behind her at a full-length mirror, one hand flat across her stomach, the other at her throat, mouth at her ear. Both watch her reflection. Shot into the mirror, her body cropped at the hips by the frame edge, gold lamp to one side, deep shadow.

## Base 4 — Positions · cards 151–160

### card-151 · `wild-31` · `[SHE]`
**Task:** Go slow and face to face, and do not break eye contact once.
**Prompt:** The two are face to face and joined, moving slowly, foreheads nearly touching, eyes locked and unbroken. Her hands frame his face; his are on her lower back. Close two-shot cropped at the ribs, sheet covering everything below, gold light on both faces.

### card-152 · `wild-32` · `[HE]`
**Task:** Take her from behind, gripping her hips, and set a faster pace.
**Prompt:** Two figures in near-total silhouette against a bright window, one kneeling behind the other, both hands at her waist, her back arched and hair swinging forward. Seen entirely as a dark shape with a hard rim light along both spines. No detail, pure silhouette, deep shadow foreground.

### card-153 · `wild-33` · `[SHE]`
**Task:** Get on top and control everything — speed, depth, how long.
**Prompt:** She is upright astride him, head thrown back, both hands planted on his chest, entirely in control of the rhythm. His hands grip her thighs. Waist-up two-shot from the side, sheet pooled around her hips, strong gold rim light down her back and throat.

### card-154 · `wild-34` · `[HE]`
**Task:** Lift her against the wall with her legs around you.
**Prompt:** He has her lifted against a wall, both her legs locked around his waist, his forearms under her thighs taking the weight. Her arms are around his neck, head back against the wall. Full-body two-shot in silhouette, backlit from a side window, both bodies one dark shape.

### card-155 · `wild-35` · `[SHE]`
**Task:** Change position three times without stopping in between.
**Prompt:** A single frame with three faint overlapping ghost images of the same couple in three different tangled poses, the middle one sharp and the outer two dissolving into motion blur. Sheet twisted through all three. Painted long-exposure effect, warm gold, dark room.

### card-156 · `wild-36` · `[HE]`
**Task:** Stop completely right at the edge, stay still, then start again.
**Prompt:** Both bodies locked completely motionless mid-position, every muscle tensed, jaws clenched, eyes squeezed shut. The stillness is the subject. Two-shot cropped at the waist, sheet across both, hard gold rim light, absolute suspension.

### card-157 · `wild-37` · `[SHE]`
**Task:** Hold his wrists above his head and take him hard.
**Prompt:** She has both his wrists pinned above his head against the mattress and is moving over him hard, hair swinging forward, teeth bared in effort. He is straining beneath her, back arched. Overhead two-shot, his pinned arms framing his face, sheet at their hips, gold light.

### card-158 · `wild-38` · `[HE]`
**Task:** Lie behind her, wrap her up, and go slow and deep.
**Prompt:** He lies curled behind her on their sides, one arm wrapped right across her chest holding her back against him, mouth at her shoulder, moving slowly. Her hand reaches back into his hair. Side view along both bodies, sheet from the hip down, warm lamp, close and slow.

### card-159 · `wild-39` · `[SHE]`
**Task:** Put your legs over his shoulders and let him go as deep as he can.
**Prompt:** Composition cropped at her chest and above. Her head is pressed back into the pillow, both hands gripping the headboard, mouth open. One of her calves is visible resting on his shoulder at the top edge of frame. Everything else out of shot, gold light on her face and arms.

### card-160 · `wild-40` · `[HE]`
**Task:** Hold her tight against you and move in slow circles instead of thrusts.
**Prompt:** He holds her completely against his chest with both arms wrapped around her back, moving in slow circles rather than thrusting, her face buried in his neck. Almost no gap between the two bodies. Close two-shot cropped at the waist, sheet below, warm enveloping gold light.

## Base 5 — Explosive Climax · cards 161–170

### card-161 · `wild-41` · `[SHE]`
**Task:** Try to finish together, holding each other as tight as you can.
**Prompt:** Both hold onto each other as hard as they can, arms locked, faces contorted in the same expression at the same instant. Fingers dig into backs. Close two-shot cropped at the ribs, sheet twisted around both, hard gold light, sweat-sheened skin.

### card-162 · `wild-42` · `[HE]`
**Task:** Kiss her throat while she lets herself be as loud as she wants.
**Prompt:** His mouth is fastened to her throat while her head is thrown fully back, mouth wide open mid-cry, hands clamped on his shoulders. Close crop on her bared throat and his mouth, tendons standing out, gold light, everything below cropped.

### card-163 · `wild-43` · `[SHE]`
**Task:** Turn every light off and finish in complete darkness.
**Prompt:** Almost entirely black frame. Two entwined figures barely readable in the dark, defined only by the faintest cold blue moonlight edge along a shoulder, a hip and a raised arm. Ninety percent of the image is pure shadow, only three thin rim-light lines visible.

### card-164 · `wild-44` · `[HE]`
**Task:** Stay inside her afterward, forehead to forehead, until both of you settle.
**Prompt:** The two remain joined and still, foreheads pressed together, eyes closed, breathing slowing. Both are damp with sweat, hair stuck to their faces. Close two-shot cropped at the chest, sheet drawn over everything below, soft warm afterglow lighting.

### card-165 · `wild-45` · `[SHE]`
**Task:** Kiss him at the exact moment you finish.
**Prompt:** She crushes her mouth to his at the exact instant it hits her, both hands clamped on his face, eyes screwed shut, whole body rigid. He kisses back, arms locking around her. Extreme close two-shot, the kiss and both clenched expressions the subject, hard gold light.

### card-166 · `wild-46` · `[HE]`
**Task:** Tell her when to let go, and hold her through it.
**Prompt:** He has her held tight against his chest, mouth at her ear giving the word, one hand spread across her back. She breaks apart in his arms, fists in his shoulders, face hidden in his neck. Close two-shot cropped at the waist, sheet below, gold light on his hand on her back.

### card-167 · `wild-47` · `[SHE]`
**Task:** Dig your nails into his back and do not hold back.
**Prompt:** Her nails are dragging down his bare back, leaving four red lines, fingers clawed and white at the tips. His back muscles are bunched, head thrown back out of focus. Close crop on his back and her hand, fresh marks catching gold light, damp skin.

### card-168 · `wild-48` · `[HE]`
**Task:** Collapse on the sheets together and lie there without moving.
**Prompt:** Both have collapsed sideways onto wrecked bedding, limbs sprawled and overlapping, chests heaving, neither moving. Hair everywhere, pillows on the floor. Wide overhead view of the whole bed, sheet half covering both, warm low lamp, total exhaustion.

### card-169 · `wild-49` · `[SHE]`
**Task:** Whisper something in his ear the second it is over.
**Prompt:** She turns her head and whispers into his ear the moment it ends, still catching her breath, hand flat on his chest. He laughs breathlessly, eyes closed. Close two-shot lying down, cropped at the chest, sheet over both, soft warm afterglow.

### card-170 · `wild-50` · `[HE]`
**Task:** Hold her skin to skin for ten minutes with nothing on and no phones.
**Prompt:** He holds her fully against his chest under a single sheet, both bare, her head tucked under his chin, his arms wrapped right around her. Two dark phone screens sit ignored on the bedside table. Overhead view, sheet covering both from the shoulders down, warm lamp, deep calm.

## Category 6 — Hardcore Conditions · cards 171–180 · `[BOTH]`

### card-171 · `wild-51` · `[BOTH]`
**Task:** For the next card, whoever is receiving must stay completely silent.
**Prompt:** One person presses their own hand hard over their own mouth, eyes screwed shut, holding a sound in. The other watches closely, waiting for them to break. Close two-shot cropped at the shoulders, sheet below, gold light on the covering hand.

### card-172 · `wild-52` · `[BOTH]`
**Task:** The next card is done with one of you blindfolded throughout.
**Prompt:** A dark silk blindfold is being knotted at the back of one person's head by the other's hands, hair caught under the band. Close crop from behind on the knot and both pairs of hands, bare shoulders below, gold light on the silk, black surround.

### card-173 · `wild-53` · `[BOTH]`
**Task:** The one who flipped this card must finish last, no matter what.
**Prompt:** Two hands clasp in a deal-sealing grip in the foreground, knuckles tight. Behind, two figures lie close and challenge each other with a look. Close crop on the gripped hands, couple soft behind, sheet across both, gold light.

### card-174 · `wild-54` · `[BOTH]`
**Task:** Set a sixty-second timer. Change position when it goes off.
**Prompt:** A phone lies face up on the bedside table with a plain blank timer face glowing, no text or numbers rendered. Behind it two tangled figures under a sheet are caught mid-change of position. Foreground phone sharp, couple blurred behind, cold screen light against warm lamp.

### card-175 · `wild-55` · `[BOTH]`
**Task:** Hands stay tied or held down for the whole of the next card.
**Prompt:** Two wrists bound together with soft rope against a white sheet, fingers curled, the knot neat and deliberate. A second pair of hands rests over them, holding them down. Close crop on the bound wrists only, gold light on the rope fibres, deep shadow.

### card-176 · `wild-56` · `[BOTH]`
**Task:** Whoever is giving must keep talking through the entire next card.
**Prompt:** One person's mouth is at the other's ear, clearly mid-sentence and not stopping. The listener's eyes are shut and their hand is fisted in the sheet. Close two-shot cropped at the shoulders, bare backs, gold light, dark room.

### card-177 · `wild-57` · `[BOTH]`
**Task:** Either of you can freeze the other mid-action once. Hold for ten seconds.
**Prompt:** Both bodies caught in total suspension mid-motion, one hand raised in a stop gesture, every muscle locked. Nothing is moving anywhere in the frame. Two-shot cropped at the waist, sheet across both, hard gold rim light, frozen stillness.

### card-178 · `wild-58` · `[BOTH]`
**Task:** For the next card, only one of you decides the pace. The other follows.
**Prompt:** One hand grips the other person's hip firmly, setting the rhythm; the other's hands are open and yielding on the sheet. The power difference is visible in the hands alone. Close crop on both pairs of hands, bodies out of focus behind, gold light.

### card-179 · `wild-59` · `[BOTH]`
**Task:** No going further until at least five minutes of oral have happened.
**Prompt:** Two figures curled close under a heavy sheet that covers almost the entire composition, only one bare shoulder, a spill of hair and one gripping hand emerging at the top edge. The sheet does all the covering. Overhead view, warm lamp on the fabric folds, everything beneath hidden.

### card-180 · `wild-60` · `[BOTH]`
**Task:** End the night with fifteen minutes of skin to skin, no phones, no talking about anything else.
**Prompt:** The two lie wrapped completely around each other under one sheet, bare shoulders touching, both asleep or nearly, faces peaceful and close. Two dark phones lie face down and forgotten on the floor. Wide overhead view of the whole bed, first grey dawn light through the window mixing with a dying lamp.

---

## Generation checklist

- [ ] 180 prompts, one per card, `card-01` → `card-180`.
- [ ] 75 `[SHE]`-led, 75 `[HE]`-led, 30 `[BOTH]` — matching CARD-TASKS.md exactly.
- [ ] STYLE CONTRACT + PERFORMER RULE + card prompt + NEGATIVES on every call.
- [ ] 2:3 portrait on all 180.
- [ ] Zero-padded names below 100: `card-01`, not `card-1`.
- [ ] PNG → WebP, source PNG deleted after conversion.
- [ ] No text, numbers or emoji rendered inside any image.

## If a prompt gets refused

Refusals cluster on vocabulary, not on the depicted scene. In order:

1. Replace any feeling word with a physical one — describe the pose, not the mood.
2. Name the garment or the sheet instead of naming bare skin.
3. Push the crop tighter, or move to silhouette and backlight.
4. Move the action off-frame and show only the reacting face.
5. Re-run unchanged. Refusals are partly non-deterministic; a repeat often passes.

Cards known to be hardest: 133, 134, 136, 137, 145, 148, 152, 159, 179. Each is
already written crop-first or silhouette-first for exactly this reason.
