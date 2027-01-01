// How a creature is drawn next to the hero, measured on the picture itself before its last pixel step. window.hand() on tests/pages/swarm.html; tools/look/hand.mjs fails on big gaps.
// What fights together has to look drawn by the same hand. It may be richer than he is, never another kind of picture.
import type { Renderer, Frame } from '../../engine/renderer/Renderer';
import type { Look } from '../../engine/renderer/settings';
export interface Hand {
  /** how many of his cells it fills */
  cells: number;
  /** How much still changes inside one of his cells: 0 is one point per cell. */
  inside: number;
  /** how many steps to the next cell are neither flat nor a clear edge: smooth shading */
  soft: number;
  /** how many cells stand alone */
  specks: number;
}
export function measure(r: Renderer, look: Look, frame: () => Frame) {
  const gl = r.gl,
    t = (r as any).t,
    still = { ...look, detailRes: 720 },
    shot = (change: (f: Frame) => void, from: string) => {
      const f = frame();
      change(f);
      r.render(f, still, 1);
      const k = t[from],
        o = new Float32Array(k.w * k.h * 4);
      k.read();
      gl.pixelStorei(gl.PACK_ALIGNMENT, 1);
      gl.readPixels(0, 0, k.w, k.h, gl.RGBA, gl.FLOAT, o);
      return o;
    };
  const none = (f: Frame) => {
      const q = f.fabric!;
      q.beast = null;
      q.n = 0;
      q.behind = 0;
    },
    ground = shot(none, 'cloth'),
    him = shot(none, 'hero'),
    her = shot(f => {
      f.fabric!.n = f.fabric!.behind = 0;
    }, 'cloth'),
    them = shot(f => {
      f.fabric!.beast = null;
    }, 'cloth'),
    W = t.cloth.w as number,
    H = t.cloth.h as number,
    n = H / look.playerRes,
    nx = Math.floor(W / n),
    ny = look.playerRes;
  const eye = (v: number) => Math.sqrt(Math.min(1, Math.max(0, v))),
    gap = (p: Float32Array, a: number, q: Float32Array, b: number) =>
      Math.max(
        Math.abs(eye(p[a]) - eye(q[b])),
        Math.abs(eye(p[a + 1]) - eye(q[b + 1])),
        Math.abs(eye(p[a + 2]) - eye(q[b + 2])),
      );
  const one = (p: Float32Array, his: boolean): Hand => {
    const on = new Uint8Array(nx * ny),
      at = (x: number, y: number) => (Math.floor((y + 0.5) * n) * W + Math.floor((x + 0.5) * n)) * 4,
      px = (x: number, y: number) => (y * W + x) * 4;
    let cells = 0,
      inside = 0,
      soft = 0,
      steps = 0,
      specks = 0;
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        let all = true;
        for (let j = 0; j < n && all; j++)
          for (let i = 0; i < n && all; i++) {
            const a = px(x * n + i, y * n + j);
            all = his ? him[a + 3] > 0.5 : him[a + 3] < 0.5 && gap(p, a, ground, a) > 0.03;
          }
        on[y * nx + x] = +all;
      }
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const k = y * nx + x;
        if (!on[k]) continue;
        cells++;
        let m = 0;
        const a = px(x * n, y * n);
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) m = Math.max(m, gap(p, a, p, px(x * n + i, y * n + j)));
        inside += m;
        let like = 0,
          near = 0;
        for (const [i, j] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ]) {
          if (!on[k + i + j * nx]) continue;
          near++;
          const g = gap(p, at(x, y), p, at(x + i, y + j));
          if (g < 0.06) like++;
          if (i + j > 0) {
            steps++;
            if (g > 0.008 && g < 0.05) soft++;
          }
        }
        if (near === 4 && !like) specks++;
      }
    const c = Math.max(1, cells);
    return {
      cells,
      inside: +(inside / c).toFixed(4),
      soft: +(soft / Math.max(1, steps)).toFixed(3),
      specks: +(specks / c).toFixed(3),
    };
  };
  return { hero: one(ground, true), spider: one(her, false), small: one(them, false) };
}
