# MEMORIES.md

> The memory and timeline system: capture, media handling, timeline
> presentation, privacy and deletion.

**Related:** [DATA-MODEL.md](./DATA-MODEL.md) · [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md) · [PERFORMANCE.md](./PERFORMANCE.md) · [DESIGN.md](./DESIGN.md)

---

## 1. What a memory is

A dated moment belonging to the couple: a title, an optional description, an
optional place, and up to 10 photos.

| Field | Required | Notes |
|---|---|---|
| Title | Yes | 1-80 chars |
| Occurred on | Yes | Date only; defaults to today or the photo's EXIF date |
| Description | No | Up to 2000 chars |
| Place | No | Free text; coordinates only with explicit consent |
| Photos | No | 0-10 |
| Favourite | No | Boolean |

A memory with no photo is valid — a written moment is still a memory.

---

## 2. Creation flow

**One screen, not a wizard.**

```
+ button
  -> Create sheet
       [photo strip: add / reorder / remove]
       Title
       Date          (defaults from EXIF of first photo, else today)
       Place         (optional)
       Description   (optional, expands)
       [Save]
```

Behaviour:

- Photos are picked first because they carry the date and set the mood.
- EXIF `DateTimeOriginal` prefills the date. The user can override.
- Save is enabled as soon as a title exists.
- Upload happens **in the background**; the memory appears immediately with
  local blob previews.
- If upload fails, the memory persists with a retry affordance — never lost.

### EXIF handling

Read `DateTimeOriginal` and orientation. **Strip everything else**, including
GPS, before upload. Location is only stored if the user typed or confirmed it.

---

## 3. Media pipeline

```
pick -> validate -> orient -> downscale -> encode -> blurhash -> upload -> record
```

| Step | Detail |
|---|---|
| Validate | JPEG/PNG/WebP/HEIC, max 20MB each, max 10 per memory |
| Orient | Apply EXIF orientation, then discard the tag |
| Downscale | Longest edge 2048px |
| Encode | WebP quality 82 |
| Thumbnail | 480px longest edge, quality 78 |
| Blurhash | 4x3 components, stored as a string |
| Upload | Direct to private storage with a signed upload URL |
| Record | Insert `memory_media` with dimensions and blurhash |

Dimensions are stored so the timeline can reserve space and avoid layout shift.

### Blurhash placeholder

```tsx
<div className="media" style={{ aspectRatio: `${w}/${h}` }}>
  <BlurhashCanvas hash={blurhash} />
  <img src={signedThumb} loading="lazy" decoding="async" onLoad={fadeIn} />
</div>
```

Never render a grey box or a spinner in the timeline.

---

## 4. Timeline presentation

### Structure

Grouped by month, newest first.

```
2026
  AUGUST
    [memory] [memory]
    [memory]
  JULY
    [memory]
```

Month headers are sticky within their group, display font, with a thin metal
rule. Year appears when it changes.

### Layout

| Breakpoint | Columns |
|---|---|
| Mobile | 2 (masonry) |
| Tablet | 3 |
| Desktop | 4 |

Masonry preserves the natural aspect of each photo, which reads more like a
scrapbook than a uniform grid.

### Memory card

- Cover photo (first in `sort_order`), rounded `--radius-lg`
- Bottom scrim with title and date
- Favourite indicator: a small metal glyph, top-right
- Photo count badge if more than one
- Hover (pointer only): lift 2px, cover scales 1.03 inside the frame

### Virtualisation

Beyond 60 memories, virtualise. Keep month headers outside the virtual window so
scroll position stays meaningful.

---

## 5. Detail view

Full-screen sheet.

| Region | Content |
|---|---|
| Gallery | Swipeable, pinch-zoom, counter, thumbnails on desktop |
| Meta | Title, date, place, author avatar |
| Description | Full text, selectable |
| Actions | Favourite, edit, share to partner, delete |

Gallery rules: swipe horizontally between photos, swipe down to dismiss, double
tap to zoom, and preload the neighbouring two images only.

---

## 6. Ordering and filtering

| Control | Options |
|---|---|
| Sort | Newest first (default), oldest first |
| Filter | All, favourites, with photos, by year |
| Search | Title and description, client-side for under 500 memories |

Filters are chips, not a dropdown, and persist for the session only.

---

## 7. Favourites

A favourite is a boolean per memory, shared by the couple (either can set it).
Favourites appear in a dedicated filter and may surface on Home.

The toggle animates: the glyph scales `1 to 1.3 to 1` over 240ms with a soft
`ui-toggle` sound. No burst, no particles.

---

## 8. Privacy

| Concern | Rule |
|---|---|
| Visibility | Couple members only, enforced by RLS |
| Media URLs | Signed, 15-minute expiry, never public |
| GPS | Stripped from EXIF; location only if explicitly entered |
| Sharing outside the app | Explicit action; exports a copy with a watermark-free image and no metadata |
| Indexing | `noindex`; media buckets are private |
| Third parties | No analytics on media content, ever |

See [PRIVACY-SECURITY.md](./PRIVACY-SECURITY.md#5-media-security).

---

## 9. Deletion

| Action | Behaviour |
|---|---|
| Delete a photo | Removed from the memory; storage object deleted after 30 days |
| Delete a memory | Soft delete; recoverable for 30 days from Settings; then purged with its media |
| Bulk delete | Selection mode; single confirmation with a count |

Deleting is always confirmable once. Never twice, never a typed phrase for a
single memory — that friction is reserved for account deletion.

### On couple dissolution

Each partner chooses: keep a personal copy of shared memories, or delete their
copy. Hard deletion of the shared originals requires both to agree.

---

## 10. Offline behaviour

| Situation | Behaviour |
|---|---|
| Offline browsing | Cached memories from IndexedDB, marked "offline copy" |
| Offline creation | Saved as a local draft; queued for upload |
| Reconnect | Drafts upload automatically, oldest first |
| Conflict | Last write wins on text; media is additive, never replaced |

Drafts survive app restarts. A pending badge shows the queue count.

---

## 11. Integration points

| Feature | Link |
|---|---|
| Session summary | "Save to memories" creates a memory pre-filled with the date and mode |
| Couple Puzzle | Uses a chosen memory photo as the puzzle image, with consent |
| Home | Shows the most recent memory |
| Countdowns | A memory can be attached to a relationship date |

---

## 12. Performance

| Metric | Target |
|---|---|
| Timeline first paint | < 1.2s on 4G |
| Scroll | 60fps with 200+ memories |
| Image decode | Off main thread (`decoding="async"`) |
| Memory ceiling | < 150MB with 200 memories loaded |

Techniques: virtualisation, thumbnails in the grid (never full-size), blurhash
placeholders, lazy loading below the fold, and revoking object URLs on unmount.

---

## Acceptance criteria

- [ ] A memory can be created with a title alone.
- [ ] EXIF GPS is stripped before upload, verified on the stored file.
- [ ] Date prefills from EXIF when available.
- [ ] Timeline never shifts layout as images load.
- [ ] Media is inaccessible without a valid signed URL.
- [ ] Offline creation queues and syncs on reconnect.
- [ ] Deleted memories are recoverable for 30 days.
- [ ] Timeline holds 60fps with 200 memories.
- [ ] A non-member cannot read another couple's memory via the API.
