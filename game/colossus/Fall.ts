// The long fall down its throat, as rules only. x, y: a point in the opening he falls through, 0,0 in the middle. z: how far below him.
import { LEVELS, ease, type Event, type Level } from '../combat'; import type { Gate } from './throat';
/** How far from the middle he may steer. */ export const ROOM = 138; export const LONG = 26;
/** How far he has fallen after so many seconds: faster and faster. */ export const travel = (t: number) => 700 * t + 11 * t * t;
const TURN = Math.PI / 2, g = (at: number, kind: Gate['kind'], turns = 0) => ({ at, kind, angle: turns * TURN });
/** Seconds, and what he has to pass. An iris leaves its middle open, a flap one half. */
const COURSE = [g(3.4, 'iris'), g(5.6, 'flap'), g(7.5, 'flap', 2), g(9.6, 'iris'), g(11.4, 'flap', 1), g(13, 'flap', 3), g(14.8, 'flap', .5), g(16.6, 'iris'), g(18.1, 'flap', 2.5), g(19.5, 'flap', 0), g(20.8, 'iris'), g(22, 'flap', 2), g(23.2, 'iris')];
const MOTHS = [2, 4.6, 6.6, 8.6, 10.4, 12.2, 13.9, 15.7, 17.4, 18.8, 20.2, 21.5], COALS = [4, 8.2, 10.9, 13.6, 15.4, 17.7, 19.1, 21.2, 22.6];
export interface Flyer { id: number; x: number; y: number; z: number; tx: number; ty: number; fx: number; fy: number; hp: number; pain: number; far: number; gone?: boolean }
export interface Ember { x: number; y: number; z: number; dx: number; dy: number; gone?: boolean }
export interface Dart { x: number; y: number; z: number; dx: number; dy: number; gone?: boolean }
export interface Fall { t: number; level: Level; gates: Gate[]; passed: number; moths: Flyer[]; embers: Ember[]; darts: Dart[]; events: Event[]; born: number; heat: number; done: boolean; rush: number }
export const begin = (level: Level, t = 0): Fall => ({ t, level, gates: COURSE.filter(c => c.at > t + 1).map(c => ({ ...c, at: travel(c.at) })), passed: 0, moths: [], embers: [], darts: [], events: [], born: 0, heat: 0, done: false, rush: 0 });
/** Is this point of a gate solid? */
export const solid = (q: Gate, x: number, y: number) => q.kind === 'iris' ? Math.hypot(x, y) > 84 : -Math.sin(q.angle) * x + Math.cos(q.angle) * y < -7;
/** Shoots from a point towards a point far below. */ export function shoot(f: Fall, x: number, y: number, at: [number, number, number]) { f.darts.push({ x, y, z: 6, dx: (at[0] - x) / at[2], dy: (at[1] - y) / at[2] }); }
export const DART = 2300, MOTH = 640, EMBER = 900;
export function step(f: Fall, h: { x: number; y: number; vx: number; vy: number; blow(from: number, what?: string): boolean; power?: number }, dt: number) {
  f.events = []; if (f.done) return; const L = LEVELS[f.level], say = (kind: string, x = 0, y = 0) => f.events.push({ kind, x, y }), was = f.t, due = (t: number) => was < t && f.t >= t; f.t += dt; if ((f.rush -= dt) <= 0) { f.rush = 4; say('throatFall'); }
  const now = travel(f.t); f.heat = ease((f.t - LONG + 7) / 7); for (const q of f.gates) if (q.at <= now && q.at > travel(was)) { f.passed++; say('gullet', h.x, h.y); if (solid(q, h.x, h.y)) h.blow(h.x, 'Wall of the throat'); }
  // Moths climb out of the dark. Half way up they choose where he is.
  const wave = (k: number) => f.level === 'normal' ? k : k + 1;
  MOTHS.forEach((t, i) => { if (due(t - 1.6)) for (let n = 0; n < wave(1 + i % 3); n++) { const a = f.born * 2.4, r = 70 + 40 * (n % 2); f.moths.push({ id: f.born++, x: Math.cos(a) * r, y: Math.sin(a) * r, z: 2500 + n * 260, fx: Math.cos(a) * r, fy: Math.sin(a) * r, tx: 0, ty: 0, hp: 2, pain: 0, far: 0 }); if (!n) say('enemyDive', h.x); } });
  for (const m of f.moths) { m.pain = Math.max(0, m.pain - dt * 6); m.z -= MOTH / L.warn * dt; if (m.z > 700) { m.tx = h.x; m.ty = h.y; m.far = m.z; m.fx = m.x; m.fy = m.y; m.x += Math.cos(f.t * 3 + m.id) * 30 * dt; } else { const k = ease(1 - m.z / m.far); m.x = m.fx + (m.tx - m.fx) * k; m.y = m.fy + (m.ty - m.fy) * k; } if (m.z < 0) { m.gone = true; if (Math.hypot(m.x - h.x, m.y - h.y) < 19) h.blow(m.x, 'Moth'); } }
  // Embers from the furnace fly straight at him, three in a line: move across it.
  COALS.forEach((t, i) => { if (due(t - .6)) { say('coal', h.x); const a = i * 1.9, c = Math.cos(a), s = Math.sin(a), many = f.level === 'normal' ? 1 : 2; for (let n = -many; n <= many; n++) { const Z = 1900, x = Math.sin(i * 2.1) * 60, y = Math.cos(i * 1.7) * 60, T = [h.x + c * n * 46, h.y + s * n * 46]; f.embers.push({ x, y, z: Z, dx: (T[0] - x) / Z, dy: (T[1] - y) / Z }); } } });
  for (const e of f.embers) { const d = EMBER / L.warn * dt; e.z -= d; e.x += e.dx * d; e.y += e.dy * d; if (e.z < 0) { e.gone = true; if (Math.hypot(e.x - h.x, e.y - h.y) < 17) h.blow(e.x, 'Ember'); } }
  for (const d of f.darts) { const a = d.z; d.z += DART * dt; d.x += d.dx * DART * dt; d.y += d.dy * DART * dt; for (const m of f.moths) if (!m.gone && m.z > a - 30 && m.z < d.z + 30 && Math.hypot(m.x - d.x, m.y - d.y) < 26 + m.z * .012) { d.gone = true; m.pain = 1; if ((m.hp -= h.power ?? 1) <= 0) { m.gone = true; say('enemyDie', m.x, m.y); } else say('hit', m.x, m.y); break; } for (const q of f.gates) if (q.at - now > a && q.at - now < d.z && solid(q, d.x, d.y)) d.gone = true; if (d.z > 3200) d.gone = true; }
  f.moths = f.moths.filter(m => !m.gone); f.embers = f.embers.filter(m => !m.gone); f.darts = f.darts.filter(m => !m.gone); if (f.t >= LONG) { f.done = true; say('swallow'); }
}
