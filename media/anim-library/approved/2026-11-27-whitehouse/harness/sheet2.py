import sys
from PIL import Image
pre=sys.argv[1]; ts=sys.argv[2].split(',')
ims=[]
for t in ts:
  im=Image.open(f'{pre}-{t}.png').convert('RGBA'); bg=Image.new('RGBA',im.size,(11,16,48,255)); bg.alpha_composite(im); ims.append(bg.convert('RGB'))
w,h=ims[0].size
s=Image.new('RGB',(w*len(ims),h));[s.paste(im,(i*w,0)) for i,im in enumerate(ims)];s.save(f'{pre}-sheet.png')
for t,im in zip(ts,ims): im.save(f'{pre}-{t}-n.png')
