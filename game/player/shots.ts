// How his weapons look in flight and in his hands. Everything he fires is his own cold light: hot colours belong to what can hurt him.
import { DROPS, NUKE, type Gun, type Shot, type Weapon } from '../weapons'; import type { Arsenal } from '../Arsenal'; import type { Marks } from '../Marks'; import type { Limbs, V } from './Limbs';
const { sin, cos, PI, hypot, min, max } = Math; const DARK = 1, BONE = 3, TEAL = 5, LIGHT = 6;
/** Missiles and seekers. Flames are drawn by drawFlames, the rifle's pulse by the hero himself. */
export function drawShot(r: Limbs, s: Shot, ox: number, G: number) {
  const L = hypot(s.vx, s.vy) || 1, x = s.vx / L, y = s.vy / L, X = ox + s.x, Y = G + s.y; if (s.gun!.id === 'missile') {
    // A spike of black steel around a cell of his light. Its fins are blades, and it leaves a hard, stuttering flame.
    const k = .7 + .3 * sin(s.t * 70), at = (a: number, b: number, z = 52): V => [X + x * a - y * b, Y + y * a + x * b, z]; r.part(at(-7, 0), 2.6, at(5, 0), 2.3, DARK); r.part(at(5, 0), 2.2, at(11, 0), .3, BONE); r.part(at(-3, 0, 55), 1.1, at(3, 0, 55), 1.1, LIGHT, 0, 1);
    for (const d of [-1, 1]) r.part(at(-4, d * 1.5), 1.2, at(-9.5, d * 5), .3, TEAL); r.part(at(-8, 0, 51), 2.3, at(-14 - 9 * k, 0, 50), .3, LIGHT, 0, 1); for (const d of [-1, 1]) r.part(at(-8, d * .8, 50), 1, at(-12 - 5 * k, d * 3.2 * k, 50), .2, LIGHT, 0, .7);
  } else if (s.tail) {
    // Something alive: a pale head with a hook for a jaw, and a thread of light that swims after it.
    const p: [number, number][] = [[s.x, s.y], ...s.tail]; for (let i = 1; i < p.length; i++) { const u = i / 9, w = (q: number) => sin(s.t * 34 - q * 1.1) * 2.4 * min(1, q / 3), [ax, ay] = p[i - 1], [bx, by] = p[i]; r.part([ox + ax - y * w(i - 1), G + ay + x * w(i - 1), 50], max(.25, 1.7 * (1 - u)), [ox + bx - y * w(i), G + by + x * w(i), 50], max(.2, 1.7 * (1 - u) - .2), LIGHT, 0, 1 - .7 * u); }
    r.part([X - x * 3, Y - y * 3, 53], 2.2, [X + x * 2, Y + y * 2, 53], 1.5, BONE); for (const d of [-1, 1]) r.part([X + x * 2 - y * d * 1.4, Y + y * 2 + x * d * 1.4, 53], .9, [X + x * 6.5 - y * d * .4, Y + y * 6.5 + x * d * .4, 53], .25, BONE);
  }
}
/** Cold fire: a jet of puffs that swell as they go out, close enough together to be one flame. Call it first, so that enemy fire is drawn over it. */
export function drawFlames(m: Marks, shots: Shot[], ox: number, G: number) { for (const s of shots) if (s.gun?.id === 'flame') for (let i = 2; i >= 0; i--) { const back = i * s.gun.gap / 3, t = s.t - back, u = min(1, t / s.gun.life!); if (t >= 0) m.cold(ox + s.x - s.vx * back, G + s.y - s.vy * back + 5 * u * u, 5 + 9 * u, s.vx, s.vy, u, s.x * .013 + s.y * .017 - s.t * 4 + i * .37); } }
/** What sits at the mouth of the gun shows which weapon it is, before it is fired. */
export function drawLoaded(r: Limbs, w: Weapon, m: V, x: number, y: number, t: number) {
  const at = (a: number, b: number, z = 58): V => [m[0] + x * a - y * b, m[1] + y * a + x * b, z]; if (w.id === 'flame') { const k = .6 + .4 * sin(t * 23) * sin(t * 13.7); for (const d of [-1, 1]) r.part(at(-3, d * 1.8), .9, at(1.5, d * 2.4), .4, BONE); r.part(at(0, 0, 60), 1.2, [m[0] + x * 2, m[1] + y * 2 + 2.5 + 2 * k, 60], .2, LIGHT, 0, .9); }
  else if (w.id === 'missile') { r.part(at(-4, 0), 2.4, at(1, 0), 2.4, DARK); r.part(at(1, 0), 1.9, at(5.5, 0), .3, BONE); r.part(at(-1, 0, 61), .8, at(1, 0, 61), .8, LIGHT, 0, .8); }
  else if (w.id === 'seeker') for (let i = -1; i <= 1; i++) { const a = i * .55 + .12 * sin(t * 5 + i * 2); r.part(at(-1, i * 1.3), .9, at(-1 + 6 * cos(a), i * 1.3 + 6 * sin(a)), .25, i ? BONE : LIGHT, 0, i ? 0 : 1); }
}
/** Something that lies there for him: the thing itself, held up in a claw of bone, turning slowly in its own light. */
export function drawThing(r: Limbs, m: Marks, what: Gun | 'nuke', x: number, y: number, t: number, fade: number) {
  if (fade < 1 && sin(t * 22) > .35) return; const h = y + 15 + 1.8 * sin(t * 2.6), p = (a: number, b: number, z = 40): V => [x + a, h + b, z];
  for (const d of [-1, 1]) { r.part([x + d * 2, y + 1, 36], 1.6, [x + d * 9, y + 7, 36], 1.2, BONE, 3); r.part([x + d * 9, y + 7, 36], 1.2, [x + d * 7.5, y + 15, 36], .3, BONE); }
  if (what === 'rifle') { r.part(p(-9, -1), 1.9, p(3, 0), 1.7, DARK); r.part(p(3, 0), 1, p(11, .5), .8, TEAL); r.part(p(-3, -1), 1.3, p(-5, -5), .8, DARK); r.part(p(-4, .4, 44), .7, p(3, .6, 44), .7, LIGHT, 0, 1); }
  else if (what === 'flame') { r.part(p(-7, -3), 2.6, p(0, -2), 2, DARK); r.part(p(0, -2), 1.5, p(5, 0), 1.7, BONE); m.cold(x + 8, h + 5, 6, 1, 2.2, .35, .3); }
  else if (what === 'missile') { r.part(p(-7, -4), 2.6, p(2, 1), 2.4, DARK); r.part(p(2, 1), 2.2, p(9, 5), .3, BONE); r.part(p(-5, -1), 1, p(-10, 0), .3, TEAL); r.part(p(-5, -5), 1, p(-6, -9), .3, TEAL); r.part(p(-3, -1.8, 44), 1, p(0, 0, 44), 1, LIGHT, 0, 1); }
  else if (what === 'seeker') { for (let i = 0; i < 9; i++) { const a = t * 2.4 - i * .62, b = a - .62, R = 7.5 - i * .45; r.part(p(cos(a) * R, sin(a) * R), 2 - i * .19, p(cos(b) * (R - .45), sin(b) * (R - .45)), 1.8 - i * .19, i ? LIGHT : BONE, 0, i ? 1 - i * .07 : 0); } }
  else { const k = .5 + .5 * sin(t * 4.4); r.part(p(0, 0, 38), 5.4, p(0, .1, 38), 5.4, DARK); r.part(p(0, 0, 45), 2.4 + k, p(0, .1, 45), 2.4 + k, LIGHT, 0, 1); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + t * .5; r.part(p(cos(a) * 5, sin(a) * 5, 40), 1.3, p(cos(a) * 9.5, sin(a) * 9.5, 40), .25, BONE); } }
}
/** A missile that has burst. t: seconds since. */
export function drawBurst(m: Marks, x: number, y: number, t: number, seed: number) { const u = t / .32; if (u > 1) return; for (let i = 0; i < 7; i++) { const a = i * 2.4 + seed, d = i ? 21 * (1 - (1 - u) ** 2) * (.6 + .4 * sin(i * 5.1 + seed)) : 0; m.cold(x + cos(a) * d, y + sin(a) * d, (i ? 9 : 15) * (.7 + .5 * u), cos(a), sin(a), .15 + .85 * u, i * .37 + seed); } }
/** What the picture needs to know about a nuke: where, how far all light is drawn in (0..1), how far the ring has come, and how much of the cold behind it is left. */
export function nukeLook(t: number) { const u = t - NUKE.draw; return { draw: u < 0 ? (t / NUKE.draw) ** 1.6 : max(0, 1 - u / .5), radius: u < 0 ? -1 : 8 + NUKE.speed * u * (1 + .35 * u), after: u < 0 ? 0 : max(0, 1 - u / NUKE.lasts) ** 1.4 }; }
/** Everything of his that is drawn beside himself, in the axes of the road. Call it after Hero.build, before enemy fire is added to the marks. */
export function drawKit(k: Arsenal, r: Limbs, m: Marks, shots: Shot[], ox: number, G: number, t: number) {
  drawFlames(m, shots, ox, G); k.bursts.forEach((b, i) => drawBurst(m, ox + b.x, G + b.y, b.t, b.x * .1 + i)); for (const d of k.drops) drawThing(r, m, d.what, ox + d.x, G + d.y, t + d.x, !d.stays && d.t > DROPS.lies - 3 ? 0 : 1);
}
/** The lights of all that, the strongest first: x, y, reach, strength, haze. */
export function kitLights(k: Arsenal, h: { x: number; y: number }): [number, number, number, number, number][] {
  const o: [number, number, number, number, number][] = []; if (k.bomb !== null) { const n = nukeLook(k.bomb); o.push(n.radius < 0 ? [h.x, h.y + 24, 60 + 60 * n.draw, 1 + 7 * n.draw, .5 * n.draw] : [k.at[0], k.at[1], 90 + n.radius, 7 * n.after, .35 * n.after]); }
  for (const b of k.bursts) o.push([b.x, b.y, 110, 5 * (1 - b.t / .32), .5]); const d = [...k.drops].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0]; if (d) o.push([d.x, d.y + 16, 58, 1.9, .35]); return o;
}
export const bombLook = (k: Arsenal, h: { x: number; y: number }, place: (x: number, y: number) => [number, number], still: boolean) => { if (k.bomb === null) return {}; const n = nukeLook(k.bomb), [x, y] = n.radius < 0 ? place(h.x, h.y + 24) : place(...k.at); return { nuke: { x, y, ...n, still } }; };
