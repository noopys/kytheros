#!/bin/bash
# usage: functest.sh <port> <label>; runs tests/anim.mjs on each animated Day 18 question + Day 17 Q1/Q2
PORT=$1; L=$2; DIR=$3; cd $DIR
for spec in "0 n27-datacenter" "1 n27-chicago" "2 n27-blackfriday" "3 n27-dwts" "4 n27-jfk" "5 n27-holmes"; do set -- $spec
  echo "### D18 Q$(( $1 + 1 )) $2"; DAY=18 DATE=2026-11-27 BASE=http://127.0.0.1:$PORT QI=$1 FROM=0 CHUNK=$2 QUICK=1 BADGES=1 OUT=/tmp/ky-lag-shots/$L BADGE_OUT=/tmp/ky-lag-shots/$L timeout 250 node tests/anim.mjs 2>&1 | grep -E "FAIL|errors|Q$(( $1 + 1 )): (animation starts|count|result badge)"
done
for spec in "0 n26-parade" "1 n26-tarotspread"; do set -- $spec
  echo "### D17 Q$(( $1 + 1 )) $2"; DAY=17 DATE=2026-11-26 BASE=http://127.0.0.1:$PORT QI=$1 FROM=0 CHUNK=$2 QUICK=1 BADGES=1 OUT=/tmp/ky-lag-shots/$L BADGE_OUT=/tmp/ky-lag-shots/$L timeout 250 node tests/anim.mjs 2>&1 | grep -E "FAIL|errors|Q$(( $1 + 1 )): (animation starts|count|result badge)"
done
