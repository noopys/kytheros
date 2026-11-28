#!/bin/bash
# sheet.sh <name> <guess> t1 t2 ...  -> /tmp/ky-n22q1/<name>.png
N=$1; G=$2; shift 2; files=()
for t in "$@"; do node shot.mjs /tmp/ky-n22q1/fr-$N-$t.png "g=$G&t=$t" >/dev/null & files+=(/tmp/ky-n22q1/fr-$N-$t.png); done; wait
python3 - "$N" "${files[@]}" <<'PY'
import sys
from PIL import Image, ImageDraw
n=sys.argv[1]; fs=sys.argv[2:]; ims=[Image.open(f).resize((390,420)) for f in fs]
cols=min(4,len(ims)); rows=(len(ims)+cols-1)//cols
S=Image.new('RGB',(cols*390,rows*440),'#0b1030'); d=ImageDraw.Draw(S)
for i,(im,f) in enumerate(zip(ims,fs)):
  x,y=(i%cols)*390,(i//cols)*440; S.paste(im,(x,y+20)); d.text((x+6,y+4),f.split('-')[-1][:-4]+'s',fill='#ffc21a')
S.save(f'/tmp/ky-n22q1/{n}.png')
PY
