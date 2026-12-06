# Stickers, assets aur setup

---

## 1. Stickers — ab koi rename nahi karna padega

Bas files daalo aur ek command chalao:

```bash
cp ~/Downloads/STK-*.webp  public/assets/stickers/
npm run stickers
```

Bas. **Jitne chaaho utne** — 5 ho ya 500. Scanner khud sab dhoondh lega.

### Naam ka kya

Teenon tarah chalega:

| Filename | Tray me dikhega |
|---|---|
| `STK-20251009-WA0003.webp` | Sticker 1 / स्टिकर 1 |
| `kiss.webp` | Kiss |
| `kiss__किस.webp` | Kiss / किस |

WhatsApp export **jaisa hai waisa** kaam karta hai. Baad me mann kare to
rename kar dena aur `npm run stickers` dobara chala dena.

Formats: `.webp` `.gif` `.png` `.apng` — WhatsApp animated stickers `.webp`
hote hain, animation ke saath chalte hain.

500 KB se badi file par warning aayegi (har device download karta hai), par
band nahi hoga.

### Naya sticker baad me add karna ho

Wahi do step. Code me kuch nahi badalna.

---

## 2. Ab tak jo pending hai

### SFX
```
public/assets/sfx/AW.mp3      couple page
public/assets/sfx/FAAH.mp3    "I'm single" click
public/assets/sfx/JOKER.mp3   single page ka gaana
```

### Between Us cards
```
public/assets/between-us/cards/card-01.webp ... card-180.webp
```

---

## 3. Is round me kya bana

### 4 naye games — list me sabse upar, Tic-Tac-Toe ke baad

| Game | Kaise |
|---|---|
| **Connect Four** | Column dabao, sikka girta hai, chaar ek line me |
| **What Was There?** | Tray dikhti hai kuch second, phir batao kya-kya tha |
| **Catch the Feels** | Girti cheezein tap karo, bomb se bacho, 3 jaan |
| **Dots and Boxes** | Dibba band karo, uspe tumhari DP aa jayegi |

Chaaron me **sab features** hain — realtime multiplayer, stickers, live chat,
asli naam, avatar, dono bhasha, guide.

**Memory Match aur Don't Tap the Bomb hata diye.** Dono Heart Match jaise hi
the — wahi flip-and-match, wahi easy/medium/hard, wahi static grid. Unki jagah:

- **What Was There?** — yaad rakhne ka khel, jodi milane ka nahi. Tray kuch
  second dikhti hai, phir zyada options me se chunna hai. Galat chunav sahi ko
  kaat deta hai, isliye sab dabakar jeet nahi sakte.
- **Catch the Feels** — fruit-cutter type arcade. Cheezein girti hain, tap
  karo, bomb aaye to ek jaan gayi (teen hain). 5 lagataar pe 2x, 10 pe 3x.
  Time ke saath tez hota jaata hai. Door se khelo to **dono ko bilkul ek jaisi
  sequence** milti hai, phir score compare.

Naye assets: 8 falling sprites (`public/assets/catch/`), 4 puzzle scenes
(`public/assets/puzzle/`), 4 naye game icons.

### Puzzle ka bug

Puzzle solve hone par kuch nahi dikhta tha. Wajah: **`ctx.finish()` koi game
call hi nahi kar raha tha** — GameHost me sabke liye ek shared summary screen
bana hua tha, progress tracking bhi usi se chalti hai, par saare 21 games use
ignore kar rahe the. Ab puzzle aur chaaron naye games use call karte hain.

### Puzzle me ab 5 tasveerein

Pehle sirf ek default image thi, to har puzzle same dikhta tha. Ab 4 nayi
scenes hain — barish wala cafe, phoolon wali picnic, taaron wali raat, aur
aaramdeh kona. Apni photo bhi laga sakte ho, pehle ki tarah.

### Guide me ab tasveer hai

Har guide step ke saath **screen ka chhota diagram** hai jisme dabane wala
button **peela ring aur arrow** se highlight hota hai. SVG hai, isliye kabhi
dhundhla nahi hoga aur bhasha badalne par caption bhi badal jaata hai.

13 steps me diagram laga hai, aur **har game ke guide me** stickers/message
wala step add kiya hai.

### Date ab sach me editable hai

Pehle "Change the date" sirf local state clear karta tha — refresh karte hi
purani date DB se wapas aa jaati thi. Ab proper picker khulta hai, save karne
par dono partner ke phone pe update hota hai.

---

## 4. Test

```bash
npm install
npm test          # 12 suites
./node_modules/.bin/tsc --noEmit
python3 tools/audit.py
npm run dev
```
