// The long fall down its throat, as rules only. x, y: a point in the opening he falls through, 0,0 in the middle. z: how far below him.
// Nothing flies at him. What has a hole is steered through; what has none is shot open.
import { LEVELS, ease, harm, type Event, type Level } from '../combat'; import type { Gate } from './throat';
/** How far from the middle he may steer. */ export const ROOM = 138; export const LONG = 30;
/** How far he has fallen after so many seconds: faster and faster. */ export const travel = (t: number) => 700 * t + 11 * t * t;
/** The clenched teeth: six across, each this wide. */ export const FANGS = 6, FANG = 50; const fangAt = (i: number) => (i - (FANGS - 1) / 2) * FANG;
/** A knot's size for his shots, and how close to a skin it lies. */ const KNOT = 34;
const TURN = Math.PI / 2, g = (at: number, kind: Gate['kind'], turns = 0, more: Partial<Gate> = {}): Gate => ({ at, kind, angle: turns * TURN, ...more });
/** A skin with these knots; it tears when all are burst. */ const caul = (at: number, ...knots: [number, number][]) => g(at, 'caul', 0, { parts: knots.map(([x, y]) => ({ x, y, hp: 7 - knots.length, pain: 0 })) });
/** Teeth shut across the way; each that breaks leaves a gap. */ const clench = (at: number, turns: number) => g(at, 'clench', turns, { parts: Array.from({ length: FANGS }, (_, i) => ({ x: fangAt(i), y: 0, hp: 5, pain: 0 })) });
/** Seconds, and what he has to pass. An iris leaves its middle open, a flap one half. Each new thing comes alone first. */
const COURSE: Gate[] = [g(3.2, 'iris'), g(5, 'flap'), caul(7.6, [40, 52]), g(9.2, 'flap', 2), clench(11.8, 0), g(13.4, 'iris'), caul(15.8, [-70, 30], [70, -30]), g(17.2, 'flap', 1), clench(19.4, 1), g(20.8, 'flap', 3), g(22, 'iris'), caul(24.2, [0, 82], [-74, -44], [74, -44]), g(25.5, 'flap', .5), clench(27.4, .5), caul(29.7, [-46, 50])];
export interface Dart { x: number; y: number; z: number; dx: number; dy: number; /** what it does, in rifle shots */ power?: number; /** how deep it gets */ reach?: number; gone?: boolean }
export interface Fall { t: number; level: Level; gates: Gate[]; passed: number; darts: Dart[]; events: Event[]; heat: number; done: boolean; rush: number }
/** Harder levels grow tougher knots and teeth. */ const tough: Record<Level, number> = { normal: 1, hard: 1.35, nightmare: 1.7 };
export const begin = (level: Level, t = 0): Fall => ({ t, level, gates: COURSE.filter(c => c.at > t + 1).map(c => ({ ...c, at: travel(c.at), parts: c.parts?.map(p => ({ ...p, hp: Math.round(p.hp * tough[level]) })) })), passed: 0, darts: [], events: [], heat: 0, done: false, rush: 0 });
const alive = (q: Gate) => !!q.parts?.some(p => p.hp > 0);
/** From the picture's axes to the gate's own. */ const own = (q: Gate, x: number, y: number): [number, number] => { const c = Math.cos(q.angle), s = Math.sin(q.angle); return [x * c + y * s, y * c - x * s]; };
/** Is this point of a gate solid? */
export function solid(q: Gate, x: number, y: number): boolean {
  if (q.kind === 'iris') return Math.hypot(x, y) > 84; const [u, v] = own(q, x, y); if (q.kind === 'flap') return v < -7; if (q.kind === 'caul') return alive(q);
  return q.parts!.some(p => p.hp > 0 && Math.abs(u - p.x) < FANG / 2 - 3);
}
/** The parts of a gate that his shots can break, in the picture's axes: x, y, radius, which. Of a tooth he may hit any height, so its point follows y. */
export function marks(q: Gate, x = 0, y = 0): [number, number, number, number][] { const c = Math.cos(q.angle), s = Math.sin(q.angle); return (q.parts ?? []).flatMap((p, i) => { if (p.hp <= 0) return []; const v = q.kind === 'clench' ? Math.max(-120, Math.min(120, own(q, x, y)[1])) : p.y; return [[p.x * c - v * s, p.x * s + v * c, q.kind === 'clench' ? FANG / 2 : KNOT, i]] as [number, number, number, number][]; }); }
/** The next gate that has to be shot open, if it can already be seen. */ export const shut = (f: Fall): Gate | null => { const now = travel(f.t); return f.gates.find(q => q.at > now && q.at < travel(f.t + SIGHT) && alive(q)) ?? null; };
/** Shoots from a point towards a point far below. */ export function shoot(f: Fall, x: number, y: number, at: [number, number, number], gun?: { power: number; life?: number; turn?: number }) { f.darts.push({ x, y, z: 6, power: gun?.power, reach: gun?.life && !gun.turn ? 1500 : 3400, dx: (at[0] - x) / at[2], dy: (at[1] - y) / at[2] }); }
/** A nuke breaks open whatever is shut ahead of him. */ export function blast(f: Fall) { const q = shut(f); if (!q) return; for (const p of q.parts!) if (p.hp > 0) { p.hp = 0; p.pain = 1; f.events.push({ kind: q.kind === 'clench' ? 'fangBreak' : 'knotBurst', x: p.x, y: p.y }); } if (q.kind === 'caul') { q.torn = 0; f.events.push({ kind: 'caulTear', x: 0, y: 0 }); } }
/** How fast his shots leave him, and how many seconds ahead his aim takes to a gate by itself. */ export const DART = 2300, SIGHT = 2.2;
export function step(f: Fall, h: { x: number; y: number; vx: number; vy: number; blow(from: number, what?: string): boolean; power?: number }, dt: number) {
  f.events = []; if (f.done) return; const say = (kind: string, x = 0, y = 0) => f.events.push({ kind, x, y }), was = travel(f.t); f.t += dt; if ((f.rush -= dt) <= 0) { f.rush = 4; say('throatFall'); }
  const now = travel(f.t), rush = (now - was) / dt; f.heat = ease((f.t - LONG + 9) / 9);
  for (const q of f.gates) {
    for (const p of q.parts ?? []) p.pain = Math.max(0, p.pain - dt * 7); if (q.torn !== undefined) q.torn += dt;
    if (q.at <= now && q.at > was) { f.passed++; say('gullet', h.x, h.y); if (solid(q, h.x, h.y)) { h.blow(h.x, WHAT[q.kind]);
      // He goes through it all the same, and leaves a hole.
      if (q.kind === 'caul') { for (const p of q.parts!) p.hp = 0; q.torn = 0; say('caulTear'); } if (q.kind === 'clench') { const [u] = own(q, h.x, h.y); for (const p of q.parts!) if (p.hp > 0 && Math.abs(p.x - u) < FANG / 2 + 6) p.hp = 0; say('fangBreak', h.x, h.y); } } }
  }
  for (const d of f.darts) {
    // A shot flies on from where he is, so it closes in on a gate faster than he does.
    const a = d.z, x = d.x, y = d.y; d.z += DART * dt; d.x += d.dx * DART * dt; d.y += d.dy * DART * dt;
    for (const q of f.gates) {
      const z = q.at - now; if (d.gone || z < a - rush * dt || z > d.z) continue; const k = Math.max(0, Math.min(1, (z - a) / (d.z - a || 1))), X = x + (d.x - x) * k, Y = y + (d.y - y) * k, m = marks(q, X, Y).filter(([mx, my, r]) => Math.hypot(X - mx, Y - my) < r + z * .006).sort((p, r) => Math.hypot(X - p[0], Y - p[1]) - Math.hypot(X - r[0], Y - r[1]))[0];
      if (m) { const p = q.parts![m[3]]; d.gone = true; p.pain = 1; p.hp -= harm(h, d); if (p.hp > 0) say(q.kind === 'clench' ? 'bone' : 'hit', X, Y); else if (q.kind === 'clench') say('fangBreak', X, Y); else { say('knotBurst', X, Y); if (!alive(q)) { q.torn = 0; say('caulTear'); } } } else if (solid(q, X, Y)) { d.gone = true; say('blocked', X, Y); }
    } if (d.z > d.reach!) d.gone = true;
  }
  f.darts = f.darts.filter(d => !d.gone); if (f.t >= LONG) { f.done = true; say('swallow'); }
}
/** What admin mode calls a hit. */ export const WHAT: Record<Gate['kind'], string> = { iris: 'Wall of the throat', flap: 'Wall of the throat', caul: 'Skin across the throat', clench: 'Clenched teeth' };
