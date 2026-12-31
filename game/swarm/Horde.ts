// The horde under the cloth: rules only, no drawing, no clock. Seen from above: x to the right, z towards the player of the game, up is height over the cloth.
// The one rule: under the cloth they are many and only grow more; on top of it they can die, and every death sends out a ring that tears up what is under and hurts what is up.
// What hurts him, and nothing else: a gnaw while it leaps, a ram while it charges, a stilt's bolts, and the crest of the storm. Each shows it in rose, before and while it can.
import { LEVELS, type Event, type Level } from '../combat'; import type { Shot } from '../weapons';
const { hypot, max, min, abs, floor, sin, cos, atan2, PI, imul } = Math;
export type Kind = 'gnaw' | 'stilt' | 'ram';
export interface Foe { id: number; kind: Kind; x: number; z: number; vx: number; vz: number; /** under: a dent. rise: tearing its way up. up: flesh. */ state: 'under' | 'rise' | 'up'; /** seconds in this state; under 0 it waits */ t: number; hp: number; /** seconds until it is two */ split: number; act: 'walk' | 'coil' | 'strike' | 'rest'; at: number; dx: number; dz: number; /** just hit */ flash: number; seed: number }
export interface Bolt { x: number; z: number; vx: number; vz: number; t: number }
export interface Ring { x: number; z: number; t: number; reach: number; harm: number; met: Set<number>; /** how many deaths led here */ link: number }
/** A line of cloth standing up and running over the field: everything where x*nx + z*nz = d. */ export interface Crest { nx: number; nz: number; d: number; end: number; hit: boolean }
export interface Spire { x: number; z: number; r: number; high: number }
/** He, as the rules see him. */ export interface Prey { x: number; z: number; /** where he is going, units a second */ vx: number; vz: number; up: number; dead: boolean; blow(x: number, z: number, what: string): boolean; shots: Shot[] }
/** r: how wide its body is. slow: under the cloth, fast: on top of it, units a second. rise: seconds it needs to tear through by itself. A hit does it in a third. */
export const KINDS: Record<Kind, { hp: number; r: number; slow: number; fast: number; rise: number; split: number; ring: number }> = {
  gnaw: { hp: 2.5, r: 7, slow: 52, fast: 96, rise: .5, split: 7, ring: 36 }, stilt: { hp: 5, r: 8, slow: 40, fast: 34, rise: .7, split: 1e9, ring: 48 }, ram: { hp: 15, r: 17, slow: 74, fast: 26, rise: .8, split: 1e9, ring: 118 },
};
export const RING_SPEED = 236, RING_HARM = 1.3, LEAP = { near: 58, coil: .36, speed: 262, lasts: .27, rest: .55 }, CHARGE = { coil: .75, speed: 285, lasts: 1, rest: 1.5 }, SPIT = { near: 175, coil: .6, speed: 120, rest: 2.3 }, CREST = { speed: 150, half: 9, high: 13 };
/** What difficulty changes: how many leap at once, how many bolts, how many come. */ const HARD: Record<Level, { leaps: number; bolts: number; more: number }> = { normal: { leaps: 5, bolts: 3, more: 1.35 }, hard: { leaps: 7, bolts: 5, more: 1.6 }, nightmare: { leaps: 9, bolts: 5, more: 1.9 } };
/** The minute and a half, in parts. Dying takes him back to the start of a part. at: seconds into it. from: radians, or all around. */
export interface Wave { at: number; kind: Kind; n: number; from?: number; /** the shape they come in, so that he can read it under the cloth and make a plan. wall: a broad front. spear: a narrow column. jaws: two walls from opposite sides. ring: all around, with one way out. */ form?: 'wall' | 'spear' | 'jaws' | 'ring' }
export interface Part { name: string; lasts: number; cap: number; waves: Wave[]; crests?: number[] }
export const PARTS: Part[] = [
  { name: 'Still', lasts: 25, cap: 40, waves: [{ at: 1.5, kind: 'gnaw', n: 1, from: 0 }, { at: 6, kind: 'gnaw', n: 6, from: 2.6, form: 'wall' }, { at: 11.5, kind: 'gnaw', n: 10, from: -.6, form: 'spear' }, { at: 17, kind: 'gnaw', n: 18, from: 0, form: 'jaws' }] },
  { name: 'The flood', lasts: 34, cap: 120, waves: [{ at: 1.5, kind: 'stilt', n: 1, from: 0 }, { at: 7, kind: 'gnaw', n: 26, from: 3.1, form: 'wall' }, { at: 13, kind: 'stilt', n: 2, from: -.8, form: 'jaws' }, { at: 14.5, kind: 'gnaw', n: 22, from: 1.6, form: 'spear' }, { at: 22, kind: 'gnaw', n: 44, form: 'ring', from: .8 }, { at: 24.5, kind: 'stilt', n: 3, form: 'ring', from: 2 }] },
  { name: 'What runs beneath', lasts: 36, cap: 170, waves: [{ at: 1.5, kind: 'ram', n: 1, from: 0 }, { at: 8, kind: 'gnaw', n: 34, from: .4, form: 'wall' }, { at: 11, kind: 'ram', n: 1, from: 3.5 }, { at: 17, kind: 'gnaw', n: 50, from: 1.2, form: 'jaws' }, { at: 19, kind: 'stilt', n: 3, form: 'ring', from: 0 }, { at: 26, kind: 'ram', n: 2, from: .5, form: 'jaws' }, { at: 27.5, kind: 'gnaw', n: 50, from: 1.9, form: 'ring' }] },
  { name: 'The storm', lasts: 40, cap: 280, crests: [1.5, 8, 14.5, 20, 24.5, 28.5, 32, 35], waves: [{ at: 4, kind: 'gnaw', n: 60, from: 0, form: 'jaws' }, { at: 10, kind: 'stilt', n: 4, form: 'ring', from: 1 }, { at: 12, kind: 'gnaw', n: 60, from: 2.2, form: 'wall' }, { at: 17, kind: 'ram', n: 2, from: 1.5, form: 'jaws' }, { at: 21, kind: 'gnaw', n: 80, from: -1, form: 'ring' }, { at: 27, kind: 'ram', n: 2, from: 0, form: 'jaws' }, { at: 29, kind: 'gnaw', n: 90, from: 2.6, form: 'ring' }] },
];
export const MOST = 420, FAR = 300; const CELL = 24, BLOCK = 190;
export class Horde {
  foes: Foe[] = []; bolts: Bolt[] = []; rings: Ring[] = []; crests: Crest[] = []; events: Event[] = []; part = 0; clock = 0; /** all parts are over */ done = false; kills = 0; /** deaths in the chain that runs now, and the longest */ chain = 0; best = 0; private fade = 0; private id = 1; private s: number; private grid = new Map<number, Foe[]>(); private hard; private met = { at: 0, crest: 0 }; private rocks = new Map<number, Spire | null>(); private warn;
  constructor(readonly level: Level = 'normal', private seed = 1) { this.s = seed >>> 0 || 1; this.hard = HARD[level]; this.warn = LEVELS[level].warn; }
  private chance() { let t = this.s = this.s + 0x6D2B79F5 | 0; t = imul(t ^ t >>> 15, t | 1); t ^= t + imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
  /** Whether so many seconds of a part have passed since the last step. */
  begin(part: number) { this.part = part; this.clock = 0; this.met = { at: 0, crest: 0 }; this.foes = []; this.bolts = []; this.rings = []; this.crests = []; this.done = false; this.chain = 0; }
  get storm() { return !!PARTS[this.part].crests; }
  private say(kind: string, x: number, z: number, level?: number) { this.events.push({ kind, x, y: z, level }); }
  /** Great thorns that stand under the cloth. They stop him, them, shots and bolts. */
  private rock(i: number, j: number): Spire | null { const key = (i + 5000) * 10007 + j + 5000; let q = this.rocks.get(key); if (q === undefined) { let h = imul(i * 374761393 + j * 668265263 + this.seed * 97, 1274126177); h ^= h >>> 13; const f = (n: number) => { h = imul(h ^ h >>> 15, 2246822519); return (h >>> 0) / 4294967296 * n; }; f(1); const on = f(1) < .42, r = 8 + f(4), x = (i + .2 + f(.6)) * BLOCK, z = (j + .2 + f(.6)) * BLOCK; q = on && hypot(x, z) > 90 ? { x, z, r, high: 46 + f(26) } : null; this.rocks.set(key, q); } return q; }
  spires(x: number, z: number, reach: number): Spire[] { const o: Spire[] = []; for (let i = floor((x - reach) / BLOCK); i <= floor((x + reach) / BLOCK); i++) for (let j = floor((z - reach) / BLOCK); j <= floor((z + reach) / BLOCK); j++) { const q = this.rock(i, j); if (q) o.push(q); } return o; }
  /** Moves a body out of the thorns. True if it stood in one. */
  clear(b: { x: number; z: number }, r: number): boolean { let hit = false; for (const s of this.spires(b.x, b.z, 40)) { const X = b.x - s.x, Z = b.z - s.z, d = hypot(X, Z) || 1, m = s.r + r; if (d < m) { b.x = s.x + X / d * m; b.z = s.z + Z / d * m; hit = true; } } return hit; }
  add(kind: Kind, x: number, z: number): Foe { const k = KINDS[kind], f: Foe = { id: this.id++, kind, x, z, vx: 0, vz: 0, state: 'under', t: 0, hp: k.hp, split: k.split * (.7 + .6 * this.chance()), act: 'walk', at: 0, dx: 0, dz: 0, flash: 0, seed: this.chance() }; this.foes.push(f); return f; }
  private spawn(w: Wave, p: Prey) {
    const n = w.kind === 'gnaw' ? Math.round(w.n * this.hard.more) : w.n, from = w.from ?? this.chance() * 2 * PI, form = w.form ?? 'wall', D = 240, gap = w.kind === 'gnaw' ? 15 : 60;
    for (let i = 0; i < n && this.foes.length < MOST; i++) {
      let x: number, z: number; const j = () => (this.chance() - .5) * 7;
      if (form === 'ring') { const a = from + .55 + (i + .5) / n * (2 * PI - 1.1), d = D + i % 3 * 16; x = cos(a) * d; z = sin(a) * d; }
      else { const side = form === 'jaws' && i % 2 ? PI : 0, a = from + side, m = form === 'jaws' ? Math.ceil(n / 2) : n, q = form === 'jaws' ? i >> 1 : i, row = form === 'spear' ? 2 : max(1, min(m, 14)), deep = floor(q / row), at = (q % row - (min(row, m) - 1) / 2) * gap, d = D + deep * 17; x = cos(a) * d - sin(a) * at; z = sin(a) * d + cos(a) * at; }
      this.add(w.kind, p.x + x + j(), p.z + z * .85 + j());
    }
    if (w.kind === 'ram' || n > 20) this.say(w.kind === 'ram' ? 'ramUnder' : 'flood', p.x, p.z);
  }
  wake(f: Foe, wait = 0, quick = false) { if (f.state !== 'under') return; f.state = 'rise'; f.t = -wait; f.at = quick ? 3 : 1; if (f.kind !== 'gnaw') this.say(f.kind === 'ram' ? 'ramWake' : 'stiltWake', f.x, f.z); }
  hurt(f: Foe, harm: number, link = 0) { if (f.hp <= 0) return; f.hp -= harm; f.flash = 1; if (f.state === 'under') this.wake(f, 0, true); if (f.hp <= 0) this.kill(f, link); }
  private kill(f: Foe, link: number) { this.kills++; this.chain++; this.best = max(this.best, this.chain); this.fade = .8; const k = KINDS[f.kind]; this.ring(f.x, f.z, max(k.ring * .5, k.ring - link * 3), f.kind === 'ram' ? 3 : RING_HARM, link + 1); this.say(f.kind === 'ram' ? 'ramDie' : 'enemyDie', f.x, f.z, f.kind === 'gnaw' ? .55 : 1); }
  ring(x: number, z: number, reach: number, harm: number, link = 0) { this.rings.push({ x, z, t: 0, reach, harm, met: new Set(), link }); }
  /** A missile burst, or a nuke. */ blast(x: number, z: number, r: number, harm: number) { for (const f of [...this.foes]) if (hypot(f.x - x, f.z - z) < r + KINDS[f.kind].r) this.hurt(f, harm); this.ring(x, z, r + 30, 0); }
  private near(x: number, z: number, r: number, each: (f: Foe) => void) { for (let i = floor((x - r) / CELL); i <= floor((x + r) / CELL); i++) for (let j = floor((z - r) / CELL); j <= floor((z + r) / CELL); j++) { const l = this.grid.get(i * 65536 + j); if (l) for (const f of l) each(f); } }
  step(dt: number, p: Prey, live: boolean) {
    this.fade -= dt; if (this.fade <= 0) this.chain = 0; if (live) this.direct(dt, p);
    this.grid.clear(); for (const f of this.foes) { const k = floor(f.x / CELL) * 65536 + floor(f.z / CELL), l = this.grid.get(k); if (l) l.push(f); else this.grid.set(k, [f]); }
    for (const s of p.shots) { if (s.dead) continue; const w = (s.wide ?? 0) + 2; let hit: Foe | null = null, best = 1e9; this.near(s.x, s.y, 20 + w, f => { if (f.hp <= 0) return; const d = hypot(f.x - s.x, f.z - s.y); if (d < KINDS[f.kind].r + w && d < best) { best = d; hit = f; } }); if (hit) { const f = hit as Foe, was = f.state; s.dead = true; this.hurt(f, s.power ?? 1); const L = hypot(s.vx, s.vy) || 1, push = f.kind === 'gnaw' ? 95 : f.kind === 'stilt' ? 40 : 8; if (f.act !== 'strike') { f.vx += s.vx / L * push; f.vz += s.vy / L * push; } this.say('hit', s.x, s.y); if (was === 'under') { this.say('tear', f.x, f.z); this.near(f.x, f.z, 26, g => { if (g !== f && hypot(g.x - f.x, g.z - f.z) < 26) this.wake(g, .08 + .12 * this.chance()); }); } } else if (s.gun?.id !== 'flame') for (const r of this.spires(s.x, s.y, 20)) if (hypot(s.x - r.x, s.y - r.z) < r.r * .8) { s.dead = true; this.say('stone', s.x, s.y); break; } }
    for (const r of this.rings) { r.t += dt; const R = min(r.reach, r.t * RING_SPEED); this.near(r.x, r.z, R, f => { if (f.hp <= 0 || r.met.has(f.id) || hypot(f.x - r.x, f.z - r.z) > R) return; r.met.add(f.id); if (f.state === 'under') this.wake(f, .05 * this.chance()); else if (r.harm && f.state === 'up') this.hurt(f, r.harm, r.link); }); } this.rings = this.rings.filter(r => r.t * RING_SPEED < r.reach);
    for (const c of this.crests) this.roll(c, dt, p); this.crests = this.crests.filter(c => c.d < c.end);
    let leaps = 0; for (const f of this.foes) if (f.kind === 'gnaw' && (f.act === 'coil' || f.act === 'strike')) leaps++;
    const under = this.foes.length; for (const f of [...this.foes]) { if (f.hp <= 0) continue; f.flash = max(0, f.flash - dt * 7); f.t += dt; const X = p.x - f.x, Z = p.z - f.z, d = hypot(X, Z) || 1, k = KINDS[f.kind];
      // Some run to where he is, some to where he is going, and some around him. So running in a circle leads into them.
      const ahead = f.kind === 'ram' ? .5 : f.seed < .4 ? 0 : f.seed < .75 ? min(1.2, d / 110) : min(1.7, d / 80), ax = X + p.vx * ahead, az = Z + p.vz * ahead, A = hypot(ax, az) || 1, ux = ax / A, uz = az / A;
      if (f.state === 'under') { this.creep(f, dt, d, ux, uz, live, under); if (d < (f.kind === 'stilt' ? 120 : f.kind === 'ram' ? 105 : 34) && live) this.wake(f); }
      else if (f.state === 'rise') { f.vx = f.vz = 0; if (f.t * f.at > k.rise) { f.state = 'up'; f.t = 0; f.act = 'walk'; f.at = f.kind === 'gnaw' ? 0 : .25; } }
      else leaps += this.live(f, dt, p, d, ux, uz, live, leaps);
      f.x += f.vx * dt; f.z += f.vz * dt;
      if (f.act !== 'strike') { const r = k.r; this.near(f.x, f.z, r + 14, g => { if (g === f || g.state === 'under' !== (f.state === 'under')) return; const a = f.x - g.x, b = f.z - g.z, D = hypot(a, b) || .01, m = (r + KINDS[g.kind].r) * .95; if (D < m) { const q = (m - D) / D * .22; f.x += a * q; f.z += b * q; } }); }
      if (this.clear(f, k.r * .6) && f.kind === 'ram' && f.act === 'strike') { this.say('ramCrash', f.x, f.z); this.hurt(f, 99); }
      if (d > FAR + 120) { const a = atan2(Z, X) + (this.chance() - .5); f.x = p.x + cos(a) * FAR * .85; f.z = p.z + sin(a) * FAR * .8; if (f.state !== 'under') { f.state = 'under'; f.hp = k.hp; f.t = 0; } }
    }
    this.foes = this.foes.filter(f => f.hp > 0);
    for (const b of this.bolts) { b.t += dt; b.x += b.vx * dt; b.z += b.vz * dt; if (hypot(b.x - p.x, b.z - p.z) < 9 && p.up < 24 && p.blow(b.x, b.z, "A stilt's spit")) b.t = 99; for (const r of this.spires(b.x, b.z, 20)) if (hypot(b.x - r.x, b.z - r.z) < r.r * .8) b.t = 99; } this.bolts = this.bolts.filter(b => b.t < 3.4);
  }
  private direct(dt: number, p: Prey) {
    const q = PARTS[this.part]; this.clock += dt; while (this.met.at < q.waves.length && q.waves[this.met.at].at <= this.clock) this.spawn(q.waves[this.met.at++], p);
    while (q.crests && this.met.crest < q.crests.length && q.crests[this.met.crest] <= this.clock) { const a = this.met.crest++ * 2.4 + .3, nx = cos(a), nz = sin(a), h = p.x * nx + p.z * nz; this.crests.push({ nx, nz, d: h - 290, end: h + 330, hit: false }); this.say('crest', p.x - nx * 200, p.z - nz * 200); }
    if (this.clock > q.lasts) { if (this.part < PARTS.length - 1) { this.part++; this.clock = 0; this.met = { at: 0, crest: 0 }; this.say('checkpoint', p.x, p.z); } else { this.done = true; } }
  }
  private roll(c: Crest, dt: number, p: Prey) { c.d += CREST.speed * dt; const off = (x: number, z: number) => x * c.nx + z * c.nz - c.d; if (abs(off(p.x, p.z)) < CREST.half && p.up < CREST.high && !c.hit) c.hit = p.blow(p.x - c.nx * 10, p.z - c.nz * 10, 'The crest'); for (const f of this.foes) { const o = off(f.x, f.z); if (o > -4 && o < 10) { if (f.state === 'under') this.wake(f); else if (f.kind === 'gnaw') { f.x += c.nx * 60 * dt; f.z += c.nz * 60 * dt; } } } }
  private creep(f: Foe, dt: number, d: number, ux: number, uz: number, live: boolean, all: number) {
    const k = KINDS[f.kind], sway = sin(f.t * (f.kind === 'ram' ? 1.1 : 2.3) + f.seed * 40) * (f.kind === 'ram' ? .8 : .55), v = k.slow * (.8 + .4 * f.seed) * (live ? 1 : .2), go = 3 * dt; f.vx += ((ux - uz * sway) * v - f.vx) * go; f.vz += ((uz + ux * sway) * v - f.vz) * go;
    if ((f.split -= dt) < 0) { f.split = k.split * (.8 + .5 * this.chance()); if (live && all < PARTS[this.part].cap * this.hard.more && d < 250) { const a = this.chance() * 2 * PI, g = this.add(f.kind, f.x + cos(a) * 5, f.z + sin(a) * 5); g.vx = cos(a) * 60; g.vz = sin(a) * 60; f.vx = -g.vx; f.vz = -g.vz; } }
  }
  /** What it does on top of the cloth. Returns 1 when it begins to coil for a leap. */
  private live(f: Foe, dt: number, p: Prey, d: number, ux: number, uz: number, live: boolean, leaps: number): number {
    f.at -= dt; const k = KINDS[f.kind], to = (vx: number, vz: number, r: number) => { const q = min(1, r * dt); f.vx += (vx - f.vx) * q; f.vz += (vz - f.vz) * q; }, act = (a: Foe['act'], s: number) => { f.act = a; f.at = s; };
    if (f.act === 'walk') {
      const want = f.kind === 'stilt' ? d > SPIT.near * .8 ? 1 : d < 90 ? -1 : 0 : f.kind === 'gnaw' && d < 30 ? -.4 : 1, sway = .35 * sin(f.t * 3 + f.seed * 30), v = k.fast * (.85 + .3 * f.seed) * want; to((ux - uz * sway) * v, (uz + ux * sway) * v, 7);
      if (live && f.at <= 0 && !p.dead) { if (f.kind === 'gnaw' && d < LEAP.near && leaps < this.hard.leaps) { act('coil', LEAP.coil * this.warn); this.say('coil', f.x, f.z, .5); return 1; } if (f.kind === 'stilt' && d < SPIT.near) { act('coil', SPIT.coil * this.warn); this.say('stiltDraw', f.x, f.z); } if (f.kind === 'ram' && d < 210) { act('coil', CHARGE.coil * this.warn); this.say('ramDraw', f.x, f.z); } }
    } else if (f.act === 'coil') {
      // It fixes on him until shortly before it goes. Then the way is settled, and he can leave it.
      to(0, 0, 12); if (f.at > (f.kind === 'ram' ? .28 : .1) || !f.dx && !f.dz) { const q = f.kind === 'ram' ? .3 : f.kind === 'stilt' ? d / SPIT.speed * .55 : .2, X = p.x + p.vx * q - f.x, Z = p.z + p.vz * q - f.z, D = hypot(X, Z) || 1; f.dx = X / D; f.dz = Z / D; }
      if (f.at <= 0) { if (f.kind === 'stilt') { const n = this.hard.bolts, a = atan2(f.dz, f.dx); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .3; this.bolts.push({ x: f.x + cos(b) * 8, z: f.z + sin(b) * 8, vx: cos(b) * SPIT.speed, vz: sin(b) * SPIT.speed, t: 0 }); } this.say('stiltSpit', f.x, f.z); act('walk', SPIT.rest); } else { const q = f.kind === 'ram' ? CHARGE : LEAP; act('strike', q.lasts); this.say(f.kind === 'ram' ? 'ramCharge' : 'leap', f.x, f.z, .6); } }
    } else if (f.act === 'strike') {
      const q = f.kind === 'ram' ? CHARGE : LEAP; f.vx = f.dx * q.speed; f.vz = f.dz * q.speed; if (hypot(f.x - p.x, f.z - p.z) < k.r * .8 + 6 && p.up < (f.kind === 'ram' ? 20 : 15)) p.blow(f.x, f.z, f.kind === 'ram' ? 'A ram' : 'A gnaw');
      // A ram stops for nothing. What stands in its way dies.
      if (f.kind === 'ram') this.near(f.x, f.z, 26, g => { if (g !== f && g.kind !== 'ram' && hypot(g.x - f.x, g.z - f.z) < 22) this.hurt(g, 9); }); if (f.at <= 0) act('rest', q.rest);
    } else { to(0, 0, 8); if (f.at <= 0) act('walk', f.kind === 'gnaw' ? .3 : .8); } return 0;
  }
  /** Everything goes back down. */ sink() { this.foes = []; this.bolts = []; this.crests = []; this.rings = []; }
  /** Pushes them off him, after he was hit. */ shove(x: number, z: number, r: number) { for (const f of this.foes) { const X = f.x - x, Z = f.z - z, d = hypot(X, Z) || 1; if (d < r && f.kind !== 'ram' && f.state === 'up') { f.x += X / d * (r - d) * .6; f.z += Z / d * (r - d) * .6; f.act = 'rest'; f.at = .5; } } }
}
