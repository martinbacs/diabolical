// How the spider stands and moves: eight legs that find their own footing, and where every carved piece of it goes. No rules here. Lengths as carved in tools/spider/shapes.ts, times SIZE.
import type { Bone } from '../../../engine/renderer/Beast';
import { BIRTH, HOLDS, grip, heave, torn } from './birth';
import { FALL, Fall } from './fall';
import { DANCE, DART, DIVE, STAB, STOMP, YOUNG, spike, type Spider } from './Spider';
const { sin, cos, min, max, hypot, PI } = Math;
type V = [number, number, number];
export const FILES = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../../assets/spider/*.bin', { eager: true, query: '?url', import: 'default' }),
  ).map(([p, u]) => [`spider-${p.split('/').pop()!.replace('.bin', '')}`, u]),
);
/** So many pictures of its legs a second. He has 12 to 20. */
const STEPS = 20;
/** One unit of the carving, in the level. */
export const SIZE = 0.56;
const LONG = { upper: 67, lower: 61, blade: 45 };
const to0 = (v: number, dt: number) => v * (1 - min(1, dt * 20)),
  ease = (v: number) => {
    v = max(0, min(1, v));
    return v * v * (3 - 2 * v);
  },
  sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  unit = (a: V): V => {
    const l = hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
/** The same pieces, as they will stand on the way of a lane. */
function moved(
  bones: Bone[],
  s: Spider,
  yaw: number,
  q: { from: [number, number]; to: [number, number]; yaw: number },
  u: number,
  hot = false,
): Bone[] {
  const a = q.yaw - yaw,
    c = cos(a),
    n = sin(a),
    x = q.from[0] + (q.to[0] - q.from[0]) * u,
    z = q.from[1] + (q.to[1] - q.from[1]) * u;
  return bones.map(b => {
    const m = new Float32Array(b.model);
    for (const i of [0, 4, 8]) {
      const X = m[i],
        Z = m[i + 2];
      m[i] = X * c + Z * n;
      m[i + 2] = Z * c - X * n;
    }
    const X = m[12] - s.x,
      Z = m[14] - s.z;
    m[12] = x + X * c + Z * n;
    m[14] = z + Z * c - X * n;
    return { ...b, model: m, hot: hot && b.hot };
  });
}
/** How it dies, for whoever shows it. scream: it rears up on its hind legs, blades flung wide, and trembles; may be held at 1. spent: its legs fold one after the other and its fire goes out. throw: its forelegs hook under him and fling him away; at LETS_GO they let go. gone: only the lines of the waves are left, then nothing. */
export type Pose = 'scream' | 'spent' | 'throw' | 'gone';
export const LETS_GO = 0.55;
interface Foot {
  x: number;
  y: number;
  z: number;
  from: V;
  to: V;
  t: number;
}
/** A piece from a to b, its outside towards out. */
function piece(mesh: keyof typeof LONG, a: V, b: V, out: V, seed: number, hot = false): Bone {
  const d = sub(b, a),
    L = hypot(...d) || 1,
    y = d.map(v => v / L) as V,
    k = out[0] * y[0] + out[1] * y[1] + out[2] * y[2],
    z = unit([out[0] - y[0] * k, out[1] - y[1] * k, out[2] - y[2] * k]),
    x: V = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]],
    S = SIZE,
    l = L / LONG[mesh];
  return {
    mesh: `spider-${mesh}`,
    model: new Float32Array([
      x[0] * S,
      x[1] * S,
      x[2] * S,
      0,
      y[0] * l,
      y[1] * l,
      y[2] * l,
      0,
      z[0] * S,
      z[1] * S,
      z[2] * S,
      0,
      ...a,
      1,
    ]),
    seed,
    hot,
  };
}
export class Body {
  private feet: Foot[] = [];
  /** It lies this low, 0..1; and stands so high over the floor. */
  low = 0;
  high = 0;
  /** How large it is just now: it overshoots when it changes. */
  pop = 1;
  form = 0;
  gape = 0;
  spin = 0;
  private time = 0;
  private yaw = 0;
  /** 0..1: closed. */
  clench = 0;
  private old: { bones: Bone[]; x: number; z: number }[] = [];
  /** How much of its flesh lies open: it shows when shots get through, and more when they bite. */
  raw = 0;
  /** Its legs are drawn in under it, 0..1. */
  private tuck = 0;
  /** The iron it had on. */
  private skin: Bone[] = [];
  /** How far its front is up, radians, and how far its body is lifted. */
  private tilt = 0;
  private lift = 0;
  /** The fire in it, 1..0. */
  fire = 1;
  private pose: { kind: Pose; k: number; at?: [number, number] } | null = null;
  /** Puts it into a pose; k runs 0..1. at: where he is, for the throw. null: it is its own master again. Call it before step(). */
  play(kind: Pose | null, k = 0, at?: [number, number]) {
    this.pose = kind ? { kind, k: max(0, min(1, k)), at } : null;
  }
  /** Feet that touched down in this step. */
  falls: [number, number][] = [];
  private home(s: Spider, i: number): V {
    const e = i < 4 ? 1 : -1,
      k = i % 4,
      a = [1.08, 0.42, -0.3, -0.98][k],
      l = [116, 138, 142, 134][k] * SIZE * (1 - 0.4 * this.tuck),
      X = e * cos(a) * l,
      Z = sin(a) * l - 3,
      n = sin(this.yaw),
      m = cos(this.yaw);
    return [s.x + X * m + Z * n, 0, s.z - X * n + Z * m];
  }
  /** A point of the carving, as it stands now. */
  private spot(s: Spider, y: number, z: number): V {
    const n = sin(this.yaw),
      m = cos(this.yaw),
      c = cos(this.tilt),
      q = sin(this.tilt),
      S = SIZE * this.pop;
    return [s.x + (-n * q * y + n * c * z) * S, this.up + (c * y + q * z) * S, s.z + (-m * q * y + m * c * z) * S];
  }
  /** Where the scream comes from. */
  mouth(s: Spider): V {
    return this.spot(s, 6, 50);
  }
  /** Where its forelegs hold him. */
  hold(s: Spider): V {
    const a = this.feet[0],
      b = this.feet[4];
    return a && b ? [(a.x + b.x) / 2, (a.y + b.y) / 2 + 5, (a.z + b.z) / 2] : [s.x, 0, s.z];
  }
  private act(dt: number, s: Spider) {
    const { kind, k, at } = this.pose!,
      T = this.time,
      q = min(1, dt * 16),
      n = sin(this.yaw),
      m = cos(this.yaw),
      go = (now: number, want: number, r = q) => now + (want - now) * r,
      place = (X: number, Z: number): [number, number] => [s.x + X * m + Z * n, s.z - X * n + Z * m],
      shake = (i: number) => (sin(T * 61 + i * 2.3) + sin(T * 47 + i * 4.1)) * 0.5;
    const up = kind === 'scream' ? ease(k / 0.3) : 0,
      sunk = kind === 'scream' ? 0 : kind === 'spent' ? ease(k) : 1,
      heave = kind === 'throw' ? ease((k - 0.3) / 0.22) * (1 - ease((k - 0.78) / 0.22)) : 0,
      open = kind === 'throw' ? ease((k - 0.48) / 0.16) * (1 - ease((k - 0.85) / 0.15)) : 0,
      hook = kind === 'throw' ? ease(k / 0.28) * (1 - ease((k - 0.84) / 0.16)) : 0;
    this.form = kind === 'gone' ? 1.02 * (1 - ease(k)) : 1.02;
    this.clench = go(this.clench, 0);
    this.high = 0;
    this.gape = go(this.gape, up * (0.85 + 0.15 * shake(9)) + 0.5 * heave);
    this.spin += dt * (up * 22 * (1 - sunk) + 0.3);
    this.fire = kind === 'scream' ? 1 + 0.5 * up : max(0.08, 1 - sunk * 0.92) + 0.5 * heave;
    this.tilt = go(this.tilt, 0.64 * up - 0.3 * sunk - 0.1 * hook + 0.95 * heave) + up * 0.02 * shake(1);
    this.lift = go(this.lift, 30 * up + 30 * heave) + up * 0.5 * shake(3);
    this.low = go(this.low, up > 0 ? 0 : 2.05 * sunk - 1.4 * heave, min(1, dt * 11));
    if (!this.feet.length) return;
    this.feet.forEach((f, i) => {
      const e = i < 4 ? 1 : -1,
        l = i % 4,
        [hx, , hz] = this.home(s, i);
      let x = hx,
        y = 0,
        z = hz;
      // Standing up, only the last two pairs carry it. The blades are flung wide, the second pair claws at the air.
      if (up > 0 && l < 2) {
        const [X, Z] = l ? place(e * 74, 52) : place(e * 104, 30);
        x += (X - x) * up;
        z += (Z - z) * up;
        y = up * (l ? 34 : 92) + up * 3.5 * shake(i * 3);
      } else if (up > 0) {
        const [X, Z] = place(e * (l === 2 ? 92 : 62), l === 2 ? -6 : -58);
        x += (X - x) * up;
        z += (Z - z) * up;
      }
      const fold = kind === 'scream' ? 0 : kind === 'spent' ? ease((k - 0.08 * ((i * 3) % 8)) / 0.4) : 1;
      if (fold > 0) {
        /* some are drawn in under it as a dead spider's are, others lie where they slid */ const [X, Z] = [
          [24, 62],
          [-22, 34],
          [88, 34],
          [-40, 20],
          [92, -22],
          [-96, -8],
          [30, -66],
          [-66, -58],
        ][[0, 4, 1, 5, 2, 6, 3, 7].indexOf(i)].reduce<[number, number]>((_, __, ___, [a, b]) => place(a, b), [0, 0]);
        x += (X - x) * fold;
        z += (Z - z) * fold;
      }
      if (l === 0 && hook > 0) {
        const [ax, az] = at ?? place(0, 46),
          X = e * 11 * m,
          Z = -e * 11 * n,
          back = heave * 20;
        x += (ax + X * (1 + 7 * open) - n * back - x) * hook;
        z += (az + Z * (1 + 7 * open) - m * back - z) * hook;
        y = 3 * hook + 104 * heave;
      }
      const r = l === 0 && kind === 'throw' ? min(1, dt * 34) : q,
        was = f.y;
      f.x = go(f.x, x, r);
      f.y = go(f.y, y, r);
      f.z = go(f.z, z, r);
      if (was > 3 && f.y <= 3 && y === 0) this.falls.push([f.x, f.z]);
      f.t = 9;
    });
  }
  /** 1 while its legs reach up out of the slit, 0 when they carry it again. */
  private arch = 0;
  /** How hard each foot holds the rim of the eye, and where: x, z, 0..1. */
  grips: [number, number, number][] = [];
  /** Out of the eye, legs first. All of it stands in birth.ts; here it gets its bones. */
  private emerge(dt: number, s: Spider, u: number) {
    const T = this.time,
      h = heave(u),
      B = BIRTH,
      open = torn(u) * B.half;
    this.yaw = u < B.lands ? 0 : this.yaw;
    this.form = u < 0 ? 0 : 1.02;
    this.clench = this.tuck = this.raw = 0;
    this.fire = 1.5;
    this.arch = 1 - max(0, min(1, (u - B.out) / 0.3));
    this.low = h.low ?? 0;
    this.tilt = h.tilt + 0.03 * h.strain * sin(T * 47);
    this.lift = 1.6 * h.strain * sin(T * 61);
    this.gape = h.gape;
    this.high = h.y;
    this.spin += dt * (u > B.out ? 9 : 3);
    this.grips = [];
    if (this.feet.length < 8)
      this.feet = Array.from({ length: 8 }, () => ({ x: s.x, y: -60, z: s.z, from: [0, 0, 0], to: [0, 0, 0], t: 9 }));
    this.feet.forEach((f, i) => {
      const e = i < 4 ? 1 : -1,
        k = i % 4,
        at = B.hits[i],
        q = (u - at) / B.reach[k] + 1,
        [X, , Z] = this.home(s, i),
        rim: [number, number] = [s.x + e * (open * 0.9 + [17, 27, 24, 12][k]), s.z + HOLDS[k]];
      f.t = 9;
      if (k === 3 && u < B.out) {
        f.x = s.x + e * 6;
        f.y = -90;
        f.z = s.z - 30;
      } else if (q < 0) {
        f.x = s.x + e * 3;
        f.y = -90;
        f.z = s.z + HOLDS[k] * 0.5;
      }
      // It shoots up out of the slit, hangs there for a moment, feels for the edge, and comes down like an axe.
      else if (q < 1) {
        const up = min(1, q / 0.42),
          fall = max(0, (q - 0.72) / 0.28),
          y0 = k === 3 ? 20 : -60,
          top = [84, 70, 62, 54][k],
          to = k === 3 ? [X, Z] : rim;
        f.y = (y0 + (top - y0) * (1 - (1 - up) ** 3)) * (1 - fall * fall);
        const out = 0.15 + 0.55 * up + 0.3 * fall;
        f.x = s.x + (to[0] - s.x) * out + e * 16 * up * (1 - fall) + 1.5 * sin(T * 50 + i) * up * (1 - fall);
        f.z = s.z + HOLDS[k] * 0.5 + (to[1] - s.z - HOLDS[k] * 0.5) * out;
      } else if (k === 3) {
        f.x = X;
        f.y = 0;
        f.z = Z;
      } else {
        const go = max(0, min(1, (u - B.out - 0.05 * k) / 0.34)),
          w = go * go * (3 - 2 * go);
        f.x = rim[0] + (X - rim[0]) * w;
        f.z = rim[1] + (Z - rim[1]) * w;
        f.y = sin(w * PI) * (30 + 8 * k);
      }
      if (q >= 1 && (u - dt - at) / B.reach[k] + 1 < 1) this.falls.push([f.x, f.z]);
      this.grips.push([f.x, f.z, k === 3 ? 0 : grip(i, u)]);
    });
  }
  /** What is under the floor is only seen through the slit: x, z, how wide and how long it is to either side. Without one everything is seen. */
  hole(s: Spider): number[] {
    return s.act === 'come' && s.birth !== null
      ? [s.x, s.z, max(0.5, torn(s.birth) * BIRTH.half), BIRTH.long]
      : [0, 0, 0, 0];
  }
  step(dt: number, s: Spider, form: number) {
    this.time += dt;
    this.falls = [];
    if (this.pose) {
      this.old = [];
      this.clench = to0(this.clench, dt);
      this.tuck = 0;
      this.act(dt, s);
      return;
    }
    if (s.act === 'come' && s.birth !== null) {
      this.emerge(dt, s, s.birth);
      return;
    }
    const to = (now: number, want: number, q: number) => now + (want - now) * min(1, dt * q),
      a = s.act,
      crouch =
        a === 'change' || a === 'dead' || a === 'reel'
          ? 1
          : a === 'stomp'
            ? 0.45
            : a === 'dart' && s.t < 0
              ? 1
              : a === 'sink'
                ? 1
                : a === 'turn'
                  ? 0.75
                  : a === 'stab'
                    ? 0.2
                    : a === 'stalk'
                      ? 0.55
                      : a === 'feint'
                        ? 0.8
                        : 0;
    // It rages at its web with its blades in the air, and when it has missed it hangs there and tears at what holds it.
    if (a === 'rage') {
      this.tilt += dt * 7 * (0.1 + 0.07 * sin(this.time * 11));
      this.lift += dt * 7 * (7 + 3 * sin(this.time * 15));
    }
    if (a === 'reel' && s.strands.length) {
      this.tilt += 0.03 * sin(this.time * 31);
      this.lift += 0.9 * sin(this.time * 39);
    }
    // It leans over its body slower than it turns its mind.
    const q = s.yaw - this.yaw;
    this.yaw += Math.atan2(sin(q), cos(q)) * min(1, dt * 16);
    this.low = to(this.low, crouch, 13);
    this.form = form;
    this.clench = to(this.clench, s.shut || s.locked ? 1 : 0, 12);
    this.tuck = to(this.tuck, s.locked ? 1 : 0, 9);
    const hold = s.locked ? (s.t - s.shift.back) / (s.shift.blow - s.shift.back) : 0;
    this.tilt = to(this.tilt, 0, 7) + hold * 0.035 * sin(this.time * 71);
    this.lift = to(this.lift, 0, 7) + hold * 1.3 * sin(this.time * 83);
    this.fire = to(this.fire, 1, 6);
    this.raw = to(this.raw, !s.solid || s.shut ? 0 : s.open ? 1 : 0.6, 9);
    if (a === 'stomp' && s.t > STOMP.rears) {
      this.tilt += 0.05 * sin(this.time * 37);
      this.lift += 1.1 * sin(this.time * 42);
    }
    this.gape = to(this.gape, s.open ? 1 : 0.12, 7);
    this.spin += dt * (a === 'change' ? -14 : s.shut ? 0 : a === 'turn' ? (s.back ? -9 : s.ridge?.still ? 0 : 5) : 0.4);
    this.high =
      a === 'rise' && s.t >= 0
        ? sin(min(1, s.t / DIVE.lands) * PI) * 34
        : s.darting || a === 'feint'
          ? 5
          : a === 'play'
            ? DANCE.up * ease(s.t / 0.9)
            : a === 'reel' && s.fell
              ? DANCE.up * (1 - min(1, s.t / 0.4) ** 2)
              : 0;
    const air = this.high > 7 || a === 'rise',
      n = sin(this.yaw),
      m = cos(this.yaw);
    if (!this.feet.length || s.hidden || (a === 'rise' && s.t < 0))
      this.feet = Array.from({ length: 8 }, (_, i) => {
        const [x, , z] = this.home(s, i);
        return { x: s.x + (x - s.x) * 0.5, y: 0, z: s.z + (z - s.z) * 0.5, from: [0, 0, 0], to: [0, 0, 0], t: 9 };
      });
    this.feet.forEach((f, i) => {
      // It stamps with all of them at once, each in its own time.
      if (a === 'stomp') {
        const [x, , z] = this.home(s, i),
          w = this.time * 21 + i * 2.4 + sin(this.time * 3.1 + i) * 0.8,
          up = max(0, sin(w)) ** 0.7,
          k = min(1, dt * 26),
          rear = s.t < STOMP.rears && i % 4 === 0 ? 46 : 0,
          was = f.y;
        f.x += (s.x + (x - s.x) * 0.92 - f.x) * k;
        f.z += (s.z + (z - s.z) * 0.92 - f.z) * k;
        f.y = rear ? f.y + (rear - f.y) * k : up * (i % 4 === 0 ? 46 : 33);
        if (was > 1 && f.y <= 1) this.falls.push([f.x, f.z]);
        f.t = 9;
        return;
      }
      const [x, , z] = this.home(s, i),
        b = s.stabs.find(b => b.leg === i);
      if (b) {
        if (b.t < -STAB.set * 0.6) {
          const k = min(1, dt * 15),
            up = ease(1 + b.t / STAB.wind),
            X = b.x - s.x,
            Z = b.z - s.z;
          f.x += (s.x + X * 0.72 - f.x) * k;
          f.z += (s.z + Z * 0.72 - f.z) * k;
          f.y += (34 + 16 * up - f.y) * k;
        } else {
          const k = b.t >= 0 ? 1 : min(1, (dt / max(dt, -b.t)) * 1.1);
          f.x += (b.x - f.x) * k;
          f.z += (b.z - f.z) * k;
          f.y += (0 - f.y) * k;
        }
        f.t = 9;
        return;
      }
      if ((a === 'rage' || (a === 'lunge' && s.t < 0)) && i % 4 === 0) {
        const e = i < 4 ? 1 : -1,
          k = min(1, dt * 16),
          X = e * (44 + 12 * sin(this.time * 9 + i)),
          Z = 46 + 14 * sin(this.time * 13 + i * 2);
        f.x += (s.x + X * m + Z * n - f.x) * k;
        f.z += (s.z - X * n + Z * m - f.z) * k;
        f.y += (46 + 22 * sin(this.time * 14 + i * 1.7) - f.y) * k;
        f.t = 9;
        return;
      }
      const front = i % 4 === 0;
      if ((a === 'dart' || s.darting || a === 'feint') && front) {
        const e = i < 4 ? 1 : -1,
          k = min(1, dt * (s.t < 0 ? 12 : 40)),
          back = !s.darting,
          X = e * (back ? 34 : 9),
          Z = back ? 26 : DART.ahead + 24;
        f.x += (s.x + X * m + Z * n - f.x) * k;
        f.z += (s.z - X * n + Z * m - f.z) * k;
        f.y += ((back ? 30 : 7) - f.y) * k;
        f.t = 9;
        return;
      }
      // It hangs in its web and plucks: each leg draws back on its own beat and lets go.
      if (a === 'play') {
        const k = min(1, dt * 20),
          w = (((s.beats + i * 0.5) % 2) + 2) % 2,
          pull = ease(w / 1.6) * (w < 1.8 ? 1 : 0);
        f.x += (s.x + (x - s.x) * (1.25 - 0.35 * pull) - f.x) * k;
        f.z += (s.z + (z - s.z) * (1.15 - 0.3 * pull) - f.z) * k;
        f.y += (this.high * 0.55 + 30 * pull - f.y) * k;
        f.t = 9;
        return;
      }
      if (air) {
        const k = min(1, dt * 16);
        f.x += (s.x + (x - s.x) * 1.1 - f.x) * k;
        f.z += (s.z + (z - s.z) * 1.1 - f.z) * k;
        f.y += (this.high * 0.7 - f.y) * k;
        f.t = 9;
        return;
      }
      const off = hypot(x - f.x, z - f.z),
        side = i < 4 ? 0 : 4,
        busy = this.feet[side + ((i + 1) % 4)].t < 0.6 || this.feet[(i + 4) % 8].t < 0.6;
      if (f.y > 0 && f.t >= 1) {
        f.from = [f.x, f.y, f.z];
        f.to = [x, 0, z];
        f.t = 0.3;
      } else if (f.t >= 1 && off > 11 && (!busy || off > 45)) {
        f.from = [f.x, 0, f.z];
        f.to = [x + (x - f.x) * 0.7, 0, z + (z - f.z) * 0.7];
        f.t = 0;
      }
      if (f.t < 1) {
        f.t += dt / (s.darting ? 0.07 : 0.12);
        const k = ease(f.t);
        f.x = f.from[0] + (f.to[0] - f.from[0]) * k;
        f.z = f.from[2] + (f.to[2] - f.from[2]) * k;
        f.y = f.t >= 1 ? 0 : f.from[1] * (1 - k) + sin(k * PI) * 17;
        if (f.t >= 1) this.falls.push([f.x, f.z]);
      }
    });
    if (s.locked) this.skin = this.bones(s);
    this.old.unshift({ bones: s.darting ? this.bones(s) : [], x: s.x, z: s.z });
    this.old.length = min(this.old.length, 9);
  }
  /** Where its feet stand, x and z one after the other. */
  get soles() {
    return this.feet.flatMap(f => [f.x, f.z]);
  }
  /** What it was, along the way it is dragged back. */
  pasts(s: Spider) {
    const at = s.pasts;
    if (!at.length) return [];
    const now = this.bones(s).filter(b => b.seed !== 30),
      a = min(1, s.t / 0.3);
    return at.map(([x, z, yaw], i) => ({
      bones: moved(now, s, this.yaw, { from: [x, z], to: [x, z], yaw }, 0),
      k: a * (i ? 1.1 : 1.9),
    }));
  }
  /** Its iron, flying off in pieces, until the waves have it. u: seconds since it broke. */
  husk(s: Spider, u: number): Bone[] {
    if (u < 0 || u > 0.95 || !this.skin.length) return [];
    const y0 = 16,
      v = 1 - Math.exp(-u * 3.4);
    return this.skin.map((b, i) => {
      const m = new Float32Array(b.model),
        X = m[12] - s.x,
        Y = m[13] - y0,
        Z = m[14] - s.z,
        d = hypot(X, Y, Z) || 1,
        far = v * (70 + 46 * sin(i * 2.7)),
        a = v * (1.6 + sin(i * 4.3)) * (i % 2 ? 1 : -1),
        c = cos(a),
        q = sin(a);
      for (const j of [0, 4, 8]) {
        const x = m[j],
          y = m[j + 1];
        m[j] = x * c - y * q;
        m[j + 1] = x * q + y * c;
      }
      const out = d < 6 ? [cos(i * 2.4), 0.6, sin(i * 2.4)] : [X / d, Y / d, Z / d];
      m[12] += out[0] * far;
      m[13] = max(2, m[13] + out[1] * far * 0.6 + 62 * u - 150 * u * u);
      m[14] += out[2] * far;
      return { ...b, model: m, hot: false, shut: 1, black: 0, form: 1.02 * (1 - ease((u - 0.3) / 0.6)) };
    });
  }
  /** Its young, all drawn of a piece. */
  young(s: Spider): Bone[] {
    return s.young.map((y, i) => {
      const a = y.act,
        hop = a === 'leap' ? sin(min(1, y.t / YOUNG.lasts) * PI) * 9 : a === 'coil' ? -1.5 : 0,
        k = 0.78 * (a === 'coil' ? 1 + 0.07 * sin(this.time * 60) : 1),
        n = sin(y.yaw) * k,
        m = cos(y.yaw) * k,
        run = a === 'run' ? Math.floor(this.time * 15 + i) % 2 : a === 'leap' ? 1 : 0;
      return {
        mesh: `spider-young-${run ? 'b' : 'a'}`,
        model: new Float32Array([m, 0, -n, 0, 0, k, 0, 0, n, 0, m, 0, y.x, hop, y.z, 1]),
        seed: i,
        hot: a === 'leap',
        form: a === 'rise' ? y.t / YOUNG.rises : 1.02,
        flash: y.flash,
      };
    });
  }
  /** How high its body is. */
  get up() {
    return (40 + sin(this.time * 2.1) * 1.8 - this.low * 17) * SIZE * this.pop + this.high + this.lift;
  }
  /** The other places it stands in, while its world and his lie over each other. */
  doubles(s: Spider, at: [number, number, number][]) {
    if (!at.length) return [];
    const now = this.bones(s).filter(b => b.seed !== 30);
    return at.map(([x, z, k], i) => ({
      bones: moved(
        now,
        s,
        this.yaw,
        { from: [s.x + x, s.z + z], to: [s.x + x, s.z + z], yaw: this.yaw + (i - 1) * 0.12 },
        0,
      ),
      k,
      pale: i === 2,
    }));
  }
  /** Its own place a moment ago, while it darts. */
  ghosts(s: Spider) {
    return s.darting
      ? [7, 3].map((i, n) => ({ bones: this.old[i]?.bones ?? [], k: [0.12, 0.26][n] })).filter(g => g.bones.length)
      : [];
  }
  private shown: { bones: Bone[]; x: number; z: number; t: number; act: string } | null = null;
  /** Its pose as one sees it: its legs change picture STEPS times a second, nearly as his do. Where it is stays smooth, and what burns does so at once. */
  posed(s: Spider): Bone[] {
    const now = this.bones(s),
      old = this.shown,
      since = old ? this.time - old.t : -1;
    if (!old || old.act !== s.act || old.bones.length !== now.length || since < 0 || since >= 1 / STEPS - 0.001) {
      this.shown = { bones: now, x: s.x, z: s.z, t: this.time, act: s.act };
      return now;
    }
    return old.bones.map((b, i) => {
      const model = new Float32Array(b.model);
      model[12] += s.x - old.x;
      model[14] += s.z - old.z;
      return { ...now[i], mesh: b.mesh, model };
    });
  }
  private ruin: Fall | null = null;
  /** Its heavy pieces, once what held it has let go. ending: seconds since its last hit. */
  fallen(s: Spider, ending: number): Bone[] | null {
    if (s.act !== 'dead' || ending < FALL.gives) {
      this.ruin = null;
      return null;
    }
    this.ruin ??= new Fall(this.bones(s), s.x, s.z, this.yaw);
    return this.ruin.bones(ending);
  }
  bones(s: Spider): Bone[] {
    const o: Bone[] = [],
      S = SIZE * this.pop,
      T = this.time,
      up = this.up,
      n = sin(this.yaw),
      m = cos(this.yaw),
      tip = this.low * 0.1 - this.high * 0.006 + (s.act === 'turn' ? -0.16 : 0) + this.tilt,
      ct = cos(tip),
      st = sin(tip),
      R: V = [m, 0, -n],
      U: V = [-n * st, ct, -m * st],
      F: V = [n * ct, st, m * ct],
      M = (x: V, y: V, z: V, at: V) =>
        new Float32Array([...x.map(v => v * S), 0, ...y.map(v => v * S), 0, ...z.map(v => v * S), 0, ...at, 1]);
    o.push({
      mesh: ['spider-body', 'spider-torn', 'spider-bare'][s.phase],
      model: M(R, U, F, [s.x, up, s.z]),
      seed: 0,
      raw: s.phase === 2 ? 2 : 1,
    }); // One ring, then two, then three that turn within each other round the fire in its ribs. Closed, they lie still and flat round it.
    const ring = (tilt: number, lean: number, spin: number, k: number, y: number, z: number) => {
        const c = cos(tilt),
          q = sin(tilt),
          g = cos(lean),
          h = sin(lean),
          X = R.map((v, i) => v * g + U[i] * h) as V,
          W = R.map((v, i) => -v * h + U[i] * g) as V,
          Y = W.map((v, i) => v * c + F[i] * q) as V,
          Z = W.map((v, i) => -v * q + F[i] * c) as V,
          a = cos(spin) * k,
          b = sin(spin) * k;
        o.push({
          mesh: 'spider-ring',
          model: M(
            X.map((v, i) => v * a - Z[i] * b) as V,
            Y.map(v => v * k) as V,
            X.map((v, i) => v * b + Z[i] * a) as V,
            [s.x + (U[0] * y - F[0] * z) * S, up + (U[1] * y - F[1] * z) * S, s.z + (U[2] * y - F[2] * z) * S],
          ),
          seed: 0,
        });
      },
      w = this.clench,
      t = (a: number, b: number) => a + (b - a) * w;
    if (s.phase < 2) ring(t(1.02, 0.12), 0, this.spin, t(1, 1.16), t(40, 10), t(26, 20));
    if (s.phase === 1) ring(t(1.45, -0.12), t(0.35, 0), -this.spin * 1.3, t(0.86, 1.34), t(34, 4), t(58, 20));
    if (s.phase === 2) {
      ring(t(1.5 + 0.25 * sin(this.spin * 0.5), 0.1), 0, this.spin, t(1.02, 1.16), t(26, 10), t(50, 20));
      ring(t(this.spin * 0.6, -0.1), 0, this.spin * 0.5, t(0.84, 1.3), t(26, 4), t(50, 20));
      ring(0.3, t(this.spin * 0.45, 0), -this.spin, t(0.68, 1), t(26, 16), t(50, 20));
    }
    this.feet.forEach((f, i) => {
      const e = i < 4 ? 1 : -1,
        k = i % 4,
        hx = e * [19, 25, 25, 18][k] * S,
        hz = [20, 7, -10, -24][k] * S,
        h: V = [s.x + hx * m + hz * n, up + 1, s.z - hx * n + hz * m],
        X = f.x - h[0],
        Z = f.z - h[2],
        L = hypot(X, Z) || 1,
        w = (k < 2 ? 5 : -5) * e,
        sx = (Z / L) * w,
        sz = (-X / L) * w,
        tw = sin(T * 1.9 + i * 2.1) * 1.4,
        stab = s.stabs.some(b => b.leg === i),
        hot =
          ((s.darting || s.act === 'lunge') && k === 0) ||
          s.stabs.some(b => b.leg === i && b.t > -STAB.set * 0.4 && b.t < 0.09) ||
          (s.act === 'rise' && s.t >= 0 && s.t < DIVE.hurts),
        knee: V = [
          h[0] + X * 0.47 + sx,
          up + (44 + this.low * 26) * S + f.y * 0.45 + tw + (stab ? 8 : 0),
          h[2] + Z * 0.47 + sz,
        ],
        ankle: V = [h[0] + X * 0.87 + sx * 0.6, 40 * S + f.y * 1.05 + this.low * 4, h[2] + Z * 0.87 + sz * 0.6],
        foot: V = [f.x, f.y - 1.5, f.z];
      if ((s.act === 'dart' || s.darting || s.act === 'feint') && k === 0) {
        ankle[0] = h[0] + X * 0.55 + sx * 2.4;
        ankle[1] = f.y + 9;
        ankle[2] = h[2] + Z * 0.55 + sz * 2.4;
        knee[1] -= 5;
      }
      // Out of the slit: its knee stands over the middle of it, and the blade comes down over the rim.
      const b = this.arch * (s.act === 'come' && s.birth !== null ? 1 : 0);
      if (b > 0 && f.y > -60) {
        const top = [66, 62, 56, 50][k],
          X = s.x + e * 5,
          lift = max(0, f.y),
          K: V = [X + (f.x - X) * 0.52 + e * 4, top + lift * 0.75, s.z + hz * 0.3 + (f.z - s.z) * 0.6],
          A: V = [X + (f.x - X) * 1.0 + e * 7, 32 + lift * 0.96, f.z - (f.z - s.z) * 0.1];
        for (const j of [0, 1, 2]) {
          knee[j] += (K[j] - knee[j]) * b;
          ankle[j] += (A[j] - ankle[j]) * b;
        }
      }
      const u = unit(sub(knee, h)),
        v = unit(sub(knee, ankle)),
        out = unit([u[0] + v[0], u[1] + v[1], u[2] + v[2]]);
      o.push(
        piece('upper', h, knee, out, i + 1),
        piece('lower', knee, ankle, out, i + 9),
        piece('blade', ankle, foot, out, i + 17, hot),
      );
    });
    // What its legs left in the floor comes up again, point first.
    for (const h of s.holes) {
      const k = spike(h);
      if (k > 0) o.push(piece('blade', [h.x, -30 + 32 * k, h.z], [h.x, 2 + 34 * k, h.z], [0, 0, 1], 30, k === 1));
    }
    return o;
  }
}
