// The long fall down its throat, as rules only. x, y: a point in the opening he falls through, 0,0 in the middle. z: how far below him.
// Nothing flies at him. What has a hole is steered through; what has none is shot open.
import { LEVELS, ease, harm, type Event, type Level } from '../combat'; import type { Gate } from './throat';
/** How far from the middle he may steer. */ export const ROOM = 138; export const LONG = 46;
/** Units a second at the top, and how much of it he gains: a plunge that never stops getting faster. 700 to 1360 was too fast to play and 320 to 430 felt like floating. What he meets is set in seconds (COURSE), so the speed takes no time from him. */
const FAST = 620, GAIN = 2.6; /** How far he has fallen after so many seconds. */ export const travel = (t: number) => FAST * t + GAIN * t * t, speed = (t: number) => FAST + 2 * GAIN * t; /** When he is that far down. */ export const when = (at: number) => (Math.sqrt(FAST * FAST + 4 * GAIN * at) - FAST) / (2 * GAIN);
/** The clenched teeth: six across, each this wide. */ export const FANGS = 6, FANG = 50; const fangAt = (i: number) => (i - (FANGS - 1) / 2) * FANG;
/** A knot's size for his shots, and how close to a skin it lies. */ const KNOT = 34; /** A clot that hangs loose in the way, for his body. */ export const CLOT = 30;
const TURN = Math.PI / 2, g = (at: number, kind: Gate['kind'], turns = 0, more: Partial<Gate> = {}): Gate => ({ at, kind, angle: turns * TURN, ...more });
/** What one shot of the rifle does. Everything in the way is counted in these: the user found it took too many. */ const RIFLE = .75;
/** Shots for each knot of a skin with one, two or three of them. */ const KNOTS = [4, 3, 2].map(n => n * RIFLE);
/** A skin with these knots; it tears when all are burst. spin: it writhes round. */ const caul = (at: number, knots: [number, number][], spin = 0) => g(at, 'caul', 0, { spin, parts: knots.map(([x, y]) => ({ x, y, hp: KNOTS[knots.length - 1], pain: 0 })) });
/** Teeth shut across the way; each that breaks leaves a gap. */ const clench = (at: number, turns: number, hp = 4 * RIFLE) => g(at, 'clench', turns, { parts: Array.from({ length: FANGS }, (_, i) => ({ x: fangAt(i), y: 0, hp, pain: 0 })) });
/** Clots of its blood on their cords, circling the way down: shoot a hole in the ring, or steer through where it is open. */ const clots = (at: number, n: number, r: number, spin: number, middle = false) => g(at, 'clots', 0, { spin, parts: [...Array.from({ length: n }, (_, i) => ({ x: r * Math.cos(i / n * 2 * Math.PI), y: r * Math.sin(i / n * 2 * Math.PI), hp: 2 * RIFLE, pain: 0 })), ...(middle ? [{ x: 0, y: 0, hp: 2 * RIFLE, pain: 0 }] : [])] });
/** Seconds, and what he has to pass. An iris leaves its middle open, a flap one half. Each new thing comes alone first, then they begin to turn. */
const COURSE: Gate[] = [g(3.6, 'iris'), g(6.4, 'flap'), caul(9.6, [[40, 52]]), clots(12.2, 3, 74, .35), g(14.4, 'flap', 2), clench(17.4, 0), clots(20, 5, 88, -.45, true), g(22, 'iris'), caul(24.8, [[-70, 30], [70, -30]], .35), g(27, 'flap', 1, { spin: .55 }), clots(29.2, 6, 96, .5, true), clench(31.8, 1, 5 * RIFLE), g(33.8, 'flap', 3, { spin: -.6 }), caul(36.6, [[0, 82], [-74, -44], [74, -44]], -.4), clots(38.6, 7, 92, .7, true), g(40.4, 'flap', .5, { spin: .7 }), clench(42.8, .5, 5 * RIFLE), caul(45.4, [[-60, 40], [60, 40]], .5)];
export interface Dart { x: number; y: number; z: number; dx: number; dy: number; /** what it does, in rifle shots */ power?: number; /** how deep it gets */ reach?: number; gone?: boolean }
export interface Fall { t: number; level: Level; gates: Gate[]; passed: number; darts: Dart[]; events: Event[]; heat: number; done: boolean; rush: number }
/** Harder levels grow tougher knots and teeth. */ const tough: Record<Level, number> = { normal: 1, hard: 1.35, nightmare: 1.7 };
export const begin = (level: Level, t = 0): Fall => ({ t, level, gates: COURSE.filter(c => c.at > t + 1).map(c => ({ ...c, at: travel(c.at), parts: c.parts?.map(p => ({ ...p, hp: Math.round(p.hp * tough[level] / RIFLE) * RIFLE })) })), passed: 0, darts: [], events: [], heat: 0, done: false, rush: 0 });
const alive = (q: Gate) => !!q.parts?.some(p => p.hp > 0);
/** What turns, turns so that it always stands the same way when he gets there. */ const turnTo = (q: Gate, t: number) => { if (!q.spin) return; q.home ??= q.angle; q.angle = q.home + q.spin * (t - when(q.at)); };
/** From the picture's axes to the gate's own. */ const own = (q: Gate, x: number, y: number): [number, number] => { const c = Math.cos(q.angle), s = Math.sin(q.angle); return [x * c + y * s, y * c - x * s]; };
/** Is this point of a gate solid? */
export function solid(q: Gate, x: number, y: number): boolean {
  if (q.kind === 'iris') return Math.hypot(x, y) > 84; const [u, v] = own(q, x, y); if (q.kind === 'flap') return v < -7; if (q.kind === 'caul') return alive(q); if (q.kind === 'clots') return q.parts!.some(p => p.hp > 0 && Math.hypot(u - p.x, v - p.y) < CLOT);
  return q.parts!.some(p => p.hp > 0 && Math.abs(u - p.x) < FANG / 2 - 3);
}
/** The parts of a gate that his shots can break, in the picture's axes: x, y, radius, which. Of a tooth he may hit any height, so its point follows y. */
export function marks(q: Gate, x = 0, y = 0): [number, number, number, number][] { const c = Math.cos(q.angle), s = Math.sin(q.angle); return (q.parts ?? []).flatMap((p, i) => { if (p.hp <= 0) return []; const v = q.kind === 'clench' ? Math.max(-120, Math.min(120, own(q, x, y)[1])) : p.y; return [[p.x * c - v * s, p.x * s + v * c, q.kind === 'clench' ? FANG / 2 : KNOT, i]] as [number, number, number, number][]; }); }
/** The next gate that has to be shot open, if it can already be seen. */ export const shut = (f: Fall): Gate | null => { const now = travel(f.t); return f.gates.find(q => q.at > now && q.at < travel(f.t + SIGHT) && alive(q)) ?? null; };
/** Shoots from a point towards a point far below. */ export function shoot(f: Fall, x: number, y: number, at: [number, number, number], gun?: { power: number; life?: number; turn?: number; fan?: [number, number, number] }) { for (let i = 0; i < (gun?.fan?.[0] ?? 1); i++) { /* down here the cone is round: one in the middle, three around it, the rest outside them */ const r = !i ? 0 : i < 4 ? .06 : .13, a = i * 2.4; f.darts.push({ x, y, z: 6, power: gun?.power, reach: gun?.life && !gun.turn ? 1500 : 4200, dx: (at[0] - x) / at[2] + r * Math.cos(a), dy: (at[1] - y) / at[2] + r * Math.sin(a) }); } }
/** A nuke breaks open whatever is shut ahead of him. */ export function blast(f: Fall) { const q = shut(f); if (!q) return; for (const p of q.parts!) if (p.hp > 0) { p.hp = 0; p.pain = 1; f.events.push({ kind: q.kind === 'clench' ? 'fangBreak' : 'knotBurst', x: p.x, y: p.y }); } if (q.kind === 'caul') { q.torn = 0; f.events.push({ kind: 'caulTear', x: 0, y: 0 }); } }
/** How fast his shots leave him, and how many seconds ahead his aim takes to a gate by itself. */ export const DART = 2300, SIGHT = 3.6;
export function step(f: Fall, h: { x: number; y: number; vx: number; vy: number; blow(from: number, what?: string): boolean; power?: number }, dt: number) {
  f.events = []; if (f.done) return; const say = (kind: string, x = 0, y = 0) => f.events.push({ kind, x, y }), was = travel(f.t); f.t += dt; if ((f.rush -= dt) <= 0) { f.rush = 4; say('throatFall'); }
  const now = travel(f.t), rush = (now - was) / dt; f.heat = ease((f.t - LONG + 9) / 9);
  for (const q of f.gates) {
    turnTo(q, f.t); for (const p of q.parts ?? []) p.pain = Math.max(0, p.pain - dt * 7); if (q.torn !== undefined) q.torn += dt;
    if (q.at <= now && q.at > was) { f.passed++; say('gullet', h.x, h.y); if (solid(q, h.x, h.y)) { h.blow(h.x, WHAT[q.kind]);
      // He goes through it all the same, and leaves a hole.
      if (q.kind === 'caul') { for (const p of q.parts!) p.hp = 0; q.torn = 0; say('caulTear'); } if (q.kind === 'clots') { const [u, v] = own(q, h.x, h.y); for (const p of q.parts!) if (Math.hypot(u - p.x, v - p.y) < CLOT) p.hp = 0; say('knotBurst', h.x, h.y); } if (q.kind === 'clench') { const [u] = own(q, h.x, h.y); for (const p of q.parts!) if (p.hp > 0 && Math.abs(p.x - u) < FANG / 2 + 6) p.hp = 0; say('fangBreak', h.x, h.y); } } }
  }
  for (const d of f.darts) {
    // A shot flies on from where he is, so it closes in on a gate faster than he does.
    const a = d.z, x = d.x, y = d.y; d.z += DART * dt; d.x += d.dx * DART * dt; d.y += d.dy * DART * dt;
    for (const q of f.gates) {
      const z = q.at - now; if (d.gone || z < a - rush * dt || z > d.z) continue; const k = Math.max(0, Math.min(1, (z - a) / (d.z - a || 1))), X = x + (d.x - x) * k, Y = y + (d.y - y) * k, m = marks(q, X, Y).filter(([mx, my, r]) => Math.hypot(X - mx, Y - my) < r + z * .006).sort((p, r) => Math.hypot(X - p[0], Y - p[1]) - Math.hypot(X - r[0], Y - r[1]))[0];
      if (m) { const p = q.parts![m[3]]; d.gone = true; p.pain = 1; p.hp -= harm(h, d); if (p.hp > 0) say(q.kind === 'clench' ? 'bone' : 'hit', X, Y); else if (q.kind === 'clench') say('fangBreak', X, Y); else { say('knotBurst', X, Y); if (!alive(q) && q.kind === 'caul') { q.torn = 0; say('caulTear'); } } } else if (solid(q, X, Y)) { d.gone = true; say('blocked', X, Y); }
    } if (d.z > d.reach!) d.gone = true;
  }
  f.darts = f.darts.filter(d => !d.gone); if (f.t >= LONG) { f.done = true; say('swallow'); }
}
/** What admin mode calls a hit. */ export const WHAT: Record<Gate['kind'], string> = { iris: 'Wall of the throat', flap: 'Wall of the throat', caul: 'Skin across the throat', clench: 'Clenched teeth', clots: 'Hanging clot' };
