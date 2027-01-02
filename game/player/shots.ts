// How his weapons look in flight and in his hands. Everything he fires is his own cold light: hot colours belong to what can hurt him.
import { DROPS, NUKE, type Gun, type Shot, type Weapon } from '../weapons';
import type { Arsenal } from '../Arsenal';
import type { Marks } from '../Marks';
import type { Limbs, V } from './Limbs';
import type { Hero } from './Hero';
const { sin, cos, atan2, abs, floor, PI, hypot, min, max } = Math;
const DARK = 1,
  BONE = 3,
  TEAL = 5,
  LIGHT = 6,
  RED = 8;
/** Everything but the flames, which drawFlames draws. */
export function drawShot(r: Limbs, s: Shot, ox: number, G: number) {
  const L = hypot(s.vx, s.vy) || 1,
    x = s.vx / L,
    y = s.vy / L,
    X = ox + s.x,
    Y = G + s.y,
    id = s.gun?.id ?? 'rifle';
  // The rifle's are thin and hard, so that a whole row of them stays a row. The cone's are short splinters.
  if (id === 'rifle') {
    r.part([X, Y, 52], 1.25, [X - x * 10, Y - y * 10, 50], 0.2, LIGHT, 0, 0.84);
  } else if (id === 'fan') {
    r.part([X + x * 1.5, Y + y * 1.5, 52], 1.35, [X - x * 4.5, Y - y * 4.5, 51], 0.5, LIGHT, 0, 0.8);
  } else if (id === 'missile') rocket(r, X, Y, x, y, 0.62, s.t);
  else if (s.tail) {
    // Nothing stays behind it: even a puff makes the small thing look long.
    rocket(r, X, Y, x, y, 0.56, s.t, true);
  }
}
/** A rocket: pointed nose, straight body with a band of his light, fins and a hard flame. k: size. seeks: the small one that finds its own way, shorter and red. Its flame is his cold light all the same: nothing that hurts him has any. */
function rocket(r: Limbs, X: number, Y: number, x: number, y: number, k: number, t: number, seeks = false) {
  const f = 0.8 + 0.2 * sin(t * 26),
    at = (a: number, b: number, z = 52): V => [X + (x * a - y * b) * k, Y + (y * a + x * b) * k, z],
    w = (seeks ? 2.5 : 2.3) * k,
    tail = seeks ? 3 : 0, // how much shorter it is behind
    fin = seeks ? RED : TEAL;
  r.part(at(-7 + tail, 0), w, at(4, 0), w, seeks ? RED : DARK);
  r.part(at(4, 0), w, at(seeks ? 9 : 11, 0), 0.3, BONE);
  if (!seeks) r.part(at(1.6, 0, 55), 1.5 * k, at(2.6, 0, 55), 1.5 * k, LIGHT, 0, 1);
  for (const d of [-1, 1]) {
    r.part(at(-3.5 + tail, d * 1.6), 1.1 * k, at(-9.5 + tail, d * 6), 0.5, fin);
    r.part(at(-9.5 + tail, d * 6), 0.5, at(-8 + tail, d * 1.4), 0.9 * k, fin);
  }
  r.part(
    at(seeks ? -6.5 : -8.5, 0, 51),
    (seeks ? 1.5 : 1.9) * k,
    at((seeks ? -11 : -13) - (seeks ? 5 : 7) * f, 0, 50),
    0.3,
    LIGHT,
    0,
    1,
  );
}
/** His flames: one blast of many, small at the gun and tall where it ends. Each shoots forward at first and then burns upward. When he swings the aim fast, a flame between two that flew apart keeps the blast whole. Call it first, so that enemy fire is drawn over it. */
export function drawFlames(m: Marks, shots: Shot[], ox: number, G: number) {
  let last: Shot | undefined;
  const lick = (x: number, y: number, vx: number, vy: number, t: number, s: Shot, seed: number, k = 1) => {
    const u = min(1, t / s.gun!.life!),
      up = atan2(vx, vy), // from straight up
      free = 1 - (1 - u) ** 1.7,
      wild = sin(seed * 2 * PI), // no two alike, and none quite in line
      r = (2.9 + 6.4 * u ** 0.75) * k * (1 + 0.26 * u * sin(seed * 31)),
      L = hypot(vx, vy) || 1,
      off = 2.6 * u * wild;
    m.lick(
      ox + x - (vy / L) * off,
      G + y + (vx / L) * off - 2 * u,
      r,
      up * (1 - free) + 0.35 * sin(up) * free,
      u,
      seed % 1,
    );
  };
  for (const s of shots) {
    if (s.gun?.id !== 'flame' || s.t <= 0) continue;
    const seed = (s.n ?? 0) * 0.618;
    if (last && abs(last.t - s.t) < s.gun.gap * 1.6) {
      const d = hypot(last.x - s.x, last.y - s.y),
        n = min(3, floor(d / (6 + 8 * s.t)));
      if (d < 75)
        for (let i = 1; i <= n; i++) {
          const k = i / (n + 1),
            mix = (a: number, b: number) => a + (b - a) * k;
          lick(
            mix(last.x, s.x),
            mix(last.y, s.y),
            mix(last.vx, s.vx),
            mix(last.vy, s.vy),
            mix(last.t, s.t),
            s,
            seed + 0.27 * i,
            0.9,
          );
        }
    }
    lick(s.x, s.y, s.vx, s.vy, s.t, s, seed);
    last = s.dead ? undefined : s;
  }
}
/** The light of his flames. It follows the two halves of the chain slowly, so that it swings along with them and never blinks as one flame goes out and the next one comes. */
export type Blaze = [number, number, number][];
/** For each half: x, y from him, and how much of it burns. Plain numbers, because worlds are copied. */
export const blaze = (): Blaze => [
  [0, 0, 0],
  [0, 0, 0],
];
export function glow(halves: Blaze, shots: Shot[], x: number, y: number, dt: number) {
  const sum = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const s of shots)
    if (s.gun?.id === 'flame' && !s.dead) {
      const u = min(1, s.t / s.gun.life!);
      // each counts for nothing as it comes and as it goes
      for (const [i, w] of [max(0, sin(PI * min(1, u / 0.6))), u < 0.4 ? 0 : sin((PI * (u - 0.4)) / 0.6)].entries()) {
        sum[i][0] += (s.x - x) * w;
        sum[i][1] += (s.y - y) * w;
        sum[i][2] += w;
      }
    }
  halves.forEach((h, i) => {
    const [X, Y, n] = sum[i],
      k = min(1, dt * 7);
    if (n > 0.05) {
      const go = h[2] < 0.03 ? 1 : min(1, dt * 12);
      h[0] += (X / n - h[0]) * go;
      h[1] += (Y / n - h[1]) * go;
    }
    h[2] += (min(1, n / 5) - h[2]) * k;
  });
}
/** x, y, reach, strength, haze of its lights. */
export function blazeLights(halves: Blaze, x: number, y: number): [number, number, number, number, number][] {
  return halves.flatMap(([a, b, k], i) =>
    k < 0.03 ? [] : [[x + a, y + b, 62 + 26 * i, (1 + 0.5 * i) * k, (0.1 + 0.08 * i) * k]],
  );
}
/** What sits at the mouth of the gun shows which weapon it is, before it is fired. */
export function drawLoaded(r: Limbs, w: Weapon, m: V, x: number, y: number, t: number) {
  /* set back on the barrel, so that no weapon is longer than another */ const back = w.id === 'flame' ? 0 : 4.5,
    at = (a: number, b: number, z = 58): V => [m[0] + x * (a - back) - y * b, m[1] + y * (a - back) + x * b, z];
  if (w.id === 'flame') {
    const k = 0.6 + 0.4 * sin(t * 23) * sin(t * 13.7);
    for (const d of [-1, 1]) r.part(at(-3, d * 1.8), 0.9, at(1.5, d * 2.4), 0.4, BONE);
    r.part(at(0, 0, 60), 1.2, [m[0] + x * 2, m[1] + y * 2 + 2.5 + 2 * k, 60], 0.2, LIGHT, 0, 0.9);
  } else if (w.id === 'missile') {
    r.part(at(-4, 0), 2.4, at(1, 0), 2.4, DARK);
    r.part(at(1, 0), 1.9, at(5.5, 0), 0.3, BONE);
    r.part(at(-1, 0, 61), 0.8, at(1, 0, 61), 0.8, LIGHT, 0, 0.8);
  } else if (w.id === 'fan')
    for (const d of [-1, 0, 1]) {
      r.part(at(-4, d * 0.9), 1.1, at(3.5, d * 3), 1, d ? DARK : TEAL);
      r.part(at(3.5, d * 3, 60), 0.75, at(4.5, d * 3.3, 60), 0.6, LIGHT, 0, 0.85);
    }
  else if (w.id === 'seeker')
    for (const d of [-1, 1]) {
      r.part(at(-4, d * 1.9), 1.5, at(1.5, d * 1.9), 1.6, RED);
      r.part(at(1.5, d * 1.9), 1.4, at(5.5, d * 1.9), 0.3, BONE);
      r.part(at(-1.5, d * 1.9, 61), 0.7, at(-0.5, d * 1.9, 61), 0.7, LIGHT, 0, 0.9);
    }
}
/** How big something that lies there is drawn. */
const LAID = 0.8;
/** Something that lies there for him: the thing itself and nothing around it, hovering slowly in its own light. */
export function drawThing(r: Limbs, m: Marks, what: Gun | 'nuke', x: number, y: number, t: number, fade: number) {
  if (fade < 1 && sin(t * 22) > 0.35) return;
  const h = y + 13 + 1.8 * sin(t * 2.6),
    p = (a: number, b: number, z = 40): V => [x + a * LAID, h + b * LAID, z],
    part = (a: V, u: number, b: V, v: number, mat: number, rings = 0, glow = 0) =>
      r.part(a, u * LAID, b, v * LAID, mat, rings, glow);
  if (what === 'rifle') {
    part(p(-9, -1), 1.9, p(3, 0), 1.7, DARK);
    part(p(3, 0), 1, p(11, 0.5), 0.8, TEAL);
    part(p(-3, -1), 1.3, p(-5, -5), 0.8, DARK);
    part(p(-4, 0.4, 44), 0.7, p(3, 0.6, 44), 0.7, LIGHT, 0, 1);
  } else if (what === 'flame') {
    part(p(-7, -3), 2.6, p(0, -2), 2, DARK);
    part(p(0, -2), 1.5, p(5, 0), 1.7, BONE);
    m.lick(x + 8 * LAID, h + 3 * LAID, 4 * LAID, 0.25, 0.6, 0.3);
  } else if (what === 'fan') {
    part(p(-9, -4), 1.7, p(-1, -1), 2.2, DARK);
    for (const d of [-1, 0, 1]) {
      const u = 0.42 + d * 0.42;
      part(p(-1, -1), 1.3, p(-1 + 9 * cos(u), -1 + 9 * sin(u)), 1.1, d ? BONE : TEAL);
      part(
        p(-1 + 9.5 * cos(u), -1 + 9.5 * sin(u), 44),
        0.9,
        p(-1 + 12 * cos(u), -1 + 12 * sin(u), 44),
        0.5,
        LIGHT,
        0,
        1,
      );
    }
  } else if (what === 'missile') {
    part(p(-7, -4), 2.6, p(2, 1), 2.4, DARK);
    part(p(2, 1), 2.2, p(9, 5), 0.3, BONE);
    part(p(-5, -1), 1, p(-10, 0), 0.3, TEAL);
    part(p(-5, -5), 1, p(-6, -9), 0.3, TEAL);
    part(p(-3, -1.8, 44), 1, p(0, 0, 44), 1, LIGHT, 0, 1);
  } else if (what === 'seeker')
    for (const [a, b] of [
      [-3, 3.5],
      [2, -2.5],
    ]) {
      const q = (u: number, v: number, z = 42) => p(a + u * 0.9 - v * 0.42, b + u * 0.42 + v * 0.9, z);
      part(q(-6, 0), 1.7, q(3, 0), 1.9, RED);
      part(q(3, 0), 1.7, q(8.5, 0), 0.3, BONE);
      for (const d of [-1, 1]) part(q(-3.5, d), 1, q(-8.5, d * 4.4), 0.5, RED);
      part(q(0.4, 0, 46), 1.1, q(1.2, 0, 46), 1.1, LIGHT, 0, 1);
    }
  else {
    const k = 0.5 + 0.5 * sin(t * 4.4);
    part(p(0, 0, 38), 5.4, p(0, 0.1, 38), 5.4, DARK);
    part(p(0, 0, 45), 2.4 + k, p(0, 0.1, 45), 2.4 + k, LIGHT, 0, 1);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + t * 0.5;
      part(p(cos(a) * 5, sin(a) * 5, 40), 1.3, p(cos(a) * 9.5, sin(a) * 9.5, 40), 0.25, BONE);
    }
  }
}
/** A missile that has burst. t: seconds since. */
export function drawBurst(m: Marks, x: number, y: number, t: number, seed: number) {
  const u = t / 0.32;
  if (u > 1) return;
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + seed,
      d = i ? 21 * (1 - (1 - u) ** 2) * (0.6 + 0.4 * sin(i * 5.1 + seed)) : 0;
    m.cold(
      x + cos(a) * d,
      y + sin(a) * d,
      (i ? 9 : 15) * (0.7 + 0.5 * u),
      cos(a),
      sin(a),
      0.15 + 0.85 * u,
      i * 0.37 + seed,
    );
  }
}
/** What the picture needs to know about a nuke: where, how far all light is drawn in (0..1), how far the ring has come, and how much of the cold behind it is left. */
export function nukeLook(t: number) {
  const u = t - NUKE.draw;
  return {
    draw: u < 0 ? (t / NUKE.draw) ** 1.6 : max(0, 1 - u / 0.5),
    radius: u < 0 ? -1 : 8 + NUKE.speed * u * (1 + 0.35 * u),
    after: u < 0 ? 0 : max(0, 1 - u / NUKE.lasts) ** 1.4,
  };
}
/** Everything of his that is drawn beside himself, in the axes of the road. Call it after Hero.build, before enemy fire is added to the marks. */
export function drawKit(k: Arsenal, r: Limbs, m: Marks, shots: Shot[], ox: number, G: number, t: number) {
  drawFlames(m, shots, ox, G);
  k.bursts.forEach((b, i) => drawBurst(m, ox + b.x, G + b.y, b.t, b.x * 0.1 + i));
  for (const d of k.drops)
    drawThing(r, m, d.what, ox + d.x, G + d.y, t + d.x, !d.stays && d.t > DROPS.lies - 3 ? 0 : 1);
}
/** The light his shots throw on the place: x, y, reach, strength, haze. What fires fast lights the air before his gun evenly as long as he fires: a light that rode along with the newest shot would jump back to him twelve times a second. A missile carries its own, and hands it over to the next one. */
export function shotLights(h: Hero): [number, number, number, number, number][] {
  const rides = h.shots.filter(s => s.gun?.id === 'missile' && !s.dead).slice(-2),
    came = (t: number) => min(1, t / 0.14),
    young = rides[rides.length - 1];
  if (young)
    return rides.map(s => {
      const k = s === young ? came(s.t) : 1 - came(young.t);
      return [s.x, s.y, 80, 1.7 * k, 0.34 * k];
    });
  if (h.heat < 0.02) return [];
  const a = (h.aim * PI) / 8,
    far = 40;
  return [[h.x + cos(a) * h.dir * far, h.y + 24 + sin(a) * far, 84, 1.05 * h.heat, 0.11 * h.heat]];
}
/** The lights of all that, the strongest first: x, y, reach, strength, haze. */
export function kitLights(
  k: Arsenal,
  h: { x: number; y: number; blaze?: Blaze },
): [number, number, number, number, number][] {
  const o: [number, number, number, number, number][] = [];
  if (k.bomb !== null) {
    const n = nukeLook(k.bomb);
    o.push(
      n.radius < 0
        ? [h.x, h.y + 24, 60 + 60 * n.draw, 1 + 7 * n.draw, 0.5 * n.draw]
        : [k.at[0], k.at[1], 90 + n.radius, 7 * n.after, 0.35 * n.after],
    );
  }
  for (const b of k.bursts) o.push([b.x, b.y, 110, 3.6 * (1 - b.t / 0.32), 0.4]);
  if (h.blaze) o.push(...blazeLights(h.blaze, h.x, h.y));
  const d = [...k.drops].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
  if (d) o.push([d.x, d.y + 16, 58, 1.9, 0.35]);
  return o;
}
export const bombLook = (
  k: Arsenal,
  h: { x: number; y: number },
  place: (x: number, y: number) => [number, number],
  still: boolean,
) => {
  if (k.bomb === null) return {};
  const n = nukeLook(k.bomb),
    [x, y] = n.radius < 0 ? place(h.x, h.y + 24) : place(...k.at);
  return { nuke: { x, y, ...n, still } };
};
