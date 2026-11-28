#!/bin/bash
# frames -> H.264 mp4 (1170x2532 @30) + contact sheet.  finish-q2.sh <framesdir> <out.mp4> <contact.png>
set -e; D=$1; OUT=$2; SHEET=$3
ffmpeg -y -loglevel error -framerate 30 -i $D/f%04d.png -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -movflags +faststart $OUT
python3 - "$D" "$SHEET" <<'PY'
import json,sys
from PIL import Image, ImageDraw
D,SH=sys.argv[1],sys.argv[2]; m=json.load(open(f'{D}/meta.json')); n=m['frames']; a=m['animStart']
ts=[0,40,a-3, a+6, a+20, a+35, a+50, a+65, a+80, a+90, a+100, a+108, a+125, n-40, n-1]
ts=[max(0,min(n-1,t)) for t in ts]
w,h=292,633; cols=5; rows=(len(ts)+cols-1)//cols
S=Image.new('RGB',(cols*w,rows*(h+24)),'#0b1030'); d=ImageDraw.Draw(S)
for i,t in enumerate(ts):
  im=Image.open(f'{D}/f{t:04d}.png').resize((w,h)); x,y=(i%cols)*w,(i//cols)*(h+24); S.paste(im,(x,y+24))
  lab=f'{t/30:.2f}s' + (f'  anim {(t-a)/30:+.2f}s' if t>=a else ''); d.text((x+6,y+5),lab,fill='#ffc21a')
S.save(SH); print('sheet ok', n, a)
PY
