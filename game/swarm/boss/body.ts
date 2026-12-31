// How the spider stands and moves: eight legs that find their own footing, and where every carved piece of it goes. No rules here. Lengths as carved in tools/spider/shapes.ts, times SIZE.
import type { Bone } from '../../../engine/renderer/Beast'; import { DART, DIVE, STAB, spike, type Spider } from './Spider';
const { sin, cos, min, max, hypot, PI } = Math; type V = [number, number, number];
export const FILES = Object.fromEntries(Object.entries(import.meta.glob<string>('../../../assets/spider/*.bin', { eager: true, query: '?url', import: 'default' })).map(([p, u]) => [`spider-${p.split('/').pop()!.replace('.bin', '')}`, u]));
/** One unit of the carving, in the level. */ export const SIZE = .56; const LONG = { upper: 67, lower: 61, blade: 45 };
const ease = (v: number) => { v = max(0, min(1, v)); return v * v * (3 - 2 * v); }, sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a: V): V => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
interface Foot { x: number; y: number; z: number; from: V; to: V; t: number }
/** A piece from a to b, its outside towards out. */
function piece(mesh: keyof typeof LONG, a: V, b: V, out: V, seed: number, hot = false): Bone { const d = sub(b, a), L = hypot(...d) || 1, y = d.map(v => v / L) as V, k = out[0] * y[0] + out[1] * y[1] + out[2] * y[2], z = unit([out[0] - y[0] * k, out[1] - y[1] * k, out[2] - y[2] * k]), x: V = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]], S = SIZE, l = L / LONG[mesh]; return { mesh: `spider-${mesh}`, model: new Float32Array([x[0] * S, x[1] * S, x[2] * S, 0, y[0] * l, y[1] * l, y[2] * l, 0, z[0] * S, z[1] * S, z[2] * S, 0, ...a, 1]), seed, hot }; }
export class Body {
  private feet: Foot[] = []; /** It lies this low, 0..1; and stands so high over the floor. */ low = 0; high = 0; form = 0; gape = 0; spin = 0; private time = 0; private yaw = 0; private old: { bones: Bone[]; x: number; z: number }[] = [];
  /** Feet that touched down in this step. */ falls: [number, number][] = [];
  private home(s: Spider, i: number): V { const e = i < 4 ? 1 : -1, k = i % 4, a = [1.08, .42, -.30, -.98][k], l = [116, 138, 142, 134][k] * SIZE, X = e * cos(a) * l, Z = sin(a) * l - 3, n = sin(this.yaw), m = cos(this.yaw); return [s.x + X * m + Z * n, 0, s.z - X * n + Z * m]; }
  step(dt: number, s: Spider, form: number) {
    this.time += dt; this.falls = []; const to = (now: number, want: number, q: number) => now + (want - now) * min(1, dt * q), a = s.act, crouch = a === 'dart' && s.t < 0 ? 1 : a === 'sink' ? 1 : a === 'turn' ? .75 : a === 'stab' ? .2 : 0;
    // It leans over its body slower than it turns its mind.
    const q = s.yaw - this.yaw; this.yaw += Math.atan2(sin(q), cos(q)) * min(1, dt * 16); this.low = to(this.low, crouch, 13); this.form = form; this.gape = to(this.gape, s.open ? 1 : .12, 7); this.spin += dt * (a === 'turn' ? s.back ? -9 : s.ridge?.still ? 0 : 5 : .4);
    this.high = a === 'rise' && s.t >= 0 ? sin(min(1, s.t / DIVE.lands) * PI) * 34 : s.darting ? 5 : 0; const air = this.high > 7 || a === 'rise', n = sin(this.yaw), m = cos(this.yaw);
    if (!this.feet.length || (a === 'rise' && s.t < 0)) this.feet = Array.from({ length: 8 }, (_, i) => { const [x, , z] = this.home(s, i); return { x: s.x + (x - s.x) * .5, y: 0, z: s.z + (z - s.z) * .5, from: [0, 0, 0], to: [0, 0, 0], t: 9 }; });
    this.feet.forEach((f, i) => {
      const [x, , z] = this.home(s, i), b = s.stabs.find(b => b.leg === i); if (b) { if (b.t < -STAB.set * .6) { const k = min(1, dt * 15), up = ease(1 + b.t / STAB.wind), X = b.x - s.x, Z = b.z - s.z; f.x += (s.x + X * .72 - f.x) * k; f.z += (s.z + Z * .72 - f.z) * k; f.y += (34 + 16 * up - f.y) * k; } else { const k = b.t >= 0 ? 1 : min(1, dt / max(dt, -b.t) * 1.1); f.x += (b.x - f.x) * k; f.z += (b.z - f.z) * k; f.y += (0 - f.y) * k; } f.t = 9; return; }
      const front = i % 4 === 0; if (a === 'dart' && front) { const e = i < 4 ? 1 : -1, k = min(1, dt * (s.t < 0 ? 12 : 40)), back = s.t < 0, X = e * (back ? 34 : 9), Z = back ? 26 : DART.ahead + 24; f.x += (s.x + X * m + Z * n - f.x) * k; f.z += (s.z - X * n + Z * m - f.z) * k; f.y += ((back ? 30 : 7) - f.y) * k; f.t = 9; return; }
      if (air) { const k = min(1, dt * 16); f.x += (s.x + (x - s.x) * 1.1 - f.x) * k; f.z += (s.z + (z - s.z) * 1.1 - f.z) * k; f.y += (this.high * .7 - f.y) * k; f.t = 9; return; }
      const off = hypot(x - f.x, z - f.z), side = i < 4 ? 0 : 4, busy = this.feet[side + (i + 1) % 4].t < .6 || this.feet[(i + 4) % 8].t < .6; if (f.y > 0 && f.t >= 1) { f.from = [f.x, f.y, f.z]; f.to = [x, 0, z]; f.t = .3; } else if (f.t >= 1 && off > 11 && (!busy || off > 45)) { f.from = [f.x, 0, f.z]; f.to = [x + (x - f.x) * .7, 0, z + (z - f.z) * .7]; f.t = 0; }
      if (f.t < 1) { f.t += dt / (s.darting ? .07 : .12); const k = ease(f.t); f.x = f.from[0] + (f.to[0] - f.from[0]) * k; f.z = f.from[2] + (f.to[2] - f.from[2]) * k; f.y = f.t >= 1 ? 0 : f.from[1] * (1 - k) + sin(k * PI) * 17; if (f.t >= 1) this.falls.push([f.x, f.z]); }
    });
    this.old.unshift({ bones: s.darting ? this.bones(s) : [], x: s.x, z: s.z }); this.old.length = min(this.old.length, 9);
  }
  /** How high its body is. */ get up() { return (40 + sin(this.time * 2.1) * 1.8 - this.low * 17) * SIZE + this.high; }
  /** Its own place a moment ago, while it darts. */ ghosts(s: Spider) { return s.darting ? [7, 3].map((i, n) => ({ bones: this.old[i]?.bones ?? [], k: [.22, .42][n] })).filter(g => g.bones.length) : []; }
  bones(s: Spider): Bone[] {
    const o: Bone[] = [], S = SIZE, T = this.time, up = this.up, n = sin(this.yaw), m = cos(this.yaw), tip = (this.low * .10 - this.high * .006) + (s.act === 'turn' ? -.16 : 0), ct = cos(tip), st = sin(tip), R: V = [m, 0, -n], U: V = [-n * st, ct, -m * st], F: V = [n * ct, st, m * ct], M = (x: V, y: V, z: V, at: V) => new Float32Array([...x.map(v => v * S), 0, ...y.map(v => v * S), 0, ...z.map(v => v * S), 0, ...at, 1]);
    o.push({ mesh: 'spider-body', model: M(R, U, F, [s.x, up, s.z]), seed: 0 }); const c = cos(1.02), q = sin(1.02), Y = U.map((v, i) => v * c + F[i] * q) as V, Z = U.map((v, i) => -v * q + F[i] * c) as V, a = cos(this.spin), b = sin(this.spin); o.push({ mesh: 'spider-ring', model: M(R.map((v, i) => v * a - Z[i] * b) as V, Y, R.map((v, i) => v * b + Z[i] * a) as V, [s.x + (U[0] * 40 - F[0] * 26) * S, up + (U[1] * 40 - F[1] * 26) * S, s.z + (U[2] * 40 - F[2] * 26) * S]), seed: 0 });
    this.feet.forEach((f, i) => {
      const e = i < 4 ? 1 : -1, k = i % 4, hx = e * [19, 25, 25, 18][k] * S, hz = [20, 7, -10, -24][k] * S, h: V = [s.x + hx * m + hz * n, up + 1, s.z - hx * n + hz * m], X = f.x - h[0], Z = f.z - h[2], L = hypot(X, Z) || 1, w = (k < 2 ? 5 : -5) * e, sx = Z / L * w, sz = -X / L * w, tw = sin(T * 1.9 + i * 2.1) * 1.4, stab = s.stabs.some(b => b.leg === i), hot = s.darting && k === 0 || s.stabs.some(b => b.leg === i && b.t > -STAB.set * .4 && b.t < .09) || s.act === 'rise' && s.t >= 0 && s.t < DIVE.hurts, knee: V = [h[0] + X * .47 + sx, up + (44 + this.low * 26) * S + f.y * .45 + tw + (stab ? 8 : 0), h[2] + Z * .47 + sz], ankle: V = [h[0] + X * .87 + sx * .6, 40 * S + f.y * 1.05 + this.low * 4, h[2] + Z * .87 + sz * .6], foot: V = [f.x, f.y - 1.5, f.z];
      if (s.act === 'dart' && k === 0) { ankle[0] = h[0] + X * .55 + sx * 2.4; ankle[1] = f.y + 9; ankle[2] = h[2] + Z * .55 + sz * 2.4; knee[1] -= 5; } const u = unit(sub(knee, h)), v = unit(sub(knee, ankle)), out = unit([u[0] + v[0], u[1] + v[1], u[2] + v[2]]); o.push(piece('upper', h, knee, out, i + 1), piece('lower', knee, ankle, out, i + 9), piece('blade', ankle, foot, out, i + 17, hot));
    });
    // What its legs left in the floor comes up again, point first.
    for (const h of s.holes) { const k = spike(h); if (k > 0) o.push(piece('blade', [h.x, -30 + 32 * k, h.z], [h.x, 2 + 34 * k, h.z], [0, 0, 1], 30, k === 1)); } return o;
  }
}
