// The climb, as rules only: no drawing, no clock, no randomness. x is the distance along the giant's arm (s in space.ts).
// It wakes, slaps at him like at a fly, raises its arm under him, and at last ploughs its own flesh open to catch him.
import { LEVELS, clamp, ease, touches, type Event, type Level, type Target } from '../combat';
import type { Spawn } from '../zone/level'; import { hatch, live, type Yard } from '../enemies/Brood';
import { FINGER, FINGERS, RINGS, WOUNDS } from './shape'; import type { Pose } from './space';
export const START = 60, /** Where the arm throws him off. */ TOP = 3300;
export const CHECKPOINTS = [START, 905, 1345, 1735];
/** The very edge still holds him. */ export const floorAt = (s: number) => WOUNDS.some(([a, b]) => s > a + 4 && s < b - 4) ? -Infinity : 0;
/** The great look back: when it begins, when the eyes open, when it roars, when he is back in play. */ export const REVEAL = { at: 590, eyes: [3, 3.4, 3.8], roar: 4.6, hold: 6.3, end: 8.4 };
/** The slaps come between these two, and nobody leaves before the third, which is the wipe. */ export const SWAT = { from: 900, to: 1295, slaps: 3, every: 2.5, warn: 1.8, lock: .85, down: .55 };
/** The third time it gives up on fingers and wipes him away like crumbs: the hand lies down flat on the road ahead and sweeps back over it. No way round and none through: he has to hang over it. low: what it leaves free. */
export const WIPE = { from: 1130, ahead: 270, warn: 1.7, speed: 300, wide: 2 * (FINGERS[3] + FINGER), low: 62, gone: 620 };
/** x: the edge that comes at him. */ export interface Wipe { x: number; t: number; warn: number; hit: boolean; landed: boolean }
/** How high the wiping hand is over the road: it comes down in the first half of its warning, and lifts off when it is past. */
export const wiped = (w: Wipe) => 520 * (1 - ease(w.t / (w.warn * .55))) + 700 * ease((RINGS[1][0] - 300 - w.x) / 320);
export const ARENA = { x: 1515, half: 178, from: 1420, turn: 9, /** Seconds of the turn in which nothing attacks, so that he can look. */ still: 5 };
export const RAKE = { from: 1790, behind: 330, speed: 94, reach: FINGERS[3] + FINGER };
const at = (kind: Spawn['kind'], x: number, more: Partial<Spawn> = {}): Spawn => ({ kind, x, ...more }), A = ARENA.x;
const SPAWNS: Spawn[] = [at('husk', 330), at('husk', 440), at('moth', 520, { deep: true, y: 150 }), at('husk', 575), at('husk', 1270), at('husk', 1330),
  at('throat', 1880), at('moth', 2060, { deep: true, y: 160 }), at('husk', 2125), at('husk', 2300), at('throat', 2335), at('moth', 2520, { deep: true, y: 150 }), at('husk', 2705), at('moth', 2880, { deep: true, y: 150 }), at('husk', 2925), at('husk', 3105)];
export const WAVES: Spawn[][] = [[at('husk', A + 330), at('husk', A - 330), at('moth', A + 90, { y: 230 })], [at('throat', A - 95), at('husk', A + 340), at('husk', A + 400), at('moth', A - 120, { deep: true, y: 170 })], [at('throat', A + 110), at('moth', A - 160, { y: 230 }), at('moth', A + 170, { y: 240 }), at('husk', A - 340), at('husk', A + 360)]];
/** How the arm is held along the way: from its rest, through straight up, to a steep slope at the shoulder. */
const REST: Pose = { fore: 0, elbow: .82 }, STEEP: Pose = { fore: 1.5, elbow: -.5 }, BENDS: [number, Pose][] = [[1700, STEEP], [2150, { fore: 1.2, elbow: -.75 }], [2650, { fore: .8, elbow: .1 }], [3150, { fore: .45, elbow: .55 }]];
const mix = (a: Pose, b: Pose, k: number): Pose => ({ fore: a.fore + (b.fore - a.fore) * k, elbow: a.elbow + (b.elbow - a.elbow) * k });
/** How high the hand is u seconds after the blow (before it, under 0). It comes down over him and follows him, stops low enough to show between which fingers he stands, rears straight up from there, and strikes the same places. */
export function reach(t: number, warn: number): number {
  const u = t - warn; if (u >= 0) return u < SWAT.down ? 0 : 900 * ease((u - SWAT.down) / .8);
  return 640 * (1 - ease(t / (warn - SWAT.lock))) + 98 + 112 * ease((u + .5) / .3) - 210 * clamp((u + .1) / .1, 0, 1) ** 2;
}
export interface Slap { x: number; t: number; warn: number; hit: boolean; side: number }
export class Climb {
  /** Seconds into the great look back, -1 before it. */ reveal = -1; slap: Slap | null = null; wipe: Wipe | null = null; slaps = 0; private rest = 0;
  /** Seconds since the arm began to rise, -1 before. */ turn = -1; wave = -1; private pause = 0;
  /** The front finger of the hand that ploughs after him, or null. */ rake: number | null = null; raked = 0; private rasp = 0; done = false; pose: Pose = REST;
  private coming: Spawn[];
  constructor(readonly level: Level, readonly checkpoint = 0) {
    const x = CHECKPOINTS[checkpoint]; this.coming = SPAWNS.filter(s => s.x > x + 60); if (checkpoint > 0) this.reveal = REVEAL.end; if (checkpoint > 1) this.slaps = SWAT.slaps; if (checkpoint > 2) { this.wave = WAVES.length; this.turn = ARENA.turn; } this.pose = this.held(x);
  }
  /** Which part he is in. */ get part(): 'offering' | 'reveal' | 'swat' | 'turning' | 'scraping' { return this.reveal < 0 ? 'offering' : this.reveal < REVEAL.end ? 'reveal' : this.locked ? 'turning' : this.wave >= WAVES.length ? 'scraping' : 'swat'; }
  get locked() { return this.wave >= 0 && this.wave < WAVES.length; }
  get bounds(): [number, number] { return this.locked ? [ARENA.x - ARENA.half, ARENA.x + ARENA.half] : [START - 40, this.reveal < REVEAL.end ? 684 : this.slaps < SWAT.slaps || this.slap || this.wipe ? SWAT.to : this.wave < 0 ? ARENA.x + ARENA.half : 1e9]; }
  private held(x: number): Pose { if (this.turn < 0) return REST; if (this.turn < ARENA.turn) return mix(REST, STEEP, ease(this.turn / ARENA.turn)); const i = BENDS.findIndex(b => b[0] > x); return i === 0 ? STEEP : i < 0 ? BENDS[BENDS.length - 1][1] : mix(BENDS[i - 1][1], BENDS[i][1], ease((x - BENDS[i - 1][0]) / (BENDS[i][0] - BENDS[i - 1][0]))); }
  step(dt: number, h: Target, y: Yard, alive: boolean) {
    const say = (kind: string, x = h.x, b = 0) => y.events.push({ kind, x, y: b }), L = LEVELS[this.level], spawn = (s: Spawn) => y.foes.push(hatch(y.next(), s, h.x)), was = this.reveal;
    // It has been there all the time. While he finds out, nothing else happens.
    if (this.reveal < 0 && h.x > REVEAL.at && alive) { this.reveal = 0; say('giantWake'); y.bolts = []; }
    else if (this.reveal >= 0 && this.reveal < REVEAL.end) { this.reveal += dt; const passed = (t: number) => was < t && this.reveal >= t; if (passed(1.2)) y.foes = []; for (const t of REVEAL.eyes) if (passed(t)) say('eyeOpen'); if (passed(REVEAL.roar)) say('giantRoar'); }
    const calm = this.reveal >= 0 && this.reveal < REVEAL.end;
    if (!calm) this.coming = this.coming.filter(s => { if (s.x > h.x + 300 || s.x > 1700 && this.wave < WAVES.length || this.reveal < 0 && s.x > REVEAL.at) return true; if (this.reveal >= REVEAL.end && s.x < 1700 && s.x > SWAT.to - 60 && this.slaps < 2) return true; spawn(s); return false; });
    // Four fingers, one of them above him. Beside it he is safe.
    if (!this.slap && !this.wipe && alive && this.reveal >= REVEAL.end && this.slaps < SWAT.slaps - 1 && h.x > SWAT.from && (this.rest -= dt) <= 0) { this.slaps++; this.slap = { x: h.x, t: 0, warn: SWAT.warn * L.warn + (this.slaps === 1 ? .35 : 0), hit: false, side: this.slaps % 2 ? 1 : -1 }; say('handRise'); }
    const s = this.slap; if (s) {
      s.t += dt; const u = s.t - s.warn; if (u < -SWAT.lock) s.x = h.x - s.side * FINGERS[2];
      if (u >= 0 && !s.hit) { s.hit = true; say('handSlap', h.x); say('rubble', h.x); for (const f of FINGERS) say('dust', s.x + f); for (const f of y.foes) if (!f.gone && FINGERS.some(q => Math.abs(f.x - s.x - q) < FINGER + 6) && f.y < 60) { f.gone = f.slain = true; say('enemyDie', f.x, f.y + 12); } }
      if (u >= 0 && u < .12) { for (const f of FINGERS) if (Math.abs(h.x - s.x - f) < FINGER + 4) h.blow(s.x + f, 'Slapping hand'); } if (u > SWAT.down + .75) { this.slap = null; this.rest = (SWAT.every - 1.6) * L.rest; }
    }
    if (this.slaps === SWAT.slaps - 1 && !this.slap && alive && h.x > WIPE.from && (this.rest -= dt) <= 0) { this.slaps++; this.wipe = { x: RINGS[1][0] + WIPE.ahead, t: 0, warn: WIPE.warn * L.warn, hit: false, landed: false }; say('handRise'); }
    const p = this.wipe; if (p) {
      p.t += dt; if (!p.landed && p.t > p.warn * .55) { p.landed = true; say('handSlap', p.x); say('dust', p.x); } if (p.t > p.warn) { if (p.t - dt <= p.warn) say('handScrape', p.x); p.x -= WIPE.speed * dt; } const over = (x: number) => x > p.x && x < p.x + WIPE.wide;
      if (p.landed && !p.hit && over(h.x) && h.y < WIPE.low && p.x > RINGS[1][0] - 420 && h.blow(p.x, 'Wiping hand')) p.hit = true; for (const f of y.foes) if (p.landed && !f.gone && over(f.x) && f.y < WIPE.low) { f.gone = f.slain = true; say('enemyDie', f.x, f.y + 12); } if (p.x < RINGS[1][0] - WIPE.gone) this.wipe = null;
    }
    // The arm rises under him. He fights on, level; the world goes over.
    if (this.wave < 0 && alive && this.slaps >= SWAT.slaps && !this.slap && !this.wipe && h.x > ARENA.from) { this.wave = 0; this.pause = .5; say('warn'); }
    if (this.locked) { if (this.wave > 0 && this.turn < 0) { this.turn = 0; say('worldTurn'); say('giantGroan'); } if (!y.foes.length && !(this.turn >= 0 && this.turn < ARENA.still) && (this.pause -= dt) <= 0) { const w = WAVES[this.wave]; if (this.pause > -50) { w.forEach(spawn); this.pause = -100; } else { this.wave++; this.pause = .3; if (!this.locked) say('clear'); } } }
    if (this.turn >= 0 && this.turn < ARENA.turn) { const b = this.turn; this.turn += dt * (this.locked ? 1 : 1.6); if (b < 5 && this.turn >= 5) say('rubble'); }
    this.pose = this.held(h.x);
    // Now the hand. It is slower than he runs, and faster the further it is behind.
    if (this.rake === null && alive && !this.locked && this.wave > 0 && h.x > RAKE.from) { this.rake = h.x - RAKE.behind; this.rasp = 0; say('giantRoar'); }
    if (this.rake !== null && alive && !this.done) {
      const gap = h.x - this.rake, pace = (RAKE.speed + (this.level === 'normal' ? 0 : 4)) * (gap < 70 ? .86 : 1) + clamp((gap - 190) * .7, 0, 190); this.rake += pace * dt; this.raked += pace * dt; if ((this.rasp -= dt) <= 0) { this.rasp = 1.5; say('handScrape'); }
      if (h.x - this.rake < 9 && h.blow(this.rake, 'Hand that chases')) this.rake -= 170; for (const f of y.foes) if (!f.gone && !f.depth && f.x < this.rake + 4 && f.y < 150) { f.gone = f.slain = true; say('enemyDie', f.x, f.y + 12); }
    }
    for (const f of [...y.foes]) if (!f.gone) live(f, h, y, dt); y.foes = y.foes.filter(f => !f.gone && f.x > h.x - 700);
    for (const b of y.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; if (touches(h, b.x, b.y, b.r)) { b.dead = true; h.blow(b.x, 'Throat spit'); } else if (b.y < 1 && floorAt(b.x) === 0) { b.dead = true; say('spark', b.x, 1); } } y.bolts = y.bolts.filter(b => !b.dead && Math.abs(b.x - h.x) < 420 && b.y > -50 && b.y < 320);
    if (h.x > TOP && alive) this.done = true;
  }
  /** Out of a wound: ahead of it when the hand is coming, so one mistake costs one hit. */
  out(x: number): number { const w = WOUNDS.find(([a, b]) => x > a - 30 && x < b + 30) ?? WOUNDS[0]; if (this.rake !== null) { this.rake = Math.min(this.rake, w[1] - 190); return w[1] + 24; } return w[0] - 26; }
}
