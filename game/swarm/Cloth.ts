// The cloth: a fine net that hangs over everything. Only for the eye; no rule reads it. It is lifted by what is under it, a real wave runs through it, and it is torn where something came up.
import type { Crest, Foe, Ring, Spire } from './Horde'; import { CREST } from './Horde';
const { floor, exp, max, min, abs, hypot, sin, sqrt } = Math;
/** Cells across and away, and how wide one is. */ export const NX = 192, NZ = 150, CELL = 3.6; const N = NX * NZ;
export interface Under { foes: Foe[]; spires: Spire[]; crests: Crest[]; rings: Ring[]; /** how wild it is, 0..1 */ storm: number; /** A great face coming up: its middle, how far it has come, how far its mouth is open. */ face?: { x: number; z: number; k: number; open: number } | null; time: number }
export class Cloth {
  /** Per point: height, light, danger, how torn. */ data = new Float32Array(N * 4); /** The first cell, in cells. */ ox = 0; oz = 0; private u = new Float32Array(N); private v = new Float32Array(N); private h = new Float32Array(N); private aim = new Float32Array(N); private glow = new Float32Array(N); private torn = new Float32Array(N); private rose = new Float32Array(N); private tmp = new Float32Array(N); private met = new WeakSet<object>();
  constructor(x: number, z: number) { this.ox = floor(x / CELL - NX / 2); this.oz = floor(z / CELL - NZ / 2); }
  private at(x: number, z: number) { const i = floor(x / CELL) - this.ox, j = floor(z / CELL) - this.oz; return i < 2 || j < 2 || i > NX - 3 || j > NZ - 3 ? -1 : j * NX + i; }
  private shift(x: number, z: number) { const nx = floor(x / CELL - NX / 2), nz = floor(z / CELL - NZ / 2), a = nx - this.ox, b = nz - this.oz; if (abs(a) < 3 && abs(b) < 3) return; this.ox = nx; this.oz = nz; for (const k of ['u', 'v', 'h', 'glow', 'torn', 'rose'] as const) { const s = this[k], t = this.tmp; t.fill(0); for (let j = max(0, -b); j < min(NZ, NZ - b); j++) { const i0 = max(0, -a), i1 = min(NX, NX - a); if (i1 > i0) t.set(s.subarray((j + b) * NX + i0 + a, (j + b) * NX + i1 + a), j * NX + i0); } this[k] = t; this.tmp = s; } }
  /** Strikes it like a drum. */ drum(x: number, z: number, a: number, s = 2) { const c = this.at(x, z); if (c < 0) return; for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const q = c + j * NX + i, d = (i * i + j * j) / (s * s); if (q > 0 && q < N) this.u[q] += a * exp(-d) * (1 - d); } }
  /** Something came through here. */ tear(x: number, z: number, r: number) { this.stamp(x, z, r, (d, c) => { this.torn[c] = max(this.torn[c], min(1, 1.6 * (1 - d))); }); }
  private stamp(x: number, z: number, r: number, f: (d: number, c: number) => void) { const R = r / CELL, X = x / CELL - this.ox, Z = z / CELL - this.oz; for (let j = max(0, floor(Z - R)); j <= min(NZ - 1, Z + R); j++) for (let i = max(0, floor(X - R)); i <= min(NX - 1, X + R); i++) { const d = hypot(i - X, j - Z) / R; if (d < 1) f(d, j * NX + i); } }
  private hill(x: number, z: number, r: number, high: number, sharp = 2) { const a = this.aim; this.stamp(x, z, r, (d, c) => { const h = high * (1 - d) ** sharp * (1 + d); if (h > a[c]) a[c] = h; }); }
  step(x: number, z: number, w: Under) {
    this.shift(x, z); const { u, v, aim, h, glow, torn, rose, data } = this; aim.fill(0);
    for (const s of w.spires) this.hill(s.x, s.z, s.r * 3.2, s.high, 4);
    for (const f of w.foes) { if (f.state === 'up') { if (f.kind === 'ram' && f.act === 'strike') this.tear(f.x, f.z, 14); continue; } const up = f.state === 'rise' ? 1 + max(0, f.t) * f.at * 1.2 : 1, wag = 1 + .15 * sin(w.time * 9 + f.seed * 40), q = up * wag, L = hypot(f.vx, f.vz) || 1; if (f.kind === 'gnaw') this.hill(f.x, f.z, 15, 9.5 * q, 1.6); else if (f.kind === 'stilt') this.hill(f.x, f.z, 20, 25 * q, 2.4); else for (let i = 0; i < 4; i++) this.hill(f.x - f.vx / L * i * 13, f.z - f.vz / L * i * 13, 36 - i * 6, (19 - i * 4) * q, 1.5); const c = this.at(f.x, f.z); if (c >= 0) glow[c] = max(glow[c], f.state === 'rise' ? .9 : f.kind === 'gnaw' ? .16 : .3); }
    for (const r of w.rings) if (!this.met.has(r)) { this.met.add(r); this.drum(r.x, r.z, min(9, 3 + r.reach / 24), 2.2); }
    // The wave itself, twice a step, so that it keeps pace with the rings of the rules.
    for (let n = 0; n < 2; n++) { for (let j = 1; j < NZ - 1; j++) for (let c = j * NX + 1, e = c + NX - 2; c < e; c++) v[c] = (v[c] + .3 * ((u[c - 1] + u[c + 1] + u[c - NX] + u[c + NX]) * .2 + (u[c - NX - 1] + u[c - NX + 1] + u[c + NX - 1] + u[c + NX + 1]) * .05 - u[c])) * .985; for (let c = 0; c < N; c++) u[c] = (u[c] + v[c]) * .996; for (let j = 0; j < NZ; j++) { u[j * NX] = u[j * NX + NX - 1] = 0; } for (let i = 0; i < NX; i++) u[i] = u[N - 1 - i] = 0; }
    const T = w.time, S = w.storm, F = w.face; for (let j = 0, c = 0; j < NZ; j++) for (let i = 0; i < NX; i++, c++) {
      let a = aim[c], r = 0, g = 0; const X = (i + this.ox + .5) * CELL, Z = (j + this.oz + .5) * CELL;
      if (S > 0) a += S * (5 * sin(X * .031 + T * 1.7 + 1.5 * sin(Z * .019 - T * .8)) * sin(Z * .037 - T * 1.3) + 2 * sin(X * .08 - Z * .06 + T * 3.1));
      for (const q of w.crests) { const o = X * q.nx + Z * q.nz - q.d; if (o > -34 && o < 14) { const k = o > 0 ? 1 - o / 14 : (1 + o / 34) ** 2; a += 23 * k; g = max(g, k * .8); if (abs(o) < CREST.half) r = max(r, 1 - abs(o) / CREST.half); } }
      if (F) { const f = face(X - F.x, Z - F.z, F.open) * F.k; if (f) { a = max(a * (1 - F.k), f); } }
      h[c] += (a - h[c]) * (S || F ? .3 : .24); torn[c] = max(0, torn[c] - .012); rose[c] = max(r, rose[c] * .8); glow[c] = max(glow[c] * .93, g, min(1, abs(u[c]) * .55));
      const q = c * 4; data[q] = h[c] + u[c] * 1.5; data[q + 1] = glow[c]; data[q + 2] = rose[c]; data[q + 3] = torn[c];
    }
  }
}
const lump = (x: number, z: number, a: number, b: number, h: number) => { const d = (x / a) ** 2 + (z / b) ** 2; return d < 1 ? h * sqrt(1 - d) : 0; }, join = (a: number, b: number, k: number) => { const q = max(k - abs(a - b), 0) / k; return max(a, b) + q * q * k * .25; }, step = (a: number, b: number, v: number) => { const k = max(0, min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
/** Where its eyes are from its middle. */ export const EYES: [number, number][] = [[-47, -38], [47, -38]]; /** And its mouth. */ export const MOUTH = 62;
const cap = (x: number, y: number, a: number, b: number, c: number, d: number, r0: number, r1: number, h: number) => { const X = c - a, Y = d - b, q = max(0, min(1, ((x - a) * X + (y - b) * Y) / (X * X + Y * Y))), r = r0 + (r1 - r0) * q, D = hypot(x - a - X * q, y - b - Y * q) / r; return D < 1 ? h * (.55 + .45 * r / r0) * sqrt(1 - D * D) : 0; };
/** A face as large as the field, seen from above: a gaunt horned skull under the cloth. Its mouth is at 0, MOUTH. */
export function face(x: number, z: number, open: number): number {
  const X = x / 1.55, Y = -z / 1.55, s = abs(X); if (s > 128 || Y < -130 || Y > 150) return 0; const jaw = open * 26, wide = Y < 6 ? 72 + (Y - 6) * .30 : 72; let f = lump(X, Y - 4, wide, 92, 50);
  // Brows that meet low, cheekbones that stand out, and a narrow jaw.
  f = join(f, cap(s, Y, 6, 27, 62, 50, 11, 9, 82), 9); f = join(f, cap(s, Y, 24, -6, 60, 14, 12, 9, 68), 10); f = join(f, lump(X, Y - 14, 7, 20, 74), 9); f = join(f, lump(X, Y + 78 + jaw, 25, 17, 60), 12); f = join(f, cap(s, Y, 50, 2, 26, -78 - jaw * .6, 9, 7, 52), 12);
  f = join(f, max(cap(s, Y, 40, 62, 88, 84, 17, 12, 66), cap(s, Y, 88, 84, 118, 142, 12, 2, 60)), 7);
  const slant = Y - 23 - .42 * (s - 30), sock = step(1, .3, hypot((s - 30) / 21, slant / 11)), hollow = step(1, .1, hypot((s - 44) / 13, (Y + 26) / 24)), nose = step(1, .3, hypot((s - 5) / 4.5, (Y + 9 + s * .5) / 9)), bite = 5 * abs(X / 8 - floor(X / 8) - .5) * (.4 + open), mouth = step(1.05, .55, hypot(X / (30 + 4 * open), (Y + 40 + jaw * .3) / (4.5 + jaw - bite)));
  const rim = 1 - step(.8, 1, max(s / 128, abs(Y - 10) / 140)); return (f - sock * 52 - hollow * 20 - nose * 38 - mouth * (30 + 95 * open)) * rim;
}
