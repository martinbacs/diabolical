// The road is not quite dead. Now and then something in it moves: a bowed giant far away turns its head, a face in a column screams without a sound, a face stands in the smoke. It is only to be seen, never met, and every run has its own, so that there is always one he has not noticed.
// Only what is drawn: nothing in here may touch the game.
import { clamp } from '../combat';
export interface Haunting {
  /** Six of them, each x, y, radius and how much, in the measure of their own layer (road.glsl): three heads far away, then three faces in the columns. */
  stir: Float32Array;
  /** The face in the smoke: x, y in the picture, half its height, how much of it is there. */
  ghost: [number, number, number, number];
}
/** What repeats: the choir every three figures, the columns every three columns. Where their heads are comes from procession.glsl, in picture units. */
const FAR = { speed: 0.19, size: 29, cell: 5, up: 50 },
  NEAR = { speed: 0.52, size: 40, cell: 6, up: 26 },
  fract = (v: number) => v - Math.floor(v),
  h11 = (p: number) => {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  },
  mod3 = (n: number) => ((n % 3) + 3) % 3;
export const head = (id: number) => {
  const w = mod3(id),
    h = h11(w * 13.7 + 2),
    lean = (h - 0.5) * 0.5,
    s = 0.86 + 0.3 * h;
  // the third kind has two heads, and only one of them moves
  return {
    x: ((id + 0.5) * FAR.cell + lean + (w === 2 ? 0.34 * s : 0)) * FAR.size,
    y: 4.12 * s * FAR.size,
    r: (w === 2 ? 0.62 : 0.85) * s * FAR.size,
  };
};
export const face = (id: number, j: number) => {
  const h = h11(mod3(id) * 5.1 + 8),
    y = 1.5 + 2 * j + h;
  return {
    x: ((id + 0.5) * NEAR.cell + 0.5 * (h - 0.5) - 0.16 * Math.sin(y * 0.9 + h * 7) + (j - 0.5) * 0.5) * NEAR.size,
    y: (y - 0.22) * NEAR.size,
    r: 0.44 * NEAR.size,
  };
};
/** Where on the road a face may stand in the smoke, and how long it does. Nothing there asks for a careful look. beside: how far from the middle of the picture, where the light is open behind it. */
export const SMOKE = { at: [1120, 3765], beside: [62, 2], stands: 4.5, up: 138, size: 70 };
export class Haunt {
  private last = -1;
  private turned = new Map<number, number>();
  private open = new Map<number, number>();
  private since = -1;
  private seen = new Set<number>();
  private ghostX = 0;
  constructor(private seed = Math.random()) {}
  private own(id: number, k: number) {
    return h11(id * 7.3 + k * 31 + this.seed * 997);
  }
  /** t: seconds; cam: middle of the picture on the road; x: where he is on it; dir: which way he looks. */
  at(t: number, cam: number, x: number, dir: number): Haunting {
    const dt = this.last < 0 ? 0 : clamp(t - this.last, 0, 0.1),
      stir = new Float32Array(24),
      him = x - cam;
    this.last = t;
    let n = 0;
    const far = cam * FAR.speed,
      f0 = Math.floor((far - 210) / (FAR.cell * FAR.size));
    for (let id = f0; id < f0 + 5 && n < 3; id++) {
      if (this.own(id, 1) > 0.5) continue;
      const q = head(id),
        at = q.x - far;
      if (Math.abs(at) > 230) continue;
      // It only dares to while he looks the other way.
      const was = this.turned.get(id) ?? 0,
        want = clamp((him - at) / 70, -1, 1),
        away = (at - him) * dir < 0,
        now = away ? was + (want - was) * (1 - Math.exp(-dt * 1.1)) : was;
      this.turned.set(id, now);
      stir.set([q.x, q.y, q.r, now], n++ * 4);
    }
    n = 3;
    const near = cam * NEAR.speed,
      n0 = Math.floor((near - 210) / (NEAR.cell * NEAR.size));
    for (let id = n0; id < n0 + 3 && n < 6; id++)
      for (const j of [0, 1]) {
        if (n > 5 || this.own(id * 2 + j, 2) > 0.34) continue;
        const q = face(id, j),
          d = Math.abs(q.x - near - him),
          was = this.open.get(id * 2 + j) ?? 0,
          now = clamp(was + (d < 100 ? 1.1 : -0.3) * dt, 0, 1);
        this.open.set(id * 2 + j, now);
        if (now > 0) stir.set([q.x, q.y, q.r, now * now * (3 - 2 * now) * (1 + 0.05 * Math.sin(t * 17))], n++ * 4);
      }
    // Some of the places have a face in the smoke, once.
    SMOKE.at.forEach((p, i) => {
      if (this.seen.has(i) || Math.abs(x - p) > 20) return;
      this.seen.add(i);
      if (this.own(i, 3) > 0.6) return;
      this.since = t;
      this.ghostX = cam * 0.1 + SMOKE.beside[i];
    });
    const u = this.since < 0 || t < this.since ? 1 : (t - this.since) / SMOKE.stands,
      show = u >= 1 ? 0 : Math.sin(Math.PI * u) ** 1.4;
    return { stir, ghost: [this.ghostX - cam * 0.1, SMOKE.up + 8 * u, SMOKE.size, show] };
  }
}
