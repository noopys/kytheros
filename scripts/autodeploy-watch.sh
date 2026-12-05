#!/usr/bin/env bash
# Kytheros auto-deployer: anything pushed to GitHub noopys/kytheros `main` goes live on https://kytheros.app (ported from Paxle's watcher).
# Every POLL seconds (default 120): git fetch origin (token via GIT_ASKPASS, never logged). If origin/main has commits that are not both in local
# main and in what is live (/home/box/claude-inbox/kytheros-sync-state.json, written by every scripts/deploy.sh run): merge them in a TEMP worktree
# (fast-forward, or a merge commit if local main has commits GitHub lacks: local work is merged, never reset over), build, run the gate
# (tests/day.mjs unit checks, local `wrangler dev --local`, tests/e2e.mjs full mobile+desktop playthrough, tests/live-health.mjs smoke).
# Only if all pass: fast-forward local main to the tested commit and run scripts/deploy.sh (flock'd, pushes main to GitHub). Then health-check
# LIVE (tests/live-health.mjs: API, today's puzzle, homepage, real browser load with no console errors); on failure `wrangler rollback` to
# the previous version. A failed origin SHA is not retried until origin/main moves again. Local commits left unpushed >15 min are pushed.
# Lock: flock on /workspace/kytheros/.deploy-lock, the SAME lock scripts/deploy.sh takes (daily build / animation routines), so they never race.
# env: POLL=120, ONCE=1 (one cycle then exit), DRY_RUN=1 (test only: no merge, no deploy), TARGET_REF=<ref> (test a local ref instead of
#      origin/main; forces DRY_RUN unless ALLOW_TARGET_DEPLOY=1).
set -uo pipefail
REPO=/workspace/kytheros; LOGDIR=/workspace/kytheros-logs; STATUS=/home/box/claude-inbox/kytheros-autodeploy-status.json
SYNC=/home/box/claude-inbox/kytheros-sync-state.json
WR=${WR:-/tmp/wr/node_modules/.bin/wrangler}; POLL=${POLL:-120}; PORT=${PORT:-8798}; LIVE=${LIVE:-https://kytheros.app}
export PATH="$HOME/.local/bin:$PATH"   # git-lfs
# temp worktrees need code only, not the 1.3 GB of LFS media (keeps GitHub LFS bandwidth near zero); the real main checkout below un-sets this
export GIT_LFS_SKIP_SMUDGE=1
mkdir -p "$LOGDIR" /home/box/claude-inbox; cd "$REPO"
. scripts/git-origin.sh
[ -n "${TARGET_REF:-}" ] && [ "${ALLOW_TARGET_DEPLOY:-}" != 1 ] && DRY_RUN=1
log() { echo "$(date '+%F %T %Z') $*"; }
jget() { python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get(sys.argv[2]) or '')" "$1" "$2" 2>/dev/null; }
status() {  # status state error [extra k=v ...]
  python3 - "$STATUS" "$@" <<'PY'
import json, sys, os, datetime
path, state, err, *kv = sys.argv[1:]
try: s = json.load(open(path))
except Exception: s = {}
s.update({"state": state, "error": err or None, "checked_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"), "pid": os.getppid()})
for x in kv:
    k, v = x.split("=", 1); s[k] = v
tmp = path + ".tmp"; json.dump(s, open(tmp, "w"), indent=1); os.replace(tmp, path)
PY
}
live_version() { "$WR" deployments list --name kytheros 2>/dev/null | grep -o '(100%) [0-9a-f-]*' | tail -1 | cut -c8-; }
health() {  # health <version>: live API/puzzle/homepage/browser smoke, and the 100% version is the one we deployed
  local ver=$1 i
  for i in 1 2 3 4 5 6; do
    sleep 10
    [ "$(live_version)" = "$ver" ] || { log "health: live version is not $ver yet (try $i)"; continue; }
    if BASE="$LIVE" timeout 120 node tests/live-health.mjs > "$LOGDIR/autodeploy-health.log" 2>&1; then return 0; fi
    log "health: smoke failed (try $i): $(grep -m2 FAIL "$LOGDIR/autodeploy-health.log" | tr '\n' ' ')"
  done
  return 1
}
test_tree() {  # test_tree <dir>: build + local wrangler dev + unit + e2e + smoke. Tokens scrubbed from the env: this is contributor code.
  local d=$1 rc=0 pid day; local B="http://127.0.0.1:$PORT"
  ln -sfn "$REPO/node_modules" "$d/node_modules"
  if ! "$REPO/scripts/ensure-node-modules.sh" > "$LOGDIR/autodeploy-npm-ci.log" 2>&1; then
    log "npm ci failed: $(tail -3 "$LOGDIR/autodeploy-npm-ci.log" | tr '\n' ' ')"; return 1
  fi
  ( cd "$d" && env -u GITHUB_TOKEN_PAXLE -u GITHUB_TOKEN_KYTHEROS npm run build ) > "$LOGDIR/autodeploy-build.log" 2>&1 || { log "build failed: $(tail -3 "$LOGDIR/autodeploy-build.log" | tr '\n' ' ')"; return 1; }
  ( cd "$d" && env -u GITHUB_TOKEN_PAXLE -u GITHUB_TOKEN_KYTHEROS "$WR" d1 migrations apply kytheros --local >/dev/null 2>&1 ) || { log "local migrations failed"; return 1; }
  ( cd "$d" && node tests/day.mjs ) > "$LOGDIR/autodeploy-test-unit.log" 2>&1 && ! grep -q '^FAIL' "$LOGDIR/autodeploy-test-unit.log" \
    || { log "unit test (tests/day.mjs) FAILED: $(grep -m3 FAIL "$LOGDIR/autodeploy-test-unit.log" | tr '\n' ' ')"; return 1; }
  ( cd "$d" && exec setsid env -u GITHUB_TOKEN_PAXLE -u GITHUB_TOKEN_KYTHEROS "$WR" dev --local --port "$PORT" --inspector-port 9244 ) > "$LOGDIR/autodeploy-dev.log" 2>&1 &
  pid=$!
  for _ in $(seq 1 60); do sleep 1; curl -fs "$B/api/health" >/dev/null 2>&1 && break; done
  if ! curl -fs "$B/api/health" >/dev/null 2>&1; then log "local dev did not start: $(tail -3 "$LOGDIR/autodeploy-dev.log" | tr '\n' ' ')"; rc=1
  else
    day=$(curl -s "$B/api/puzzle?day=0" | grep -o 'open: [0-9]*-[0-9]*' | grep -o '[0-9]*$')
    ( cd "$d" && env -u GITHUB_TOKEN_PAXLE -u GITHUB_TOKEN_KYTHEROS BASE="$B" DAY="$day" OUT="$LOGDIR/shots" timeout 300 node tests/e2e.mjs ) > "$LOGDIR/autodeploy-test-e2e.log" 2>&1 \
      || { rc=1; log "e2e FAILED (day $day): $(grep -m3 -E 'FAIL|Error' "$LOGDIR/autodeploy-test-e2e.log" | tr '\n' ' ')"; }
    if [ $rc = 0 ]; then
      ( cd "$d" && BASE="$B" timeout 120 node tests/live-health.mjs ) > "$LOGDIR/autodeploy-test-smoke.log" 2>&1 \
        || { rc=1; log "local smoke FAILED: $(grep -m3 FAIL "$LOGDIR/autodeploy-test-smoke.log" | tr '\n' ' ')"; }
    fi
  fi
  kill -- -"$pid" 2>/dev/null || kill "$pid" 2>/dev/null; sleep 1; pkill -f "wrangler dev --local --port $PORT" 2>/dev/null
  rm -f "$d/node_modules"
  return $rc
}
fail() {  # fail state error [failed_sha] [k=v...]
  local st=$1 err=$2 sha=${3:-}; shift 3 2>/dev/null || shift $#
  log "ERROR ($st): $err"; status "$st" "$err" last_failed_sha="$sha" "$@"; exec 8>&-
}
cycle() {
  local target tsha head wt tested prev ver out live saved_sync old
  if [ -n "${TARGET_REF:-}" ]; then target=$TARGET_REF
  else
    git fetch -q origin main 2>>"$LOGDIR/autodeploy.log" || { log "fetch failed"; status fetch_failed "git fetch origin failed"; return; }
    target=origin/main
  fi
  tsha=$(git rev-parse "$target") head=$(git rev-parse main); live=$(jget "$SYNC" kytheros_commit)
  # idle only when origin/main is already in local main AND in what is live; commits pushed without a deploy get deployed too
  if git merge-base --is-ancestor "$tsha" "$head" && [ -n "$live" ] && git merge-base --is-ancestor "$tsha" "$live" 2>/dev/null; then
    # local commits that routines made but never pushed (no deploy followed): push them after 15 min so GitHub never lags behind box work
    if [ -z "${TARGET_REF:-}" ] && [ "$(git rev-list --count "$tsha..$head")" -gt 0 ]; then
      old=$(git log -1 --format=%ct "$(git rev-list --reverse "$tsha..$head" | head -1)")
      if [ $(( $(date +%s) - old )) -gt 900 ]; then log "pushing $(git rev-list --count "$tsha..$head") unpushed local commit(s) to GitHub"; origin_push 2>&1 | tee -a "$LOGDIR/autodeploy.log" >/dev/null; fi
    fi
    status idle "" origin_sha="$tsha" local_sha="$head" live_commit="$live"; return
  fi
  if [ "$tsha" = "$(jget "$STATUS" last_failed_sha)" ]; then
    status "$(jget "$STATUS" state)" "$(jget "$STATUS" error)" origin_sha="$tsha"; return
  fi
  exec 8>"$REPO/.deploy-lock"
  flock -n 8 || { log "lock busy (a deploy/routine is running); retry next poll"; status waiting_lock "" origin_sha="$tsha"; exec 8>&-; return; }
  log "new commits on $target: $(git log --oneline "$head..$tsha" | wc -l) ($(git log -1 --format='%h %s' "$tsha"))"
  [ "$(git branch --show-current)" = main ] || { fail conflict "repo not on main" "$tsha"; return; }
  wt=/tmp/kytheros-autodeploy-wt; git worktree remove --force "$wt" 2>/dev/null; rm -rf "$wt"; git worktree prune
  git worktree add -q --detach "$wt" "$head" || { fail error "worktree add failed" "$tsha"; return; }
  if ! (cd "$wt" && { git merge -q --ff-only "$tsha" 2>/dev/null || git -c user.name="Kytheros autodeploy" -c user.email=autodeploy@box.local merge -q --no-edit -m "merge origin/main (autodeploy)" "$tsha"; }) >>"$LOGDIR/autodeploy.log" 2>&1; then
    (cd "$wt" && git merge --abort 2>/dev/null); git worktree remove --force "$wt"; fail conflict "merge conflict between local main and $target $tsha" "$tsha"; return
  fi
  tested=$(git -C "$wt" rev-parse HEAD); log "testing $tested"; status testing "" testing_sha="$tested" origin_sha="$tsha"
  if ! test_tree "$wt"; then git worktree remove --force "$wt"; fail test_failed "build/test failed for $tested (logs in $LOGDIR)" "$tsha"; return; fi
  git worktree remove --force "$wt"
  if [ "${DRY_RUN:-}" = 1 ]; then log "DRY_RUN: tests passed for $tested; not merging or deploying"; status dry_run_ok "" tested_sha="$tested" origin_sha="$tsha"; exec 8>&-; return; fi
  # bring tested commit into local main. If a routine committed on main meanwhile, merge (never reset); if uncommitted edits block it, retry next poll.
  # real checkout of the main tree (env -u: keep any new media files real there)
  if ! { env -u GIT_LFS_SKIP_SMUDGE git merge -q --ff-only "$tested" 2>/dev/null || env -u GIT_LFS_SKIP_SMUDGE git merge -q --no-edit -m "merge origin/main (autodeploy)" "$tested"; } >>"$LOGDIR/autodeploy.log" 2>&1; then
    git merge --abort 2>/dev/null; log "could not merge tested $tested into main (local edits in the way or main moved); retry next poll"; status waiting_merge "" origin_sha="$tsha"; exec 8>&-; return
  fi
  if [ "$(git rev-parse HEAD)" != "$tested" ]; then
    # main moved while we tested (routine commit): what we tested is merged in, but HEAD has extra untested commits: test the new HEAD next poll
    log "main moved during test ($(git rev-parse --short HEAD) != $(git rev-parse --short "$tested")); re-testing next poll"; status retry_next_poll "" origin_sha="$tsha"; exec 8>&-; return
  fi
  prev=$(live_version); saved_sync=$(cat "$SYNC" 2>/dev/null)
  log "deploying $tested (previous version $prev)"; status deploying "" testing_sha="$tested"
  out=$(KYTHEROS_LOCK_HELD=1 SKIP_ORIGIN_PULL=1 scripts/deploy.sh 2>&1); echo "$out" | grep -v -i -E "token|secret|password" >> "$LOGDIR/autodeploy.log"
  ver=$(echo "$out" | grep -o 'Current Version ID: [0-9a-f-]*' | tail -1 | cut -d' ' -f4)
  if [ -z "$ver" ]; then fail deploy_failed "scripts/deploy.sh failed for $tested (see log); live unchanged at $prev" "$tsha"; return; fi
  if health "$ver"; then
    log "LIVE $tested version $ver"; status deployed "" live_sha="$tested" live_version="$ver" rollback_version="$prev" origin_sha="$tsha" last_failed_sha="" deployed_at="$(date -Is)"
  else
    log "health check failed after $ver: rolling back to $prev"
    if "$WR" rollback "$prev" -y -m "autodeploy: health failed for $tested" >>"$LOGDIR/autodeploy.log" 2>&1; then
      [ -n "$saved_sync" ] && echo "$saved_sync" > "$SYNC"   # live is the previous commit again
      fail rolled_back "health check failed after deploying $tested ($ver); rolled back to $prev" "$tsha" live_version="$prev"
    else fail rollback_failed "health failed after $ver AND rollback to $prev failed: fix by hand" "$tsha"; fi
    return
  fi
  exec 8>&-
}
log "autodeploy start pid $$ poll ${POLL}s ${DRY_RUN:+DRY_RUN }${TARGET_REF:+target=$TARGET_REF}"
while true; do
  cycle
  [ "${ONCE:-}" = 1 ] && break
  sleep "$POLL"
done
