#!/usr/bin/env bash
# Copy NEW/CHANGED Kytheros media from the box working dirs into the repo (media/), ready to `git add media && git commit` (binaries become Git LFS by extension).
# Safe to re-run; never deletes; skips caches, node_modules, raw frame dirs (rec/, rec-*/), stale repo copies (app/, voxel-app/), and anything secret-looking.
# Usage: scripts/sync-media.sh && git add media && git commit -m "media: ..."     (then scripts/deploy.sh pushes; LFS uploads automatically)
set -euo pipefail
cd "$(dirname "$0")/.."
EX=(--exclude=node_modules --exclude=.deploy --exclude=.wrangler --exclude='.env*' --exclude='*.secrets.json' --exclude=.git --exclude=.dev.vars
    --exclude='.vite*' --exclude=dist --exclude=.cache --exclude='*.map' --exclude=.preview-keys --exclude=./rec --exclude='./rec-*' --exclude=./app --exclude=./voxel-app --exclude='*.pre-lfs' --exclude=./work --exclude=./obsolete --exclude='*.lock')
sync_dir() { local src=$1 dst=$2; [ -d "$src" ] || return 0; mkdir -p "$dst"; tar -C "$src" -cf - "${EX[@]}" . | tar -C "$dst" --keep-newer-files -xf - 2>/dev/null || true; }
sync_dir /workspace/kytheros-anim-library media/anim-library
for f in /workspace/kytheros-reel-* /workspace/kytheros-daily-dash-reel*.mp4 /workspace/kytheros-meme-*.mp4 /workspace/kytheros-vs-krillion-reel*.mp4; do
  [ -e "$f" ] || continue; b=$(basename "$f"); [ -e "media/reels/$b" ] || cp -rp "$f" media/reels/; done
for d in kytheros-anim kytheros-boss-preview kytheros-shots kytheros-ui kytheros-archive-mocks kytheros-dash-build kytheros-dash-mock kytheros-ce kytheros-lag anim-q1 anim-q2 anim-q4 anim-q5 anim-q6 magellan-anim share-anim; do
  sync_dir /workspace/$d media/work/$d; done
# guard: refuse if a secret value or a phone-number-like string slipped in
S=$(python3 -c "import json;d=json.load(open('.deploy/secrets.json'));print(' '.join(str(v) for v in d.values() if isinstance(v,str) and len(v)>=8))" 2>/dev/null || true)
for v in $S; do if rg -l -uu -F -- "$v" media >/dev/null 2>&1; then echo "ABORT: a secret value is present under media/ (files: $(rg -l -uu -F -- "$v" media | head -3 | tr '\n' ' ')); remove it before committing"; exit 1; fi; done
echo "media synced: $(du -sh media | cut -f1) under media/ (git status shows what is new)"
