# python3 assemble.py <A|B|C> "<style label>"  -> magellan-<X>.mp4 (title card + under run + title card + over run)
import sys, os, subprocess
from PIL import Image, ImageDraw, ImageFont
V, label = sys.argv[1], sys.argv[2]
base = '/workspace/kytheros-anim'
W, H = Image.open(f'{base}/rec/{V}-12/f00000.png').size
fb = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'; fr = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
def card(path, lines):
    im = Image.new('RGB', (W, H), (11, 16, 48)); d = ImageDraw.Draw(im); y = H * 0.36
    for txt, size, col, bold in lines:
        f = ImageFont.truetype(fb if bold else fr, size); w = d.textlength(txt, font=f); d.text(((W - w) / 2, y), txt, font=f, fill=col); y += size * 1.45
    im.save(path)
runs = [('12', 'Guess 12  ·  UNDER the answer', (76, 209, 55)), ('30', 'Guess 30  ·  OVER the answer', (232, 64, 58))]
parts = []
for g, txt, col in runs:
    cp = f'{base}/rec/{V}-card-{g}.png'
    card(cp, [(f'OPTION {V}', 96, (255, 194, 26), True), (label, 50, (238, 240, 255), False), ('', 40, (0, 0, 0), False), (txt, 58, col, True), ('Magellan · Daily #12 Q3 · LOCAL PREVIEW', 36, (154, 163, 214), False)])
    parts.append(f"file '{cp}'\nduration 1.3")
    lst = open(f'{base}/rec/{V}-{g}/list.txt').read().strip().split('\n')
    lst = [l.replace("file '", f"file '{base}/rec/{V}-{g}/") for l in lst[:-1]]  # drop trailing repeat
    parts.append('\n'.join(lst))
parts.append(f"file '{base}/rec/{V}-30/" + open(f'{base}/rec/{V}-30/list.txt').read().strip().split('\n')[-1].split("'")[1] + "'")
open(f'{base}/rec/{V}-all.txt', 'w').write('\n'.join(parts) + '\n')
out = f'{base}/magellan-{V}.mp4'
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', f'{base}/rec/{V}-all.txt', '-vf', 'scale=1080:-2:flags=lanczos,fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', out], check=True)
print(out, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=width,height', '-of', 'compact', out], capture_output=True, text=True).stdout)
