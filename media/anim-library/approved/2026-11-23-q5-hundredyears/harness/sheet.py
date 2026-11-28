import sys
from PIL import Image
pre=sys.argv[1]; ts=sys.argv[2].split(','); out=sys.argv[3]
ims=[Image.open(f'{pre}-{t}.png').convert('RGBA') for t in ts]
w,h=ims[0].size; s=Image.new('RGB',(w*len(ims)//2,h//2),(11,16,48))
for i,im in enumerate(ims):
    b=Image.new('RGBA',im.size,(11,16,48,255)); b.alpha_composite(im); s.paste(b.convert('RGB').resize((w//2,h//2)),(i*w//2,0))
s.save(out)
