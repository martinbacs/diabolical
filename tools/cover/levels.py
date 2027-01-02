# Turns recorded pictures into the Levels screen's: a still and a loop that ends where it began. python3 tools/cover/levels.py folder [names]
import json, os, subprocess, sys
from PIL import Image
here, out = os.path.dirname(__file__), 'assets/levels'
src, only = sys.argv[1], sys.argv[2:]
os.makedirs(out, exist_ok=True)
BLEND = 12
for name, o in json.load(open(f'{here}/levels.json')).items():
    folder = f'{src}/{name}'
    if only and name not in only or not os.path.isdir(folder): continue
    wide = o.get('wide')
    W, H = (832, 216) if wide else (416, 220)
    x, y, w = o['crop']
    h = w * H / W
    assert x + w <= 960 and y + h <= 540, name
    shots = [Image.open(f'{folder}/{f}').convert('RGB').resize((W, H), Image.LANCZOS, (x, y, x + w, y + h)) for f in sorted(os.listdir(folder))]
    n = len(shots) - BLEND
    # The last moments flow into the ones before the first, so the loop has no jump.
    loop = shots[BLEND:n] + [Image.blend(shots[n + i], shots[i], (i + 1) / (BLEND + 1)) for i in range(BLEND)]
    # It starts with the picture that stands still until then.
    k = o.get('first', 0)
    loop = loop[k:] + loop[:k]
    loop[0].save(f'{out}/{name}.webp', quality=80, method=6)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', '-an', f'{out}/{name}.webm'], stdin=subprocess.PIPE)
    for s in loop: p.stdin.write(s.tobytes())
    p.stdin.close()
    assert p.wait() == 0
    print(name, *(os.path.getsize(f'{out}/{name}.{e}') // 1024 for e in ('webp', 'webm')), 'KB')
