# Cuts the start screen's painted picture into what game/ui/cover moves: python3 tools/cover/cut.py (numpy, scipy, opencv-python-headless, pillow).
# source/picture.jpg is the picture, source/first.jpg an earlier and finer one of the same scene that lends it its detail, source/title.jpg the name on black.
import cv2, numpy as np, os
from PIL import Image
from scipy import ndimage as nd
here = os.path.dirname(os.path.abspath(__file__)); src = here + '/source/'; out = here + '/../../assets/cover/'
W, H = 1920, 1080
K = W / 1344 # source pixels to ours
read = lambda n: cv2.imread(src + n).astype(np.float32) / 255
big = lambda a: cv2.resize(a, (W, H), interpolation=cv2.INTER_LANCZOS4)
blur = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
u8 = lambda a: np.clip(a * 255 + .5, 0, 255).astype(np.uint8)
im = np.clip(big(read('picture.jpg')), 0, 1); first = read('first.jpg')
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
# where the first picture lies in this one (measured: 325 points, under a pixel off)
S, OX = 1.14834, 228.27
M = np.float32([[S, 0, OX], [0, S, 0]])
fine = np.clip(cv2.warpAffine(first, M, (W, H), flags=cv2.INTER_LANCZOS4), 0, 1)
g = lambda a: cv2.cvtColor(u8(a), cv2.COLOR_BGR2GRAY)
flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM).calc(g(blur(im, 1)), g(blur(fine, 1)), None); flow = blur(flow, 6)
fine = cv2.remap(fine, xx + flow[..., 0], yy + flow[..., 1], cv2.INTER_CUBIC)
# its fine strokes, only where both show the same thing
la, lb = [a.mean(2) - blur(a.mean(2), 8) for a in (im, fine)]
same = blur(la * lb, 9) / np.sqrt(blur(la * la, 9) * blur(lb * lb, 9) + 1e-7)
same = np.clip((blur(same, 5) - .6) / .25, 0, 1)[..., None]
im = np.clip(im + (blur(fine, .01) - blur(fine, 2.4) - (im - blur(im, 2.4))) * same, 0, 1)
im = np.clip(im + (im - blur(im, 1.2)) * .35 * (1 - same), 0, 1)
def poly(P, f=0, k=K):
  m = np.zeros((H, W), np.float32); cv2.fillPoly(m, [(np.array(P, np.float32) * k).astype(np.int32)], 1); return blur(m, f) if f else m
el = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
# 1. he himself, traced by hand on the first picture and tightened to the edges
T = [(525,100),(560,50),(600,32),(660,42),(710,70),(735,120),(738,215),(715,225),(750,180),(800,190),(850,240),(868,290),(855,325),(900,400),(1015,405),(1018,382),(1155,378),(1168,425),(1250,430),(1255,515),(1175,520),(1170,558),(1050,555),(1020,570),(985,600),(910,600),(825,570),(830,598),(940,620),(1030,690),(1100,742),(1150,745),(1195,790),(1250,880),(1350,1090),(1430,1130),(1440,1165),(1590,1215),(1612,1290),(1400,1240),(1230,1180),(1180,1110),(1080,1050),(1030,960),(1030,905),(930,870),(800,820),(735,790),(685,800),(640,860),(560,920),(555,945),(490,1040),(440,1095),(300,1170),(195,1240),(180,1275),(10,1255),(50,1190),(150,1060),(200,980),(345,905),(420,820),(362,790),(390,690),(440,635),(490,630),(495,570),(380,480),(385,440),(370,370),(310,320),(300,260),(335,190),(400,162),(450,160),(470,148),(545,155),(530,130)]
P = (np.array(T) / 2 + [500, 220]) * S + [OX, 0]
m = poly(P, 0, 1).astype(np.uint8)
gc = np.full((H, W), cv2.GC_BGD, np.uint8); gc[cv2.dilate(m, el(15)) > 0] = cv2.GC_PR_BGD; gc[m > 0] = cv2.GC_PR_FGD; gc[cv2.erode(m, el(15)) > 0] = cv2.GC_FGD
cv2.grabCut(u8(im), gc, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK)
r = ((gc == 1) | (gc == 3)).astype(np.uint8); r = cv2.morphologyEx(cv2.morphologyEx(r, cv2.MORPH_OPEN, el(5)), cv2.MORPH_CLOSE, el(9))
n, l, s, _ = cv2.connectedComponentsWithStats(r); rob = blur((l == 1 + s[1:, 4].argmax()).astype(np.float32), 1.1)
# 2. the picture without him and without the flash, so that both can move; only a narrow seam of it is ever seen
def fill(a, m, roll):
  t = cv2.inpaint(u8(a), (m > 0).astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32) / 255
  hp = np.roll(a - blur(a, 9), roll, (0, 1)); k = np.clip(blur((m > 0).astype(np.float32), 3) * 2 - 1, 0, 1)[..., None]
  return np.where(m[..., None] > 0, t * (1 - k) + (blur(t, 5) + hp * .35) * k, a)
fl = poly([(1035,318),(1060,305),(1110,295),(1200,318),(1290,345),(1344,356),(1344,374),(1270,386),(1200,428),(1120,442),(1060,420),(1030,400)])
fl = cv2.dilate(fl, el(13))
r8 = (rob > .02).astype(np.uint8); robm = np.where(yy < 800, cv2.dilate(r8, el(25)), cv2.dilate(r8, el(7))).astype(np.float32) # his feet don't slide
plate = np.clip(fill(im, np.maximum(fl, robm), (0, 1300)), 0, 1)
# behind the flash hangs painted smoke too: a piece of it from beside him, grown into place
patch = cv2.resize(im[285:435, 640:960][:, ::-1], (660, 310), interpolation=cv2.INTER_CUBIC); patch = patch + (patch - blur(patch, 3)) * .8
hole = cv2.dilate(fl, el(9)) * (xx > 1478); ys, xs = np.where(hole > 0); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
x1 = min(x1, W - 3); ph, pw = y1 - y0, x1 - x0
pm = u8(hole[y0:y1, x0:x1]); plate = cv2.seamlessClone(u8(cv2.resize(patch, (pw, ph))), u8(plate), pm, (x0 + pw // 2, y0 + ph // 2), cv2.NORMAL_CLONE).astype(np.float32) / 255
k = blur(hole.astype(np.float32), 6)[..., None]; red = np.minimum(plate, plate[..., 2:] * np.array([.3, .36, 1], np.float32)); plate = plate * (1 - k) + red * k # no green of the old flame
flash = np.clip(im - plate * .8, 0, 1) * blur(cv2.erode(fl, el(13)), 9)[..., None] * np.clip((im.max(2) - .3) / .3, 0, 1)[..., None]
flash[..., 0] = np.minimum(flash[..., 0], flash[..., 1] * .85) # fire, not daylight
flash *= (1 - rob)[..., None]
# 3. what stands still in the moving smoke, how near things are, and eyes: red, green, blue
demon = [(612,0),(1120,0),(1120,95),(1100,210),(1060,300),(1000,312),(925,290),(905,240),(860,190),(750,190),(700,180),(660,110)]
wing = [(1110,140),(1150,70),(1270,10),(1344,60),(1344,350),(1260,360),(1250,320),(1200,260),(1160,250)]
beast = [(1075,495),(1130,485),(1225,545),(1215,440),(1250,395),(1344,400),(1344,670),(1290,670),(1200,610),(1150,560)]
hill = [(380,756),(540,665),(690,670),(790,620),(870,630),(935,555),(1010,620),(1200,690),(1280,660),(1344,700),(1344,756)]
stand = [demon, wing, beast, hill, [(630,420),(700,420),(700,500),(630,500)], [(800,510),(890,510),(890,600),(790,620)], [(1060,440),(1110,440),(1110,520),(1060,520)], [(1120,570),(1210,570),(1210,650),(1130,640)], [(570,300),(700,310),(700,400),(590,400)], [(515,45),(625,45),(630,200),(560,190)], [(1165,145),(1225,145),(1225,190),(1165,190)], [(1210,255),(1295,255),(1295,310),(1210,310)]]
solid = np.zeros((H, W), np.float32)
for q in stand: solid = np.maximum(solid, poly(q))
move = blur(cv2.erode(1 - solid, el(11)), 10)
dep = np.full((H, W), .05, np.float32)
for q, v in ((demon, .16), (wing, .42), (beast, .85), (hill, 1)): a = poly(q, 18); dep = dep * (1 - a) + v * a
dep = blur(np.maximum(dep, np.clip((yy / K - 690) / 50, 0, 1)), 9)
eye = np.zeros((H, W), np.float32)
for cx, cy, rx, ry in ((911, 115, 46, 30), (1054, 90, 36, 34)):
  eye = np.maximum(eye, np.clip(3 - 2.4 * np.hypot((xx / K - cx) / rx, (yy / K - cy) / ry), 0, 1))
eye *= np.clip((im[..., 1] - .22) / .25, 0, 1); eye = blur(eye, 2)
# 4. the name, off its black
t = read('title.jpg')[205:560, 45:1300]; t = np.clip(cv2.resize(t, None, fx=1.1, fy=1.1, interpolation=cv2.INTER_LANCZOS4), 0, 1)
grey = (np.minimum(t[..., 0], t[..., 1]) > .05) | ((t[..., 2] > .55))
b = cv2.morphologyEx(grey.astype(np.uint8), cv2.MORPH_CLOSE, el(7)); n, l, s, _ = cv2.connectedComponentsWithStats(b); b = np.isin(l, 1 + np.where(s[1:, 4] > 900)[0]).astype(np.uint8)
inv, l, s, _ = cv2.connectedComponentsWithStats(1 - b) # small dark holes belong to the iron, the openings of the letters don't
for i in range(1, inv):
  if s[i, 4] < 260: b[l == i] = 1
body = blur(b.astype(np.float32), .9)
near = blur(cv2.dilate(b, el(61)).astype(np.float32), 9)[..., None]; t = np.clip(t - .012, 0, 1) * np.maximum(near, body[..., None])
ta = np.maximum(body, t.max(2)); t = t / np.maximum(ta, 1e-3)[..., None]
# and when the fire gets to each point of it: from the brightest cracks outwards through the iron, here fast and there slow
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
small = lambda a: cv2.resize(a, (690, 196), interpolation=cv2.INTER_AREA)
ib = small(body); lava = small(np.clip((t[..., 2] - t[..., 0] * 1.15 - .45) / .3, 0, 1) * body); lava = blur(lava, 2)
rg = np.random.default_rng(11); fn = lambda s, k: blur(rg.standard_normal((196, 690)).astype(np.float32), s) * s * k
slow = np.exp(np.clip(fn(14, 2.2) + fn(5, 1.6) + fn(2, 1.2), -1.3, 1.3)) * np.where(ib > .3, 1, 7)
pk = (lava == cv2.dilate(lava, el(61))) & (lava > .25); seeds = np.argwhere(pk); print(len(seeds), 'cracks take fire')
ix = np.arange(196 * 690).reshape(196, 690); R, C, V = [], [], []
for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (2, 1), (1, -2), (2, -1)):
  a = np.s_[0:196 - dy, max(0, -dx):690 - max(0, dx)]; b2 = np.s_[dy:196, max(0, dx):690 - max(0, -dx)]
  R.append(ix[a].ravel()); C.append(ix[b2].ravel()); V.append(((slow[a] + slow[b2]) / 2 * np.hypot(dx, dy)).ravel())
gr_ = coo_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), shape=(ix.size, ix.size)).tocsr()
di = dijkstra(gr_, directed=False, indices=[ix[y, x] for y, x in seeds]); di = (di + rg.uniform(0, 26, len(seeds))[:, None]).min(0).reshape(196, 690).astype(np.float32)
top = np.quantile(di[ib > .5], .995); arrive = blur(np.clip(di / top, 0, 1) ** .9, 1.2)
Image.fromarray(u8(arrive)).save(out + 'burn.webp', lossless=True, method=6)
# 5. a bat from the first picture, to fly far off
B = [(468,262),(520,250),(560,258),(584,278),(592,275),(604,278),(612,262),(625,240),(650,215),(684,201),(668,225),(655,242),(645,262),(618,285),(635,305),(630,312),(612,302),(618,330),(610,350),(600,328),(588,338),(582,318),(588,300),(570,325),(556,322),(562,300),(545,295),(530,298),(525,280),(508,285),(500,272)]
bm = np.zeros(first.shape[:2], np.float32); cv2.fillPoly(bm, [np.array(B, np.int32)], 1); bm = blur(bm, .8)
rgba = lambda c, a: Image.fromarray(u8(np.dstack([np.clip(c, 0, 1)[..., ::-1], a])), 'RGBA')
os.makedirs(out, exist_ok=True)
Image.fromarray(u8(plate[..., ::-1])).save(out + 'plate.webp', quality=86, method=6)
y0, x0 = 255, 800; rgba(im, rob).crop((x0, y0, x0 + 940, y0 + 760)).save(out + 'hero.webp', quality=88, method=6)
Image.fromarray(u8(flash[400:660, 1470:1920, ::-1])).save(out + 'flash.webp', quality=86, method=6)
Image.fromarray(u8(cv2.resize(np.dstack([move, dep, eye]), (960, 540), interpolation=cv2.INTER_AREA))).save(out + 'map.webp', quality=92, method=6)
rgba(t, ta).save(out + 'title.webp', quality=88, method=6)
rgba(first, bm).crop((462, 195, 690, 357)).resize((114, 81), Image.LANCZOS).save(out + 'bat.webp', quality=85, method=6)
print({f: os.path.getsize(out + f) for f in sorted(os.listdir(out))}, 'title', t.shape)
if os.environ.get('SHOW'):
  gr = np.zeros_like(t) + np.array([.2, .5, .1]); a = ta[..., None]
  cv2.imwrite('/tmp/w/p1.png', u8(t * a + gr * (1 - a))); G = np.array([0, .7, 0]); a = rob[..., None]
  cv2.imwrite('/tmp/w/p2.png', cv2.resize(u8(np.vstack([np.hstack([im * a + G * (1 - a), plate]), np.hstack([flash, np.dstack([move, dep, eye])])])), (1920, 1080), interpolation=cv2.INTER_AREA))
  cv2.imwrite('/tmp/w/im.png', u8(im))
