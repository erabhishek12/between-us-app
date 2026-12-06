# RELEASE-CHECKLIST.md

> The ship gate. Every box must be ticked before a release goes out.

**Related:** [AGE-GATING.md](./AGE-GATING.md) · [TESTING.md](./TESTING.md) · [PERFORMANCE.md](./PERFORMANCE.md) · [ACCESSIBILITY.md](./ACCESSIBILITY.md) · [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md) · [ROADMAP.md](./ROADMAP.md)

---

## How to use

- Run top to bottom. Do not skip sections.
- A single unchecked **blocker** stops the release.
- Items marked (auto) run in CI; the rest are manual.
- Record the result in the release notes with the build hash.

---

## 1. Assets — BLOCKER

- [ ] (auto) All 180 card files exist and resolve
- [ ] (auto) Registry has exactly 180 entries
- [ ] (auto) Card numbers 1-180, each exactly once
- [ ] (auto) 60 cards per mode; 50 challenges + 10 conditions each
- [ ] (auto) No duplicate ids or duplicate asset mappings
- [ ] (auto) Padding correct at the 99/100 boundary
- [ ] (auto) Extension discovered, not hardcoded
- [ ] (auto) No `/assets/` literal outside the registry
- [ ] Deleting a card file fails CI with a named error
- [ ] No card image exceeds 260KB
- [ ] Total card payload under 42MB

---

## 2. Card behaviour — BLOCKER

- [ ] Front and back use the same image (one network request per card)
- [ ] No challenge text in the DOM before flip (DevTools search returns zero)
- [ ] Back face is `aria-hidden="true"`
- [ ] Back mask fully occludes artwork on the lightest cards
- [ ] Card has visible thickness at rest
- [ ] No flash at the 90-degree point
- [ ] Flip includes translateZ, scale, shadow and sheen — not rotation alone
- [ ] Deck shows five layers and depletes correctly

---

## 3. Gameplay

- [ ] All three modes playable end to end
- [ ] Shuffle runs 1.2-1.8s with all ten phases visible
- [ ] Draw reads as a physical lift, not a content swap
- [ ] Reveal order matches the specification
- [ ] Conditions: never before card 4, never consecutive, never repeated
- [ ] (auto) Mean conditions per 20-card session is 1.5-2.5
- [ ] Condition reveal requires explicit acknowledgement
- [ ] Timer never forces an advance
- [ ] Pass carries no penalty and no negative copy
- [ ] Deck exhaustion ends the session gracefully
- [ ] Rapid Draw clicks produce exactly one card
- [ ] Pause and resume restore exact state including timer

---

## 4. Responsive — BLOCKER

- [ ] No scroll during gameplay at any tested viewport
- [ ] 360x640 — card at least 240px wide
- [ ] 375x667, 393x852, 412x915 — safe areas respected
- [ ] 768x1024 and 1024x768 — layouts correct
- [ ] 844x390 landscape phone — playable
- [ ] 1440x900 and 1920x1080 — no giant gaps
- [ ] Mobile URL bar shown and hidden — no clipping
- [ ] Rotation mid-session preserves state
- [ ] No horizontal overflow anywhere in the app

---

## 5. Accessibility — BLOCKER

- [ ] (auto) axe-core: zero critical or serious on every route
- [ ] Full session completable with keyboard only
- [ ] Full session completable with a screen reader
- [ ] Tested with VoiceOver, TalkBack and NVDA
- [ ] All text meets 4.5:1, including over the brightest card art
- [ ] Greyscale render loses no state information
- [ ] Reduced motion removes movement, preserves reveal order
- [ ] 200% zoom: no clipping, no horizontal scroll
- [ ] Every interactive element is at least 44x44px
- [ ] Nothing flashes more than 3 times per second
- [ ] Focus visible on every interactive element
- [ ] Focus restored after closing every overlay

---

## 6. Performance

- [ ] 60fps through shuffle, draw and flip on the reference device
- [ ] (auto) Initial bundle within 220KB gzip
- [ ] (auto) Between Us module within 120KB gzip
- [ ] LCP under 2.5s on throttled 4G
- [ ] CLS under 0.05
- [ ] INP under 200ms
- [ ] Heap growth under 20MB across two identical sessions
- [ ] Idle DOM contains no `will-change`
- [ ] No animation touches layout-triggering properties
- [ ] Memory timeline holds 60fps with 200 entries

---

## 7. Sound

- [ ] No background music or ambient loop exists
- [ ] Audio unlocks silently on first gesture; no modal
- [ ] App fully usable with sound off or blocked
- [ ] Condition sound is distinct from all card sounds
- [ ] Pass sound is neutral, not negative
- [ ] Sounds land with their visual events
- [ ] No audio-related error is ever shown
- [ ] Total sound payload under 400KB
- [ ] Audio nodes disconnect; no leak over a long session

---

## 8. Realtime (when in scope)

- [ ] Together Mode opens zero connections (verified in Network tab)
- [ ] Both devices build identical decks from one seed
- [ ] No card artwork or prompt text crosses the wire
- [ ] Duplicate events are ignored
- [ ] Out-of-order events are discarded
- [ ] 20s network kill recovers to the same card
- [ ] Host disconnect promotes the guest with a clear message
- [ ] Third join attempt is rejected
- [ ] Reactions rate-limited and never persisted
- [ ] Timers stay within 500ms across devices

---

## 9. Privacy and security — BLOCKER

- [ ] (auto) RLS suite proves zero cross-couple reads
- [ ] Locked surprise bodies are `null` before unlock
- [ ] Media unreachable without a valid signed URL
- [ ] Signed URL expiry enforced
- [ ] EXIF GPS absent from stored files
- [ ] Access tokens never in localStorage
- [ ] Partner email and phone absent from all responses
- [ ] `senderId` cannot be spoofed
- [ ] `cardId` stripped when history storage is off
- [ ] CSP blocks inline scripts and third-party connections
- [ ] No user content in logs or crash reports
- [ ] Account deletion cascades fully

---

## 10. Content

- [ ] (auto) Card file validates against the schema
- [ ] (auto) Every `cardNumber` equals `offset + index`
- [ ] No prompt overflows the card box at 360px
- [ ] No content contains HTML or markdown
- [ ] Copy reviewed for tone: no coercion, no gendered assumptions
- [ ] No pseudo-scientific claims anywhere
- [ ] Age declaration: Level 01 requires 15+, Level 02 requires 18+, Level 03 requires 21+
- [ ] Declaring a higher tier clears lower tiers
- [ ] No date of birth is collected anywhere
- [ ] Launch disclaimer appears once per device and is reversible
- [ ] Disclaimer exit screen offers a way back in
- [ ] No emoji anywhere except the reaction set and profile emoji field
- [ ] All user-facing strings proofread

---

## 11. Error handling

- [ ] No raw technical error visible anywhere
- [ ] Missing card art never substitutes another card
- [ ] Missing card art still allows the challenge to be played
- [ ] Every empty state offers exactly one primary action
- [ ] Partner disconnection offers three choices with a countdown
- [ ] Failures never discard a draft or session
- [ ] Errors announced to screen readers
- [ ] All three error boundaries tested by forced failure

---

## 12. Cross-browser

- [ ] Chrome desktop and Android — current and previous
- [ ] Safari macOS and iOS — current and previous
- [ ] Firefox desktop
- [ ] Edge desktop
- [ ] Samsung Internet
- [ ] `backdrop-filter` fallback verified where unsupported
- [ ] `container-type` fallback verified
- [ ] `dvh`/`svh` fallback verified

---

## 13. Build and deploy

- [ ] (auto) Typecheck clean
- [ ] (auto) Lint clean, including custom spec rules
- [ ] (auto) Unit and integration tests pass
- [ ] (auto) E2E suite passes
- [ ] (auto) Size limits pass
- [ ] Source maps uploaded, not publicly served
- [ ] Environment variables verified for the target environment
- [ ] Cache headers correct: immutable for assets, no-store for API
- [ ] Rollback plan documented and tested
- [ ] Database migrations reversible and rehearsed

---

## 14. Final manual pass

Fifteen minutes on a real mid-range phone, on real mobile data:

- [ ] Cold launch to Home under 3s
- [ ] Complete a 10-card Soft session
- [ ] Complete a 10-card Wild session
- [ ] Trigger at least one condition
- [ ] Pause, background the app, return, resume
- [ ] Kill and relaunch, resume the session
- [ ] Toggle sound off mid-session
- [ ] Enable reduced motion mid-session
- [ ] Rotate to landscape and back
- [ ] Create a memory with three photos
- [ ] Nothing feels cheap, rushed, or unfinished

---

## Sign-off

| Role | Name | Date | Verdict |
|---|---|---|---|
| Engineering | | | |
| Design | | | |
| QA | | | |
| Accessibility | | | |
| Privacy | | | |

**A release ships only when every blocker section is fully checked.**

---

## Asset generation gate

All 229 images are generated from the prompt books before this checklist starts.
See [ASSET-GENERATION-GUIDE.md](./ASSET-GENERATION-GUIDE.md).

- [ ] 180 card illustrations present, `card-01` … `card-180`, zero-padded below 100.
- [ ] 17 game key-art images present, one per game.
- [ ] 20 game icons, 8 reactions, 2 app marks, 1 decoration, 1 login hero.
- [ ] Every card exactly 1024 x 1536. Every icon a true transparent PNG.
- [ ] No text, letters or numbers rendered inside any image.
- [ ] Maya and Arjun visually consistent across all 198 illustrations.
- [ ] Arjun clean-shaven in every frame. No image darker than the candy theme.
- [ ] No placeholder art anywhere. A missing asset raises a loud dev error.

## Content depth gate

See [ENDLESS-CONTENT.md](./ENDLESS-CONTENT.md).

- [ ] Every game meets or exceeds its pool floor.
- [ ] Every authored item has both `en` and everyday bol-chaal `hi`.
- [ ] Brain Battle, Couple Puzzle, both dice games and Spin the Heart generate
      procedurally and cannot exhaust.
- [ ] A 200-draw soak per game per band reports zero premature repeats.
- [ ] No item repeats inside 25 draws; no category repeats more than twice in a row.
- [ ] Seen-sets persist across restart and reset cleanly on exhaustion.
- [ ] No game module calls `Math.random`.
