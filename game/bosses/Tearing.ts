// The Saint's last body is made of his own hall. He tears it down around the two of them, one piece after the other and quicker each time, and the bones fly into him.
// Then it is dark and nearly silent, one heartbeat, and the new body is there. The hall stays stripped for the rest of the fight.
// Only looks: the rules know nothing but how long it takes.
import { clamp, ease } from '../combat';
import { Limbs } from '../player/Limbs';
import { drawForm, FORMS } from './PelvicSaint';

/** What he tears loose, in this order. x, y, w, h: where it hangs, on the stage. side: with which hand. The shader knows them by their number, see stripped.glsl. */
export const TEARS = [
  { at: 0.55, side: -1, x: -108, y: 122, w: 28, h: 28 },
  { at: 1.25, side: 1, x: 108, y: 122, w: 28, h: 28 },
  { at: 1.8, side: -1, x: -108, y: 183, w: 28, h: 33 },
  { at: 2.22, side: 1, x: 108, y: 183, w: 28, h: 33 },
  { at: 2.55, side: -1, x: -108, y: 72, w: 28, h: 22 },
  { at: 2.8, side: 1, x: 108, y: 72, w: 28, h: 22 },
  { at: 2.99, side: -1, x: -62, y: 120, w: 20, h: 60 },
  { at: 3.14, side: 1, x: 62, y: 120, w: 20, h: 60 },
  { at: 3.26, side: -1, x: -42, y: 194, w: 42, h: 24 },
  { at: 3.35, side: 1, x: 42, y: 194, w: 42, h: 24 },
];
/** When it goes dark, when the new body is there, and how long all of it takes. */
export const DARK = 3.85,
  BLOW = DARK + 0.8,
  LASTS = BLOW + 1.7;
/** How long a piece of the hall takes to come off once he pulls. */
const OFF = 0.16;
interface Bone {
  from: [number, number];
  half: number;
  t0: number;
  takes: number;
  to: [number, number, number];
  over: [number, number];
  spin: number;
  seed: number;
}
const hash = (n: number) => {
  const q = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return q - Math.floor(q);
};
export class Tearing {
  t = 0;
  private was = 0;
  private bones: Bone[] = [];
  /** 12 numbers each, see bone.vert.glsl. */
  readonly data: Float32Array;
  n = 0;
  constructor() {
    // Where they go: along the ribs and the thorns of the body he is going to have.
    const body = new Limbs();
    drawForm(body, { ...FORMS[2], open: 1.2 }, 0, 0, 31, 0);
    let id = 0;
    for (const q of TEARS) {
      const size = 11,
        nx = Math.round((q.w * 2) / (size * 1.25)),
        ny = Math.round((q.h * 2) / (size * 1.25));
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const a = hash(++id),
            b = hash(id + 500),
            c = hash(id + 900),
            x = q.x - q.w + ((i + 0.5 + (a - 0.5) * 0.5) * q.w * 2) / nx,
            y = q.y - q.h + ((j + 0.5 + (b - 0.5) * 0.5) * q.h * 2) / ny,
            /* each goes to his side of him, so that they don't cross */ left = Array.from(
              { length: body.n },
              (_, k) => k,
            ).filter(k => body.data[k * 12] * q.side > -6),
            k = left[Math.floor(c * left.length)] * 12,
            d = body.data,
            u = hash(id + 1300),
            tx = d[k] + (d[k + 4] - d[k]) * u,
            ty = d[k + 1] + (d[k + 5] - d[k + 1]) * u,
            angle = Math.atan2(d[k + 5] - d[k + 1], d[k + 4] - d[k]);
          this.bones.push({
            from: [x, y],
            half: size * (0.8 + 0.5 * a),
            t0: q.at + 0.1 * b + (0.14 * Math.abs(y - q.y)) / q.h,
            takes: (0.95 - 0.1 * q.at) * (0.85 + 0.4 * c),
            to: [tx, ty, angle],
            over: [x * (1.02 + 0.12 * b) * 0.9, y + 26 + 40 * (a - 0.3)],
            spin: (a - 0.5) * 9,
            seed: id % 97,
          });
        }
    }
    this.data = new Float32Array(this.bones.length * 12);
  }
  /** The hall as he has left it. */
  static done() {
    const q = new Tearing();
    q.t = q.was = LASTS;
    return q;
  }
  /** True in the step where this moment passes. */
  past(at: number) {
    return this.was < at && this.t >= at;
  }
  step(dt: number) {
    this.was = this.t;
    this.t += dt;
  }
  get over() {
    return this.t >= LASTS;
  }
  /** How far each piece of the hall is gone. */
  get torn(): number[] {
    return TEARS.map(q => clamp((this.t - q.at) / 0.3, 0, 1));
  }
  /** How dark the hall has become. */
  get bare() {
    return TEARS.reduce((a, q) => a + ease((this.t - q.at) / 0.4), 0) / TEARS.length;
  }
  /** How hard his heart burns with the last pull. */
  get pull() {
    return TEARS.reduce((a, q) => Math.max(a, this.t < q.at ? 0 : Math.exp(-(this.t - q.at) * 5)), 0);
  }
  /** Where his hand is: out at the bones, then back with them. side: -1, 1. x, y: where it would be otherwise. */
  hand(side: number, x: number, y: number): [number, number] {
    for (const q of TEARS) {
      if (q.side !== side) continue;
      const out = ease((this.t - q.at + 0.5) / 0.38),
        back = ease((this.t - q.at) / 0.16),
        home = ease((this.t - q.at - 0.25) / 0.5);
      if (this.t > q.at + 0.25 && TEARS.some(o => o.side === side && o.at > q.at && this.t > o.at - 0.5)) continue;
      if (this.t < q.at - 0.5) break;
      const gx = clamp(q.x, -112, 112),
        gy = clamp(q.y - 66, 0, 105),
        px = gx + (side * 46 - gx) * back + 1.5 * Math.sin(this.t * 60) * out * (1 - back),
        py = gy + (58 - gy) * back,
        k = out * (1 - home);
      return [x + (px - x) * k, y + (py - y) * k];
    }
    return [x, y];
  }
  /** All that is in the air or already hangs on him. x, y: the middle of his body now. */
  draw(x: number, y: number) {
    this.n = 0;
    const d = this.data;
    if (this.t > BLOW + 0.03) return this;
    for (const b of this.bones) {
      const u = this.t - b.t0;
      if (u < 0) continue;
      const loose = clamp(u / OFF, 0, 1),
        k = clamp((u - OFF) / b.takes, 0, 1),
        e = k * k * (1.6 - 0.6 * k),
        X = x + b.to[0],
        Y = y + b.to[1],
        i = 1 - e,
        px = i * i * b.from[0] + 2 * i * e * b.over[0] + e * e * X,
        py = i * i * (b.from[1] - 5 * loose) + 2 * i * e * b.over[1] + e * e * Y,
        angle = b.spin * e * (1 - e) * 2 + b.to[2] * e * e,
        size = b.half * (1 - 0.48 * e);
      d.set(
        [
          px + loose * (1 - k) * Math.sin(u * 50 + b.seed) * 0.8,
          py,
          angle,
          size,
          ...b.from,
          b.half,
          -40 + 75 * Math.sin(Math.PI * Math.min(1, e * 1.1)) + 10 * e,
          /* turning over in the air */ Math.cos(Math.PI * 2 * e * (1 - e) * 2 * (b.seed % 2 ? 1 : 0.5)),
          e,
          b.seed,
          0,
        ],
        this.n++ * 12,
      );
    }
    return this;
  }
}
