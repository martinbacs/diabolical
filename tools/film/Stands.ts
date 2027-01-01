// The film "The giant stands up": what is where at which second. Nothing of the game reads this. Everything is told in the giant's own space, where its head stays in place:
// it is the world that sinks. That way the halo, and he on it, ride up with it without a step of the game's sums being changed.
import type { Mesh } from '../../engine/renderer/Deep'; import { ease, clamp } from '../../game/combat'; import { OTHERS, SUN, arm, head, limb, place, halo, onHead, type Head } from '../../game/colossus/giant'; import { T as TAN, add, onHalo, sub, unit, cross, dot, type Spot, type V3, type Shot } from '../../game/colossus/space';
const { sin, cos, exp, max, min, PI, hypot, sqrt, atan2 } = Math;
/** Seconds. HIT: the last hit, everything stops. STIR: the clouds begin to sink behind him. BLOW: it tears itself out of its robe. UP: it stands. SEES: its one eye opens. ROAR, HOME: the camera goes back up to him. */
export const HIT = 2.5, STIR = 5.3, BLOW = 7.5, UP = 11, SEES = 12.5, KINDLE = 13.3, HOME = 15.6, END = 18.6;
/** Its robe has stretched as far as it goes, and tears. */ export const TEAR = 9.75;
/** Where he stands: between the camera and the sun. */ export const HIS = 207;
/** How high it has risen. First hardly, then with one heave, and it settles. */ export const HIGH = 3450;
export const rise = (t: number) => { const a = 260 * ease((t - STIR) / (BLOW - STIR)) ** 2, u = clamp((t - BLOW) / (UP - BLOW), 0, 1), k = 1 - (1 - u) ** 2.6, k0 = .35 * u * u + .65 * (u * u * (3 - 2 * u)); return a + (HIGH - 260) * (k * .55 + k0 * .45) + 45 * sin(max(0, t - UP) * 1.1) * ease((t - UP) / 1); };
const rnd = (i: number) => { const v = sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** A smooth way through points at given seconds, at rest at both ends. */
function way(all: [number, V3][], t: number): V3 { /* at rest when it lets go of him, too */ const keys = t < BLOW - .1 ? all.slice(0, 2) : all.slice(1); const n = keys.length; if (t <= keys[0][0]) return keys[0][1]; if (t >= keys[n - 1][0]) return keys[n - 1][1]; let i = 0; while (keys[i + 1][0] < t) i++; const [t0, a] = keys[i], [t1, b] = keys[i + 1], h = t1 - t0, u = (t - t0) / h, slope = (j: number): V3 => j <= 0 || j >= n - 1 || keys[j][0] === END - .9 ? [0, 0, 0] : sub(keys[j + 1][1], keys[j - 1][1]).map(v => v / (keys[j + 1][0] - keys[j - 1][0])) as V3, m0 = slope(i), m1 = slope(i + 1), u2 = u * u, u3 = u2 * u; return [0, 1, 2].map(k => (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m0[k] + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * m1[k]) as V3; }
const Q = onHalo(HIS), near = (half: number, y: number, side = 0): V3 => add(add(add(Q.p, Q.n, half / TAN), Q.u, y), Q.t, side);
const LOW: V3 = [-2050, -1650, 9700];
const EYE: [number, V3][] = [[STIR, near(124, 84)], [BLOW - .1, near(235, 120)], [BLOW + .95, [700, 5000, 3300]], [BLOW + 1.9, [200, 2100, 5600]], [UP - .5, [-1300, -900, 8700]], [UP + .6, LOW], [HOME, [-1600, -1200, 7700]], [HOME + 1, [-500, 2600, 5200]], [END - .9, near(250, 158)], [END, near(238, 156)]];
const AIM: [number, V3][] = [[STIR, add(Q.p, Q.u, 84)], [BLOW - .1, add(Q.p, Q.u, 120)], [BLOW + .95, [60, 4900, 400]], [BLOW + 1.9, [0, 3100, 300]], [UP - .5, [0, 2400, 200]], [UP + .6, [0, 2750, 100]], [HOME, [0, 3350, 100]], [HOME + 1, [0, 4700, 300]], [END - .9, add(Q.p, Q.u, 158)], [END, add(Q.p, Q.u, 156)]];
/** What the camera sees, as the spot and shot that Camera.aim wants. */
export function view(t: number): { spot: Spot; shot: Shot } {
  const e = way(EYE, t), a = way(AIM, t), b = sub(e, a), l = hypot(...b), n = unit(b), side = unit(cross([0, 1, 0], n)), u = cross(n, side), v = max(0, t - BLOW), q = (20 * exp(-v * 1.3) * +(t > BLOW) + 2.2 * ease((t - STIR) / 2) * +(t < BLOW) + 5 * exp(-max(0, t - UP + .5) * 3) * +(t > UP - .5)) * l / 3000;
  return { spot: { p: add(add(a, side, q * sin(t * 43)), u, q * sin(t * 57 + 1)), t: side, u, n }, shot: { half: l * TAN, x: 0, y: 0, yaw: 0, pitch: 0, roll: .05 * sin(clamp((t - BLOW) / (UP - BLOW), 0, 1) * PI) } };
}
/** The sun: behind him up there, and behind its chest when we are far below. */
export function sun(t: number): { at: V3; size: number } { const k = ease((t - BLOW) / 2.6) * (1 - ease((t - HOME) / 2)), low = unit(sub([0, 1850, 0], LOW)); return { at: unit([0, 1, 2].map(i => SUN[i] + (low[i] - SUN[i]) * k) as V3), size: .15 + .15 * k + .07 * ease((t - END + 1.6) / 1) }; }
/** One leg: the foot stays where it is on the ground, and the knee finds its own place. */
function leg(s: number, R: number): Mesh[] {
  const hip: V3 = [s * 520, 2080, 20], foot: V3 = [s * 760, 190 - R, s > 0 ? 260 : -260], L = 2700, d = sub(foot, hip), D = min(hypot(...d), 2 * L - 4), w = unit(d), h = sqrt(L * L - D * D / 4), f: V3 = [s * .32, 0, 1], out = unit(add(f, w, -dot(f, w))), knee = add(add(hip, w, D / 2), out, h);
  const bone = (mesh: string, a: V3, b: V3): Mesh => { const y = unit(sub(a, b)), z = unit(add(out, y, -dot(out, y))), x = cross(y, z); return { mesh, model: place(a, x, y, z), tile: 330, heat: [0, 0, 0, 0] }; }; return [bone('thigh', hip, knee), bone('shin', knee, foot)];
}
const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** How its head is held: sunk on its chest, thrown up with the blow, and then bowed to where we are. */
export function pose(t: number): Head & { sunk: number } {
  const up = .42 * ease((t - 5.9) / 1.5) + .58 * ease((t - BLOW + .03) / .4), look = ease((t - SEES + .5) / 1.2) * (1 - ease((t - HOME - .4) / 1.4)), roar = ease((t - KINDLE) / .5) * (1 - ease((t - HOME + .2) / 1)), eye = t < SEES ? .0 : .15 + .85 * ease((t - SEES) / .22);
  return { sunk: 1 - up, yaw: .2 * look + .28 * ease((t - HOME - 1) / 1), pitch: .5 - .62 * up + .24 * look - .1 * roar + .16 * ease((t - HOME - 1) / 1), roll: -.1 * (1 - up) + .03 * sin(t * .7), jaw: .12 + .7 * roar + .2 * ease((t - END + 1.5) / .5), eyes: [-1, -1, eye] };
}
/** How hot its heart burns. */ export const heart = (t: number) => .1 + .25 * exp(-max(0, t - BLOW) * 2) * +(t > BLOW) + .9 * ease((t - KINDLE) / .7) * (.85 + .15 * sin(t * 5));
/** Everything but the halo, and what fights him. */
export function giant(t: number, fight: boolean): Mesh[] {
  const R = rise(t), h = heart(t), out: Mesh[] = [], torn = t - BLOW;
  out.push({ mesh: 'trunk', model: place([0, 0, 0]), heat: [0, 0, 0, h * 1.5], pale: -1, tile: 330 });
  // The robe stays on the ground. It tears from top to bottom, and its halves fall away from each other into the clouds.
  const fall = max(0, t - TEAR), top = rise(min(t, TEAR)), long = 1 + (top / 2190) * (1 - .75 * ease(fall / 1.1)); for (const s of fall <= 0 ? [0] : [-1, 1]) { if (fall > 3.2) break; const a = -s * (.05 * ease(fall / .12) + .2 * fall ** 1.8), c = cos(a), n = sin(a); out.push({ mesh: 'robe', model: place([s * (70 * ease(fall / .12) + 420 * fall), -R - 420 * max(0, fall - .5) ** 2, 0], [c, n, 0], [-n, c, 0], [0, 0, 1], [1 - .12 * (long - 1), long, 1 - .12 * (long - 1)]), half: s, tile: 330, heat: [0, 0, 0, 0] }); }
  if (fall > 0) out.push(...leg(-1, R), ...leg(1, R), { mesh: 'veil', model: place([0, 0, 0]), tile: 330, heat: [0, 0, 0, 0] });
  // The arm he ran along comes off its lap and hangs; the other pushes, and hangs.
  const k = ease((t - BLOW) / 3), sway = .025 * sin(t * .9); out.push(...arm({ fore: .2 * (1 - k) + (1.02 + sway) * k, elbow: .3 * (1 - k) + .3 * k }));
  const S: V3 = [1700, 4080, 0], E = mixV([2750, 2650, 700], [2500, 2350, 250], k), W = mixV([2000, 1200 - R * .2, 1900], [2650, 560, 900], k), dir = unit(sub(W, E)), hx = unit(cross(dir, [0, 0, 1])), hz = dir; void hz; out.push(limb(S, E, 1.35), limb(E, W, 1), { mesh: 'claw', model: place(add(W, dir, 1130), cross(hx, dir), hx, dir, [1.15, 1.15, 1.15]), tile: 210 });
  const p = pose(t); if (!fight) for (const m of head(p, .1 + h)) { const M = [...m.model as number[]]; M[13] -= 1150 * p.sunk; out.push({ ...m, model: M, mesh: m.mesh === 'skull' ? 'skull-bare' : m.mesh }); }
  // The others stay on their knees. When its heart burns, theirs answer one after another, and they bow.
  OTHERS.forEach((m, i) => { const M = [...m.model as number[]]; M[13] -= R; const u = t - KINDLE - .35 - .22 * [1, 0, 3, 4, 2, 5, 6][i], b = .24 * ease(u / 1.6), c = cos(b), s = sin(b); for (let q = 0; q < 3; q++) { const y = M[4 + q], z = M[8 + q]; M[4 + q] = y * c + z * s; M[8 + q] = z * c - y * s; } out.push({ ...m, model: M, heat: [0, 0, 0, .12 + 1.1 * ease(u / .5)] }); });
  // Stone and bone that breaks off it, and falls faster than it rises.
  if (torn > 0 && torn < 5.5) for (let i = 0; i < 34; i++) { const late = i < 12 ? rnd(i + 3) * .8 : TEAR - BLOW + rnd(i + 3) * .5, u = torn - late; if (u < 0) continue; const a = rnd(i) * 2 * PI, r0 = 700 + 900 * rnd(i + 40), y = (i < 12 ? 1900 : 200) + 2300 * rnd(i + 20) - 900 * u * u - 300 * u, x = cos(a) * (r0 + 420 * u), z = abs(sin(a)) * (r0 + 500 * u) + 200, w = u * (1 + 2 * rnd(i + 9)) + i, k0 = .18 + .5 * rnd(i + 60) ** 2, c = cos(w), s = sin(w); if (y < -R - 1500) continue; out.push({ mesh: i % 3 ? 'limb' : 'sprout', model: place([x, y, z], [c, s, 0], [-s * cos(i), c * cos(i), sin(i)], [s * sin(i), -c * sin(i), cos(i)], [k0 * .6, k0, k0]), tile: 210, heat: [0, 0, 0, 0] }); }
  return out;
}
const abs = Math.abs; export const fog = (t: number): [number, number] => { const R = rise(t); return [1500 - R, 300 - R]; }; export const dark = (t: number) => t < HIT ? 0 : max(0, 1 - exp(-(t - HIT) * 9)); void halo; void atan2;
/** From the fight's own camera over to the film's. */ export function blend(e: V3, a: V3, v: { spot: Spot; shot: Shot }, k: number): { spot: Spot; shot: Shot } { const e1 = add(v.spot.p, v.spot.n, v.shot.half / TAN), E = mixV(e, e1, k), A = mixV(a, v.spot.p, k), b = sub(E, A), l = hypot(...b), n = unit(b), side = unit(cross([0, 1, 0], n)); return { spot: { p: A, t: side, u: cross(n, side), n }, shot: { half: l * TAN, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 } }; }
/** Its last eye, in the world. */ export const brow = (t: number): V3 => onHead(pose(t), [0, 215, 360]);
