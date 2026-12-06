# THEME.md — Candy Theme (current visual system)

**Related:** [DESIGN.md](./DESIGN.md) · [DESIGN-TOKENS.md](./DESIGN-TOKENS.md) · [ASSETS.md](./ASSETS.md) · [IMAGE-PROMPTS.md](./IMAGE-PROMPTS.md)

> **This document supersedes the dark palette in DESIGN.md and DESIGN-TOKENS.md.**
> The product is a bright, romantic, candy-coloured light theme. Any dark-ground
> token described in older docs is historical.

---

## 1. Palette

| Token | Hex | Use |
|---|---|---|
| `--pink-50` | `#FFF3F7` | Page tint |
| `--pink-100` | `#FFE4EE` | Chips, rails, dividers |
| `--pink-200` | `#FCCAD5` | Borders, inactive |
| `--pink-300` | `#FFB3D1` | Card backs, blobs |
| `--pink-400` | `#FF80AB` | Secondary accent |
| `--pink-500` | `#FF2D78` | **Primary accent** |
| `--pink-600` | `#E65682` | Pressed, gradient end |
| `--pink-700` | `#C2185B` | Headings |
| `--coral` | `#FF6B6B` | Danger, destructive |
| `--cyan` | `#46B8CE` | Player A identity |
| `--sunny` | `#FFC24B` | Condition badges |
| `--lilac` | `#C79BE8` | Tertiary accent |
| `--mint` | `#7FD1A8` | Live/connected |
| `--ink` | `#3A1F2B` | Body text |
| `--ink-2` | `#7A5A66` | Secondary text |
| `--ink-3` | `#A98D98` | Meta text |
| `--card` | `#FFFFFF` | All cards and sheets |

Screen background: `linear-gradient(180deg,#FFE9F1,#FFF6F9 42%,#FFF9FB)` plus three
blurred colour blobs for depth.

### Heat re-point

```css
body[data-mode="soft"]   { --accent:#FF7EB3; --accent-2:#FF4E96 }
body[data-mode="medium"] { --accent:#FF2D78; --accent-2:#E01E63 }
body[data-mode="hard"]   { --accent:#E5395C; --accent-2:#B8123C }
```

## 2. Shape and depth

| Token | Value |
|---|---|
| `--r-lg` | 26px — cards, sheets, hero |
| `--r-md` | 18px — rows, inputs, tiles |
| `--r-sm` | 12px — chips |
| Buttons | fully rounded, `999px` |
| `--sh-sm` | `0 2px 8px rgba(214,110,150,.10)` |
| `--sh-md` | `0 8px 22px -6px rgba(214,110,150,.24)` |
| `--sh-lg` | `0 18px 40px -12px rgba(214,110,150,.34)` |

Shadows are **pink-tinted**, never neutral grey. No borders on cards — elevation
does the separating.

## 3. Type

| Role | Family | Weight | Size |
|---|---|---|---|
| Display | rounded sans (`Baloo 2`, `Quicksand`) | 800 | 34-50px |
| Heading | rounded sans | 800 | 19-26px |
| Body | `Nunito`, `Quicksand` | 600-700 | 13-16px |
| Meta | same | 700-800 | 9.5-12px, uppercase, tracked |

Everything is heavy. There is no light or regular weight anywhere in the UI.

## 4. Iconography — PNG only

**Hard rule: no emoji characters anywhere in the product. No text-based logos.**

Every icon, reaction and emblem is a generated glossy-3D PNG with a transparent
background, in `assets/ui/`.

| Group | Files | Size |
|---|---|---|
| App mark | `mark.png`, `logo.png` | 512 |
| Game icons | `ic-*.png` (20) | 256 |
| Reactions | `rx-*.png` (8) | 192 |
| Decoration | `hearts.png` | 760 |

Style contract for generating more: *glossy 3D sticker, candy-gloss finish, soft
specular highlight, gentle drop shadow, thick rounded forms, plain flat pure white
background, no text or letters.* Cut out with the white-to-alpha script, trim to
bbox, centre on a square canvas.

## 5. App mark

A heart fused with a roulette spinner — the heart says romance, the segmented rim
and pointer say *take a turn*. Pink-on-pink, glossy, no letterforms. Used at 96px
on login and 24px in the tab bar.

## 6. What changed from the dark theme

| Was | Now |
|---|---|
| `#080a12` ink grounds | `#FFF6F9` blush grounds |
| Champagne gold accent | Hot pink `#FF2D78` |
| Serif display face | Heavy rounded sans |
| 1px translucent borders | Borderless cards + pink shadows |
| Stroke SVG icons | Glossy 3D PNG icons |
| Emoji reaction tray | PNG reaction tray |

## Acceptance criteria

- [ ] Zero emoji characters in any source file.
- [ ] Zero text-rendered logos; the mark is always the PNG.
- [ ] Every card and sheet is white on a blush ground.
- [ ] All shadows pink-tinted.
- [ ] Heat re-point works via `[data-mode]`.
