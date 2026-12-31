// The rules of the dark. Nothing here is a thing until light has touched it, and his shots are the light. A black hole bends them, so they reach what he can't aim at.
// Grounded in what is known: heavy things settle for good, light ones smear out again, and what is measured over and over can't change (the Zeno effect). Two waves tied together settle together.
// Thorns obey the same law, so careless light is the danger. No drawing, no clock, no chance.
import type { Event, Level, Target } from '../combat'; import { clamp, touches } from '../combat';
import { BOWL, BRIDGE, HOLES, KEEP, PLACES, SOLID, THORNS, WHEEL, type Hole, type Place } from './shape';
const { hypot, abs, max, min, sign } = Math;
/** real: 0 a wave, 1 a thing. left: seconds until it lets go. stir: a shot went through without deciding it. */ export interface Wave extends Place { real: number; left: number; stir: number }
export interface Thorn { x: number; y: number; r: number; real: number; left: number }
type Light = Target['shots'][number] & { vx?: number; vy?: number };
/** What bears his weight, and what cuts. */ export const FIRM = .5, SHARP = .85;
/** Turns the light: its speed stays, only its way changes, so it circles a hole and never comes to rest. True when it fell in. */
export function bend(s: Light, dt: number, holes: Hole[] = HOLES): boolean {
  for (const h of holes) { const dx = h.x - s.x, dy = h.y - s.y, d = hypot(dx, dy); if (d < h.r) return true; if (d > h.reach || s.vx === undefined || s.vy === undefined) continue; const v = hypot(s.vx, s.vy) || 1, a = h.pull / max(20, d) * (1 - (d / h.reach) ** 4) * dt; s.vx += dx / d * a; s.vy += dy / d * a; const u = v / (hypot(s.vx, s.vy) || 1); s.vx *= u; s.vy *= u; } return false;
}
/** Thicker than a shot flies in one step, so nothing slips through. */ const RIND = 8;
/** What the bowl does to light at a point: 'in' when it has fallen in from above, 'stone' where its bottom and sides stop it. */
export function bowl(x: number, y: number): 'in' | 'stone' | null { const u = abs(x - BOWL.x), v = y - BOWL.y; return u < BOWL.w && v > 5 && v < 24 ? 'in' : u < BOWL.w && v > 5 - RIND && v <= 5 || u >= BOWL.w && u < BOWL.w + RIND && v > 5 - RIND && v < BOWL.high ? 'stone' : null; }
export class Room {
  events: Event[] = []; waves: Wave[] = PLACES.map(p => ({ ...p, real: 0, left: 0, stir: 0 })); thorns: Thorn[] = THORNS.map(t => ({ ...t, real: 0, left: 0 })); wheel = { x: WHEEL.home, real: 0, turn: 0, on: false }; /** How much is held in being by light right now, for the music. */ held = 0; /** A nuke lights everything for a moment. */ private flash = 0;
  constructor(readonly level: Level) {}
  private say(kind: string, x: number, y = 0) { this.events.push({ kind, x, y }); }
  floorAt(x: number, y = 0): number { let best = -Infinity; for (const [a, b, h] of SOLID) if (x >= a && x <= b && y >= h - 7) best = max(best, h); for (const w of this.waves) if (w.real >= FIRM && abs(x - w.x) <= w.w + .1 && y >= w.y - 7) best = max(best, w.y); return best; }
  /** The ground he last stood on that is still there. */ firm(x: number): [number, number] { let best: [number, number] = [-60, 0]; for (const [a, b, h] of SOLID) if (x > a) best = [clamp(x, a + 26, b - 26), h]; return best; }
  /** What has been settled for good before a checkpoint. */ skip(x: number) { for (const w of this.waves) if (w.kind === 'stone' && w.x < x) w.real = 1; }
  nuke() { this.flash = 1.6; }
  private light(w: Wave) { if (w.left <= 0 && w.real < FIRM) this.say(w.kind === 'held' ? 'held' : 'solid', w.x, w.y); w.left = w.kind === 'stone' ? Infinity : KEEP[w.kind][this.level]; }
  private near(x: number, y: number, w: Wave) { return abs(x - w.x) < w.w + 2 && y > w.y - 14 && y < w.y + 12; }
  step(dt: number, h: Target, playing: boolean) {
    this.flash = max(0, this.flash - dt);
    for (const s of h.shots) {
      if (s.dead) continue; if (bend(s, dt)) { s.dead = true; this.say('swallow', s.x, s.y); continue; }
      const met = bowl(s.x, s.y); if (met === 'in') { const w = this.waves.find(q => q.knot)!; s.dead = true; if (w.real < FIRM) { this.light(w); this.say('knot', BOWL.x, BOWL.y); } else this.say('hit', s.x, s.y); continue; }
      if (met) { s.dead = true; this.say('hit', s.x, s.y); continue; }
      for (const w of this.waves) if (this.near(s.x, s.y, w)) { if (w.knot && w.real < FIRM) { if (w.stir <= 0) this.say('smear', w.x, w.y); w.stir = 1.1; } else if (!w.knot) this.light(w); }
      for (const t of this.thorns) if (hypot(s.x - t.x, s.y - t.y) < t.r + 5 + (s.wide ?? 0)) { if (t.left <= 0) this.say('thorn', t.x, t.y); t.left = KEEP.thorn; }
    }
    this.held = 0;
    for (const w of this.waves) { const was = w.real >= FIRM; w.stir = max(0, w.stir - dt); w.left -= dt; const on = w.left > 0 || w.real >= 1 && w.kind === 'stone' || this.flash > 0 && w.kind !== 'stone'; w.real = clamp(w.real + (on ? dt * 9 : -dt * (w.kind === 'held' ? 4 : 2.4)), 0, 1); if (was && w.real < FIRM) this.say('smear', w.x, w.y); if (w.kind !== 'stone') this.held = max(this.held, w.real); }
    for (const t of this.thorns) { t.left -= dt; t.real = clamp(t.real + (t.left > 0 || this.flash > 0 ? dt * 3.4 : -dt * 2.4), 0, 1); if (playing && t.real > SHARP && touches(h, t.x, t.y, t.r)) h.blow(t.x, 'The thorn'); }
    // The wheel is as real as the bridge it is tied to, and rolls to where the light is.
    const q = this.wheel, tied = this.waves.filter(w => w.kind === 'held').reduce((a, w) => max(a, w.real), 0), there = h.x < BRIDGE.b + 90 && h.x > WHEEL.home - 200; q.real = clamp(q.real + (tied > FIRM && there ? dt * 3 : -dt * 3.4), 0, 1);
    if (q.real > SHARP) { if (!q.on) { q.on = true; this.say('wheel', q.x, WHEEL.y); } const v = WHEEL.speed[this.level] * dt, d = min(h.x, WHEEL.end) - q.x, go = sign(d) * min(abs(d), v); q.x += go; q.turn -= go / WHEEL.r; if (playing && touches(h, q.x, WHEEL.y, WHEEL.r)) h.blow(q.x, 'The great thorn'); }
    else if (q.real < .2) { if (q.on) { q.on = false; this.say('smear', q.x, WHEEL.y); } q.x += (WHEEL.home - q.x) * min(1, dt * 2.5); }
  }
  /** How the great hole lifts him: a wind to the side, and how heavy he is. Null where it doesn't reach. */
  draw(x: number, y: number): { gust: number; gravity: number; in: boolean } { let gust = 0, up = 0, fell = false; for (const o of HOLES) { const dx = o.x - x, dy = o.y - y - 20, d = hypot(dx, dy); if (d < o.r + 9) fell = true; if (!o.draw || d > o.reach) continue; const a = o.draw / max(60, d) * (1 - (d / o.reach) ** 4); gust += dx / d * a * .16; up += dy / d * a; } return { gust, gravity: clamp(1 - up / 620, .3, 1.3), in: fell }; }
}
