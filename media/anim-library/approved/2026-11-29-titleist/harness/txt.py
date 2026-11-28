from PIL import Image, ImageDraw, ImageFont
import sys
G='/usr/share/fonts/truetype/sand-box/google/'
import glob
def bm(text, font, size, th=110, stroke=0):
    f=ImageFont.truetype(font,size)
    im=Image.new('L',(400,120),0); d=ImageDraw.Draw(im); d.text((10,10),text,font=f,fill=255,stroke_width=stroke,stroke_fill=255)
    bb=im.point(lambda v:255 if v>th else 0).getbbox(); im=im.crop(bb)
    rows=[''.join('#' if im.getpixel((x,y))>th else '.' for x in range(im.width)) for y in range(im.height)]
    return rows
yt=glob.glob(G+'Yellowtail/*.ttf')[0]
for s in [int(a) for a in sys.argv[1:]]:
    r=bm('Titleist',yt,s); print(s,len(r),len(r[0])); print('\n'.join(r))
def show(rows,name):
    W=max(len(r) for r in rows); im=Image.new('RGB',(W*10,len(rows)*10),'white'); d=ImageDraw.Draw(im)
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c=='#': d.rectangle([x*10,y*10,x*10+9,y*10+9],fill='black')
    im.save(name)
