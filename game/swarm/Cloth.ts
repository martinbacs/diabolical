// The field: a clear skin over the abyss. Only for the eye; no rule reads it. What has not taken shape yet is a wave in it: rings that run inwards and add up or cancel with those of the others.
// The skin is never drawn, only what it does to the light from below (engine/renderer/Fabric.ts). Shortly before a creature takes shape its wave draws together to one place. Only ridges and blows lift the net itself, and where there is nothing at all it falls into a hole.
import { CREST, BURROW, KINDS, KNOT, type Crest, type Foe, type Ring, type Spire } from './Horde';
import { STOMP, adds, type Surf } from './boss/Spider';
const { floor, exp, max, min, abs, hypot, sin, sqrt } = Math;
/** Cells across and away, and how wide one is. */
export const NX = 192,
  NZ = 150,
  CELL = 4.4;
const N = NX * NZ;
/** Light that gathers in rings round a place and lifts nothing. r: how far it reaches, much: 0..1, long: from ring to ring, turn: grows with time and they run inwards, shrinks and they run outwards. */
export interface Ripple {
  x: number;
  z: number;
  r: number;
  much: number;
  long: number;
  turn: number;
}
export interface Under {
  /** Thin waves that run outwards, and the places where two of them cross and stand up. k: 0..1. */
  pulses?: {
    x: number;
    z: number;
    d: number;
    k: number;
  }[];
  /** Rings with gaps in them, see Surf in boss/Spider.ts. */
  surf?: Surf[];
  /** What treads on it: x, z, how wide, how hard 0..1. */
  feet?: number[][];
  /** Waves from elsewhere, such as a boss. */
  waves?: Ripple[];
  foes: Foe[];
  spires: Spire[];
  crests: Crest[];
  rings: Ring[];
  /** how wild it is, 0..1 */
  storm: number;
  /** A great face coming up: its middle, how far it has come, how far its mouth is open. */
  face?: {
    x: number;
    z: number;
    k: number;
    open: number;
  } | null;
  time: number;
}
/** Waves are drawn wider than the rules count them: light bent by long waves flows, by short ones it only glitters. */
const WIDE = 1.55;
export class Cloth {
  /** Per point: height, the waves that are nothing yet (they add up, and cancel), danger, how torn. */
  data = new Float32Array(N * 4);
  /** The first cell, in cells. */
  ox = 0;
  oz = 0;
  private u = new Float32Array(N);
  private v = new Float32Array(N);
  private h = new Float32Array(N);
  private aim = new Float32Array(N);
  private torn = new Float32Array(N);
  /** What has been trodden down, 0 to 255, and only rises again slowly. */
  worn = new Uint8Array(N);
  private spare = new Uint8Array(N);
  private rests = 0;
  private rose = new Float32Array(N);
  private tmp = new Float32Array(N);
  private sum = new Float32Array(N);
  private mask = new Float32Array(N);
  private re = new Float32Array(N);
  private im = new Float32Array(N);
  private key = '';
  private swell = 0;
  private run = new Float32Array(NX * 4);
  private met = new WeakSet<object>();
  constructor(x: number, z: number) {
    this.ox = floor(x / CELL - NX / 2);
    this.oz = floor(z / CELL - NZ / 2);
  }
  private at(x: number, z: number) {
    const i = floor(x / CELL) - this.ox,
      j = floor(z / CELL) - this.oz;
    return i < 2 || j < 2 || i > NX - 3 || j > NZ - 3 ? -1 : j * NX + i;
  }
  private shift(x: number, z: number) {
    const nx = floor(x / CELL - NX / 2),
      nz = floor(z / CELL - NZ / 2),
      a = nx - this.ox,
      b = nz - this.oz;
    if (abs(a) < 3 && abs(b) < 3) return;
    this.ox = nx;
    this.oz = nz;
    for (const k of ['u', 'v', 'h', 'torn', 'rose'] as const) {
      const s = this[k],
        t = this.tmp;
      t.fill(0);
      for (let j = max(0, -b); j < min(NZ, NZ - b); j++) {
        const i0 = max(0, -a),
          i1 = min(NX, NX - a);
        if (i1 > i0) t.set(s.subarray((j + b) * NX + i0 + a, (j + b) * NX + i1 + a), j * NX + i0);
      }
      this[k] = t;
      this.tmp = s;
    }
    {
      const s = this.worn,
        t = this.spare;
      t.fill(0);
      for (let j = max(0, -b); j < min(NZ, NZ - b); j++) {
        const i0 = max(0, -a),
          i1 = min(NX, NX - a);
        if (i1 > i0) t.set(s.subarray((j + b) * NX + i0 + a, (j + b) * NX + i1 + a), j * NX + i0);
      }
      this.worn = t;
      this.spare = s;
    }
  }
  /** Strikes it like a drum. */
  drum(x: number, z: number, a: number, s = 2) {
    const c = this.at(x, z);
    if (c < 0) return;
    for (let j = -6; j <= 6; j++)
      for (let i = -6; i <= 6; i++) {
        const q = c + j * NX + i,
          d = (i * i + j * j) / (s * s);
        if (q > 0 && q < N) this.u[q] += a * exp(-d) * (1 - d);
      }
  }
  /** Something came through here. */
  tear(x: number, z: number, r: number) {
    this.stamp(x, z, r, (d, c) => {
      this.torn[c] = max(this.torn[c], min(1, 1.6 * (1 - d)));
    });
  }
  private stamp(x: number, z: number, r: number, f: (d: number, c: number) => void) {
    const R = r / CELL,
      X = x / CELL - this.ox,
      Z = z / CELL - this.oz;
    for (let j = max(0, floor(Z - R)); j <= min(NZ - 1, Z + R); j++)
      for (let i = max(0, floor(X - R)); i <= min(NX - 1, X + R); i++) {
        const d = sqrt((i - X) * (i - X) + (j - Z) * (j - Z)) / R;
        if (d < 1) f(d, j * NX + i);
      }
  }
  /** Near him the wave of a ram turns evil: the points settle into a horned skull that looks up out of the floor. */
  private skull(x: number, z: number, r: number, much: number) {
    const m = this.mask;
    this.stamp(x, z, r * 1.2, (_d, c) => {
      const v = much * grin(((c % NX) + this.ox + 0.5) * CELL - x, z - (floor(c / NX) + this.oz + 0.5) * CELL, r);
      if (v > m[c]) m[c] = v;
    });
  }
  /** A wave that runs inwards to a place, long units from crest to crest. */
  private packet(x: number, z: number, r: number, much: number, long: number, turn: number) {
    r *= WIDE;
    const s = this.sum,
      K = (2 * Math.PI) / (long * WIDE);
    this.stamp(x, z, r, (d, c) => {
      const e = 1 - d * d;
      s[c] += much * e * e * Math.cos(K * d * r + turn);
    });
  }
  step(x: number, z: number, w: Under) {
    this.shift(x, z);
    const { u, v, aim, h, torn, rose, data } = this,
      sum = this.sum;
    aim.fill(0);
    sum.fill(0);
    this.mask.fill(0);
    const mask = this.mask;
    const knots = w.foes.filter(f => f.kind === 'knot');
    for (const q of w.waves ?? []) this.packet(q.x, q.z, q.r, q.much, q.long, q.turn);
    if (++this.rests % 6 === 0) for (let c = 0; c < N; c++) if (this.worn[c]) this.worn[c]--;
    for (const [X, Z, r, k] of w.feet ?? [])
      this.stamp(X, Z, r, (d, c) => {
        const a = 255 * k * min(1, 2.4 * (1 - d));
        if (a > this.worn[c]) this.worn[c] = a;
      });
    for (const s of w.spires) {
      const X = s.x,
        Z = s.z,
        r = s.r * 3;
      this.stamp(X, Z, r, (d, c) => {
        aim[c] = -s.high * 1.7 * (1 - d) ** 2.2;
      });
    }
    for (const f of w.foes) {
      if (f.state === 'up') {
        if (f.kind === 'ram' && f.act === 'strike') this.tear(f.x, f.z, 14);
        // A hunter that has gone under: the field lies over its shoulders, and where it stops it stands up.
        if (f.dive === 2 || f.dive === 3) {
          const k = f.dive === 3 ? 1 - max(0, f.at) / BURROW.swells : 0;
          this.stamp(f.x, f.z, 24 + 8 * k, (d, c) => {
            aim[c] = max(aim[c], (7 + 9 * k) * (1 - d * d) ** 1.3);
          });
        }
        continue;
      }
      const k = f.state === 'rise' ? min(1, (max(0, f.t) * f.at) / KINDS[f.kind].rise) : 0;
      const close = f.kind !== 'ram' ? 0 : 230 - hypot(f.x - x, f.z - z),
        evil = min(1, max(0, close / 60)) * (1 - k * 0.5);
      if (evil > 0) this.skull(f.x, f.z, 46, evil * (0.62 + 0.16 * sin(w.time * 7 + f.seed * 40) + 0.3 * k));
      if (f.kind === 'ram') {
        const L = hypot(f.vx, f.vz) || 1;
        for (let i = 0; i < 4; i++)
          this.packet(
            f.x - (f.vx / L) * i * 20,
            f.z - (f.vz / L) * i * 20,
            (52 - i * 5) * (1 - 0.6 * k),
            (1 - i * 0.17) * (1 - 0.7 * evil),
            34,
            w.time * 7 - i * 1.4,
          );
      } else if (f.kind === 'knot') this.packet(f.x, f.z, 60 * (1 - 0.6 * k), 1, 30, w.time * 9);
    }
    // A stamped wave is one clean crest with a trough on either side, so two of them add up where they cross. Only there does the skin stand up and turn rose.
    /* The more of them, the quieter each: what matters is where they cross. */ const calm = Math.min(
      1,
      1.15 / Math.sqrt(Math.max(1, (w.pulses?.length ?? 0) / 4)),
    );
    for (const q of w.pulses ?? []) {
      const R = q.d + 24;
      this.stamp(q.x, q.z, R, (d, c) => {
        const o = (d * R - q.d) / 24;
        if (abs(o) >= 1) return;
        const e = (1 - o * o) ** 2;
        sum[c] += calm * 1.5 * q.k * e * Math.cos(o * 4.4);
        aim[c] += calm * 6 * q.k * e;
      });
    }
    for (const r of w.rings)
      if (r.reach > 55 && !this.met.has(r)) {
        /* the small ones die by the hundred, and it would never lie still */ this.met.add(r);
        this.drum(r.x, r.z, min(9, 3 + r.reach / 24), 2.2);
      }
    // The wave itself, twice a step, so that it keeps pace with the rings of the rules.
    for (let n = 0; n < 2; n++) {
      for (let j = 1; j < NZ - 1; j++)
        for (let c = j * NX + 1, e = c + NX - 2; c < e; c++)
          v[c] =
            (v[c] +
              0.3 *
                ((u[c - 1] + u[c + 1] + u[c - NX] + u[c + NX]) * 0.2 +
                  (u[c - NX - 1] + u[c - NX + 1] + u[c + NX - 1] + u[c + NX + 1]) * 0.05 -
                  u[c])) *
            0.985;
      for (let c = 0; c < N; c++) u[c] = (u[c] + v[c]) * 0.996;
      for (let j = 0; j < NZ; j++) {
        u[j * NX] = u[j * NX + NX - 1] = 0;
      }
      for (let i = 0; i < NX; i++) u[i] = u[N - 1 - i] = 0;
    }
    // The waves of the knots stand still in the field and only turn with time, so they are worked out once for each place and each knot.
    const T = w.time,
      S = w.storm,
      F = w.face,
      up = knots.filter(f => f.state === 'up'),
      key = `${this.ox} ${this.oz} ${up.map(f => f.id)}`,
      { re, im } = this;
    if (key !== this.key) {
      this.key = key;
      re.fill(0);
      im.fill(0);
      const much = up.length > 1 ? 0.17 : 0.2,
        K = (2 * Math.PI) / KNOT.long;
      for (const f of up)
        for (let j = 0, c = 0; j < NZ; j++)
          for (let i = 0; i < NX; i++, c++) {
            const X = (i + this.ox + 0.5) * CELL - f.x,
              Z = (j + this.oz + 0.5) * CELL - f.z,
              d = sqrt(X * X + Z * Z),
              k = much * max(0, 1 - d / 420);
            re[c] += k * Math.cos(K * d);
            im[c] += k * sin(K * d);
          }
    }
    // The skull's edge is cut in whole cells. Smoothed twice, or the light would break on every corner of it.
    if (w.foes.some(f => f.kind === 'ram' && f.state !== 'up'))
      for (let n = 0; n < 2; n++)
        for (const q of [1, NX]) {
          const t = this.tmp;
          t.set(mask);
          for (let c = NX; c < N - NX; c++) mask[c] = (t[c - q] + 2 * t[c] + t[c + q]) * 0.25;
        }
    this.swell += ((up.length ? 1 : 0) - this.swell) * 0.05;
    const ct = Math.cos(T * 1.6) * this.swell,
      st = sin(T * 1.6) * this.swell,
      run = this.run,
      crests = w.crests,
      surf = w.surf ?? [];
    if (S > 0)
      for (let i = 0; i < NX; i++) {
        const X = (i + this.ox + 0.5) * CELL;
        run[i * 4] = sin(X * 0.031);
        run[i * 4 + 1] = Math.cos(X * 0.031);
        run[i * 4 + 2] = sin(X * 0.08);
        run[i * 4 + 3] = Math.cos(X * 0.08);
      }
    for (let j = 0, c = 0; j < NZ; j++) {
      const Z = (j + this.oz + 0.5) * CELL,
        p1 = T * 1.7 + 1.5 * sin(Z * 0.019 - T * 0.8),
        z1 = 5 * S * sin(Z * 0.037 - T * 1.3),
        s1 = sin(p1) * z1,
        c1 = Math.cos(p1) * z1,
        p2 = T * 3.1 - Z * 0.06,
        s2 = 2 * S * sin(p2),
        c2 = 2 * S * Math.cos(p2);
      for (let i = 0; i < NX; i++, c++) {
        let a = aim[c],
          r = 0;
        const X = (i + this.ox + 0.5) * CELL;
        if (S > 0) {
          const i4 = i * 4;
          a += run[i4] * c1 + run[i4 + 1] * s1 + run[i4 + 2] * c2 + run[i4 + 3] * s2;
        }
        for (let n = 0; n < surf.length; n++) {
          const q = surf[n],
            A = X - q.x,
            B = Z - q.z,
            o = sqrt(A * A + B * B) - q.d;
          if (o > -26 && o < 13) {
            // Where the two cancel each other the floor only trembles; where they add up it stands like a wall.
            const k = adds(q, X, Z),
              on = min(1, max(0, (k - STOMP.gap + 0.05) / 0.1)),
              top = min(1, max(0, (k - STOMP.peak + 0.05) / 0.06));
            a += (2 + on * (11 + 26 * top)) * (o > 0 ? 1 - o / 13 : (1 + o / 26) ** 2);
            // Rose where he can jump it, white where he can't.
            if (o < 8 && o > -8) r = max(r, on * (1 - abs(o) / 8) * (0.5 + 0.7 * top));
          }
        }
        for (let n = 0; n < crests.length; n++) {
          const q = crests[n];
          let o: number;
          if (q.from) {
            const A = X - q.from[0],
              B = Z - q.from[1];
            o = sqrt(A * A + B * B) - q.d;
          } else o = X * q.nx + Z * q.nz - q.d;
          if (o > -34 && o < 14) {
            const k =
              (o > 0 ? 1 - o / 14 : (1 + o / 34) ** 2) *
              (q.quiet && !q.back ? min(1, (q.d / q.quiet) ** 2) : 1) *
              (q.theirs ? min(1, (q.end - q.d) / 45) : 1);
            a += 23 * k;
            if (o < CREST.half && o > -CREST.half)
              r = max(
                r,
                (1 - abs(o) / CREST.half) *
                  (q.quiet && !q.back && q.d < q.quiet ? 0 : q.theirs ? max(0, min(1, (q.end - q.d - 30) / 20)) : 1),
              );
          }
        }
        if (F) {
          const f = face(X - F.x, Z - F.z, F.open) * F.k;
          if (f) a = max(a * (1 - F.k), f);
        }
        let y = sum[c] + re[c] * ct + im[c] * st;
        y /= 1 + 0.3 * abs(y);
        if (mask[c] > 0) y = y * (1 - mask[c]) + mask[c];
        h[c] += (a - h[c]) * (S || F ? 0.3 : 0.24);
        torn[c] = torn[c] > 0.012 ? torn[c] - 0.012 : 0;
        rose[c] = r > rose[c] * 0.8 ? r : rose[c] * 0.8;
        const q = c * 4;
        data[q] = h[c] + u[c] * 1.5;
        data[q + 1] = y;
        data[q + 2] = rose[c];
        data[q + 3] = torn[c];
      }
    }
  }
}
/** A small horned skull, 1 where it is and 0 in its eyes and between its teeth. r: from its middle to the tip of a horn. */
const grin = (x: number, y: number, r: number) => {
  const s = abs(x) / r,
    Y = y / r;
  if (Y > 0.35 && s > 0.34 && s < 0.92) {
    const t = (Y - 0.35) / 0.7,
      m = 0.46 + 0.3 * t * (1.6 - t);
    return t < 1 && abs(s - m) < 0.15 * (1.15 - t) ? 1 : 0;
  }
  if (Y > 0.5 || Y < -0.95 || s > (Y > -0.1 ? 0.56 : 0.56 + (Y + 0.1) * 0.42)) return 0;
  if (abs(Y - 0.06 - 0.45 * (s - 0.28)) < 0.15 && s > 0.1 && s < 0.46) return 0;
  if (Y < -0.5 && Y > -0.68 && s < 0.22) return 0;
  return 1;
};
const lump = (x: number, z: number, a: number, b: number, h: number) => {
    const d = (x / a) ** 2 + (z / b) ** 2;
    return d < 1 ? h * sqrt(1 - d) : 0;
  },
  join = (a: number, b: number, k: number) => {
    const q = max(k - abs(a - b), 0) / k;
    return max(a, b) + q * q * k * 0.25;
  },
  step = (a: number, b: number, v: number) => {
    const k = max(0, min(1, (v - a) / (b - a)));
    return k * k * (3 - 2 * k);
  };
/** Where its eyes are from its middle. */
export const EYES: [number, number][] = [
  [-47, -38],
  [47, -38],
];
/** And its mouth. */
export const MOUTH = 62;
const cap = (x: number, y: number, a: number, b: number, c: number, d: number, r0: number, r1: number, h: number) => {
  const X = c - a,
    Y = d - b,
    q = max(0, min(1, ((x - a) * X + (y - b) * Y) / (X * X + Y * Y))),
    r = r0 + (r1 - r0) * q,
    D = hypot(x - a - X * q, y - b - Y * q) / r;
  return D < 1 ? h * (0.55 + (0.45 * r) / r0) * sqrt(1 - D * D) : 0;
};
/** A face as large as the field, seen from above: a gaunt horned skull under the cloth. Its mouth is at 0, MOUTH. */
export function face(x: number, z: number, open: number): number {
  const X = x / 1.55,
    Y = -z / 1.55,
    s = abs(X);
  if (s > 128 || Y < -130 || Y > 150) return 0;
  const jaw = open * 26,
    wide = Y < 6 ? 72 + (Y - 6) * 0.3 : 72;
  let f = lump(X, Y - 4, wide, 92, 50);
  // Brows that meet low, cheekbones that stand out, and a narrow jaw.
  f = join(f, cap(s, Y, 6, 27, 62, 50, 11, 9, 82), 9);
  f = join(f, cap(s, Y, 24, -6, 60, 14, 12, 9, 68), 10);
  f = join(f, lump(X, Y - 14, 7, 20, 74), 9);
  f = join(f, lump(X, Y + 78 + jaw, 25, 17, 60), 12);
  f = join(f, cap(s, Y, 50, 2, 26, -78 - jaw * 0.6, 9, 7, 52), 12);
  f = join(f, max(cap(s, Y, 40, 62, 88, 84, 17, 12, 66), cap(s, Y, 88, 84, 118, 142, 12, 2, 60)), 7);
  const slant = Y - 23 - 0.42 * (s - 30),
    sock = step(1, 0.3, hypot((s - 30) / 21, slant / 11)),
    hollow = step(1, 0.1, hypot((s - 44) / 13, (Y + 26) / 24)),
    nose = step(1, 0.3, hypot((s - 5) / 4.5, (Y + 9 + s * 0.5) / 9)),
    bite = 5 * abs(X / 8 - floor(X / 8) - 0.5) * (0.4 + open),
    mouth = step(1.05, 0.55, hypot(X / (30 + 4 * open), (Y + 40 + jaw * 0.3) / (4.5 + jaw - bite)));
  const rim = 1 - step(0.8, 1, max(s / 128, abs(Y - 10) / 140));
  return (f - sock * 52 - hollow * 20 - nose * 38 - mouth * (30 + 95 * open)) * rim;
}
