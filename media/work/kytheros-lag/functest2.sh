#!/bin/bash
PORT=$1; L=$2; DIR=$3; cd $DIR
for spec in "18 2026-11-27 0 n27-datacenter" "18 2026-11-27 2 n27-blackfriday" "18 2026-11-27 5 n27-holmes" "17 2026-11-26 0 n26-parade"; do set -- $spec
  echo "### D$1 Q$(( $3 + 1 )) $4"; DAY=$1 DATE=$2 BASE=http://127.0.0.1:$PORT QI=$3 FROM=0 CHUNK=$4 QUICK=1 BADGES=1 OUT=/tmp/ky-lag-shots/$L BADGE_OUT=/tmp/ky-lag-shots/$L timeout 250 node tests/anim.mjs 2>&1 | grep -E "FAIL|errors|Q$(( $3 + 1 )): (animation starts|count|result badge)"
done
echo DONE
