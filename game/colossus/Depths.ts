// Inside its chest: where things are, what the camera sees, and how the last fight is drawn. The rules are in Heart.ts. The heart hangs at 0,0,0.
import type { Mesh } from '../../engine/renderer/Deep'; import type { Light } from '../../engine/renderer/Renderer'; import type { Shot as Bolt } from '../player/Hero'; import type { Marks } from '../Marks';
import { THEMES, lin } from '../levels/themes'; import { clamp, ease } from '../combat'; import { place } from './giant'; import { CHEST } from './shape'; import * as Heart from './Heart'; import { mixShot, type Camera, type Shot, type Spot, type V3 } from './space';
const { sin, cos, PI, abs, hypot, max, min } = Math, { R, r } = CHEST;
/** Upright on the ground at x. */ export function inside(side: Heart.Side, x: number): Spot { const [X, Y] = Heart.plane(side, x, 0), a = Heart.facing(side, x) + (side === 'wall' ? PI : 0); return stand(X, Y, a); }
/** A place in the wheel; up: the direction that is up there, as an angle. */ const stand = (X: number, Y: number, up: number): Spot => ({ p: [X, Y, 0], t: [sin(up), -cos(up), 0], u: [cos(up), sin(up), 0], n: [0, 0, 1] });
export const SHOTS: Record<Heart.Side, Shot> = { wall: { half: 176, x: 0, y: 126, yaw: 0, pitch: 0, roll: 0 }, heart: { half: 178, x: 0, y: 34, yaw: 0, pitch: 0, roll: 0 } };
const WHOLE: Shot = { half: 345, x: 0, y: 90, yaw: 0, pitch: 0, roll: 0 };
/** Seconds: falling in, and thrown across from wall to heart or back. */ export const FALL_IN = 3.3, HANG = .75, ACROSS = 2.1;
/** Still falling the way he fell all along, into the picture: the wheel comes up at the bottom of the throat with the heart in the middle, looking at him. Then down is down again, and he drops past it on to the ribs. */
export function fallIn(t: number): { spot: Spot; shot: Shot; deep: boolean } {
  const k = min(1, t / FALL_IN), z = 2300 * (1 - min(1, k / .7)) ** 1.35, q = ease((k - .5) / .5), a = PI * .62 * (1 - q), L = 175 * ease((k - .3) / .35) + 75 * ease((k - .7) / .3); return { spot: { ...stand(sin(a) * L, -cos(a) * L, PI / 2), p: [sin(a) * L, -cos(a) * L, z] }, deep: k < .6, shot: mixShot(mixShot({ half: 150, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 }, { ...WHOLE, half: 300, x: -60, y: 60, roll: .5 }, ease((k - .3) / .4)), SHOTS.wall, ease((k - .66) / .34)) };
}
/** The end of the throat, as long as he is still in it. */ const neck = (from: number): Mesh[] => Array.from({ length: 9 }, (_, i) => { const z = 330 + (i + 1) * 320, a = i * 1.1, c = cos(a), s = sin(a); return { mesh: 'gullet', model: place([0, 0, z], [c, s, 0], [-s, c, 0]), tile: 150, dim: .6 }; }).filter((_, i) => 330 + (i + 1) * 320 < from + 300);
/** Thrown across. from: his x on the ground he leaves. The world rolls half round, because up is the other way there. */
export function across(side: Heart.Side, from: number, t: number): { spot: Spot; shot: Shot } {
  const k = ease((t - HANG) / ACROSS), a = Heart.facing(side, from), wall = side === 'wall', far = wall ? 'heart' : 'wall', L = (wall ? R : r) + ((wall ? r : R) - (wall ? R : r)) * k; return { spot: stand(cos(a) * L, sin(a) * L, a + (wall ? PI : 0) + PI * k), shot: mixShot(mixShot(SHOTS[side], { ...WHOLE, y: 0, half: 330 }, ease((t - HANG * .4) / 1)), SHOTS[far], ease((t - HANG - ACROSS + .8) / .8)) };
}
/** Shots fly straight in the picture, though the ground they are measured from is round. */
export class Straight {
  private known = new WeakMap<Bolt, [number, number, number, number]>();
  step(shots: Bolt[], side: Heart.Side, x: number, dt: number) {
    const q = inside(side, x), round = Heart.round(side); for (const s of shots) {
      let w = this.known.get(s); if (!w) { const a = s.x - s.vx * 0 - x, b = s.y; w = [q.p[0] + q.t[0] * a + q.u[0] * b, q.p[1] + q.t[1] * a + q.u[1] * b, q.t[0] * s.vx + q.u[0] * s.vy, q.t[1] * s.vx + q.u[1] * s.vy]; this.known.set(s, w); } else { w[0] += w[2] * dt; w[1] += w[3] * dt; }
      const [a, b] = Heart.ground(side, w[0], w[1]), here = inside(side, a); s.x = x + ((a - x) % round + round * 1.5) % round - round / 2; s.y = b; s.vx = w[2] * here.t[0] + w[3] * here.t[1]; s.vy = w[2] * here.u[0] + w[3] * here.u[1]; if (hypot(w[0], w[1]) > R + 6 || b < -2) s.dead = true;
    }
  }
}
/** Everything carved: the wheel, the heart, its valves and vessels, and what stabs. face: the direction its chin points. torn: 0..1, how far it has come apart. */
export function chest(f: Heart.Fight | null, time: number, face: number, x: number, torn = 0, deep = -1): Mesh[] {
  const out: Mesh[] = [], mad = f ? f.phase / 2 : 0, thump = f?.thump ?? max(0, sin(time * 6)) ** 6, skin = 120; for (let i = 0; i < 12; i++) { const c = cos(i * PI / 6), s = sin(i * PI / 6); out.push({ mesh: 'chest', model: place([0, 0, 0], [c, s, 0], [-s, c, 0]), tile: 150, dim: 1 }, { mesh: 'flank', model: place([0, 0, 0], [c, s, 0], [-s, c, 0]), tile: 210, dim: .7 }); } if (deep > 0) out.push(...neck(deep));
  const heat: Mesh['heat'] = [1, 1, 1, clamp((.5 + .7 * thump + .5 * mad) * (1 - torn * .2) + torn * 2, 0, 2.6)], k = 1 + .035 * thump, c = cos(face + PI / 2), s = sin(face + PI / 2); if (torn < 1) out.push({ mesh: 'core', model: place([0, 0, 0], [c, s, 0], [-s, c, 0], [0, 0, 1], [k, k, k]), heat, tile: skin, dim: 1 });
  const rod = (mesh: string, a: number, from: number, long: number, wide: number, z = 0, more: Partial<Mesh> = {}): Mesh => { const C = cos(a), S = sin(a); return { mesh, model: place([C * from, S * from, z], [S, -C, 0], [C, S, 0], [0, 0, 1], [wide, long, wide]), tile: 60, dim: 1.2, heat, ...more }; };
  // Four vessels from behind the heart to the feet of the waves, and the lump that runs down one before it breaks out.
  for (const x0 of Heart.FEET) { const a = Heart.facing('wall', x0), C = cos(a), S = sin(a), z = -120, L = hypot(R - 70, 46), dx: V3 = [C * (R - 70) / L, S * (R - 70) / L, 46 / L], act = f?.attacks.find(q => q.kind === 'wave' && f.side === 'wall' && abs(q.x - x0) < 1), tide = f?.attacks.find(q => q.kind === 'tide'), w = 1 + .12 * thump + (tide ? .5 * ease(tide.t / tide.warn) : 0); out.push({ mesh: 'vessel', model: place([C * 70, S * 70, z], dx, [-S, C, 0], [S * dx[2], -C * dx[2], dx[0] * C + dx[1] * S].map(v => v) as V3, [L / 1000, w, w]), tile: 90, dim: act ? 1.1 : .75 });
    if (act) for (const n of [0, .16]) { const u = clamp(act.t / act.warn - n, 0, 1) ** 1.5; if (act.t < act.warn && u > 0) out.push(lump([C * (70 + (R - 74) * u), S * (70 + (R - 74) * u), z + 50 * u + 4], (n ? 1.3 : 2) * (1 + .15 * sin(time * 30)), time * 3, 2)); } }
  if (!f) return out; const side = f.side;
  for (let i = 0; i < 4; i++) { const h = f.heat[i], a = f.spin + i * PI / 2; if (torn < 1) out.push(rod(h > .3 ? 'gape' : 'valve', a, r - 5, 1 + .25 * h, 1 + .3 * h, 0, { heat: [1, 1, 1, h] })); }
  for (const c of f.clots) { const [X, Y] = Heart.clotAt(f, c); out.push(lump([X, Y, 0], (c.hop ? 1 : .6 + .4 * min(1, c.t * 3)) * (1 + .3 * c.pain), time * 5 * c.dir + c.x * 0, 1 + 2 * c.pain)); }
  for (const a of f.attacks) if (a.kind === 'clench') { const c = Heart.clench(a); if (c) for (let p = 0; p < Heart.PLATES; p++) if (p % 2 === c.odd && abs(Heart.way((p + .5) * Heart.PLATE, x, 'wall')) < 330) for (const d of [-21, 0, 21]) { const y = Heart.CLENCH.high / 100 * c.out * (d ? .92 : 1.08), at = (p + .5) * Heart.PLATE + d; out.push(rod('thorn', Heart.facing('wall', at) + PI, -(R + 4), max(.05, y), .85, d ? 5 : -5)); } }
  for (const s of f.spears) { const d = Heart.plunge(s), a = Heart.facing('heart', s.x); out.push(rod('thorn', a + PI, -(R + 6), (R - r + 10) / 100 * max(.05, d), 1.5, 0)); } void side; return out;
}
const lump = (p: V3, k: number, a: number, heat: number): Mesh => ({ mesh: 'clot', model: place(p, [cos(a), sin(a), 0], [-sin(a), cos(a), 0], [0, 0, 1], [k, k, k]), heat: [1, 1, 1, heat], tile: 60, dim: 1.2 });
/** What burns, on the flat ground, and its light. x: his place. show: from the ground to the stage. */
export function burning(f: Heart.Fight, x: number, m: Marks, l: Light[], show: (x: number, y: number) => { x: number; y: number; k: number }, time: number, flick: number) {
  const fire = lin(THEMES.giant.fire), side = f.side, home = (v: number) => x + Heart.way(v, x, side), H = R - r, glow = (X: number, y: number, range: number, k: number, air = .3) => { const q = show(X, y); if (l.length < 7 && abs(q.x) < 260) l.push({ at: [q.x, q.y, 58], range, color: fire, k, air }); };
  for (const a of f.attacks) {
    const u = a.t - a.warn; if (a.kind === 'jet') for (const o of a.both ? [0, Heart.round(side) / 2] : [0]) { const X = home(a.x + o); if (abs(X - x) > 480) continue; if (u >= 0) { const w = u < a.long ? 1 : 1 - (u - a.long) / .3; m.beam(X, H - 26, X, -2, 10 * w, 1); for (const d of [-16, -5, 6, 17]) m.fire(X + d, -3, 9, (22 + 9 * sin(time * 17 + d)) * w, d); glow(X, 40, 120, 3 * w * flick); } else if (a.t > a.warn * .45) { const k = a.t / a.warn; m.beam(X, H - 26, X, H - 30 - 26 * k * k * (1 + .3 * sin(time * 40)), 4 + 3 * k, 1); glow(X, H - 30, 90, 2.4 * k, .5); } }
    if (a.kind === 'gush') { const X = home(Heart.valveX(f, a.valve)); if (u >= 0) { const w = u < a.long ? 1 : 1 - (u - a.long) / .3; m.beam(X, 24, X, H, 17 * w, 1); for (const d of [-12, 0, 12]) m.fire(X + d, 14, 10, (60 + 20 * sin(time * 15 + d)) * w, d); glow(X, 70, 150, 3.2 * w * flick); } else { const k = a.t / a.warn; m.fire(X, 24, 6 + 5 * k, 8 + 30 * k * k, a.valve); glow(X, 30, 80, 2.2 * k); } }
    if (a.kind === 'tide') { const y = Heart.flood(a), n = 24; for (let i = -n; i <= n; i++) { const q = Math.round(x / 15) * 15 + i * 15; m.fire(q, -4, 11, max(3, y * 1.55 + 4 * sin(time * 9 + q)), q); } glow(x - 90, 6, 170, .4 + y * .13, .3); glow(x + 90, 6, 170, .4 + y * .13, .3); }
    if (a.kind === 'wave' && u < 0 && side === 'heart') { const X = home(a.x), k = a.t / a.warn; m.fire(X, 20, 5 + 6 * k, 6 + 22 * k, X); }
    if (a.kind === 'wave' && u < 0 && side === 'wall') { const k = (a.t / a.warn) ** 1.5; glow(home(a.x), (R - 74) * (1 - k), 85, 3 * k + .8, .4); }
  }
  for (const w of f.waves) { const X = home(w.x), k = min(1, w.t * 8) * min(1, ((side === 'heart' ? 2.1 : Heart.WAVE.life) - w.t) * 4); if (abs(X - x) > 460) continue; m.fire(X, -3, 11, 27 * k, w.dir); m.fire(X - w.dir * 11, -3, 9, 18 * k, w.dir + 1); m.fire(X - w.dir * 20, -3, 7, 10 * k, w.dir + 2); if (abs(X - x) < 200) glow(X, 10, 75, 2 * k * flick); }
  for (const c of f.clots.slice(0, 2)) if (c.hop) glow(home(c.x), c.y, 60, 1.6, .2);
  for (const s of f.spears) { const u = s.t - s.warn; if (u > 0 && u < .25) for (const d of [-9, 0, 9]) m.fire(home(s.x) + d, -2, 6, 16 * (1 - u * 4), d); }
}
/** The light in there: the heart itself, a cold rim from above, and a little of its violet everywhere. */
export function glowing(cam: Camera, thump: number, mad: number, torn = 0): Light[] { const p = cam.see([0, 0, 60]), k = cam.see([0, 0, 0]).k; return [{ at: [p.x, p.y, 70], range: 330 * k * (1 + .12 * thump), color: lin('#ff5a1c'), k: 2 + 1.6 * thump + .5 * mad + 5 * torn, air: .1 + .12 * thump + torn * .5 }, { at: [-170, 230, 110], range: 420, color: lin('#8f7bff'), k: 1.5, air: .0001 }, { at: [0, 24, 105], range: 210, color: lin('#cbb8ff'), k: 1.5, air: .0001 }, { at: [190, -10, 90], range: 330, color: lin(mad > .9 ? '#ff2f2a' : '#a23cff'), k: 1.4, air: .0001 }]; }
