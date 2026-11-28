import sys
from PIL import Image
pre=sys.argv[1]; ts=sys.argv[2].split(',')
ims=[Image.open(f'{pre}-{t}.png') for t in ts]
w,h=ims[0].size
s=Image.new('RGB',(w*len(ims),h));[s.paste(im,(i*w,0)) for i,im in enumerate(ims)];s.save(f'{pre}-sheet.png')
