#!/usr/bin/env bash
# desktop/build-desktop.sh - one command that turns the web app into a desktop app.
#
#   ./desktop/build-desktop.sh            # build, then package AppImage + deb
#   ./desktop/build-desktop.sh --dir-only # build only, no packaging (fast loop)
#
# Why a script instead of a chain of npm scripts: the ORDER matters and one step
# is easy to forget. The desktop marker must exist BEFORE vite builds (it turns
# the service worker off) and must be removed after, or the next website build
# silently loses its PWA.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

step() { printf '\n\033[1;35m▸ %s\033[0m\n' "$1"; }

step "1/5  marking this as a packaged build (no service worker inside an app)"
touch .desktop-build
trap 'rm -f .desktop-build' EXIT

step "2/5  typecheck"
npx tsc -b

step "3/5  building the web app"
npx vite build

step "4/5  assembling the shell payload"
rm -rf desktop/app
mkdir -p desktop/app
# The desktop build is self-contained: Vite has already inlined every content
# pool, so all that is needed is the built site.
cp -R dist/. desktop/app/
# A tiny marker so "which app is this" is answerable from the running process.
node -e "
  const fs=require('fs');
  fs.writeFileSync('desktop/app/desktop-build.json', JSON.stringify({
    product:'Between Us', channel:'desktop', builtAt:new Date().toISOString(),
    commit:process.env.BU_COMMIT||null, version:require('./desktop/package.json').version
  },null,2));
"
du -sh desktop/app

if [ "${1:-}" = "--dir-only" ] || [ "${1:-}" = "--keep" ]; then
  step "done - built into desktop/app. Run:  cd desktop && npx electron .  (or npm start)"
  exit 0
fi

step "5/5  packaging"
cd desktop
npm run pack:linux
ls -la release || true
