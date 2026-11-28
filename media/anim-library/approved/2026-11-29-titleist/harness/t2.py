exec(open('txt.py').read().split("yt=glob")[0]); exec(open('txt.py').read().split("print('\\n'.join(r))")[1])
import glob
yt=glob.glob(G+'Yellowtail/*.ttf')[0]; ab=glob.glob(G+'Archivo Black/*.ttf')[0]
for s in [16,17,18]:
    r=bm('Titleist',yt,s,th=100); show(r,f'tit{s}.png'); print(s,len(r),len(r[0]))
for s in [9,10,11]:
    r=bm('Pro V1',ab,s,th=110); show(r,f'pro{s}.png'); print('pro',s,len(r),len(r[0])); print('\n'.join(r))
