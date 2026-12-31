// The spider that ends the level seen from above: rules only, no drawing, no clock but its own. Same plane as Horde.ts: x to the right, z towards the player of the game.
// It is fast, it falls into the waves and rises somewhere else, and it turns time back: the ridge that ran away from it comes home, and so does every blow its blades have left in the floor, the last one first.
// So he chooses with his feet where the floor will strike later. What hurts: its two blades while it darts, a leg that comes down, its rising, the ridge, and what rises out of a hole. Touching it never does.
import { LEVELS, type Event, type Level } from '../../combat'; import type { Crest, Horde, Prey } from '../Horde';
const { hypot, max, min, sin, cos, atan2 } = Math;
export type Act = 'come' | 'watch' | 'dart' | 'stab' | 'sink' | 'rise' | 'turn' | 'dead';
/** Timed with one rifle, 9 a second. */ export const HEALTH = 225;
/** Seconds and units. set: so long before a blow its place is settled, and he can leave it. */
export const DART = { wind: .5, set: .2, speed: 440, past: 82, r: 17, ahead: 20 }, STAB = { beat: .5, wind: .62, set: .27, r: 11, high: 34, reach: 96, stays: .3 }, DIVE = { sinks: .45, swims: 1.25, set: .42, speed: 300, r: 27, hurts: .15, lands: .36 }, TURN = { far: 122, holds: .4, quiet: 40, every: .17, open: 1.7 }, HOLE = { comes: .4, hurts: .16, goes: .35, r: 11, most: 9 };
/** The order it does things in, never by chance. It begins again at the second line, and from there on the holes strike too. */ export const ORDER: Act[][] = [['dart', 'dart', 'stab', 'sink'], ['stab', 'dart', 'dart', 'dart', 'sink'], ['dart', 'stab', 'dart', 'stab', 'sink']];
/** t under 0: the leg is in the air, it lands at 0. */ export interface Stab { leg: number; x: number; z: number; t: number; lead: number; met: boolean }
/** Where a leg went through the floor. t: seconds since it began to come back up, under 0 it waits; null: it sleeps. */ export interface Hole { x: number; z: number; t: number | null; met: boolean }
export class Spider {
  x = 0; z = 0; yaw = 0; act: Act = 'come'; t = 0; hp = HEALTH; flash = 0; events: Event[] = []; stabs: Stab[] = []; holes: Hole[] = []; ridge: Crest | null = null; /** times it has come to the end of a line */ round = 0; /** Where it goes or comes up. */ to: [number, number] = [0, 0]; from: [number, number] = [0, 0]; /** Its place is settled. */ set = false; /** How fast it moves, for its legs. */ vx = 0; vz = 0;
  private line = 0; private next = 0; private rest = .8; private side = 1; private met = false; private done = 0; private warn: number; private echo = 0;
  constructor(level: Level = 'normal', x = 0, z = 0) { this.x = x; this.z = z; this.warn = LEVELS[level].warn; }
  /** It grows quicker each time round, up to a point. */ get haste() { return max(.76, 1 - this.round * .12); } get share() { return max(0, this.hp / HEALTH); } get won() { return this.act === 'dead'; } /** Time runs backwards. */ get back() { return !!this.ridge?.back; } /** It is a body, and shots reach it. */ get solid() { return this.act !== 'come' && this.act !== 'dead' && !(this.act === 'sink' && this.t > DIVE.sinks * .6) && !(this.act === 'rise' && this.t < 0); } /** Its back stands open while it holds time. */ get open() { return this.act === 'turn'; }
  /** The point between its two blades while it darts. */ get point(): [number, number] { return [this.x + sin(this.yaw) * DART.ahead, this.z + cos(this.yaw) * DART.ahead]; } get darting() { return this.act === 'dart' && this.t >= 0; }
  private say(kind: string, x = this.x, z = this.z, level?: number) { this.events.push({ kind, x, y: z, level }); }
  private go(a: Act, t = 0) { this.act = a; this.t = t; this.set = this.met = false; this.done = 0; }
  /** Its coming is over. */ begin() { this.go('watch'); this.rest = .7; }
  hurt(n: number) { if (!this.solid || this.hp <= 0) return; this.hp -= n * (this.open ? TURN.open : 1); this.flash = 1; if (this.hp <= 0) { this.hp = 0; this.go('dead'); this.stabs = []; this.holes = []; this.say('spiderDie'); } }
  nuke() { this.hurt(HEALTH * .15 / (this.open ? TURN.open : 1)); }
  blast(x: number, z: number, r: number, harm: number) { if (hypot(this.x - x, this.z - z) < r + 18) this.hurt(harm); }
  /** Circles his shots meet: its body, its head, the sack behind it. */ get targets(): [number, number, number][] { if (!this.solid) return []; const a = sin(this.yaw), b = cos(this.yaw); return [[this.x, this.z, 16], [this.x + a * 19, this.z + b * 19, 11], [this.x - a * 27, this.z - b * 27, 19]]; }
  private face(p: { x: number; z: number }, dt: number, quick = 9) { const a = atan2(p.x - this.x, p.z - this.z) - this.yaw; this.yaw += atan2(sin(a), cos(a)) * min(1, dt * quick); }
  private walk(x: number, z: number, v: number, dt: number) { const X = x - this.x, Z = z - this.z, d = hypot(X, Z) || 1, q = min(v, d * 7) / d, k = min(1, dt * 11); this.vx += (X * q - this.vx) * k; this.vz += (Z * q - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; }
  private choose() { const line = ORDER[this.line], a = line[this.next++]; if (this.next >= line.length) { this.next = 0; this.line = this.line + 1 < ORDER.length ? this.line + 1 : 1; } this.go(a); if (a === 'dart') { this.t = -DART.wind * this.warn * this.haste; this.say('spiderDraw'); } if (a === 'sink') this.say('spiderSink'); if (a === 'stab') this.done = 0; }
  step(dt: number, p: Prey, H: Horde) {
    this.t += dt; this.flash = max(0, this.flash - dt * 9); const live = !p.dead;
    for (const s of p.shots) { if (s.dead) continue; const w = (s.wide ?? 0) + 2; if (this.targets.some(([x, z, r]) => hypot(s.x - x, s.y - z) < r + w)) { s.dead = true; this.hurt(s.power ?? 1); this.say('hit', s.x, s.y); } }
    const a = this.act; if (a === 'watch') this.watch(dt, p); else if (a === 'dart') this.dart(dt, p); else if (a === 'stab') this.stab(dt, p); else if (a === 'sink' || a === 'rise') this.dive(dt, p, H); else if (a === 'turn') this.turn(dt, p); else if (a === 'come') this.face(p, dt, 4); else { this.vx = this.vz = 0; }
    for (const s of this.stabs) { const was = s.t; s.t += dt; if (s.t < -STAB.set) { const k = min(1, dt * 14), X = p.x + p.vx * s.lead - this.x, Z = p.z + p.vz * s.lead - this.z, d = hypot(X, Z) || 1, q = min(1, STAB.reach / d); s.x += (this.x + X * q - s.x) * k; s.z += (this.z + Z * q - s.z) * k; } if (was < 0 && s.t >= 0) { this.say('spiderStab', s.x, s.z); this.holes.push({ x: s.x, z: s.z, t: null, met: false }); if (this.holes.length > HOLE.most) this.holes.shift(); } if (s.t >= 0 && s.t < .09 && live && !s.met && p.up < STAB.high && hypot(p.x - s.x, p.z - s.z) < STAB.r) s.met = p.blow(s.x, s.z, 'Its leg'); }
    this.stabs = this.stabs.filter(s => s.t < STAB.stays);
    for (const h of this.holes) { if (h.t === null) continue; const was = h.t; h.t += dt; if (was < 0 && h.t >= 0) this.say('spiderStir', h.x, h.z, .6); if (was < HOLE.comes && h.t >= HOLE.comes) this.say('spiderSpike', h.x, h.z); if (spike(h) === 1 && live && !h.met && p.up < STAB.high && hypot(p.x - h.x, p.z - h.z) < HOLE.r) h.met = p.blow(h.x, h.z, 'What its leg left behind'); }
    this.holes = this.holes.filter(h => h.t === null || h.t < HOLE.comes + HOLE.hurts + HOLE.goes);
  }
  /** Runs round him, never still, and looks for its moment. */
  private watch(dt: number, p: Prey) { const a = atan2(this.z - p.z, this.x - p.x) + this.side * .75; this.walk(p.x + cos(a) * 96, p.z + sin(a) * 82, hypot(p.x - this.x, p.z - this.z) > 130 ? 300 : 215, dt); this.face(p, dt); if (this.t > this.rest && !p.dead && hypot(p.x - this.x, p.z - this.z) < 125) { this.rest = max(.26, .55 - this.round * .12); this.side = -this.side; this.choose(); } }
  /** It crouches, then its two blades go through where he was going, and it stands on his other side. */
  private dart(dt: number, p: Prey) {
    if (this.t < 0) { this.walk(this.x, this.z, 0, dt); if (this.t < -DART.set * this.warn) { this.face({ x: p.x + p.vx * .16, z: p.z + p.vz * .16 }, dt, 14); } else if (!this.set) { this.set = true; const d = min(205, max(125, hypot(p.x - this.x, p.z - this.z) + DART.past)); this.from = [this.x, this.z]; this.to = [this.x + sin(this.yaw) * d, this.z + cos(this.yaw) * d]; } return; }
    if (!this.done) { this.done = 1; this.say('spiderDart'); } const [x, z] = this.to, L = hypot(x - this.from[0], z - this.from[1]), gone = hypot(this.x - this.from[0], this.z - this.from[1]), v = DART.speed; this.vx = (x - this.from[0]) / L * v; this.vz = (z - this.from[1]) / L * v; this.x += this.vx * dt; this.z += this.vz * dt;
    const [a, b] = this.point; if (!this.met && !p.dead && hypot(p.x - a, p.z - b) < DART.r) this.met = p.blow(this.x, this.z, 'Its two blades'); if (gone + v * dt >= L) { this.vx *= .2; this.vz *= .2; this.go('watch'); }
  }
  /** One leg after the other, on the beat. From the second round every other one comes down where he is going. */
  private stab(dt: number, p: Prey) { const many = 4 + min(2, this.round); this.face(p, dt, 6); const X = this.x - p.x, Z = this.z - p.z, d = hypot(X, Z) || 1; this.walk(p.x + X / d * 66, p.z + Z / d * 62, 105, dt); if (this.done < many && this.t > this.done * STAB.beat * this.haste) { const i = this.done++; this.stabs.push({ leg: [0, 4, 1, 5][i % 4], x: this.x + sin(this.yaw) * 50, z: this.z + cos(this.yaw) * 50, t: -STAB.wind * this.warn * this.haste, lead: this.round && i % 2 ? .3 : 0, met: false }); this.say('spiderLift', this.x, this.z, .6); } if (this.done >= many && !this.stabs.length) this.go('watch'); }
  /** It falls into the waves. A ripple runs to him, stands still, and it comes up out of it. */
  private dive(dt: number, p: Prey, H: Horde) {
    if (this.act === 'sink') { this.vx = this.vz = 0; if (this.t > DIVE.sinks) { this.to = [this.x, this.z]; this.go('rise', -DIVE.swims); this.say('spiderSwim'); } return; }
    if (this.t < -DIVE.set * this.warn) { const X = p.x + p.vx * .22 - this.x, Z = p.z + p.vz * .22 - this.z, d = hypot(X, Z) || 1, v = min(DIVE.speed, d * 9); this.x += X / d * v * dt; this.z += Z / d * v * dt; this.face(p, dt); return; }
    if (this.t < 0) return; if (!this.done) { this.done = 1; this.say('spiderRise'); } if (this.t < DIVE.hurts && !this.met && !p.dead && hypot(p.x - this.x, p.z - this.z) < DIVE.r) this.met = p.blow(this.x, this.z, 'Its rising');
    if (this.t > DIVE.lands) { H.ridge(this.x, this.z); this.ridge = H.crests[H.crests.length - 1]; this.ridge.quiet = TURN.quiet; this.say('spiderLand'); this.go('turn'); this.echo = 0; }
  }
  /** The ridge runs out, stands, and comes home. While it holds time its back is open. */
  private turn(dt: number, p: Prey) {
    const c = this.ridge!; this.vx = this.vz = 0; this.face(p, dt, 3); if (!c.back) { if (c.d > TURN.far && !c.still) { c.still = true; this.echo = 0; this.say('spiderTurn'); } if (c.still && (this.echo += dt) > TURN.holds) { c.still = false; c.back = true; c.hit = false; if (this.round) [...this.holes].reverse().forEach((h, i) => { h.t = -i * TURN.every; h.met = false; }); } return; }
    if (c.d < 14) { c.d = -1; this.ridge = null; this.round++; this.go('watch'); this.rest = .9; }
  }
}
/** 0 it lies still, up to 1: it hurts, and back. */ export const spike = (h: Hole) => { if (h.t === null || h.t < 0) return 0; const t = h.t; return t < HOLE.comes ? .32 * min(1, t / HOLE.comes * 1.6) : t < HOLE.comes + HOLE.hurts ? 1 : max(0, .9 * (1 - (t - HOLE.comes - HOLE.hurts) / HOLE.goes)); };

