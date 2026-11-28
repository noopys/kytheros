#!/bin/bash
set -e
WR=/tmp/wr/node_modules/.bin/wrangler; cd /workspace/kytheros
for i in $(seq 1 200); do
  if ( set -o noclobber; echo "executor lag-fix $(date)" > .deploy-lock ) 2>/dev/null; then break; fi
  echo "waiting for lock: $(cat .deploy-lock)"; sleep 5
done
trap 'rm -f /workspace/kytheros/.deploy-lock' EXIT
git merge-base --is-ancestor b51e57e HEAD && echo "lag commit in HEAD ok"
SHA=$(git rev-parse --short HEAD); WT=/tmp/ky-lag-ship
rm -rf $WT; git worktree prune; git worktree add --detach $WT HEAD -q
cd $WT; ln -s /workspace/kytheros/node_modules node_modules; npm run build > $WT.build.log 2>&1 || { tail -5 $WT.build.log; exit 5; }
cat dist/assets/*.js | grep -c "ky:play" || true
PREV=$($WR deployments list --name kytheros 2>&1 | grep -o "(100%) [0-9a-f-]*" | tail -1 | cut -c8-)
echo "live before: $PREV"
$WR deploy > $WT.deploy.log 2>&1 || { tail -8 $WT.deploy.log; exit 6; }
NEW=$(grep -o "Current Version ID: [0-9a-f-]*" $WT.deploy.log | cut -d' ' -f4)
echo "commit $SHA live $NEW rollback $PREV"
curl -s https://kytheros.app/api/health; echo
sleep 5; JS=$(curl -s -H "cache-control: no-cache" "https://kytheros.app/?v=$RANDOM" | grep -o 'assets/index-[^"]*\.js' | head -1); echo "bundle $JS"
for c in n27-datacenter n27-chicago n27-blackfriday n27-dwts n27-jfk n27-holmes n26-parade; do curl -s https://kytheros.app/$JS | grep -o "$c-[A-Za-z0-9_-]*\.js" | head -1 | while read f; do echo "chunk $f $(curl -s -o /dev/null -w '%{http_code}' https://kytheros.app/assets/$f)"; done; done
for f in $(curl -s https://kytheros.app/$JS | grep -o "inline-[A-Za-z0-9_-]*\.js" | head -1); do echo "inline $f has ky:play: $(curl -s https://kytheros.app/assets/$f | grep -c ky:play)"; done || true
