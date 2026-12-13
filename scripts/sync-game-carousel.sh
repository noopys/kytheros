#!/bin/sh
# Copy the shared "more games" row (src/game-carousel.js, the canonical copy) into the sister repos, then commit in each.
# Standard (public/standard/game-carousel.js, in this repo) is written by scripts/build-data.mjs on every build.
# Usage: scripts/sync-game-carousel.sh [dir containing paxle/ speedometer/ checkouts]  (default: the parent of this repo)
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
base=${1:-$(dirname "$here")}
src="$here/src/game-carousel.js"
for dest in "$base/paxle/site" "$base/speedometer/web"; do
  if [ -d "$dest" ]; then cp "$src" "$dest/game-carousel.js" && echo "copied -> $dest/game-carousel.js"; else echo "skip (no checkout): $dest"; fi
done
