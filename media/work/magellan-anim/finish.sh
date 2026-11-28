#!/bin/bash
# Waits for the running under-guess recordings, records the over-guess runs, then muxes all three MP4s.
cd /workspace/magellan-anim
while pgrep -f "record.mjs A 12" >/dev/null || pgrep -f "record.mjs C 12" >/dev/null; do sleep 10; done
for r in "A 12" "C 12"; do set -- $r; grep -q "^done" logs/$1-$2.log || node record.mjs $1 $2 rec/$1-$2 > logs/$1-$2.log 2>&1; done
node record.mjs A 30 rec/A-30 > logs/A-30.log 2>&1 &
node record.mjs C 30 rec/C-30 > logs/C-30.log 2>&1 &
wait
for r in "A 30" "C 30"; do set -- $r; grep -q "^done" logs/$1-$2.log || node record.mjs $1 $2 rec/$1-$2 > logs/$1-$2.log 2>&1; done
python3 assemble.py A "3D voxel isometric diorama" && python3 assemble.py B "Chunky 2D pixel art · side view" && python3 assemble.py C "Low-poly toy tabletop · candlelight"
for x in A B C; do cp magellan-$x.mp4 /workspace/kytheros-anim/magellan-$x.mp4; done
echo ALLDONE
