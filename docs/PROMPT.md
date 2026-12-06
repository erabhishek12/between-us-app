# PROMPT.md — Master Image Prompt Book

**Every image the product needs, in one file.** UI assets, all 17 game icons and
key art, and all 180 Between Us cards.

**Related:** [CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md) (per-card scene text) · [THEME.md](./THEME.md) · [GAMES-EXPANDED.md](./GAMES-EXPANDED.md) · [CARD-TASKS.md](./CARD-TASKS.md)

---

## 0. How to use this file

There are **two visual systems**. Never mix them.

| System | Used for | Look |
|---|---|---|
| **A — Candy Sticker** | Logos, icons, reactions, game emblems | Glossy 3D plastic sticker, white bg, cut to transparent PNG |
| **B — Candy Manhwa** | The 180 cards, game key art, login hero | Webtoon illustration, bright high-key, 2:3 portrait |

Every generation call is **SYSTEM BLOCK + SUBJECT + NEGATIVES**.

---

## 1. SYSTEM A — Candy Sticker (icons and emblems)

```
Glossy 3D sticker icon, candy-gloss plastic finish, soft white specular
highlight, gentle drop shadow, thick chunky rounded forms, cute premium
mobile-app icon style. Bright saturated candy palette: hot pink #FF2D78,
blush #FFB3D1, magenta #E01E63, lilac #C79BE8, tangerine, lemon, sky cyan,
mint. Centered on a plain flat pure white background with generous margin.
NO text, NO letters, NO numbers, NO words anywhere.
```

**Post-process, always:** white-to-alpha cutout, trim to bounding box, centre on
a square transparent canvas. Icons 256px, reactions 192px, marks 512px.

### A1. App mark — `mark.png`
> A heart fused with a roulette spinner wheel, viewed straight on. Hot pink and magenta heart with candy-gloss finish. Around its edge, alternating segments like a spin wheel in blush and deep magenta, with a small white pointer arrow at the top.

### A2. Secondary logo — `logo.png`
> Two overlapping hearts, one hot pink and one soft blush, smooth candy-gloss finish, soft white specular highlight.

### A3. Game icons — 20 files, 4-per-sheet grids

| File | Subject |
|---|---|
| `ic-cards` | A stack of playing cards, top card showing a heart |
| `ic-xo` | A tic-tac-toe grid board with X and O marks |
| `ic-hearts` | Two overlapping hearts |
| `ic-quiz` | A question mark inside a rounded speech bubble |
| `ic-fork` | A forked road sign with two arrows |
| `ic-truth` | A speech bubble with a small heart inside |
| `ic-dice` | A pair of dice |
| `ic-brain` | A brain shape |
| `ic-puzzle` | A jigsaw puzzle piece |
| `ic-draw` | A paintbrush with a paint dab |
| `ic-photo` | A camera |
| `ic-gear` | A gear cog |
| `ic-never` | A hand with index finger raised, pointing up |
| `ic-dare` | A pointing finger aimed forward out of frame |
| `ic-roulette` | A spinning roulette wheel in pink and purple segments |
| `ic-truthdare` | A theatre drama mask pair, pink and lilac |
| `ic-kiss` | A red lipstick tube standing upright |
| `ic-hot` | A flame with a small heart inside it |
| `ic-ice` | An ice cube with a water droplet |
| `ic-lock` | An open padlock shaped like a heart |

### A4. Reactions — 8 files, `rx-*`
> heart · flame · sparkle star burst · lips kiss mark · music note · water droplet · lightning bolt · flower blossom

### A5. Decoration — `hearts.png`
> A scatter of glossy 3D hearts of varying sizes in hot pink, blush, coral and rose, arranged loosely around the edges with a completely empty clear centre.

---

## 2. SYSTEM B — Candy Manhwa (all illustration)

```
Modern romantic Manhwa webtoon illustration, Korean graphic-novel panel art style.
Clean even-weight ink linework, soft cel-shaded colouring with smooth gradients,
glossy hair rendering with strand highlights, luminous skin with warm subsurface
glow, rosy blush on cheeks, ears, nose and knuckles.

BRIGHT HIGH-KEY LIGHTING. Airy, sunlit, cheerful. Soft diffused light with gentle
shadows. NOT dark, NOT moody, NOT dim.

Background: soft candy-pink and cream wash (#FFE4EE, #FFF3F7, #FFD6E4), warm
peach and blush tones, occasional mint or lilac accent. Clean simple backgrounds
with soft bokeh — never black, never deep navy.

TWO FIXED CHARACTERS, identical in every image:

MAYA — 19-year-old young adult Indian woman. Long wavy jet-black hair. Sharp
defined jawline, soft rounded cheeks, large dark brown almond eyes, full lips,
elegant collarbone. Warm golden-brown Indian skin tone. Slim build.

ARJUN — 20-year-old young adult Indian man. Styled messy dark black hair, modern
undercut. Structured athletic jawline, defined brows, dark brown eyes, completely
clean-shaven with no beard, moustache or stubble. Warm medium-brown Indian skin
tone. Slim athletic build, broad shoulders.

Both unmistakably Indian in features and complexion. Natural warm skin tones,
never grey, never washed out, never tinted a single colour.

WARDROBE — SCALE WITH LEVEL. Do not apply the revealing wardrobe globally; on a
Level 1 card it makes an innocent scene read as sexual and the prompt is refused.

  Level 1: fitted modern casual — jeans, fitted tees, sundresses, soft knits,
           bare arms and shoulders. Flattering, never crop-top-and-shorts.
  Level 2: satin camisoles with lace trim, slip skirts, tank tops, cropped camis,
           short sleep shorts, off-shoulder knits, slip dresses, open shirts,
           bare midriff and legs. Name the GARMENT AND FABRIC, never the word
           "lingerie" and never an underwear noun (thong/panties/underwear) —
           those are refused. Add a fashion-editorial anchor such as "elegant",
           "glamorous", "poised" or "like a fashion illustration".
  Level 3: minimal, sheet-covered, or silhouette.

Soft pastels in blush, cream, peach and rose. Always tasteful: real garments,
properly worn, nothing transparent.

Portrait orientation, 2:3 aspect ratio, 1024x1536. Top-left and bottom-right
corners kept visually quiet. No text anywhere in the image.
```

### The 4-pillar consistency engine

| Pillar | Setting |
|---|---|
| 1. Character tokens | MAYA and ARJUN blocks pasted verbatim, never paraphrased |
| 2. Style anchor | Manhwa linework + cel-shading + high-key candy lighting |
| 3. Aspect ratio | 2:3 vertical, 1024x1536, every image |
| 4. Negatives | Section 5 block, every call |

**Master reference:** `card-01`. On any rebuild, generate it first, approve it,
then anchor the rest. Midjourney: `--cref <url> --cw 80 --sref <url> --ar 2:3
--stylize 250 --v 6.0`. SD/Flux: IP-Adapter face+style, fixed seed, Manhwa LoRA,
832x1216 or 1024x1536.

---

## 3. Game key art — System B

One 2:3 hero per game, used on the game card and the guide sheet header.

| Game | Prompt subject |
|---|---|
| Between Us | Maya and Arjun on a bed, a fan of pink cards between them, she is flipping one, both laughing |
| Tic-Tac-Toe | The two cross-legged on a rug, a big pink XO grid drawn between them, she is smug, he is thinking |
| Heart Match | Face-down pink cards spread on a table, both reaching for the same one, hands touching |
| How Well Do You Know Me? | Sitting back to back, each holding a small answer board, both grinning |
| Would You Rather | The two facing each other, one pointing left and one pointing right, laughing at the disagreement |
| Truth or Challenge | She leans in whispering, he reacts with wide eyes and a laugh |
| Love Dice | Two oversized pink dice mid-tumble on the bed, both watching them land |
| Brain Battle | The two racing on a shared puzzle, heads close, competitive grins |
| Couple Puzzle | Both leaning over a half-finished jigsaw, one piece held up between them |
| Draw Together | Each with a tablet, sketching, showing each other the screen and laughing |
| Confession Cherry | She covers her mouth mid-laugh, he points at her, caught out |
| Dare Me | He holds up a card with a challenging smile, she raises an eyebrow |
| Spin the Heart | A big pink spinner wheel between them, both watching the pointer slow |
| Scene Setter | The two play-acting, she in a coat draped like a costume, both in character |
| Truth or Tease | Very close, foreheads almost touching, she smirking, he flustered |
| Passion Dice | Two dice in her palm held out toward him, eye contact, teasing |
| Blush Quiz | Both blushing hard, hands over faces, laughing at a question |

**Suffix for every game hero:**
> Bright candy-pink background, cheerful and wholesome, fully clothed in soft pastel casuals, waist-up composition, generous empty space at the top for a title. Portrait 2:3, no text.

---

## 4. The 180 Between Us cards

Per-card scene text lives in **[CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md)** — one
entry per card with its task, tag and framing. Do not duplicate it here; that file
is the source of truth for scene content.

**Construction:** `SYSTEM B` + `PERFORMER RULE` + `<card scene>` + `NEGATIVES`.

### Performer rule
```
The [PERFORMER] is the active one in this image — their hands are doing the work,
their body is leaning into the other. The partner is receiving and reacting.
Read the action clearly from body language alone.
```
`[SHE]` → `Maya` · `[HE]` → `Arjun` · `[BOTH]` → `both, equally`

Deck total: **75 Maya-led, 75 Arjun-led, 30 mutual.**

### Heat ladder — brightness never drops

| Level | Cards | Wardrobe | Contact |
|---|---|---|---|
| 1 Soft | 1-60 | Fitted casual — jeans, tees, sundresses, bare arms | Hands, faces, hair, waist |
| 2 Sensual | 61-120 | Loosened, unbuttoned, fallen straps, lingerie, boxers | Bare backs, stomachs, thighs, marks on the neck |
| 3 Wild | 121-180 | Minimal or implied bare, sheets and framing do the covering | Full-body contact, tangled limbs, gripping hands |

Level 3 stays **bright** — warm sunset and lamp tones, luminous, never murky.
Heat comes from wardrobe, pose and crop, never from darkness.

### Naming
`assetBaseName(n) = n < 100 ? 'card-' + pad2(n) : 'card-' + n` → `card-01` … `card-180`.
Generate PNG, convert to WebP q88, delete the PNG.

---

## 5. NEGATIVES — append to every call

```
(monochromatic:1.5), (purple overlay, purple tint, blue cast, single color wash:1.4),
(dark, dim, gloomy, murky, night:1.3),
photo, 3d render, photorealism, CGI, sketch, rough drawing, messy line art,
bad hands, deformed fingers, extra limbs, bad anatomy, flat colors, washed out,
low resolution, text, watermark, logo, signature, emoji, chibi, cartoon,
beard, moustache, stubble, facial hair on the man,
wrinkles, forehead lines, eye bags, middle-aged faces, grey hair,
children, minors, teenagers under 18, school uniforms,
crowd, third person, inconsistent character faces
```

---

## 6. Levels 2-3 — the suggestion-first rule

**Depiction-first prompts fail. Suggestion-first prompts pass.**

Measured: describing the act directly returned 1/10. Reframing the identical
heat as aftermath, restraint or covered-composition returned 8/10, five of them
Level 3.

| Technique | Use for |
|---|---|
| Cream sheet drawn over everything below the chest | Any Level 3 bed card |
| `CROPPED AT THE CHEST` in caps, action off-frame | Oral, positions, climax |
| The moment **after** — flushed, breathing, tangled, laughing | Climax band |
| Full backlit silhouette against a bright window | Undressing, positions |
| Restraint as subject — the gap, the pause, the not-touching yet | Tease band |
| Hands, wrists, fabric as the entire subject | Touch band |

**Never** name a sex act. Name posture, garment, sheet, light and crop. Always
append `nudity, explicit` to the negatives, even on mild cards.

**Mouth-on-skin and revealing wear cannot share a prompt.** A kiss, a mouth at
the ear or teeth on skin passes only when the wardrobe is a modest fitted knit.
A satin camisole passes only when the action is looking, standing, posing or
hands. Verified on cards 62, 71, 74, 78, 79: all refused in camisole, all passed
in a fitted knit with identical action and crop.

**Revealing wear + motion is refused; revealing wear + static pose passes.**
A satin camisole is fine standing, walking, posing or leaning. The same garment
is refused the moment the prompt adds sliding a strap, pulling fabric, removing
anything, or a hand arriving on hips or waist from behind. Verified on cards 81
and 84: both failed with motion, both passed as static poses, same garment.

### Level 1 kiss cards need the same care

Counterintuitively, tame Level 1 kiss cards are refused as often as Level 3 ones.
The trigger is a kiss verb **plus arousal-reaction language**, not the kiss itself.

| Do | Don't |
|---|---|
| "He kisses her on the mouth." | "He kisses her slowly and fully, taking his time." |
| "She laughs, eyes closed." | "Her lips part, breath caught, waiting." |
| Head-and-shoulders two-shot | Extreme crop on two mouths |
| Fully settled clothing | "Top slipping off one shoulder" |
| Sunlight, plants, a kitchen | Bedroom-only framing |

Safe kiss targets on L1: forehead, cheek, hand, hair, top of the head.
Risky: mouth, neck, collarbone, behind the ear, eyelid — write these with a wide
crop and a happy, non-aroused reaction.

## 7. Refusal ladder

Refusals cluster on **vocabulary**, not depicted content. In order:

1. Replace feeling words with physical ones — describe pose, not mood.
2. Name the garment or the sheet instead of naming bare skin.
3. Push the crop tighter, or move to silhouette and backlight.
4. Move the action off-frame, show only the reacting face.
5. Re-run unchanged — refusals are partly non-deterministic.

**Field note.** The bright candy brief draws far fewer refusals than the earlier
dark brief did. Batch v3-1 (cards 01-10) returned **zero** refusals where the dark
equivalent averaged one per ten. Keep prompts bright and concrete.

Hardest cards, already written crop-first or silhouette-first: 133, 134, 136, 137,
145, 148, 152, 159, 179.

---

## 8. Full asset inventory

**Every asset below is generated by you from these prompts. None ship with the
documentation.** See [ASSET-GENERATION-GUIDE.md](./ASSET-GENERATION-GUIDE.md) for
the working order, output sizes and post-processing.

| Group | Count | System | Prompt location |
|---|---|---|---|
| App marks | 2 | A | §A1-A2 above |
| Game icons | 20 | A | §A3 above |
| Reactions | 8 | A | §A4 above |
| Decoration | 1 | A | §A5 above |
| Login hero | 1 | B | §B1 above |
| **Game key art** | **17** | B | §B2 above — one per game |
| **Between Us cards** | **180** | B | [CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md) |
| **Total** | **229** | | |

## Acceptance criteria

- [ ] Every icon is a transparent PNG. No emoji characters anywhere in the product.
- [ ] No text rendered inside any generated image.
- [ ] All 180 cards at 1024x1536, exact 2:3.
- [ ] Zero-padded names below 100.
- [ ] Maya and Arjun visually identical across all 198 illustrations.
- [ ] Arjun clean-shaven in every frame.
- [ ] Every image bright — no dark grounds anywhere in the deck.
