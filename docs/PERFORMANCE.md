# PERFORMANCE.md

> Budgets, image strategy, animation cost, memory management, and cleanup.

**Related:** [3D.md](./3D.md) · [ANIMATION.md](./ANIMATION.md) · [ASSETS.md](./ASSETS.md) · [ARCHITECTURE.md](./ARCHITECTURE.md) · [TESTING.md](./TESTING.md)

---

## 1. Targets

| Metric | Target | Hard limit |
|---|---|---|
| Frame rate during animation | 60fps | >= 50fps |
| LCP (Home, 4G) | < 1.8s | 2.5s |
| INP | < 120ms | 200ms |
| CLS | 0 | 0.05 |
| TTI (Home) | < 2.5s | 3.5s |
| Between Us ready after tap | < 1.5s | 2.5s |
| Memory after 30-card session | < 220MB | 350MB |

**Reference device:** a 2020 mid-range Android (Snapdragon 6-series class, 4GB
RAM) on throttled 4G. Not a flagship, not a desktop.

---

## 2. Bundle budgets

| Bundle | Gzip |
|---|---|
| App shell (HTML+CSS+JS) | <= 180KB |
| Token + base CSS | <= 24KB |
| Between Us module | <= 120KB |
| Any other game | <= 60KB |
| Icon sprite | <= 18KB |
| Total initial | <= 220KB |

Enforced in CI with `size-limit`. A PR exceeding budget fails.

### Code splitting

```ts
const games = {
  'between-us': () => import('../games/between-us/BetweenUsGame'),
  'tic-tac-toe': () => import('../games/tic-tac-toe/TicTacToeGame'),
};
```

Also split: GSAP (only with the first animated game), the media pipeline (only
on memory creation), and the realtime client (only in long-distance).

---

## 3. Rendering

### Animate only these

| Property | Cost |
|---|---|
| `transform` | Compositor only |
| `opacity` | Compositor only |
| `filter` | GPU, expensive on large surfaces — static use only |

### Never animate

`width`, `height`, `top`, `left`, `right`, `bottom`, `margin`, `padding`,
`box-shadow`, `border-radius`, `background-position` on large elements.

Shadows animate via a **separate shadow element** transformed and faded — see
[3D.md](./3D.md#9-shadow-system).

### will-change discipline

```ts
el.style.willChange = 'transform';   // on start
// ...
el.style.willChange = '';            // on complete, ALWAYS
```

A permanent `will-change` promotes a layer forever and exhausts GPU memory on
mobile. Audit: the idle DOM must contain zero `will-change` declarations.

### Containment

```css
.playing-card { contain: layout paint; container-type: inline-size; }
.deck { contain: layout paint; }
.memory-card { content-visibility: auto; contain-intrinsic-size: 280px 380px; }
```

`content-visibility` on off-screen timeline items is the single biggest win for
long memory lists.

---

## 4. Image strategy

### Card images

| Rule | Value |
|---|---|
| Format | WebP, 1024x1536, quality 82-90 |
| Size | <= 260KB each, ~180KB target |
| Preload | Current + next 2 only |
| Idle preload | Next 3-6 via `requestIdleCallback` |
| Never | Preload a full mode (60 images, ~12MB) |
| Decode | `decoding="async"` always |
| Priority | `fetchpriority="high"` on the active card only |
| Cache | `max-age=31536000, immutable` |

```ts
function preloadNext(ids: string[]) {
  const cb = window.requestIdleCallback ?? ((f: any) => setTimeout(f, 200));
  cb(() => ids.forEach(id => {
    const img = new Image();
    img.decoding = 'async';
    img.src = assets.cardById(id);
  }));
}
```

### Front/back sharing

Both faces use the same `src`, so the browser makes **one** request and reuses
the decoded bitmap. Verify in the Network panel: one entry per card, never two.

### Memory media

Thumbnails (480px) in the grid, full size only in the detail gallery. Blurhash
placeholders prevent layout shift. Revoke object URLs on unmount.

---

## 5. Animation cost

| Rule | Limit |
|---|---|
| Concurrently animating elements | <= 12 |
| Elements with `preserve-3d` | <= 8 |
| Composited layers | <= 25 |
| Blur radius on animated elements | 0 (never animate blur) |
| Timeline instances alive | 1 per game |

The shuffle is the heaviest sequence: 6 layers moving with transforms only. It
must be profiled on the reference device every release.

### Reduced motion is also a performance path

Under reduced motion the app does far less work. On very low-end devices,
consider auto-enabling it when `navigator.hardwareConcurrency <= 4` — but
always let the user override.

---

## 6. Memory management

### Cleanup checklist for every game `destroy()`

- [ ] Kill all animation timelines
- [ ] Clear all intervals and timeouts
- [ ] Remove all event listeners (prefer `AbortController`)
- [ ] Disconnect audio nodes
- [ ] Cancel in-flight fetches
- [ ] Revoke object URLs
- [ ] Disconnect observers (Intersection, Resize, Mutation)
- [ ] Null out large references (image arrays, card caches)

```ts
const ac = new AbortController();
el.addEventListener('pointermove', onMove, { signal: ac.signal });
// destroy():
ac.abort();   // removes every listener registered with this signal
```

### Leak detection

Run a 50-card session, then force GC in DevTools and compare heap snapshots.
Growth over 20MB between two identical sessions indicates a leak. This is a
release gate.

---

## 7. Network

| Technique | Application |
|---|---|
| HTTP/2 or /3 | Multiplexed asset delivery |
| Immutable caching | Card images, fonts, icon sprite |
| Stale-while-revalidate | API GETs for lists |
| Debounce | Search input 300ms |
| Batch | Draw Together strokes at 50ms |
| No polling | Realtime is push-based |
| Compression | Brotli for text assets |

### Service worker (V2)

Precache the shell and the icon sprite. Runtime-cache card images with a
cache-first strategy and a 200-entry LRU. Never cache API responses containing
private content.

---

## 8. Fonts

- Self-hosted WOFF2, subset to Latin + the punctuation actually used.
- `font-display: swap`.
- Preload the two critical faces only (display 600, body 400).
- Variable fonts if the size is competitive with two static cuts.
- No external font CDN — it is both a performance and a privacy cost.

---

## 9. Runtime monitoring

Sample in production (1% of sessions):

| Metric | Source |
|---|---|
| LCP, INP, CLS | `web-vitals` |
| Long tasks | `PerformanceObserver` |
| Frame drops during shuffle | Custom mark/measure |
| Memory (Chrome) | `performance.memory` |
| Asset failures | `error` handler on images |

Report aggregate counts only, never user content.
See [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#13-logging-and-telemetry).

---

## 10. Profiling protocol

Before each release, on the reference device:

1. Cold load Home; record LCP and TTI.
2. Open Between Us; time to `READY`.
3. Record a performance trace across a full shuffle. Check for frames > 16.7ms.
4. Draw and flip 10 cards; watch for growth in layer count.
5. Run a 50-card session; take heap snapshots before and after.
6. Scroll a 200-memory timeline; verify 60fps.

Regressions block release.

---

## Acceptance criteria

- [ ] 60fps sustained through shuffle, draw and flip on the reference device.
- [ ] Initial bundle within 220KB gzip; enforced in CI.
- [ ] One network request per card image, not two.
- [ ] No full-mode image preloading occurs.
- [ ] Idle DOM contains no `will-change`.
- [ ] Heap growth under 20MB across two identical sessions.
- [ ] CLS is 0 on Home and the memory timeline.
- [ ] Every game's `destroy()` passes the cleanup checklist.
- [ ] No animation touches layout-triggering properties.
