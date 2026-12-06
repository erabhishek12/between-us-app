# Icons jo tumhe daalne hain

Maine apne saare generated icons **hata diye** hain. Ye list wo naam hai jo
code reference karta hai — apne local assets inhi naamo se daal do.

```
public/assets/ui/<naam>.png
```

PNG, transparent background, **128×128 ya 256×256** (dono chalega, code
`size` prop se resize karta hai).

---

## Ab kuch tootega nahi

Pehle missing file par browser ka **broken-image box** dikhta tha — wahi
tumne tour page pe dekha tha. Ab `Icon` component `onError` pakad kar element
ko chhupa deta hai aur uski jagah bacha ke rakhta hai, to layout nahi bigadta.

Saare raw `<img>` tags me bhi yahi guard laga diya (16 files). Audit me naya
rule hai jo bina guard wala `<img>` pakad leta hai.

**Matlab:** jaise-jaise icons daalte jaoge, waise-waise dikhte jayenge. Kuch
toota hua nahi dikhega.

---

## Game icons (16)

| Naam | Kis game ka |
|---|---|
| `ic-cards` | Between Us — hai ✅ |
| `ic-xo` | Tic-Tac-Toe — hai ✅ |
| `ic-hearts` | Heart Match — hai ✅ |
| `ic-dice` | Love Dice / Passion Dice — hai ✅ |
| `ic-hot` | Blush Quiz — hai ✅ |
| `ic-puzzle` | Couple Puzzle — hai ✅ |
| `ic-brain` | Brain Battle — hai ✅ |
| `ic-roulette` | Spin the Heart — hai ✅ |
| `ic-connect4` | Connect Four |
| `ic-tray` | What Was There? |
| `ic-catch` | Catch the Feels |
| `ic-dots` | Dots and Boxes |
| `ic-kiss` | Truth or Tease |
| `ic-dare` | Dare Me |
| `ic-draw` | Draw Together |
| `ic-fork` | Would You Rather |
| `ic-quiz` | How Well Do You Know Me? |
| `ic-truth` | Confession Cherry |
| `ic-truthdare` | Truth or Challenge |
| `ic-never` | Scene Setter |

## Heat bands (4)

`em-soft` · `em-sensual` · `em-wild` · `em-rings`

## Reactions (8)

`rx-heart` · `rx-flame` · `rx-sparkle` · `rx-kiss`
`rx-note` · `rx-drop` · `rx-bolt` · `rx-flower`

## UI (22)

```
ui-link      ui-calendar   ui-settings   ui-us
ui-lock      ui-camera     ui-home       ui-plus
ui-refresh   ui-back       ui-forward    ui-close
ui-clock     ui-info       ui-share      ui-star
ui-copy      ui-play       ui-pause      ui-memories
ui-wifi-off  ui-chevron    ui-spinner    ui-chat
ui-send
```

`ui-note` aur `ui-pin` pehle se hain ✅

---

## Guide page ki images — ye maine bana di hain

Ye **icons nahi hain**, ye poori illustration hain jo samjhati hain ki karna
kya hai. Tour page inhi ko use karta hai:

```
public/assets/guide/g-longdistance.webp   do phone, ek code se jude hue
public/assets/guide/g-profile.webp        profile setup + avatar options
public/assets/guide/g-date.webp           calendar, dono phone pe same date
public/assets/guide/g-reactions.webp      sticker aur message udte hue
public/assets/guide/g-sound.webp          music aur sound toggle
```

Total **83 KB** (4.2 MB se compress karke).

Game guides ke andar jo chhote diagram hain wo **SVG me code se bane** hain
(`src/components/GuideDiagram.tsx`) — koi file nahi chahiye, aur bhasha
badlo to unka caption bhi badal jaata hai.

---

## Check karne ke liye

```bash
python3 tools/audit.py
```

Bata dega kitne icons abhi missing hain. Sab prompts `tools/prompts.json` me
likhe hain agar kabhi reference chahiye ho.
