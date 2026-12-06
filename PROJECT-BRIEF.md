# PROJECT BRIEF — Couple Game App (17 Games + Between Us)

> Status: **PLANNING ONLY — build shuru nahi hua.**
> Ye file 43 spec MD files padhne ke baad ka summary + user ke 10 decisions + tech
> recommendation + open questions hai.

---

## 0. User ke confirm kiye hue decisions

| # | Decision | Locked value |
|---|---|---|
| 1 | Heat band naming | **`soft` / `sensual` / `wild`** — sab 17 games me yahi. `medium`/`hard` naam retire. |
| 2 | Theme | **Bright Candy** (THEME.md). DESIGN.md / DESIGN-TOKENS.md / AGE-GATING.md ka dark palette **historical** hai, use nahi karna. |
| 3 | Emoji | Sirf **8 reactions** me allowed. Baaki poore product me zero emoji. |
| 4 | Icons/logos | Har icon, mark, emblem, badge = **generated raster (PNG transparent / WebP)**. Koi SVG nahi, koi text-rendered logo nahi, koi icon-font nahi. |
| 5 | Scope | **Saare 17 games production-ready** — UI, animation, theme, bilingual guide, content. Sirf Between Us pe focus nahi. |
| 6 | Content | **Endless** — procedural generation + authored library + (jahan sensible ho) free API. |
| 7 | Between Us | Endless **nahi**. 50 challenge + 10 condition. Cards **base-wise sequence** me aayenge — Base 1 khatam, tabhi Base 2. |
| 8 | Performance | Modern phones (8/16GB RAM) target. Budgets guideline hain, blocker nahi. |
| 9 | Backend | Real login (Supabase / Google OAuth). Data local **aur** DB dono. High-quality image upload → compress → store. Reactions/temp data auto-cleanup. |
| 10 | Assets | **180 card images ready hain** (`card-01.webp` … `card-180.webp`). Baaki **sab** assets generate karne hain. |

---

## A. Tech stack — recommendation

### Verdict: **Vite + React + TypeScript (SPA) + Supabase**

Plain HTML/CSS/JS **nahi**. Reason neeche.

| Layer | Choice | Kyun |
|---|---|---|
| Build | **Vite 5** | Instant HMR, per-game code splitting built-in. ARCHITECTURE.md ki pehli recommendation. |
| UI | **React 18 + TypeScript (strict)** | 17 lazy-loaded game modules + shared `GameModule` interface + `GameShell` chrome. COMPONENTS.md ka poora inventory component-model maan ke likha hai. |
| Routing | **React Router 6** | ARCHITECTURE.md §9 ka route table (`/play/:gameId/:sessionId`, `/join/:roomCode`) as-is map hota hai. |
| State | **Zustand** | Per-game store + shared providers. Redux jitna boilerplate nahi. |
| Validation | **Zod** | CONTENT-SCHEMA.md har JSON file ke liye Zod schema maangta hai. |
| Motion | **GSAP + CSS 3D transforms** | 3D.md kehta hai CSS-3D primary, Three.js sirf optional enhancement. GSAP shuffle/draw timelines ke liye. |
| Styling | **CSS custom properties + CSS Modules** | DESIGN-TOKENS.md ka 3-tier token system exactly isi ke liye designed hai. |
| Auth | **Supabase Auth** (email + Google OAuth) | Argon2/bcrypt khud nahi likhna — PRIVACY-SECURITY.md explicitly mana karta hai. |
| DB | **Supabase Postgres + RLS** | DATA-MODEL.md ka poora entity map + "har table pe row-level security" requirement. |
| Realtime | **Supabase Realtime channels** | REALTIME.md ka default recommendation. Room + presence + broadcast built-in. |
| Storage | **Supabase Storage (private buckets + signed URLs)** | MEMORIES.md / PRIVACY-SECURITY.md: media kabhi public URL pe nahi. |
| Server logic | **Supabase Edge Functions + `pg_cron`** | Surprises ka server-side gating, reaction/temp-data auto cleanup, stale session pruning. |
| Local storage | **localStorage + IndexedDB (`idb`)** | Settings, active session, seen-sets → localStorage. Media cache, offline drafts → IndexedDB. |
| Image compress | **Client-side canvas → WebP** (`browser-image-compression`) | Upload se pehle compress, phir private bucket me. Bandwidth + storage dono bachte hain. |
| Offline | **`vite-plugin-pwa`** | Together Mode ko sach me offline chalana hai + installable app icon (aapka generated PNG mark). |
| Tests | **Vitest + Testing Library + Playwright** | TESTING.md ka pyramid. |
| Deploy | **Vercel / Netlify / Cloudflare Pages** (static) | SPA hai, koi Node server nahi chahiye — Supabase sab handle karta hai. |

### Plain HTML/CSS/JS kyun nahi

- 17 games × (lobby + guide sheet + play screen + summary) ≈ **70+ screens**. Bina component model ke ye copy-paste ka pahaad ban jaayega.
- Lazy loading manually karni padegi — spec kehta hai initial bundle me koi game code na ho.
- Realtime + resume + seen-set + turn state ko sync me rakhna: bina reactive state ke DOM aur data hamesha out-of-sync hote hain.
- ACCESSIBILITY.md (focus trap, live regions, roving tabindex) har jagah hath se likhna padega.
- Aap khud maintain nahi kar paoge 3 mahine baad.

### Next.js kyun nahi (abhi)

- App poora **login ke peeche** hai aur `noindex` hai → SSR/SEO ka koi fayda nahi.
- Server-side kaam (gating, cron, compression) Supabase Edge Functions kar lete hain.
- Gameplay `100dvh`, no-scroll, heavy client animation hai — SPA isme simpler aur tez hai.
- Baad me chahiye toh alag **marketing/landing page** bana denge, main app ko chhede bina.

### Free APIs — sach ye hai

| Kaam | Free API available? | Faisla |
|---|---|---|
| Brain Battle (maths/logic) | Zaroorat hi nahi | **100% procedural** — templates × difficulty × random operands = truly infinite, offline, zero cost |
| General trivia | Haan — OpenTDB, The Trivia API | Optional "General Knowledge" mode ke liye. **Sirf English**, Hindi nahi. Rate-limited. |
| Couple / intimate / bilingual Hindi content | **Nahi. Ek bhi nahi.** | Authored JSON pools + procedural slot-templates hi raasta hai |
| Puzzle images | Unsplash/Picsum (free tier) | Bas fallback. Asli value couple ki apni memory photo hai |

**Isliye endless content ka asli plan** (3 layers, teeno saath):
1. **Procedural engine** — dice matrices, spin wheels, scene-setter slot templates, maths generators. Ye genuinely kabhi khatm nahi hote (Scene Setter akela 60,000+ combos deta hai 4 chhoti lists se).
2. **Authored JSON packs** — bilingual, versioned, append-only. Naye pack drop karne ke liye app update nahi chahiye.
3. **Seen-set + no-clustering** — 25 draws tak koi repeat nahi, category lagatar 2 baar se zyada nahi, pool khatam hone pe last-60 hold-back. **Ye woh cheez hai jo player ko actually feel hoti hai.**

---

## B. 17 Games — naam, kaam, level, content

Har game me: **bilingual guide sheet** (EN + bol-chaal Hindi), **Pass hamesha free**, **PNG icon**,
**2:3 key art**, aur `soft/sensual/wild` band (jahan applicable).

### Group 1 — Flagship

**1. Between Us** · `between-us` · icon `ic-cards` · 10–30 min
Illustrated 3D card deck. 3 alag decks: Soft Romance (15+) / Sensual Passion (18+) / Wild Intimacy (21+).
Har deck = **50 challenge + 10 condition = 60 cards**, 5 bases × 10 tasks.
Jo card palt-ta hai woh task **nahi** karta — doosra partner karta hai. Har base me 5 `[HE]` + 5 `[SHE]`.
Condition = rare event (deck me shuffle nahi hoti), agle N cards ke liye rule badalti hai, HUD me chhota chip.
**Endless nahi.** Base 1 → Base 2 → … sequential.
*Content ready:* 180 tasks EN+HI, 180 images. *Chahiye:* 3 mode emblems, key art, deck-back pattern.

### Group 2 — Light / non-heat games

**2. Tic-Tac-Toe** · `tic-tac-toe` · `ic-xo` · 1–3 min · no heat band
Classic 3×3, best-of-5 series with running tally. Marks 220ms stroke animation se draw hote hain, win-line 320ms me cross hoti hai. Draw ka apna neutral state.
*Content:* infinite by nature.

**3. Heart Match** · `heart-match` · `ic-hearts` · 3–6 min · no heat band
Memory pairs — 4×4 / 4×5 / 6×6 grid. Tiles Between Us wali flip primitive use karte hain (patli thickness). Match hone pe lift + glow. Score = moves, time, best streak. Koi failure state nahi.
*Content:* 40 icon sets (PNG), ya couple ki apni memory photos.

**4. How Well Do You Know Me?** · `know-me` · `ic-quiz` · 5–10 min · no heat band
A apne baare me answer deta hai, B guess karta hai, phir reveal + swap. Together mode me hold-to-reveal shield — B ko A ka answer bilkul nahi dikhna chahiye. Score "fun score" hai, kabhi "compatibility %" nahi.
*Content floor:* **600 questions** EN+HI — categories: favourites, habits, memories, preferences, future.

**5. Would You Rather** · `would-you-rather` · `ic-fork` · 3–8 min · no heat band
Do options, dono simultaneously choose karte hain, saath me reveal — pata chalta hai match hua ya nahi. Diagonal split panels; select karne pe aapka panel bada, doosra dim.
*Content floor:* **600 dilemmas** (200 per band) EN+HI.

**6. Truth or Challenge** · `truth-or-challenge` · `ic-truth` · 5–15 min · no heat band
Truth ya Challenge chuno, us pool se prompt aata hai. Between Us ka halka, family-friendly cousin — Soft palette hamesha.
*Content floor:* **600 items** EN+HI.

**7. Love Dice** · `love-dice` · `ic-dice` · 2–5 min · **3 bands**
Do asli 3D dice — ek **action** (kiss, hug, massage, compliment, dance, choose), ek **target** (hand, cheek, neck, shoulder, anywhere, partner's choice). 1.4s tumble + settle bounce. Faces pe engraved icons, text nahi.
*Content:* 12×12 matrix per band + optional third modifier die = **1,700+ distinct rolls per band**.

**8. Brain Battle** · `brain-battle` · `ic-brain` · 2–5 min · no heat band
Fun mental-maths race. Easy/Medium/Advanced tiers. Scoring: 100 base + speed bonus + streak + 5-in-a-row combo. Galat jawab pe **negative score nahi**. Har 5 sahi jawab pe difficulty badhti hai.
> Health claim kabhi nahi — "brain training" nahi bolna, sirf fun game.
*Content:* **fully procedural, unbounded.** 6 template families × 5 difficulties × random operands.

**9. Couple Puzzle** · `couple-puzzle` · `ic-puzzle` · 4–10 min · no heat band
Jigsaw — 3×3 se 6×6. Source image pack se ya couple ki apni memory photo se (consent ke saath). Magnetic snap 18px ke andar, soft click + 120ms settle.
*Content:* **unbounded** — `{image, gridSize, seed}`.

**10. Draw Together** · `draw-together` · `ic-draw` · 3–10 min · **Long-Distance only**
Shared canvas — ek banata hai, doosra guess karta hai. Strokes 50ms batches me sync hote hain. 6 colours, 3 brush sizes, undo, clear (dono confirm karein). Drawing Memories me save ho sakti hai.
*Content floor:* **450 drawing words** EN+HI.
> Ye akela game hai jo Together Mode me nahi chalega — do canvas physically chahiye.

### Group 3 — Saat intimate games (sab me 3 bands)

**11. Confession Cherry** · `ic-never` · **soft / sensual / wild**
Adult "Never have I ever". Statement padho, dono ek saath jawab do — *Done it* ya *Never*. Jisne kiya hai woh kahani sunata hai — asli mazaa wahi hai. LD me dono ke jawab tab tak chhupe rehte hain jab tak dono tap na kar dein.
*Content floor:* **600** (200/band) EN+HI.

**12. Dare Me** · `ic-dare` · **soft / sensual / wild**
Pure dare deck — koi truth option nahi, sirf pass. Between Us wala rule: **jo card palt-ta hai woh dare nahi karta**. Done aur Pass dono barabar points dete hain.
*Content floor:* **600** (200/band) EN+HI.

**13. Spin the Heart** · `ic-roulette` · **soft / sensual / wild**
Teen wheels milke ek instruction banate hain: **kaun** × **kya kare** × **kahan**. Pointer slow hote dekhna hi thrill hai. LD me host spin karta hai, dono screens pe ek saath result.
*Content:* 60 wedges/band × 2 targets × 5 durations = **600 outcomes per band**, procedurally combined.

**14. Scene Setter** · `ic-truthdare` · **soft / sensual / wild**
Chhote role-play scenarios — ek jagah, dono ke roles, aur pehli line. Koi timer nahi, jab tak mazaa aaye chalao.
*Content:* slot templates — `20 roles × 20 roles × 15 places × 10 openers` = **60,000 scenarios** 4 chhoti lists se. Floor 300 curated.

**15. Truth or Tease** · `ic-kiss` · **soft / sensual / wild**
Truth or Challenge ka adult sibling. Poochne wala partner doosre ke liye Truth ya Tease chunta hai. Mana karna hamesha allowed, koi nuksan nahi. Har round role swap.
*Content floor:* **600** (200/band) EN+HI.

**16. Passion Dice** · `ic-dice` (variant) · **soft / sensual / wild**
Do dice — ek action, ek jagah. `Kiss · Neck` type instruction. Jisne roll kiya woh karega. Love Dice ka adult version, alag matrix.
*Content:* 12×12 per band + modifier die = **1,700+ rolls per band**.

**17. Blush Quiz** · `ic-hot` · **soft / sensual / wild**
Suggestive multiple-choice trivia — intimacy, bodies, aur ek doosre ke baare me. Dono privately answer karte hain, saath me reveal, match hone pe double points. 10 questions per round. Asli game woh baat-cheet hai jo surprise answer ke baad hoti hai.
*Content floor:* **600** (200/band) EN+HI.

### Content total

| Source | Items |
|---|---|
| Between Us cards | 180 (EN+HI ready) |
| Authored pools (7 intimate + know-me + WYR + ToC + draw words) | **~5,500 items = ~11,000 strings** |
| Procedural (Brain Battle, puzzles, dice, wheels, scene slots) | Unbounded |

---

## C. Assets — kya hai, kya banana hai

### Ready
- ✅ `card-01.webp` … `card-180.webp` (180 files)

### Banane hain (estimate)

| Group | Count | Format | Note |
|---|---|---|---|
| App mark + logo | 2 | PNG 512 transparent | Heart + roulette-spinner emblem, no letterforms |
| Game icons `ic-*` | 20 | PNG 256 transparent | Candy Sticker system |
| Reactions `rx-*` | 8 | PNG 192 transparent | (ya native emoji — confirm chahiye) |
| Game key art `key-*` | 17 | WebP 1024×1536 | Candy Manhwa, Maya + Arjun |
| Login hero | 1 | WebP 2:3 | |
| Decoration `hearts` | 1 | PNG 760 | |
| Mode emblems (soft/sensual/wild) | 3 | PNG transparent | ASSETS.md me SVG tha → ab PNG |
| Card-back pattern (guilloche/linen/noise) | 3 | PNG tileable | ASSETS.md me SVG tha → ab PNG |
| Stage backgrounds | 3 | WebP | |
| UI icons (nav, pause, close, arrows, lock, check, gear…) | ~35 | PNG 128/256 | DESIGN.md line-icons → ab PNG (aapka rule) |
| Dice faces (Love + Passion, 3 bands) | ~36 | PNG | 6 action + 6 target × band × 2 games, reuse ke saath |
| Spin the Heart wheel art | ~6 | PNG | 3 wheels × 2 states |
| Heart Match tile icons | ~24 | PNG | 40 sets inhi se banenge |
| Avatar presets | 12 | WebP | |
| Achievement badges | ~15 | PNG | V2 |
| Empty/error state art | ~6 | WebP | |
| **Total non-card (approx.)** | **~190** | | Cards ke alawa |

### Sound
SFX chahiye (no background music — hard rule). Do raaste:
- **Web Audio API se procedurally synthesize** — zero files, zero licensing, tiny bundle. Card whoosh, flip snap, dice tumble, chime, tick — sab code se ban sakte hain.
- Ya CC0 sample pack (freesound / kenney) se ~18 files.
*Recommendation: procedural. Isse "no assets ship" rule bhi khud-ba-khud pass ho jaata hai.*

---

## D. Spec conflicts jo resolve ho gaye

| Conflict | Resolution |
|---|---|
| `soft/sensual/wild` vs `soft/medium/hard` | ✅ `soft/sensual/wild` everywhere |
| Dark palette vs Candy theme | ✅ Candy only; dark docs historical |
| Emoji: "none at all" vs "8 reactions exception" | ✅ Reactions only (format confirm pending) |
| 10 games vs 17 games | ✅ 17 — ARCHITECTURE tree + GAMES matrix + ROADMAP update honge |
| Content volume: 600 vs 180 per game | ✅ ENDLESS-CONTENT ke bade numbers (600) authoritative |
| Between Us "Endless" session option | ✅ Hataya ja raha hai — 50 challenge fixed |
| Single Fisher-Yates shuffle vs base progression | ⚠️ **Base progression** jeetega — algorithm redesign chahiye (Q3 dekho) |
| SVG emblems/patterns | ✅ Sab PNG/WebP |
| `padStart(3,'0')` | ✅ Boundary-aware: `card-01`…`card-99`, `card-100`…`card-180` |

---

## E. Open questions — jawab ka intezaar

Details neeche chat me. Build tab tak shuru nahi hoga.
