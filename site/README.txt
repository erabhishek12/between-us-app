BETWEEN US — promo site
=======================

Open index.html in any browser. Nothing needs installing and nothing is
fetched from the internet: the font, icons, screenshots and video are all in
assets/.

Pages
  index.html     the front page
  games.html     all twenty games, filterable
  install.html   Windows, Android and browser setup
  warnings.html  every SmartScreen / Play Protect screen, and what to press
  versions.html  downloads, SHA-256 checksums, release notes
  faq.html       honest answers
  privacy.html   what is and is not collected

Regenerating the HTML
  The seven pages share a shell (nav, footer, head), so they are generated:
      python3 build_common.py     # shared pieces
      python3 pg_index.py         # and one script per page
  Edit the pg_*.py scripts or build_common.py, then re-run them.

Hosting
  Upload this folder to any static host. It also works from a file:// path,
  a USB stick, or GitHub Pages (a .nojekyll file is included).
