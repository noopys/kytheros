#!/usr/bin/env bash
# Deploy Kytheros from a CLEAN worktree of main HEAD (never the working tree, so uncommitted marketing/shots/bank edits never ship),
# with the box wrangler OAuth and .deploy-lock; then push main to GitHub. Usage: scripts/deploy.sh   (see scripts/deploy-notes.md)
set -euo pipefail
cd "$(dirname "$0")/.."
WR=${WR:-/tmp/wr/node_modules/.bin/wrangler}
[ -x "$WR" ] || { mkdir -p /tmp/wr && (cd /tmp/wr && npm i wrangler@4 >/dev/null); }
[ "$(git branch --show-current)" = main ] || { echo "deploy from main only (Logan's rule)"; exit 1; }
[ ! -e .deploy-lock ] || { echo ".deploy-lock exists: another deploy is running ($(cat .deploy-lock))"; exit 1; }
echo "$(whoami) scripts/deploy.sh $(date -Is) main $(git rev-parse --short HEAD)" > .deploy-lock
trap 'rm -f .deploy-lock' EXIT
. scripts/git-origin.sh
origin_pull || exit 2
SHA=$(git rev-parse --short HEAD); WT=/tmp/ky-deploy-$SHA
rm -rf "$WT"; git worktree prune; git worktree add -q --detach "$WT" HEAD
cleanup() { cd /workspace/kytheros; git worktree remove --force "$WT" 2>/dev/null; rm -f .deploy-lock; }
trap cleanup EXIT
cd "$WT"; ln -s /workspace/kytheros/node_modules node_modules
npm run build >/dev/null
rm node_modules; mkdir -p node_modules/.cache
"$WR" d1 migrations list kytheros --remote 2>/dev/null | grep -q "No migrations to apply" || echo "WARN: pending D1 migrations; apply them deliberately (deploy-notes), not applied here"
PREV=$("$WR" deployments list --name kytheros 2>/dev/null | grep -o '(100%) [0-9a-f-]*' | tail -1 | cut -c8-)
"$WR" deploy 2>&1 | grep -v -i -E "token|secret|SOURCES_KEY" | tee /tmp/ky-deploy-$SHA.log
VER=$(grep -o 'Current Version ID: [0-9a-f-]*' /tmp/ky-deploy-$SHA.log | cut -d' ' -f4)
echo "deployed main $SHA: live $VER, rollback $PREV"
cd /workspace/kytheros; origin_push
