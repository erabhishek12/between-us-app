# ASSETS.md

> Asset naming, folder structure, the central registry, extension discovery, and
> the validation routine that prevents silent fallbacks.

**Related:** [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md) · [CARD-SYSTEM.md](./CARD-SYSTEM.md) · [BETWEEN-US.md](./BETWEEN-US.md) · [PERFORMANCE.md](./PERFORMANCE.md) · [ERROR-STATES.md](./ERROR-STATES.md)

---

## 1. The asset-integrity rule

**The 180 Between Us card images are generated from
[CARD-IMAGE-PROMPTS.md](./CARD-IMAGE-PROMPTS.md) before the app is built** — see
[ASSET-GENERATION-GUIDE.md](./ASSET-GENERATION-GUIDE.md). Once generated they are
the product. Treat them as immutable input: the registry, the naming and the
runtime rules below assume all 180 are present and correctly named.

| Rule | Consequence of breaking it |
|---|---|
| Never rename | Broken references across saved sessions |
| Never invent names | 404s in production |
| Never use placeholder art | Ships a broken-looking product |
| Never hardcode extension | Breaks if the project ships `.png` |
| Never silently fall back | Users see the wrong card for a challenge |

---

## 2. Folder structure

```
public/assets/
  between-us/
    cards/
      card-01.webp
      card-02.webp
      ...
      card-99.webp
      card-100.webp
      ...
      card-180.webp
    emblems/
      soft.svg
      sensual.svg
      wild.svg
    patterns/
      guilloche.svg
      linen.png
      noise.png
  icons/
    ui/*.svg
    games/*.svg
  sounds/
    ui/*.webm|mp3
    cards/*.webm|mp3
  avatars/
    presets/preset-01.webp ... preset-12.webp
  backgrounds/
    stage-soft.webp
    stage-sensual.webp
    stage-wild.webp
  brand/
    logo-mark.svg
    logo-lockup.svg
    app-icon.png
  onboarding/
    welcome.webp  private.webp  play.webp
  achievements/
    medal-bronze.webp  medal-silver.webp  medal-gold.webp
  dice/
    action-*.svg  target-*.svg
  empty/
    photo-frame.svg  calendar.svg  gift.svg  medal.svg
    clock.svg  deck.svg  search.svg  lock.svg
  splash/
    splash-bg.webp
  social/
    og-card.webp  og-invite.webp
```

> Generation prompts for every asset above — and explicitly **not** for the 180
> cards — are in [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md).

Cards live in **one flat folder**. Do not split them by mode — the mapping is
numeric and splitting invites drift.

---

## 3. Naming convention

| Asset class | Pattern | Example |
|---|---|---|
| Between Us card | `card-NN` / `card-NNN` | `card-07`, `card-127` |
| Mode emblem | `<mode>.svg` | `sensual.svg` |
| UI icon | `kebab-case.svg` | `heart-outline.svg` |
| Sound | `<group>-<action>.<ext>` | `card-flip.webm` |
| Background | `stage-<mode>.webp` | `stage-wild.webp` |

### Card padding — exact rule

```
1   -> card-01     (pad to 2)
9   -> card-09
10  -> card-10
99  -> card-99
100 -> card-100    (no padding)
180 -> card-180
```

```ts
export const cardBaseName = (n: number): string =>
  n < 100 ? `card-${String(n).padStart(2, '0')}` : `card-${n}`;
```

> Never `padStart(3, '0')`. `card-001` does not exist.

---

## 4. Extension discovery

The extension must be **discovered**, never assumed.

### Build-time (preferred)

```ts
// vite.config.ts
import { globSync } from 'glob';

const files = globSync('public/assets/between-us/cards/card-*.{webp,png,jpg,jpeg}');
const ext = new Set(files.map(f => f.split('.').pop()!));
if (ext.size !== 1) {
  throw new Error(`[assets] Mixed card extensions: ${[...ext].join(', ')}`);
}
const CARD_EXT = [...ext][0];

export default defineConfig({
  define: { __CARD_EXT__: JSON.stringify(CARD_EXT) },
});
```

```ts
// assetRegistry.ts
declare const __CARD_EXT__: string;
export const cardUrl = (n: number) =>
  `/assets/between-us/cards/${cardBaseName(n)}.${__CARD_EXT__}`;
```

One source of truth, resolved once, verified to be consistent.

### Runtime fallback

If build-time globbing is unavailable, probe once at boot and cache:

```ts
const CANDIDATES = ['webp', 'png', 'jpg'] as const;

export async function detectCardExt(): Promise<string> {
  const cached = sessionStorage.getItem('cardExt');
  if (cached) return cached;
  for (const ext of CANDIDATES) {
    const ok = await headOk(`/assets/between-us/cards/card-01.${ext}`);
    if (ok) { sessionStorage.setItem('cardExt', ext); return ext; }
  }
  throw new Error('[assets] No Between Us card assets found for card-01');
}
```

Probe **once**, for `card-01` only. Never probe per card.

---

## 5. Central asset registry

> **Never hardcode an asset URL inside a component.**

```ts
// services/assets/assetRegistry.ts
class AssetRegistry {
  private ext = __CARD_EXT__;
  private base = '/assets';

  card(n: number): string {
    if (n < 1 || n > 180 || !Number.isInteger(n)) {
      throw new RangeError(`[assets] Invalid card number: ${n}`);
    }
    return `${this.base}/between-us/cards/${cardBaseName(n)}.${this.ext}`;
  }

  cardById(id: string): string {
    const c = cardRegistry.get(id);
    if (!c) throw new Error(`[assets] Unknown card id: ${id}`);
    return this.card(c.cardNumber);
  }

  emblem(mode: Mode) { return `${this.base}/between-us/emblems/${mode}.svg`; }
  icon(name: string) { return `${this.base}/icons/ui/${name}.svg`; }
  sound(name: string) { return `${this.base}/sounds/${name}`; }
  stage(mode: Mode)   { return `${this.base}/backgrounds/stage-${mode}.webp`; }
}

export const assets = new AssetRegistry();
```

Usage:

```tsx
<img src={assets.cardById(card.id)} alt="" />
```

CI lint: fail if `/assets/` appears as a string literal anywhere outside
`assetRegistry.ts`.

---

## 6. Validation routine

Runs in development on boot and in CI. Never in production.

```ts
interface ValidationReport {
  ok: boolean;
  totalCards: number;
  missingFiles: string[];
  duplicateIds: string[];
  duplicateAssets: string[];
  unmappedNumbers: number[];
  contentErrors: string[];
}

export async function validateCardAssets(): Promise<ValidationReport> {
  const report: ValidationReport = {
    ok: true, totalCards: 0, missingFiles: [], duplicateIds: [],
    duplicateAssets: [], unmappedNumbers: [], contentErrors: [],
  };

  const cards = cardRegistry.all();
  report.totalCards = cards.length;

  if (cards.length !== 180) {
    report.contentErrors.push(`Expected 180 cards, found ${cards.length}`);
  }

  const ids = new Set<string>(), nums = new Set<number>();
  for (const c of cards) {
    if (ids.has(c.id)) report.duplicateIds.push(c.id);
    ids.add(c.id);
    if (nums.has(c.cardNumber)) report.duplicateAssets.push(c.asset);
    nums.add(c.cardNumber);
    if (!c.title?.trim()) report.contentErrors.push(`${c.id}: empty title`);
    if (!c.prompt?.trim()) report.contentErrors.push(`${c.id}: empty prompt`);
  }

  for (let n = 1; n <= 180; n++) if (!nums.has(n)) report.unmappedNumbers.push(n);

  // Per-mode composition
  for (const mode of ['soft', 'sensual', 'wild'] as const) {
    const inMode = cards.filter(c => c.mode === mode);
    const ch = inMode.filter(c => c.type === 'challenge').length;
    const co = inMode.filter(c => c.type === 'condition').length;
    if (inMode.length !== 60) report.contentErrors.push(`${mode}: ${inMode.length} cards, expected 60`);
    if (ch !== 50) report.contentErrors.push(`${mode}: ${ch} challenges, expected 50`);
    if (co !== 10) report.contentErrors.push(`${mode}: ${co} conditions, expected 10`);
  }

  // File existence
  const checks = await Promise.all(
    cards.map(async c => ({ c, ok: await headOk(assets.card(c.cardNumber)) }))
  );
  for (const { c, ok } of checks) {
    if (!ok) report.missingFiles.push(`${assets.card(c.cardNumber)} (referenced by ${c.id})`);
  }

  report.ok =
    report.missingFiles.length === 0 &&
    report.duplicateIds.length === 0 &&
    report.duplicateAssets.length === 0 &&
    report.unmappedNumbers.length === 0 &&
    report.contentErrors.length === 0;

  return report;
}
```

### Failure output

Must be loud, specific, and actionable:

```
+-------------------------------------------------------+
| BETWEEN US - ASSET VALIDATION FAILED                  |
+-------------------------------------------------------+
| Missing files (2):                                    |
|   /assets/between-us/cards/card-127.webp  <- wild-07  |
|   /assets/between-us/cards/card-004.webp  <- soft-04  |
|      hint: expected card-04.webp (2-digit padding)    |
|                                                       |
| Unmapped card numbers (1): 152                        |
+-------------------------------------------------------+
| Build halted. DO NOT fall back to another card image. |
+-------------------------------------------------------+
```

CI runs the same routine as a test and fails the pipeline.

---

## 7. No silent fallback

> A missing asset must never render a different card.

| Environment | Behaviour on missing asset |
|---|---|
| Development | Throw. Halt. Print the report above. |
| CI | Fail the build. |
| Production | Render the card **frame + emblem + "Artwork unavailable"** on the mode surface, log to telemetry, and mark the card skippable. Never show a different card's art. |

The production placeholder is a **deliberate, styled state**, not a broken image
icon. See [ERROR-STATES.md](./ERROR-STATES.md#3-missing-card-artwork).

---

## 8. Image optimisation

| Property | Target |
|---|---|
| Format | WebP (AVIF optional with WebP fallback) |
| Dimensions | 1024 x 1536 (2:3) |
| Quality | 82-90 |
| Per-file size | <= 260KB, target ~180KB |
| Total 180 cards | <= 42MB |
| Colour profile | sRGB |
| Metadata | Stripped |

Cards are served with long-lived immutable caching:

```
Cache-Control: public, max-age=31536000, immutable
```

Filenames are stable, so a CDN can hold them indefinitely.

### Responsive variants (optional V2)

If bandwidth becomes a concern, generate `@0.5x` (512x768) for small viewports:

```
card-07.webp        1024x1536
card-07@0.5x.webp    512x768
```

Selected via `srcset`. Do not do this in MVP unless measurement demands it.

---

## 9. Other assets

### Sounds

| Property | Value |
|---|---|
| Format | WebM/Opus primary, MP3 fallback |
| Duration | <= 1.2s for UI, <= 2.5s for shuffle |
| Size | <= 30KB each |
| Total | <= 400KB |
| Normalisation | -16 LUFS |

See [SOUND-SFX.md](./SOUND-SFX.md).

### Icons

Inline SVG sprite for UI icons (single request, `currentColor`). Game icons may
be individual files, lazy-loaded with their game.

### Emblems and patterns

SVG only, so they stay crisp at any card size and any DPI.

---

## 10. Loading strategy

| Asset | Strategy |
|---|---|
| App shell icons | Inline sprite, in initial bundle |
| Stage backgrounds | Preload on mode select |
| Current card | `fetchpriority="high"`, eager |
| Next 2 cards | Preload on draw settle |
| Next 3-6 | `requestIdleCallback` |
| Other modes | Never until selected |
| Sounds | Preload the 6 core SFX after first interaction |

**Never preload a full mode (60 images / ~12MB).**
See [PERFORMANCE.md](./PERFORMANCE.md#4-image-strategy).

---

## Acceptance criteria

- [ ] All 180 files exist and resolve.
- [ ] Extension is discovered once, never hardcoded in components.
- [ ] `cardBaseName()` handles the 2/3-digit boundary correctly.
- [ ] No `/assets/` string literal outside the registry.
- [ ] Validation catches a deliberately renamed file and names it.
- [ ] Validation catches a duplicate mapping.
- [ ] Production never substitutes a different card's art.
- [ ] No single card image exceeds 260KB.
- [ ] Deleting `card-127` fails CI with an explicit message.
