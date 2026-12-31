# Writes game/bosses/masks.json: where each part of the Saint is solid, on a coarse grid, so the rules know what a shot can tear.
# Run after carving the Saint again: python3 tools/bake/masks.py (needs Pillow)
import json, os
from PIL import Image
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); N = 40; out = {}
for name in ['body', 'skull', 'jaw', 'upper', 'fore']:
    im = Image.open(f'{root}/assets/carvings/{name}.webp').convert('RGBA'); w, h = im.width // 2, im.height // 2
    # The first quarter of a carving file holds coverage in blue. Its first row is the lowest part of the sculpture.
    solid = im.crop((0, 0, w, h)).getchannel('B').point(lambda v: 255 if v > 127 else 0).resize((N, N), Image.BOX)
    out[name] = [''.join('#' if solid.getpixel((x, y)) > 110 else '.' for x in range(N)) for y in range(N)]
json.dump(out, open(f'{root}/game/bosses/masks.json', 'w'), indent=1)
