// The boss that ends the level seen from above: rules only, no drawing, no clock but its own. Same plane as Horde.ts: x to the right, z towards the player of the game.
// One idea for each form. Pit: its legs pluck the cloth. Those on the right pull it up, those on the left pull it down, and where up meets down the cloth lies flat. A leg that is shot off is gone, so he decides what is left to meet.
// Walker: it remembers. The way he went is struck again, in the order he went it. Shards: it stands in three places at once, and is where he shot at it.
// What hurts: a blade while it lands, a ridge or a groove where it is not cancelled, a needle, the lunge. Standing next to it never does.
import { LEVELS, type Event, type Level } from '../../combat'; import type { Prey } from '../Horde';
const { hypot, max, min, abs, sin, cos, atan2, PI, floor } = Math;
export type Form = 'pit' | 'walker' | 'shards'; export const FORMS: Form[] = ['pit', 'walker', 'shards'];
/** Timed with one rifle, 9 a second: about 22, 25 and 20 seconds if every shot hits. */ export const HEALTH: Record<Form, number> = { pit: 185, walker: 215, shards: 170 };
export const FIELD = 225, PIT = 78, BEAT = .6, BLADE = { wind: .72, lock: .3, falls: .1, stays: .75, r: 13, high: 1e9, hp: 16 }, WAVE = { speed: 150, half: 9, high: 13, /** a ring rises while it runs, and can't hurt before it has come this far */ rises: 44 }, NEEDLE = { speed: 165, r: 8 }, LUNGE = { wind: .8, lock: .26, speed: 330, r: 24 }, TURN = 2.6, AWAY = 126;
/** t under 0: raised; it lands at 0. */ export interface Blade { leg: number; x: number; z: number; t: number; wave: 0 | 1 | 2; set: boolean; /** Seconds ahead of him it aims. From the second round every other blade comes down where he is going. */ lead: number; /** struck by memory: it doesn't follow him */ kept: boolean; met: boolean }
/** A ridge (sign 1) or a groove (sign -1). Straight along nx,nz from x,z, or a ring round it when ring is set. pale: only a ripple. */ export interface Wave { x: number; z: number; nx: number; nz: number; ring: boolean; d: number; sign: 1 | -1; pale: boolean; met: boolean }
export interface Needle { x: number; z: number; vx: number; vz: number; t: number }
/** What a bar asks for. s: beats into it. */ type Do = { s: number; blade?: number | 'near'; wave?: 0 | 1 | 2; needles?: number; keep?: boolean; lunge?: boolean; settle?: boolean };
/** Bars in a fixed order. From the second time round the twist is added. */ interface Bar { name: string; beats: number; do: Do[]; twist?: Do[] }
export const BARS: Record<Form, Bar[]> = {
  pit: [
    { name: 'It feels its way', beats: 7, do: [{ s: 0, blade: 1 }, { s: 1.5, blade: 5 }, { s: 3, blade: 2 }, { s: 4.5, blade: 6, wave: 1 }], twist: [{ s: 5.5, blade: 0 }] },
    { name: 'Up meets down', beats: 7, do: [{ s: 0, blade: 1, wave: 1 }, { s: 0, blade: 5, wave: 1 }, { s: 3.5, blade: 2, wave: 1 }, { s: 3.5, blade: 6, wave: 1 }], twist: [{ s: 1.7, blade: 0 }, { s: 5.2, blade: 4 }] },
    { name: 'Two rings', beats: 7, do: [{ s: 0, blade: 0, wave: 2 }, { s: 2, blade: 7, wave: 2 }, { s: 4, blade: 3, wave: 2 }], twist: [{ s: 5.5, blade: 4, wave: 1 }] },
  ],
  walker: [
    { name: 'It looks', beats: 6, do: [{ s: 0, needles: 3 }, { s: 2, needles: 5 }, { s: 3.6, blade: 'near', wave: 2 }], twist: [{ s: 4.6, needles: 3 }] },
    { name: 'It remembers', beats: 9, do: [{ s: 0, keep: true }], twist: [{ s: 3, needles: 3 }, { s: 6, needles: 3 }] },
    { name: 'It walks over him', beats: 7, do: [{ s: 0, blade: 0 }, { s: 1, blade: 4 }, { s: 2, blade: 1 }, { s: 3, blade: 5, wave: 2 }], twist: [{ s: 4.6, blade: 'near', wave: 2 }] },
  ],
  shards: [
    { name: 'Which one', beats: 5, do: [{ s: 0, settle: true }, { s: .4, blade: 'near', wave: 2 }], twist: [{ s: 2.4, needles: 5 }] },
    { name: 'All of them', beats: 7, do: [{ s: 0, settle: true }, { s: .4, lunge: true }, { s: 3.4, settle: true }, { s: 3.8, lunge: true }], twist: [{ s: 5.6, needles: 5 }] },
  ],
};
/** Where a leg stands, from the body: 0..3 on the right from front to back, 4..7 on the left. */ export function stand(form: Form, i: number): [number, number] { const s = i < 4 ? 1 : -1, k = i % 4; if (form === 'pit') return [s * [142, 206, 198, 132][k], [122, 50, -48, -112][k]]; const a = [.95, .28, -.28, -.92][k]; return [s * cos(a) * 112, sin(a) * 112]; }
export const side = (leg: number): 1 | -1 => leg % 8 < 4 ? 1 : -1;
/** How far the cloth is pulled at a point, -2..2. Pale ripples don't count. */ export function pull(waves: Wave[], x: number, z: number): number { let a = 0; for (const w of waves) { if (w.pale || w.ring && w.d < WAVE.rises) continue; const o = abs(far(w, x, z) - w.d); if (o < WAVE.half) a += w.sign; } return a; }
const far = (w: Wave, x: number, z: number) => w.ring ? hypot(x - w.x, z - w.z) : (x - w.x) * w.nx + (z - w.z) * w.nz;
export class Spider {
  form = 0; hp = HEALTH.pit; x = 0; z = 0; /** middle of the field */ cx = 0; cz = 0; legs = Array.from({ length: 8 }, () => ({ hp: BLADE.hp, gone: false, flash: 0 })); blades: Blade[] = []; waves: Wave[] = []; needles: Needle[] = []; events: Event[] = []; flash = 0; /** seconds into a change of form, 0 when there is none */ turn = 0; over = false; time = 0;
  bar = 0; beat = 0; round = 0; private met = 0; private list: Do[] = []; /** The way he went, one point every tenth of a second. */ trail: [number, number][] = []; private tick = 0; /** Points it is about to strike again. */ memory: [number, number][] = [];
  /** The three places, how often each was hit since it last settled, and where it is. */ places: [number, number][] = [[0, 0], [0, 0], [0, 0]]; votes = [0, 0, 0]; real = 0; private spin = 0; lunge: { t: number; dx: number; dz: number; left: number } | null = null; private warn: number; private extra: number;
  constructor(readonly level: Level = 'normal') { this.warn = LEVELS[level].warn; this.extra = level === 'normal' ? 0 : 2; this.start(0); }
  get name(): Form { return FORMS[this.form]; } get r() { return this.name === 'pit' ? 27 : 30; }
  /** For checkpoints and admin mode. */ start(form: number) { this.form = form; this.hp = HEALTH[this.name]; this.turn = 0; this.x = this.cx; this.z = this.cz; this.legs.forEach(l => { l.hp = BLADE.hp; l.gone = false; }); this.clear(); this.round = 0; this.next(0); this.beat = -2; if (this.name === 'shards') this.spread(); }
  private clear() { this.blades = []; this.waves = []; this.needles = []; this.memory = []; this.lunge = null; this.trail = []; }
  private say(kind: string, x = this.x, z = this.z, level?: number) { this.events.push({ kind, x, y: z, level }); }
  private next(bar: number) { const all = BARS[this.name]; if (bar >= all.length) { bar = 0; this.round++; } this.bar = bar; this.beat = 0; this.met = 0; const b = all[bar]; this.list = [...b.do, ...this.round && b.twist ? b.twist : []].sort((a, c) => a.s - c.s); }
  /** Something other than a shot hurt it: a ring of the dead, a nuke. */ hurt(n: number) { if (this.turn || this.over) return; this.hp -= n; this.flash = 1; if (this.hp > 0) return; this.clear(); this.turn = 1e-6; this.say(this.form < 2 ? 'spiderTurn' : 'spiderDie'); }
  private cut(i: number) { const l = this.legs[i]; l.gone = true; this.blades = this.blades.filter(b => b.leg !== i || b.t >= 0); const [x, z] = this.foot(i); this.say('spiderLeg', x, z); this.hurt(10); }
  /** Where a leg's point is: where it stands, or where it struck. */ foot(i: number): [number, number] { const b = this.blades.find(q => q.leg === i && q.t >= 0); if (b) return [b.x, b.z]; const [x, z] = stand(this.name, i); return [this.x + x, this.z + z]; }
  private spread() { for (let i = 0; i < 3; i++) { const a = this.spin + i * 2 * PI / 3 - PI / 2; this.places[i] = [this.cx + cos(a) * AWAY, this.cz + sin(a) * AWAY * .85]; } }
  step(dt: number, p: Prey, live = true) {
    this.time += dt; this.flash = max(0, this.flash - dt * 7); for (const l of this.legs) l.flash = max(0, l.flash - dt * 7);
    if (this.over) return; if (this.turn) { this.turn += dt; if (this.turn > TURN) { if (this.form < 2) this.start(this.form + 1); else this.over = true; } return; }
    this.shots(p); if (this.turn || !live) return;
    if ((this.tick += dt) > .1) { this.tick = 0; this.trail.push([p.x, p.z]); if (this.trail.length > 40) this.trail.shift(); }
    this.move(dt, p); this.beat += dt / BEAT; const b = BARS[this.name][this.bar]; while (this.met < this.list.length && this.list[this.met].s <= this.beat) this.act(this.list[this.met++], p); if (this.beat >= b.beats) this.next(this.bar + 1);
    for (const q of this.blades) this.blade(q, dt, p); this.blades = this.blades.filter(q => q.t < BLADE.stays);
    for (const w of this.waves) w.d += WAVE.speed * dt; for (const w of this.waves) if (!w.pale && !w.met && abs(far(w, p.x, p.z) - w.d) < WAVE.half && p.up < WAVE.high && abs(pull(this.waves, p.x, p.z)) >= 1) w.met = p.blow(w.ring ? w.x : p.x - w.nx * 10, w.ring ? w.z : p.z - w.nz * 10, w.sign > 0 ? 'A ridge' : 'A groove'); this.waves = this.waves.filter(w => w.d < FIELD * 2.1);
    for (const n of this.needles) { n.t += dt; n.x += n.vx * dt; n.z += n.vz * dt; if (hypot(n.x - p.x, n.z - p.z) < NEEDLE.r && p.up < 26 && p.blow(n.x, n.z, 'A needle')) n.t = 99; } this.needles = this.needles.filter(n => n.t < 3);
  }
  private shots(p: Prey) {
    for (const s of p.shots) { if (s.dead) continue; const w = (s.wide ?? 0) + 2, n = s.power ?? 1;
      if (this.name === 'shards') { for (let i = 0; i < 3; i++) { const real = i === this.real, [x, z] = real ? [this.x, this.z] : this.places[i]; if (hypot(s.x - x, s.y - z) > this.r + w) continue; this.votes[i] += n; if (real) { s.dead = true; this.say('hit', s.x, s.y); this.hurt(n); } else if (!(s as { gone?: boolean }).gone) { (s as { gone?: boolean }).gone = true; this.say('ripple', s.x, s.y, .4); } break; } }
      else { let done = false; for (let i = 0; i < 8 && !done; i++) { const l = this.legs[i]; if (l.gone) continue; const [x, z] = this.foot(i); if (this.blades.some(q => q.leg === i && q.t < 0) || hypot(s.x - x, s.y - z) > 9 + w) continue; done = s.dead = true; l.hp -= n; l.flash = 1; this.say('hit', s.x, s.y); if (l.hp <= 0) this.cut(i); }
        if (!done && hypot(s.x - this.x, s.y - this.z) < this.r + w) { s.dead = true; this.say('hit', s.x, s.y); this.hurt(n); } }
      if (this.turn) return; }
  }
  private move(dt: number, p: Prey) {
    if (this.name === 'walker') { const X = p.x - this.x, Z = p.z - this.z, d = hypot(X, Z) || 1, v = this.memory.length ? 0 : d > 128 ? 40 : d < 92 ? -46 : 0; this.x += X / d * v * dt; this.z += Z / d * v * dt; const o = hypot(this.x - this.cx, this.z - this.cz); if (o > 95) { this.x = this.cx + (this.x - this.cx) / o * 95; this.z = this.cz + (this.z - this.cz) / o * 95; } }
    if (this.name === 'shards') { const L = this.lunge; if (L) { L.t += dt; if (L.t < 0) { if (L.t < -LUNGE.lock) { const X = p.x - this.x, Z = p.z - this.z, d = hypot(X, Z) || 1; L.dx = X / d; L.dz = Z / d; } if (L.t + dt >= 0) this.say('spiderLunge'); } else { const s = min(L.left, LUNGE.speed * dt); L.left -= s; this.x += L.dx * s; this.z += L.dz * s; if (hypot(p.x - this.x, p.z - this.z) < LUNGE.r + 5 && p.up < 34) p.blow(this.x, this.z, 'The lunge'); if (L.left <= 0) { this.lunge = null; this.waves.push({ x: this.x, z: this.z, nx: 0, nz: 0, ring: true, d: LUNGE.r, sign: 1, pale: false, met: false }); this.say('spiderLand'); } } } else { this.spin += dt * .16; this.spread(); const [x, z] = this.places[this.real], q = min(1, dt * 2.2); this.x += (x - this.x) * q; this.z += (z - this.z) * q; } }
  }
  private act(d: Do, p: Prey) {
    if (d.settle) { let best = -1, most = 0; this.votes.forEach((v, i) => { if (v > most) { most = v; best = i; } }); if (best < 0) { let q = -1; this.places.forEach(([x, z], i) => { const l = -hypot(x - p.x, z - p.z); if (q < 0 || l > most) { q = i; most = l; } }); best = q; } this.votes = [0, 0, 0]; if (best !== this.real) { this.real = best;[this.x, this.z] = this.places[best]; } this.say('spiderSettle'); }
    if (d.blade !== undefined) { if (this.name === 'shards') { this.blades.push({ leg: 8, x: p.x, z: p.z, t: -BLADE.wind * this.warn, wave: d.wave ?? 0, set: false, lead: this.round && this.met % 2 ? .3 : .04, kept: false, met: false }); return; } let i = d.blade === 'near' ? -1 : d.blade; if (i < 0) { let m = 1e9; for (let k = 0; k < 8; k++) if (!this.legs[k].gone && !this.busy(k)) { const [x, z] = this.foot(k), l = hypot(x - p.x, z - p.z); if (l < m) { m = l; i = k; } } } if (i >= 0 && !this.legs[i].gone && !this.busy(i)) { this.blades.push({ leg: i, x: p.x, z: p.z, t: -BLADE.wind * this.warn, wave: d.wave ?? 0, set: false, lead: this.round && this.met % 2 ? .3 : .04, kept: false, met: false }); this.say('spiderRaise', ...this.foot(i)); } }
    if (d.needles) { const n = d.needles + this.extra, a = atan2(p.z + p.vz * .25 - this.z, p.x + p.vx * .25 - this.x); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * .24; this.needles.push({ x: this.x + cos(b) * 24, z: this.z + sin(b) * 24, vx: cos(b) * NEEDLE.speed, vz: sin(b) * NEEDLE.speed, t: 0 }); } this.say('spiderSpit'); }
    if (d.keep) { const q = this.trail.slice(-32); this.memory = []; for (let i = 0; i < 8; i++) { const k = q[min(q.length - 1, floor(i * q.length / 8))]; if (k) this.memory.push(k); } this.memory.forEach(([x, z], i) => { if (!this.legs[i].gone) this.blades.push({ leg: i, x, z, t: -(BLADE.wind * this.warn + .35 + i * .36), wave: 0, set: true, lead: 0, kept: true, met: false }); }); this.say('spiderRemember'); }
    if (d.lunge) this.lunge = { t: -LUNGE.wind * this.warn, dx: 0, dz: 0, left: 235 };
  }
  private busy(i: number) { return this.blades.some(b => b.leg === i); }
  private blade(b: Blade, dt: number, p: Prey) {
    const was = b.t; b.t += dt; if (b.t < 0 && !b.set) { if (b.t < -BLADE.lock) { b.x = p.x + p.vx * b.lead; b.z = p.z + p.vz * b.lead; } else b.set = true; const d = hypot(b.x - this.cx, b.z - this.cz); if (d > FIELD) { b.x = this.cx + (b.x - this.cx) / d * FIELD; b.z = this.cz + (b.z - this.cz) / d * FIELD; } }
    if (b.t > -.04 && b.t < BLADE.falls && !b.met && hypot(b.x - p.x, b.z - p.z) < BLADE.r && p.up < BLADE.high) b.met = p.blow(b.x, b.z, b.kept ? 'A blade from memory' : 'A blade');
    if (was < 0 && b.t >= 0) { this.say('spiderStab', b.x, b.z); if (b.kept) this.memory.shift(); if (b.wave) { const X = p.x - b.x, Z = p.z - b.z, d = hypot(X, Z), sign = side(b.leg), form = this.name; if (b.wave === 1) { /* Straight across the field, from the side its leg belongs to. */ const [fx] = stand(form, b.leg), nx = -Math.sign(fx) || 1; this.waves.push({ x: this.cx - nx * FIELD, z: this.cz, nx, nz: 0, ring: false, d: 0, sign, pale: false, met: false }); } else this.waves.push({ x: b.x, z: b.z, nx: X / (d || 1), nz: Z / (d || 1), ring: true, d: 12, sign: form === 'pit' ? sign : 1, pale: false, met: false });
        if (form === 'shards') for (let i = 0; i < 3; i++) if (i !== this.real) this.waves.push({ x: this.places[i][0], z: this.places[i][1], nx: 0, nz: 0, ring: true, d: 12, sign: 1, pale: true, met: false }); } }
  }
  /** Keeps him on the field and out of the pit. */ hold(b: { x: number; z: number }) { const X = b.x - this.cx, Z = b.z - this.cz, d = hypot(X, Z) || 1, m = d > FIELD ? FIELD : this.name === 'pit' && d < PIT + 6 ? PIT + 6 : d; b.x = this.cx + X / d * m; b.z = this.cz + Z / d * m; }
}
