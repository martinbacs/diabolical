// Development only: carves every frame, trims it, packs all of them into one lossless picture and writes the frame list.
import { carve, TEXELS, type Cut } from './carve';
import { CLIPS } from './clips';
export const BOX: Record<string, [number, number, number, number]> = {
  legs: [-25, -4, 24, 30],
  torso: [-22, 0, 34, 62],
  all: [-34, -10, 34, 56],
  ball: [-24, -4, 24, 46],
  arm: [-24, 0, 34, 62],
  round: [-34, -6, 34, 58],
};
const WIDTH = 1024,
  say = (t: string) => {
    document.getElementById('log')!.textContent += t + '\n';
  };
const trim = (v: number, k: number) => Math.max(0, Math.min(255, Math.round((v * 255) / k) * k));
/** One picture and its list. */
async function bake(file: 'hero' | 'round') {
  const TEXEL = TEXELS[file],
    clips: Record<string, [number, number]> = {},
    cuts: Cut[] = [];
  for (const [name, c] of Object.entries(CLIPS)) {
    if ((c.sheet ?? 'hero') !== file) continue;
    clips[name] = [cuts.length, c.poses.length];
    for (const p of c.poses) {
      cuts.push(carve(p, c.part, BOX[name] ?? BOX[c.part], TEXEL));
      await new Promise(r => setTimeout(r));
    }
    say(`${name}: ${c.poses.length}`);
  }
  const boxes = cuts.map((c, i) => {
    let a = c.w,
      b = c.h,
      x = 0,
      y = 0;
    for (let k = 0; k < c.on.length; k++)
      if (c.on[k]) {
        a = Math.min(a, k % c.w);
        x = Math.max(x, k % c.w);
        b = Math.min(b, Math.floor(k / c.w));
        y = Math.max(y, Math.floor(k / c.w));
      }
    if (a === 0 || b === 0 || x === c.w - 1 || y === c.h - 1) say(`WARNING: frame ${i} touches its box`);
    return { i, a, b, w: x - a + 1, h: y - b + 1, u: 0, v: 0 };
  });
  let u = 1,
    v = 1,
    row = 0;
  for (const b of [...boxes].sort((p, q) => q.h - p.h)) {
    if (u + b.w + 1 > WIDTH) {
      u = 1;
      v += row + 1;
      row = 0;
    }
    b.u = u;
    b.v = v;
    u += b.w + 1;
    row = Math.max(row, b.h);
  }
  // Three pictures side by side: normal and depth (blue 0 means empty), colour, then gloss, glow and hollows. Row 0 is the lowest row.
  const H = v + row + 1,
    img = new ImageData(WIDTH * 3, H),
    d = img.data;
  for (let i = 3; i < d.length; i += 4) d[i] = 255;
  const frames = boxes.map(b => {
    const c = cuts[b.i];
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) {
        const s = (b.b + y) * c.w + b.a + x;
        if (!c.on[s]) continue;
        const at = (b.v + y) * WIDTH * 3 + b.u + x,
          put = (k: number, q: number[]) =>
            q.forEach((n, j) => {
              d[(at + k * WIDTH) * 4 + j] = n;
            });
        put(0, [
          trim(c.n[s * 2] * 0.5 + 0.5, 4),
          trim(c.n[s * 2 + 1] * 0.5 + 0.5, 4),
          Math.max(1, Math.min(255, Math.round((c.z[s] + 16) * 8))),
        ]);
        put(1, [trim(c.col[s * 4], 4), trim(c.col[s * 4 + 1], 4), trim(c.col[s * 4 + 2], 4)]);
        put(2, [trim(c.col[s * 4 + 3], 8), trim(c.mis[s * 2], 6), trim(c.mis[s * 2 + 1], 6)]);
      }
    return [b.u, b.v, b.w, b.h, c.x + b.a * TEXEL, c.y + b.b * TEXEL, ...c.hip, ...c.muzzle, ...(c.other ?? [])].map(
      n => +n.toFixed(2),
    );
  });
  const cv = new OffscreenCanvas(WIDTH * 3, H);
  cv.getContext('2d')!.putImageData(img, 0, 0);
  const blob = await cv.convertToBlob({ type: 'image/webp', quality: 1 });
  for (const [n, body] of [
    [`${file}.webp`, blob],
    [`${file}.json`, JSON.stringify({ texel: TEXEL, size: [WIDTH, H], clips, frames }) + '\n'],
  ] as const) {
    const r = await fetch(`/__hero/${n}`, { method: 'POST', body });
    if (!r.ok) throw new Error(await r.text());
  }
  say(`${cuts.length} frames, ${WIDTH}×${H}, ${(blob.size / 1e6).toFixed(2)} MB`);
}
/** ?only=round leaves the other one as it is. */
async function run() {
  const only = new URLSearchParams(location.search).get('only');
  for (const f of ['hero', 'round'] as const) if (!only || only === f) await bake(f);
  document.body.dataset.ok = '1';
}
document.getElementById('go')!.onclick = () => run().catch(e => say(String(e)));
if (new URLSearchParams(location.search).has('run'))
  run().catch(e => {
    say(String(e));
    console.error(e);
  });
