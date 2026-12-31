// The way through the black sun, as rules only. He falls again, and what is left of the giant falls with him.
// x, y: a point in the opening he falls through, 0,0 in the middle. Everything turns with the place; up and down change sides, and what pulls at him changes with them.
import { ease, type Event, type Level } from '../combat';
/** How far from the middle he may steer. */ export const ROOM = 138; /** Seconds until the last thing: its own head, in front of the way out. */ export const HEAD_AT = 23.9, OUT = 1.9;
/** Seconds that one turn of the world takes. */ export const TURN = .9;
/** When up and down change sides. */ export const TURNS = [5.5, 10.2, 15, 17.6, 20.4];
export const travel = (t: number) => 640 * t + 8 * t * t;
export type Kind = 'bar' | 'cross' | 'ring' | 'hand' | 'head';
/** angle: how it is turned when he reaches it, before the world's own turns. spin: radians a second. off: where the hole of a ring is. */ export interface Wreck { t: number; at: number; kind: Kind; angle: number; spin: number; off: [number, number]; heard?: boolean; /** The other place it is in, until he looks. Then sure is 0..1, how far it has come together. */ also?: [number, number]; sure?: number }
const w = (t: number, kind: Kind, turns = 0, spin = 0, off: [number, number] = [0, 0]): Wreck => ({ t, at: travel(t), kind, angle: turns * Math.PI / 2, spin, off });
/** Each thing comes alone first, then turning, then close after another. */
export const COURSE: Wreck[] = [w(2.9, 'bar', .15), w(4.7, 'ring', 0, 0, [38, 46]), w(7.3, 'hand', 0), w(8.9, 'cross', .5, .35), w(11.9, 'bar', 1, .8), w(12.9, 'bar', 0, -.8), { ...w(14.6, 'ring', 0, 0, [-66, 18]), also: [66, -18] }, w(16.5, 'hand', 2, 0), w(17.3, 'hand', 0, 0), w(19.1, 'cross', .2, -.8), w(20.1, 'ring', .3, .5, [52, -40]), w(HEAD_AT, 'head')];
/** Half as thick as each thing is, and the hole of a ring. */ export const BAR = 40, ARM = 25, HOLE = 82, RIM = 74, TIPS = 12, HAND = 150, MOUTH = 74;
/** The eye on its forehead, in the head's own axes, and how big it is for his shots. */ export const EYE = { y: 146, r: 40, hp: { normal: 14, hard: 16, nightmare: 18 } as Record<Level, number> };
export interface Dart { x: number; y: number; z: number; dx: number; dy: number; gone?: boolean }
export interface Trip { t: number; level: Level; wrecks: Wreck[]; darts: Dart[]; events: Event[]; /** health of the eye */ eye: number; pain: number; /** seconds since its mouth fell open, or null */ open: number | null; /** seconds since he went through it */ out: number | null; done: boolean; passed: number; hum: number }
export const begin = (level: Level, t = 0): Trip => ({ t, level, wrecks: COURSE.filter(q => q.t > t + 1).map(q => ({ ...q, spin: q.spin * (level === 'normal' ? 1 : level === 'hard' ? 1.25 : 1.5) })), darts: [], events: [], eye: EYE.hp[level], pain: 0, open: null, out: null, done: false, passed: 0, hum: 0 });
/** How far the world has turned, in radians. */ export const roll = (t: number) => { let a = 0; TURNS.forEach((s, i) => { a += (i % 2 ? -1 : 1) * Math.PI * ease((t - s) / TURN); }); return a; };
/** How deep he is, for the picture, 0..1. */ export const depth = (f: Trip) => f.out === null ? Math.min(.86, f.t / HEAD_AT * .86) : .86 + .14 * ease(f.out / .7);
/** How a wreck is turned now. */ export const angleOf = (q: Wreck, t: number) => q.angle + q.spin * (t - q.t) + roll(t);
/** After the last mouth: dark, one dot of light, then white. */ export const DARK = .22, WHITE = .78;
/** How small he has become: everything outgrows him. */ export const size = (f: Trip) => (1 - .34 * ease(f.t / HEAD_AT)) * (f.out === null ? 1 : 1 - ease(f.out / .25));
/** The middle of a ring's hole now. */ export const holeOf = (q: Wreck, t: number): [number, number] => { const a = roll(t), c = Math.cos(a), s = Math.sin(a); return [q.off[0] * c - q.off[1] * s, q.off[0] * s + q.off[1] * c]; };
/** Where the eye is, in the picture. */ export const eyeOf = (q: Wreck, t: number): [number, number] => { const a = angleOf(q, t); return [-Math.sin(a) * EYE.y, Math.cos(a) * EYE.y]; };
/** Would it strike him at this point? */
export function solid(f: Trip, q: Wreck, x: number, y: number): boolean {
  const a = angleOf(q, f.t), c = Math.cos(a), s = Math.sin(a), u = x * c + y * s, v = y * c - x * s; switch (q.kind) {
    case 'bar': return Math.abs(v) < BAR; case 'cross': return Math.abs(u) < ARM || Math.abs(v) < ARM; case 'hand': return v < TIPS && Math.abs(u) < HAND; case 'head': return f.open === null || Math.hypot(x, y) > MOUTH + 20;
    case 'ring': { const [hx, hy] = holeOf(q, f.t), d = Math.hypot(x - hx, y - hy); return d > HOLE && d < HOLE + RIM; }
  }
}
/** The head, once it is near enough to aim at. */ export const last = (f: Trip): Wreck | null => { const q = f.wrecks.find(q => q.kind === 'head'); return q && f.open === null && q.t - f.t < 3.4 && q.t > f.t ? q : null; };
export const DART = 2300; export function shoot(f: Trip, x: number, y: number, at: [number, number, number]) { f.darts.push({ x, y, z: 6, dx: (at[0] - x) / at[2], dy: (at[1] - y) / at[2] }); }
/** Where he looks settles it. x, y: the point he looks at, far below, or null. Unseen, it settles by itself where he is nearest. */
function look(f: Trip, eye: [number, number] | null, h: { x: number; y: number }, dt: number, say: (kind: string, x: number, y: number) => void) {
  for (const q of f.wrecks) if (q.also) { if (q.sure !== undefined) { q.sure = Math.min(1, q.sure + dt / .18); continue; } const left = q.t - f.t, [ax, ay] = holeOf(q, f.t), a = roll(f.t), c = Math.cos(a), s = Math.sin(a), bx = q.also[0] * c - q.also[1] * s, by = q.also[0] * s + q.also[1] * c, near = (x: number, y: number) => Math.hypot(x - bx, y - by) < Math.hypot(x - ax, y - ay); if (left > 2.1) continue; const seen = eye && Math.min(Math.hypot(eye[0] - ax, eye[1] - ay), Math.hypot(eye[0] - bx, eye[1] - by)) < 62; if (!seen && left > .75) continue; const other = seen ? near(...eye) : near(h.x, h.y); if (other) [q.off, q.also] = [q.also, q.off]; q.sure = 0; say('bone', holeOf(q, f.t)[0], holeOf(q, f.t)[1]); }
}
export function step(f: Trip, h: { /** The point he looks at, measured at a depth. */ eye?: (z: number) => [number, number] | null; x: number; y: number; blow(from: number, what?: string): boolean; /** Moves him. */ push(x: number, y: number): void; power?: number }, dt: number) {
  f.events = []; if (f.done) return; const say = (kind: string, x = 0, y = 0) => f.events.push({ kind, x, y }), was = travel(f.t), t0 = f.t; f.t += dt; f.pain = Math.max(0, f.pain - dt * 7); if (f.open !== null) f.open += dt;
  if (f.out !== null) { const o = f.out; f.out += dt; if (o < .06 && f.out >= .06) say('sunOut'); if (f.out > OUT) f.done = true; return; } if ((f.hum -= dt) <= 0) { f.hum = 4; say('sunFall'); }
  for (const s of TURNS) if (t0 < s && f.t >= s) say('sunTurn'); const a = roll(f.t), pull = 34; h.push(Math.sin(a) * pull * dt, -Math.cos(a) * pull * dt);
  const now = travel(f.t), double = f.wrecks.find(q => q.also && q.t > f.t); if (double) look(f, h.eye?.(double.at - now) ?? null, h, dt, say); for (const q of f.wrecks) { if (!q.heard && q.t - f.t < .43) { q.heard = true; say('sunPass', h.x); } if (q.at <= now && q.at > was) { f.passed++; const hit = solid(f, q, h.x, h.y); if (hit) h.blow(h.x, q.kind === 'head' ? 'Its dead jaws' : 'Wreckage'); if (q.kind === 'head') f.out = 0; } }
  const q = last(f); for (const d of f.darts) {
    const z0 = d.z, x0 = d.x, y0 = d.y; d.z += DART * dt; d.x += d.dx * DART * dt; d.y += d.dy * DART * dt; if (q) { const z = q.at - now, k = (z - z0) / (d.z - z0 || 1); if (k > -1 && k <= 1) { const X = x0 + (d.x - x0) * k, Y = y0 + (d.y - y0) * k, [ex, ey] = eyeOf(q, f.t); if (Math.hypot(X - ex, Y - ey) < EYE.r + z * .006) { d.gone = true; f.pain = 1; f.eye -= h.power ?? 1; say('hit', X, Y); if (f.eye <= 0 && f.open === null) { f.open = 0; say('eyeBurst', X, Y); } } } } if (d.z > 3400) d.gone = true;
  } f.darts = f.darts.filter(d => !d.gone);
}
