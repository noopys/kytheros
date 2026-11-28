import sys
from PIL import Image
out=sys.argv[1]; ims=[Image.open(f).convert('RGBA') for f in sys.argv[2:]]
w,h=ims[0].size; S=Image.new('RGB',(w*len(ims),h),'#0d1236')
for i,im in enumerate(ims):
    bg=Image.new('RGBA',im.size,'#0d1236'); bg.alpha_composite(im); S.paste(bg.convert('RGB'),(i*w,0))
S.save(out)
