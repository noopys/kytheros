#!/bin/bash
# usage: driver.sh <profile> <runs> <paused-wait-ms> <out>
export HEADFUL=1 ANGLE=gl READ=5000 PROFILE=$1 CPU=4
RUNS=$2; PW=$3; OUT=$4; : > $OUT
for qi in 0 1 2 3 4 5; do
  for r in $(seq 1 $RUNS); do
    for cfg in base new-fast new-paused; do
      case $cfg in base) D=/tmp/ky-lag-base-dist; TW=0;; new-fast) D=/tmp/ky-lag-new-dist; TW=0;; new-paused) D=/tmp/ky-lag-new-dist; TW=$PW;; esac
      line=$(DIST=$D QIS=$qi RUNS=1 TYPEWAIT=$TW node measure.mjs 2>&1 | grep -E "^(desktop|mobile) Q" | tail -1)
      echo "$cfg $line" >> $OUT
    done
  done
done
echo DONE >> $OUT
