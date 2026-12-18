#!/usr/bin/env bash
# Deploy Kytheros from a CLEAN worktree of main HEAD (never the working tree, so uncommitted marketing/shots/bank edits never ship),
# with the box wrangler OAuth and .deploy-lock; then push main to GitHub. Usage: scripts/deploy.sh   (see scripts/deploy-notes.md)
set -euo pipefail
cd "$(dirname "$0")/.."
WR=${WR:-/tmp/wr/node_modules/.bin/wrangler}
[ -x "$WR" ] || { mkdir -p /tmp/wr && (cd /tmp/wr && npm i wrangler@4 >/dev/null); }
[ "$(git branch --show-current)" = main ] || { echo "deploy from main only (Logan's rule)"; exit 1; }
# ONE lock for every deploy path (this script, the auto-deployer scripts/autodeploy-watch.sh, daily build/animation routines): flock on .deploy-lock
# (the file always exists; the flock is the lock, so a crash never leaves a stale lock). The auto-deployer holds it and sets KYTHEROS_LOCK_HELD=1.
if [ "${KYTHEROS_LOCK_HELD:-}" != 1 ]; then exec 9>.deploy-lock; flock -n 9 || { echo "another Kytheros deploy is running (.deploy-lock held)"; exit 1; }; fi
export GIT_LFS_SKIP_SMUDGE=1   # the repo holds ~1.3 GB of media in Git LFS; deploy worktrees only need the code (pointer files for media are fine)
. scripts/git-origin.sh
# SKIP_ORIGIN_PULL=1 (auto-deployer, which already merged + tested origin/main): do not merge again
if [ "${SKIP_ORIGIN_PULL:-}" != 1 ]; then origin_pull || exit 2; fi
FULL=$(git rev-parse HEAD); SHA=$(git rev-parse --short HEAD); WT=/tmp/ky-deploy-$SHA
rm -rf "$WT"; git worktree prune; git worktree add -q --detach "$WT" HEAD
cleanup() { cd /workspace/kytheros; git worktree remove --force "$WT" 2>/dev/null; }
trap cleanup EXIT
scripts/ensure-node-modules.sh
cd "$WT"; ln -s /workspace/kytheros/node_modules node_modules
env -u GITHUB_TOKEN_PAXLE -u GITHUB_TOKEN_KYTHEROS npm run build >/dev/null   # build runs repo code (may be a contributor's): keep the GitHub tokens out of its env
# Build Ladder while the clean checkout still has Three.js and esbuild.
# Preserve the independent release gate if its art fails to compile.
ladder_built=1
env -u GITHUB_TOKEN_PAXLE -u GITHUB_TOKEN_KYTHEROS node games/ladder/build.mjs || ladder_built=0
rm node_modules; mkdir -p node_modules/.cache
"$WR" d1 migrations list kytheros --remote 2>/dev/null | grep -q "No migrations to apply" || echo "WARN: pending D1 migrations; apply them deliberately (deploy-notes), not applied here"
PREV=$("$WR" deployments list --name kytheros 2>/dev/null | grep -o '(100%) [0-9a-f-]*' | tail -1 | cut -c8-)
"$WR" deploy 2>&1 | grep -v -i -E "token|secret|SOURCES_KEY" | tee /tmp/ky-deploy-$SHA.log
VER=$(grep -o 'Current Version ID: [0-9a-f-]*' /tmp/ky-deploy-$SHA.log | cut -d' ' -f4)
echo "deployed main $SHA: live $VER, rollback $PREV"
# Custom domains, as a separate step that can't fail the deploy. They are not in wrangler.jsonc on purpose: routes there would
# change what `wrangler dev` serves in the e2e gate. wrangler REPLACES the script's custom domains with exactly this list, so
# every host the Worker serves must stay on it (kytheros.app, www, and Standard's standard.kytheros.app).
printf '{"name":"kytheros","main":"worker/index.js","compatibility_date":"2026-11-01","workers_dev":true,"routes":[%s]}\n' \
  '{"pattern":"kytheros.app","custom_domain":true},{"pattern":"www.kytheros.app","custom_domain":true},{"pattern":"standard.kytheros.app","custom_domain":true}' > wrangler.domains.json
if "$WR" triggers deploy -c wrangler.domains.json 2>&1 | grep -v -i -E "token|secret|SOURCES_KEY" | tee -a /tmp/ky-deploy-$SHA.log; then echo "custom domains: ok"
else echo "WARN: custom domain step failed (the new version is live anyway); see the wrangler output above"; fi
# record what is live (the auto-deployer idles when origin/main is already live)
python3 - "$FULL" "$VER" "$PREV" <<'PY'
import json, sys, datetime
json.dump({"kytheros_commit": sys.argv[1], "version": sys.argv[2], "rollback_version": sys.argv[3], "deployed_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds")},
          open('/home/box/claude-inbox/kytheros-sync-state.json', 'w'), indent=1)
PY
# Ladder (games/ladder) is its own Worker. Deploy it whenever the live Worker isn't this commit's games/ladder, after its
# backend tests pass. "Live" is read from https://ladder.kytheros.app/api/health (its build is the tree deployed below), not
# from the sync file, which can say main is live when it isn't. A deploy by hand sets no build, so the next run here puts main
# back. Pushes to main deploy only the kytheros Worker (Cloudflare Workers Builds); Ladder goes live only when this script
# runs or someone deploys it by hand (the 15-second turn clock sat on main, undeployed, from Dec 16 to 18). A separate step: a Ladder failure never fails or rolls back the Kytheros deploy.
# "Current Version ID" is renamed in this output so the auto-deployer keeps reading the Kytheros version for its health check.
LADDER_SYNC=/home/box/claude-inbox/ladder-sync-state.json
LADDER_TREE=$(git rev-parse HEAD:games/ladder 2>/dev/null || true)
ladder_log() { grep -v -i -E "token|secret" | sed 's/Current Version ID/Ladder version ID/' || true; }
LADDER_LIVE=$(curl -fsS --max-time 15 https://ladder.kytheros.app/api/health 2>/dev/null | python3 -c "import json,sys;print(json.load(sys.stdin).get('build') or '')" 2>/dev/null || true)
if [ -z "$LADDER_TREE" ] || [ "$LADDER_LIVE" = "$LADDER_TREE" ]; then
  echo "ladder: unchanged, not deployed"
elif [ "$ladder_built" != 1 ]; then
  echo "WARN: Ladder miniature build failed; Ladder not deployed"
elif node -e "require('node:sqlite')" 2>/dev/null && ! (cd games/ladder && node --test test-backend.mjs test-bank.mjs > /tmp/ladder-test-$SHA.log 2>&1); then
  echo "WARN: ladder backend tests failed; Ladder not deployed (log /tmp/ladder-test-$SHA.log)"
elif LOUT=$(LADDER_PREBUILT=1 "$WR" deploy -c games/ladder/wrangler.jsonc --var "LADDER_BUILD:$LADDER_TREE" 2>&1); then
  echo "$LOUT" | ladder_log
  python3 - "$LADDER_TREE" "$FULL" "$LADDER_SYNC" <<'PY'
import json, sys, datetime
json.dump({"tree": sys.argv[1], "kytheros_commit": sys.argv[2], "deployed_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds")},
          open(sys.argv[3], 'w'), indent=1)
PY
  echo "ladder: deployed"
else
  echo "$LOUT" | ladder_log; echo "WARN: ladder deploy failed (Kytheros is live anyway); it is retried on the next deploy"
fi
cd /workspace/kytheros; origin_push
