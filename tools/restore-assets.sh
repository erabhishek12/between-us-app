#!/usr/bin/env bash
#
# restore-assets.sh — bring back the art that was removed to fit the workspace
# snapshot budget.
#
# WHY THE ART IS NOT IN THE WORKSPACE
# -----------------------------------
# public/assets is 57 MB of card art, stickers and UI images. The workspace
# snapshot is capped around 128 MB, and this project plus a 65 MB APK already
# fills most of that. Rather than let the snapshot silently drop files, the art
# was moved out. It is fully restorable — it lives in the owner's Google Drive
# folder, and tools/gdrive_mirror2.py can re-fetch the whole tree.
#
# USAGE
#   ./tools/restore-assets.sh                 # from Google Drive
#   ./tools/restore-assets.sh /path/to/copy   # from a local copy of assets/
#
# After restoring, a rebuild is all that is needed:
#   npm run build:native && npx cap sync android

set -euo pipefail
cd "$(dirname "$0")/.."

DRIVE_FOLDER_ID="1BQzWgOLBGMnGzOY6XlSe7raRye1UcsKc"
TARGET="public/assets"

if [ -d "$TARGET" ] && [ "$(ls -A "$TARGET" 2>/dev/null | head -1)" ]; then
  echo "public/assets already present ($(du -sh "$TARGET" | cut -f1)) — nothing to do."
  exit 0
fi

if [ $# -ge 1 ]; then
  SRC="$1"
  if [ ! -d "$SRC" ]; then
    echo "error: $SRC is not a directory" >&2
    exit 1
  fi
  echo "Copying from $SRC ..."
  mkdir -p "$TARGET"
  cp -R "$SRC"/. "$TARGET"/
else
  command -v python3 >/dev/null || { echo "error: python3 required" >&2; exit 1; }
  echo "Downloading the full project tree from Google Drive ..."
  echo "(this takes ~20 minutes for 959 files; only public/assets is needed,"
  echo " but the crawler is all-or-nothing)"
  python3 tools/gdrive_mirror2.py "$DRIVE_FOLDER_ID" ./.restore-tmp
  mkdir -p "$TARGET"
  cp -R ./.restore-tmp/public/assets/. "$TARGET"/
  rm -rf ./.restore-tmp
fi

echo
echo "Restored: $(du -sh "$TARGET" | cut -f1), $(find "$TARGET" -type f | wc -l) files"
echo "Card art check: $(ls "$TARGET/between-us/cards" 2>/dev/null | wc -l) cards (expect 181)"
echo
echo "Next:  npm install && npm run build:native && npx cap sync android"
