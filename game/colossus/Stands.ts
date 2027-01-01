// Between the head's second and last form the giant stands up, for the first time. Only looks, in seconds since the last hit: the rules wait, and nothing can hurt him meanwhile.
// It is told in the giant's own space, where its head stays in place: it is the world that sinks. So the halo, and he on it, ride up without a step of the fight's sums being changed.
// From then on it stands: the clouds and the others stay far below, in the last form and while it swallows him.
import type { Mesh } from '../../engine/renderer/Deep';
import { ease, clamp } from '../combat';
import { OTHERS, SUN, arm, head, limb, place, onHead, type Head } from './giant';
import { T as TAN, add, onHalo, sub, unit, cross, dot, type Spot, type V3, type Shot } from './space';
const { sin, cos, exp, max, min, PI, hypot, sqrt } = Math;
/** Seconds. STIR: the clouds begin to sink behind him. BLOW: it heaves itself up. TEAR: its robe has stretched as far as it goes. UP: it stands. SEES: its one eye opens. KINDLE: its heart catches. HOME: the camera goes back up to him. END: its head goes down, to come up beside him. DONE: the fight goes on. */
export const STIR = 2.8,
  BLOW = 5,
  TEAR = 7.25,
  UP = 8.5,
  SEES = 10,
  KINDLE = 10.8,
  HOME = 13.1,
  END = 16.1,
  DONE = 17;
/** Where jump takes him: it stands, and looks at him. */
export const SKIPPED = END - 0.55;
/** What is heard, and when. */
export const SOUNDS: [number, string][] = [
  [BLOW, 'standUp'],
  [SEES, 'standKindle'],
  [HOME + 0.1, 'standLook'],
];
/** How high it has risen. First hardly, then with one heave, and it settles. */
export const HIGH = 3450;
export const rise = (t: number) => {
  const a = 260 * ease((t - STIR) / (BLOW - STIR)) ** 2,
    u = clamp((t - BLOW) / (UP - BLOW), 0, 1),
    k = 1 - (1 - u) ** 2.6,
    k0 = 0.35 * u * u + 0.65 * (u * u * (3 - 2 * u));
  return a + (HIGH - 260) * (k * 0.55 + k0 * 0.45) + 45 * sin(max(0, t - UP) * 1.1) * ease((t - UP) / 1);
};
const rnd = (i: number) => {
  const v = sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
/** A smooth way through points at given seconds, at rest at both ends. */
function way(all: [number, V3][], t: number): V3 {
  /* at rest when it lets go of him, too */ const keys = t < BLOW - 0.1 ? all.slice(0, 2) : all.slice(1);
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0][1];
  if (t >= keys[n - 1][0]) return keys[n - 1][1];
  let i = 0;
  while (keys[i + 1][0] < t) i++;
  const [t0, a] = keys[i],
    [t1, b] = keys[i + 1],
    h = t1 - t0,
    u = (t - t0) / h,
    slope = (j: number): V3 =>
      j <= 0 || j >= n - 1 || keys[j][0] === END - 0.9
        ? [0, 0, 0]
        : (sub(keys[j + 1][1], keys[j - 1][1]).map(v => v / (keys[j + 1][0] - keys[j - 1][0])) as V3),
    m0 = slope(i),
    m1 = slope(i + 1),
    u2 = u * u,
    u3 = u2 * u;
  return [0, 1, 2].map(
    k =>
      (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m0[k] + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m1[k],
  ) as V3;
}
/** Towards the camera, so that the sun stands behind him wherever he is. */
const FACE = unit([-SUN[0], 0, -SUN[2]]);
const LOW: V3 = [-2050, -1650, 9700];
/** Where the camera is and what it looks at, for him at x on the halo. */
function keys(x: number): [[number, V3][], [number, V3][]] {
  const at = (y: number) => {
      const q = onHalo(x);
      return add(q.p, q.u, y);
    },
    near = (half: number, y: number) => add(at(y), FACE, half / TAN);
  return [
    [
      [STIR, near(124, 84)],
      [BLOW - 0.1, near(235, 120)],
      [BLOW + 0.95, [700, 5000, 3300]],
      [BLOW + 1.9, [200, 2100, 5600]],
      [UP - 0.5, [-1300, -900, 8700]],
      [UP + 0.6, LOW],
      [HOME, [-1600, -1200, 7700]],
      [HOME + 1, [-500, 2600, 5200]],
      [END - 0.9, near(250, 158)],
      [END, near(238, 156)],
    ],
    [
      [STIR, at(84)],
      [BLOW - 0.1, at(120)],
      [BLOW + 0.95, [60, 4900, 400]],
      [BLOW + 1.9, [0, 3100, 300]],
      [UP - 0.5, [0, 2400, 200]],
      [UP + 0.6, [0, 2750, 100]],
      [HOME, [0, 3350, 100]],
      [HOME + 1, [0, 4700, 300]],
      [END - 0.9, at(158)],
      [END, at(156)],
    ],
  ];
}
export interface View {
  spot: Spot;
  shot: Shot;
}
/** What the camera sees, as the spot and shot that Camera.aim wants. */
export function view(t: number, x: number, still: boolean): View {
  const [E, A] = keys(x);
  if (still)
    /* no flight: two standing pictures, with the dark between them */ t = t < BLOW ? STIR : t < HOME ? UP + 0.6 : END;
  return look(way(E, t), way(A, t), still ? 0 : t);
}
function look(e: V3, a: V3, t: number): View {
  const b = sub(e, a),
    l = hypot(...b),
    n = unit(b),
    side = unit(cross([0, 1, 0], n)),
    u = cross(n, side),
    v = max(0, t - BLOW),
    q =
      ((20 * exp(-v * 1.3) * +(t > BLOW) +
        2.2 * ease((t - STIR) / 2) * +(t < BLOW) +
        5 * exp(-max(0, t - UP + 0.5) * 3) * +(t > UP - 0.5)) *
        l) /
      3000;
  return {
    spot: { p: add(add(a, side, q * sin(t * 43)), u, q * sin(t * 57 + 1)), t: side, u, n },
    shot: { half: l * TAN, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0.05 * sin(clamp((t - BLOW) / (UP - BLOW), 0, 1) * PI) },
  };
}
/** From one camera to another. eye and aim: where the first one is, and what it looks at. */
export const blend = (eye: V3, aim: V3, to: View, k: number): View =>
  look(mixV(eye, add(to.spot.p, to.spot.n, to.shot.half / TAN), k), mixV(aim, to.spot.p, k), 0);
/** How dark it is between the pictures, for whoever asked for less motion. */
export const dip = (t: number) =>
  max(...[BLOW, HOME].map(at => ease((t - at + 0.5) / 0.45) * (1 - ease((t - at - 0.05) / 0.5))));
/** The sun: behind him up there, and behind its chest when we are far below. */
export function sun(t: number): { at: V3; size: number } {
  const k = ease((t - BLOW) / 2.6) * (1 - ease((t - HOME) / 2)),
    low = unit(sub([0, 1850, 0], LOW)),
    /* on its feet it sways, and the sky with it */ sway = ease((t - DONE) / 4);
  return {
    at: unit(
      [0, 1, 2].map(
        i => SUN[i] + (low[i] - SUN[i]) * k + sway * [0.024 * sin(t * 0.43), 0.012 * sin(t * 0.86 + 1), 0][i],
      ) as V3,
    ),
    size: 0.15 + 0.15 * k + 0.07 * ease((t - END + 1.6) / 1),
  };
}
/** One leg: the foot stays where it is on the ground, and the knee finds its own place. */
function leg(s: number, R: number): Mesh[] {
  const hip: V3 = [s * 520, 2080, 20],
    foot: V3 = [s * 760, 190 - R, s > 0 ? 260 : -260],
    L = 2700,
    d = sub(foot, hip),
    D = min(hypot(...d), 2 * L - 4),
    w = unit(d),
    h = sqrt(L * L - (D * D) / 4),
    f: V3 = [s * 0.32, 0, 1],
    out = unit(add(f, w, -dot(f, w))),
    knee = add(add(hip, w, D / 2), out, h);
  const bone = (mesh: string, a: V3, b: V3): Mesh => {
    const y = unit(sub(a, b)),
      z = unit(add(out, y, -dot(out, y))),
      x = cross(y, z);
    return { mesh, model: place(a, x, y, z), tile: 330, heat: [0, 0, 0, 0] };
  };
  return [bone('thigh', hip, knee), bone('shin', knee, foot)];
}
const mixV = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
/** How its head is held: sunk on its chest, thrown up with the blow, and then bowed to where we are. */
export function pose(t: number): Head & { sunk: number } {
  const down = ease((t - END) / 0.6),
    up = (1 - down) * (0.42 * ease((t - 3.4) / 1.5) + 0.58 * ease((t - BLOW + 0.03) / 0.4)),
    look = ease((t - SEES + 0.5) / 1.2) * (1 - ease((t - HOME - 0.4) / 1.4)),
    roar = ease((t - KINDLE) / 0.5) * (1 - ease((t - HOME + 0.2) / 1)),
    eye = t < SEES ? 0.0 : 0.15 + 0.85 * ease((t - SEES) / 0.22);
  return {
    sunk: 1 - up,
    yaw: 0.2 * look + 0.28 * ease((t - HOME - 1) / 1),
    pitch: 0.5 - 0.62 * up + 0.24 * look - 0.1 * roar + 0.16 * ease((t - HOME - 1) / 1),
    roll: -0.1 * (1 - up) + 0.03 * sin(t * 0.7),
    jaw: 0.12 + 0.7 * roar + 0.2 * ease((t - END + 1.5) / 0.5),
    eyes: [-1, -1, eye],
  };
}
/** How hot its heart burns. */
export const heart = (t: number) =>
  0.1 + 0.25 * exp(-max(0, t - BLOW) * 2) * +(t > BLOW) + 0.9 * ease((t - KINDLE) / 0.7) * (0.85 + 0.15 * sin(t * 5));
/** Everything but the halo, and what fights him. near: seen from the fight, where its legs are far below the picture. */
export function giant(t: number, near = false): Mesh[] {
  const R = rise(t),
    h = heart(t),
    out: Mesh[] = [],
    torn = t - BLOW;
  out.push({ mesh: 'trunk', model: place([0, 0, 0]), heat: [0, 0, 0, h * 1.5], pale: -1, tile: 330 });
  // The robe stays on the ground. It tears from top to bottom, and its halves fall away from each other into the clouds.
  const fall = max(0, t - TEAR),
    top = rise(min(t, TEAR)),
    long = 1 + (top / 2190) * (1 - 0.75 * ease(fall / 1.1));
  for (const s of fall <= 0 ? [0] : [-1, 1]) {
    if (fall > 3.2) break;
    const a = -s * (0.05 * ease(fall / 0.12) + 0.2 * fall ** 1.8),
      c = cos(a),
      n = sin(a);
    out.push({
      mesh: 'robe',
      model: place(
        [s * (70 * ease(fall / 0.12) + 420 * fall), -R - 420 * max(0, fall - 0.5) ** 2, 0],
        [c, n, 0],
        [-n, c, 0],
        [0, 0, 1],
        [1 - 0.12 * (long - 1), long, 1 - 0.12 * (long - 1)],
      ),
      half: s,
      tile: 330,
      heat: [0, 0, 0, 0],
    });
  }
  if (fall > 0 && !near)
    out.push(...leg(-1, R), ...leg(1, R), { mesh: 'veil', model: place([0, 0, 0]), tile: 330, heat: [0, 0, 0, 0] });
  // The arm he ran along comes off its lap and hangs; the other pushes, and hangs.
  const k = ease((t - BLOW) / 3),
    sway = 0.025 * sin(t * 0.9);
  out.push(...arm({ fore: 0.2 * (1 - k) + (1.02 + sway) * k, elbow: 0.3 * (1 - k) + 0.3 * k }));
  const S: V3 = [1700, 4080, 0],
    E = mixV([2750, 2650, 700], [2500, 2350, 250], k),
    W = mixV([2000, 1200 - R * 0.2, 1900], [2650, 560, 900], k),
    dir = unit(sub(W, E)),
    hx = unit(cross(dir, [0, 0, 1]));
  out.push(limb(S, E, 1.35), limb(E, W, 1), {
    mesh: 'claw',
    model: place(add(W, dir, 1130), cross(hx, dir), hx, dir, [1.15, 1.15, 1.15]),
    tile: 210,
  });
  const p = pose(t);
  if (p.sunk < 1 && t < DONE)
    for (const m of head(p, 0.1 + h)) {
      const M = [...(m.model as number[])];
      M[13] -= 1150 * p.sunk;
      out.push({ ...m, model: M, mesh: m.mesh === 'skull' ? 'skull-bare' : m.mesh });
    }
  // The others stay on their knees. When its heart burns, theirs answer one after another, and they bow.
  OTHERS.forEach((m, i) => {
    const M = [...(m.model as number[])];
    M[13] -= R;
    const u = t - KINDLE - 0.35 - 0.22 * [1, 0, 3, 4, 2, 5, 6][i],
      b = 0.24 * ease(u / 1.6),
      c = cos(b),
      s = sin(b);
    for (let q = 0; q < 3; q++) {
      const y = M[4 + q],
        z = M[8 + q];
      M[4 + q] = y * c + z * s;
      M[8 + q] = z * c - y * s;
    }
    out.push({ ...m, model: M, heat: [0, 0, 0, 0.12 + 1.1 * ease(u / 0.5)] });
  });
  // Stone and bone that breaks off it, and falls faster than it rises.
  if (torn > 0 && torn < 5.5)
    for (let i = 0; i < 34; i++) {
      const late = i < 12 ? rnd(i + 3) * 0.8 : TEAR - BLOW + rnd(i + 3) * 0.5,
        u = torn - late;
      if (u < 0) continue;
      const a = rnd(i) * 2 * PI,
        r0 = 700 + 900 * rnd(i + 40),
        y = (i < 12 ? 1900 : 200) + 2300 * rnd(i + 20) - 900 * u * u - 300 * u,
        x = cos(a) * (r0 + 420 * u),
        z = Math.abs(sin(a)) * (r0 + 500 * u) + 200,
        w = u * (1 + 2 * rnd(i + 9)) + i,
        k0 = 0.18 + 0.5 * rnd(i + 60) ** 2,
        c = cos(w),
        s = sin(w);
      if (y < -R - 1500) continue;
      out.push({
        mesh: i % 3 ? 'limb' : 'sprout',
        model: place(
          [x, y, z],
          [c, s, 0],
          [-s * cos(i), c * cos(i), sin(i)],
          [s * sin(i), -c * sin(i), cos(i)],
          [k0 * 0.6, k0, k0],
        ),
        tile: 210,
        heat: [0, 0, 0, 0],
      });
    }
  return out;
}
/** Clouds begin and close, as heights. */
export const fog = (t: number): [number, number] => {
  const R = rise(t);
  return [1500 - R, 300 - R];
};
/** Its last eye, in the world. */
export const brow = (t: number): V3 => onHead(pose(t), [0, 215, 360]);
