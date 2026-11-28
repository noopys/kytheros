import sys; from PIL import Image, ImageDraw, ImageFont
V=sys.argv[1]; names={'A':'AROUND THE WORLD','B':'OVERBOARD','C':'HOMECOMING'}
import glob; fp=glob.glob('/workspace/kytheros-anim/voxel-app/node_modules/@fontsource/press-start-2p/files/*latin-400-normal.woff')
font_path='/usr/share/fonts/truetype/sand-box/google/Press Start 2P/PressStart2P-Regular.ttf'
for g,lbl,col in [(12,'GUESS 12 - UNDER','#4cd137'),(30,'GUESS 30 - OVER','#e8403a')]:
    im=Image.new('RGB',(1170,2532),'#0b1030'); d=ImageDraw.Draw(im)
    try: f1=ImageFont.truetype(font_path,64); f2=ImageFont.truetype(font_path,40); f3=ImageFont.truetype(font_path,30)
    except Exception: f1=f2=f3=ImageFont.load_default()
    def c(y,t,f,fill): w=d.textlength(t,font=f); d.text(((1170-w)/2,y),t,font=f,fill=fill)
    c(980,f'OPTION {V}',f1,'#ffc21a'); c(1100,names[V],f2,'#eef0ff'); c(1260,lbl,f2,col); c(1360,'ANSWER: 18 MEN',f3,'#9aa3d6'); c(2300,'LOCAL PROTOTYPE - NOT LIVE',f3,'#5a628f')
    im.save(f'/workspace/kytheros-anim/frames/card-{V}-{g}.png')
