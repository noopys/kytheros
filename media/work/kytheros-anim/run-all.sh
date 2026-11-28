#!/bin/bash
# Records under (12) and over (30) runs for one variant and muxes the MP4. Usage: ./run-all.sh A
V=$1; cd /workspace/kytheros-anim
for G in 12 30; do DPR=3 ADPR=${ADPR:-2.5} node record.mjs $V $G /workspace/kytheros-anim/frames/$V-$G 30 > logs/$V-$G.log 2>&1 || { echo "fail $V $G"; tail logs/$V-$G.log; exit 1; }; done
python3 card.py $V
ffmpeg -hide_banner -loglevel error -y \
  -loop 1 -t 1.1 -i frames/card-$V-12.png -f concat -safe 0 -i frames/$V-12/list.txt \
  -loop 1 -t 1.1 -i frames/card-$V-30.png -f concat -safe 0 -i frames/$V-30/list.txt \
  -filter_complex "[0]scale=1080:2338,setsar=1,fps=30[a];[1]scale=1080:2338:flags=lanczos,setsar=1,fps=30[b];[2]scale=1080:2338,setsar=1,fps=30[c];[3]scale=1080:2338:flags=lanczos,setsar=1,fps=30[d];[a][b][c][d]concat=n=4:v=1:a=0,format=yuv420p[v]" \
  -map "[v]" -c:v libx264 -preset slow -crf 18 -movflags +faststart magellan-$V.mp4 && echo "ok magellan-$V.mp4"
