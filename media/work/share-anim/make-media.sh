#!/bin/bash
# Turns Playwright recordings in out/ into mp4 + GIFs around the share tap.
cd /workspace/share-anim/out
for f in madeof-mobile madeof-desktop kytheros-mobile kytheros-desktop; do [ -f $f.webm ] || continue
  read ss y h vw < <(python3 -c "
import json;d=json.load(open('$f.webm.json'));b=d['box'];ss=max(0,d['clickAt']-0.6)
vw=390 if 'mobile' in '$f' else 1280
y=max(0,int(b['y']-130));h=int(b['height']+190);h-=h%2;print(f'{ss:.2f}',y,h,vw)")
  x=$(python3 -c "
import json;b=json.load(open('$f.webm.json'))['box'];w=min($vw,int(b['width']+80));print(max(0,min($vw-w,int(b['x']-40))),w-w%2)")
  read cx cw <<<"$x"
  ffmpeg -v error -y -ss $ss -t 3.0 -i $f.webm -c:v libx264 -pix_fmt yuv420p -crf 20 -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" ../$f.mp4
  ffmpeg -v error -y -ss $ss -t 3.0 -i $f.webm -vf "crop=$cw:$h:$cx:$y,fps=25,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse" ../$f-closeup.gif
  ffmpeg -v error -y -ss $ss -t 2.0 -i $f.webm -vf "crop=$cw:$h:$cx:$y,setpts=2.5*PTS,fps=25,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse" ../$f-closeup-slow.gif
  ffmpeg -v error -y -ss $(python3 -c "print($ss+0.6+0.1)") -t 0.8 -i $f.webm -vf "crop=$cw:$h:$cx:$y,fps=10,scale=300:-1,tile=4x2" -frames:v 1 ../frames/$f-sequence.png
  cp $f.webm ../$f-raw.webm
done
