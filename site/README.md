# site/ — the promo site

Seven separate pages, generated from a shared shell so the nav, footer and head
can never drift apart.

| page | what it is for |
|---|---|
| `index.html` | hero, stats, what it is, first-run summary |
| `games.html` | all 21 games with real metadata, filterable |
| `install.html` | Windows / Android / browser setup, then first run |
| `warnings.html` | every SmartScreen and Play Protect screen, drawn, with the button to press |
| `versions.html` | downloads, SHA-256, release notes, platform table |
| `faq.html` | answers, including the awkward ones |
| `privacy.html` | what is and is not collected |

## Live

- **https://erabhishek12.github.io/between-us-app/**
- Downloads as one file:
  [between-us-promo-site-v1.0.1.zip](https://drive.google.com/file/d/15vNX1FUM5efQ3l9I968pqo6hQ6Ky6XZ5/view)
  (10.2 MB, unzip and open `index.html` — works offline)

Deployed by [`.github/workflows/pages.yml`](../.github/workflows/pages.yml). Pages'
branch publishing only accepts `/` or `/docs`, and `docs/` already holds the design
documentation, so the workflow uploads `site/` instead.

## Rebuilding

```bash
cd site
python3 build_common.py     # shared shell: nav, footer, head, game catalogue
python3 pg_index.py         # one script per page
python3 pg_games.py
python3 pg_install.py
python3 pg_warnings.py
python3 pg_versions.py
python3 pg_faq.py
python3 pg_privacy.py
```

`build_common.py` holds the facts — game list, file sizes, SHA-256s, nav — so a
version bump is one edit, not seven.

## Notes on the build

- **No external requests.** The font is subset from the app's own Baloo 2
  (147 KB, Latin + Devanagari), the icons are inline SVG, the screenshots and
  video are local. The site works from a `file://` path, a USB stick, or behind
  a strict corporate proxy.
- **No emoji.** Everything decorative is an inline SVG; emoji render as tofu on
  machines without an emoji font, which is most Linux servers and some Windows
  installs.
- **Screenshots are captured, never drawn.** `tools/media/capture_media.py`
  drives the packaged app in Chromium; the phone screenshots come from a
  390×844 viewport of the same build.
- **The warning figures are HTML, not images** — they stay sharp at any zoom,
  print cleanly, and can be read by a screen reader.
