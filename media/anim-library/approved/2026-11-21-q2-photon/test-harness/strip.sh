#!/bin/bash
# strip.sh out.png guess t1 t2 ...  -> side-by-side crops of stills at those times
out=$1; g=$2; shift 2; i=0; fs=()
for t in "$@"; do node still-q2.mjs /workspace/anim-q2/_s$i.png $t $g >/dev/null & fs+=(/workspace/anim-q2/_s$i.png); i=$((i+1)); done; wait
python3 - "$out" "${fs[@]}" <<'PY'
import sys
from PIL import Image
o=sys.argv[1]; fs=sys.argv[2:]
a=[Image.open(f).crop((0,0,1170,1830)).resize((390,610)) for f in fs]
S=Image.new('RGB',(390*len(a),610));[S.paste(x,(i*390,0)) for i,x in enumerate(a)];S.save(o)
PY
