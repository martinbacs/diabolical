// Development only: shows poses under a rough copy of the cathedral's light.
import { carve, type Cut } from './carve';
import { CLIPS } from './clips';
const q = new URLSearchParams(location.search),
  S = +(q.get('scale') || 5),
  D = Math.PI / 180;
const nrm = (v: number[]) => {
  const l = Math.hypot(...v);
  return v.map(x => x / l);
};
const LS: [number[], number[], number][] = [
  [nrm([-0.45, 0.75, 0.5]), [0.75, 1.05, 1.15], 1],
  [nrm([0.85, 0.15, -0.1]), [0.55, 0.16, 1.1], 1],
  [nrm([0.6, 0.1, 0.6]), [0.1, 0.42, 0.5], 1],
];
export function draw(c: Cut) {
  const cv = document.createElement('canvas');
  cv.width = c.w;
  cv.height = c.h;
  cv.style.cssText = `width:${c.w * S}px;height:${c.h * S}px;image-rendering:pixelated;display:inline-block`;
  const g = cv.getContext('2d')!,
    im = g.createImageData(c.w, c.h);
  for (let i = 0; i < c.w * c.h; i++) {
    const o = ((c.h - 1 - Math.floor(i / c.w)) * c.w + (i % c.w)) * 4;
    im.data[o + 3] = 255;
    let r = [0.012, 0.016, 0.026];
    if (c.on[i]) {
      const nx = c.n[i * 2],
        ny = c.n[i * 2 + 1],
        nz = Math.sqrt(Math.max(0.02, 1 - nx * nx - ny * ny)),
        al = [0, 1, 2].map(k => c.col[i * 4 + k] ** 2),
        ao = c.mis[i * 2 + 1],
        em = c.mis[i * 2];
      r = al.map((a, k) => a * [0.1, 0.14, 0.2][k] * (0.3 + 0.7 * ao));
      for (const [l, col] of LS) {
        let d = Math.max(0, nx * l[0] + ny * l[1] + nz * l[2]);
        d = (Math.floor(d * 5 + 0.5) / 5) * 0.5 + d * 0.5;
        const h = nrm([l[0], l[1], l[2] + 1]),
          s = Math.max(0, nx * h[0] + ny * h[1] + nz * h[2]) ** (9 + 43 * c.col[i * 4 + 3]) * c.col[i * 4 + 3] * ao;
        r = r.map((v, k) => v + col[k] * (al[k] * d * 2 * (0.35 + 0.65 * ao) + s * 0.5));
      }
      if (em > 0.3) r = al.map(a => a * em * 2.2);
    }
    r.forEach((v, k) => {
      im.data[o + k] = 255 * Math.min(1, v) ** (1 / 2.2);
    });
  }
  g.putImageData(im, 0, 0);
  return cv;
}
const names = (q.get('clips') || 'run').split(','),
  from = +(q.get('from') || 0),
  to = +(q.get('to') || 99);
for (const n of names)
  for (const p of CLIPS[n].poses.slice(from, to))
    document.body.append(
      draw(
        carve(
          q.has('whole') ? { ...p, aim: q.has('aim') ? +q.get('aim')! * D : p.aim } : p,
          q.has('whole') ? 'all' : CLIPS[n].part,
          [-26, -6, 32, 54],
        ),
      ),
    );
document.body.dataset.ok = '1';
