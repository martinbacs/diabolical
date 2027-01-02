// Development only. Carves each sculpture with the heavy shaders and saves the result as lossless images, so the game
// itself never has to compile or run those shaders. The dev server writes the files (see vite.config.ts).
import { createGL, Program } from '../../engine/renderer/gl';
import { Sculptor } from './Sculptor';
import { CARVINGS } from '../../game/carvings';
import { MARK } from '../../branding/marbac-games/roar/mark';
import { SLOP_MARKS } from '../../branding/marbac-games/slop/marks';
import { SPAGHETTI_MARKS } from '../../branding/marbac-games/spaghetti/marks';
import { SUPPER_MARKS } from '../../branding/marbac-games/supper/marks';
import bossG from '../../engine/shaders/sculpt/boss.glsl';
import naveG from '../../engine/shaders/sculpt/nave.glsl';
import roadG from '../../engine/shaders/sculpt/procession.glsl';
import broodG from '../../engine/shaders/sculpt/brood.glsl';
import hideG from '../../engine/shaders/sculpt/hide.glsl';
import clingerG from '../../engine/shaders/sculpt/clinger.glsl';
import markG from '../../branding/marbac-games/roar/sculpt/mark.glsl';
import slopG from '../../branding/marbac-games/slop/sculpt/slop.glsl';
import spaghettiG from '../../branding/marbac-games/spaghetti/sculpt/spaghetti.glsl';

const log = (t: string) => {
  document.getElementById('log')!.textContent += t + '\n';
};
// Polished metal shows every rounding step in its reflections, so those sculptures keep full precision.
let polished = false;
// Rounds away noise nobody can see, which halves the files. Full scale stays full scale.
const trim = (v: number, k: number) => (polished ? Math.min(255, Math.round(v)) : Math.min(255, Math.round(v / k) * k));
async function run(only?: string) {
  const gl = createGL(document.createElement('canvas')),
    src: Record<string, string> = {
      boss: bossG,
      nave: naveG,
      road: roadG,
      brood: broodG,
      hide: hideG,
      clinger: clingerG,
      mark: markG,
      slop: slopG,
      spaghetti: spaghettiG,
    },
    vao = gl.createVertexArray()!;
  for (const [name, s] of [
    ...Object.entries(CARVINGS),
    ...Object.entries(MARK).map(([n, s]) => [`roar/${n}`, s] as const),
    ...Object.entries(SLOP_MARKS).map(([n, s]) => [`slop/${n}`, s] as const),
    ...Object.entries(SPAGHETTI_MARKS).map(([n, s]) => [`spaghetti/${n}`, s] as const),
    ...Object.entries(SUPPER_MARKS).map(([n, s]) => [`supper/${n}`, s] as const),
  ]) {
    if (only && !only.split(',').includes(name)) continue;
    polished = s.program === 'slop' || s.program === 'spaghetti';
    const t0 = performance.now(),
      sc = new Sculptor(gl, { [s.program]: new Program(gl, s.program, src[s.program]) }),
      t = sc.bake(s);
    while (!sc.work(1, vao)) {
      gl.finish();
      await new Promise(r => setTimeout(r));
    }
    t.bind();
    const { w, h } = t,
      n = w * h,
      a = new Float32Array(n * 4),
      b = new Uint8Array(n * 4),
      c = new Uint8Array(n * 4);
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a);
    gl.readBuffer(gl.COLOR_ATTACHMENT1);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
    gl.readBuffer(gl.COLOR_ATTACHMENT2);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, c);
    // Four opaque pictures side by side: normal+coverage, depth+gloss, colour, glow+hollows+flow. See unpack.glsl.
    const img = new ImageData(w * 2, h * 2),
      d = img.data,
      put = (i: number, ox: number, oy: number, r: number, g: number, bl: number) => {
        const o = ((oy * h + Math.floor(i / w)) * w * 2 + ox * w + (i % w)) * 4;
        d[o] = r;
        d[o + 1] = g;
        d[o + 2] = bl;
        d[o + 3] = 255;
      };
    for (let i = 0; i < n; i++) {
      const j = i * 4,
        on = a[j + 3] > 0.5,
        z = on ? Math.max(0, Math.min(65535, Math.round(((a[j + 2] + 1200) / 1400) * 65535))) : 0;
      put(i, 0, 0, on ? 128 + trim(a[j] * 127, 4) : 128, on ? 128 + trim(a[j + 1] * 127, 4) : 128, on ? 255 : 0);
      put(i, 1, 0, z >> 8, z & 240, trim(b[j + 3], 8));
      put(i, 0, 1, trim(b[j], 4), trim(b[j + 1], 4), trim(b[j + 2], 4));
      put(i, 1, 1, c[j], trim(c[j + 1], 6), c[j + 3]);
    }
    const cv = new OffscreenCanvas(w * 2, h * 2);
    cv.getContext('2d')!.putImageData(img, 0, 0);
    const blob = await cv.convertToBlob({ type: 'image/webp', quality: 1 });
    const r = await fetch(`/__carving/${name}`, { method: 'POST', body: blob });
    if (!r.ok) throw new Error(await r.text());
    log(`${name}: ${w}×${h}, ${(blob.size / 1e6).toFixed(2)} MB, ${Math.round(performance.now() - t0)} ms`);
    t.dispose();
  }
  document.body.dataset.ok = '1';
  log('Done.');
}
const q = new URLSearchParams(location.search).get('run');
if (q !== null) run(q).catch(e => log(String(e)));
document.getElementById('go')!.onclick = () => run().catch(e => log(String(e)));
