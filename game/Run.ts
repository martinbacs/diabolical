// One playable run: the Procession, its enemies, the gate, and the Pelvic Saint. Fixed steps; drawing only reads it.
import type { Frame, Light, Piece } from '../engine/renderer/Renderer';
import type { Look } from '../engine/renderer/settings'; import type { World } from '../engine/core/Stage';
import { colours } from './Encounter'; import { THEMES, lin } from './levels/themes'; import { Limbs } from './player/Limbs'; import { Hero, SHOULDER, type Keys } from './player/Hero'; import { Marks } from './Marks'; import { Halt } from './halt';
import { FAIR, type Cheats } from './admin/cheats'; import { LEVELS, clamp, ease, touches, type Event, type Level, type Target } from './combat';
import * as Zone from './zone/level'; import { flier, hatch, heart, live, type Bolt, type Foe, type Yard } from './enemies/Brood'; import { arm, drawFoe, putter } from './enemies/draw'; import { BROOD } from './enemies/carvings';
import * as Lungs from './zone/lungs'; import * as Saint from './bosses/SaintFight'; import { poseSaint, type Doing } from './bosses/PelvicSaint'; import { Flesh, partsAt } from './bosses/Flesh';
/** Great blows make everything stand still for a few steps, so that they are felt. */ const HALT: Record<string, number> = { slam: 3, bite: 5, weight: 6, hurt: 7, slump: 9, break: 16, bossDie: 26 };
type Slam = { x: number; at: number; t: number; hx: number; hy: number; hit: boolean; /** part of the chase over the bridge: which blow, and the lung it lands on, if any */ nth?: number; lung?: number };
export class Run implements World {
  time = 0; pointer: [number, number] | null = null; onHit: (x: number, y: number, cold?: 1 | 2) => void = () => {}; readonly ground = 42; readonly places = ['choir', 'columns', 'slab', 'gate', ...Object.keys(BROOD), 'ossuary'];
  hero = new Hero(); scene: 'road' | 'gate' | 'saint' | 'won' = 'road'; health: number; checkpoint = 0; deaths = 0; seconds = 0; cam = 192; fight: Saint.Fight | null = null; /** Since the last frame drew: for sound. */ heard: Event[] = [];
  /** No shaking or flashing. */ still = false; /** Admin mode. */ cheats: Cheats = FAIR;
  private events: Event[] = []; private yard: Yard; private coming = [...Zone.SPAWNS]; private ambush: { at: number; wave: number; pause: number } | null = null; private fought = 0; private rain = 0; coals: { x: number; y: number; t: number; fly: number; from: [number, number] }[] = []; fires: { x: number; t: number }[] = []; slam: Slam | null = null; private slams = 0;
  /** What has been shot off the Saint. */ readonly flesh = new Flesh(); /** Great blows still running through the picture. */ private waves: { x: number; y: number; t: number; k: number }[] = []; private fps = 15;
  private born = 0; private safe = Zone.START; private fall = 0; private dark = 1; private wait = 0; private jolt = 0; private halt = new Halt(); private rise = 0; private hurt = 0; private was = { shots: 0, ground: true, stride: 0, dash: false, winded: false };
  lungs = Zone.LUNGS.map(Lungs.rest); private chase = -1; private struck = 0; /** where it last let go */ private fist: [number, number] | null = null;
  private awake = Lungs.rest(); private limbs = new Limbs(); private foeLimbs = new Limbs(); private marks = new Marks(400); private segs = new Float32Array(16);
  private target: Target;
  constructor(readonly level: Level = 'normal', from: { checkpoint?: number; saint?: boolean; phase?: number } = {}) {
    this.health = LEVELS[level].lives; const h = this.hero, run = this;
    this.target = { feet: h, get x() { return h.x; }, get y() { return h.y; }, get vx() { return h.vx; }, get box() { return h.box; }, get shots() { return h.shots; }, blow: (x, what) => run.blow(x, what), get power() { return run.cheats.power; } };
    this.yard = { foes: [], bolts: [], events: this.events, level, floor: (x, y) => Zone.floorAt(x, y, this.time), next: () => this.born++ };
    this.restart(from.checkpoint ?? 0); if (from.saint) { for (let i = 0; i < (from.phase ?? 0); i++) this.flesh.part(i); this.flesh.keep(); this.enter(from.phase ?? 0); }
  }
  /** The Saint has gone under and the last of it has settled. */ get finished() { return this.scene === 'won' && this.wait > 4.5; }
  get max() { return LEVELS[this.level].lives; }
  get boss() { const f = this.fight; return f && { name: 'The Pelvic Saint', phase: f.won ? 'Emptied' : Saint.PHASES[f.phase].name, share: f.won ? 0 : f.hp / Saint.PHASES[f.phase].hp, index: f.phase }; }
  get foes(): readonly Foe[] { return this.yard.foes; } get bolts(): readonly Bolt[] { return this.yard.bolts; } get dying() { return this.hero.state === 'dead'; } get locked() { return !!this.ambush; }
  aim([x, y]: [number, number]): [number, number] { const at = this.scene === 'road' || this.scene === 'gate' ? this.cam : 0; return [x + at - this.hero.x, y - this.ground - this.hero.y - SHOULDER]; }
  /** Where a point of the road is on the stage. */ place(x: number, y: number): [number, number] { return [x - (this.scene === 'road' || this.scene === 'gate' ? this.cam : 0), this.ground + y]; }
  private say(kind: string, x: number, y = 0) { this.events.push({ kind, x, y }); }
  private blow(from: number, what = 'Something') { if (this.scene === 'gate' || this.scene === 'won' || this.fight?.won || !this.hero.hit(from, this.cheats.immune)) return false; this.lose(what); return true; }
  private lose(what: string) { this.cheats.struck?.(what, this.hero.x, this.hero.y); if (!this.cheats.immune) this.health--; this.hurt = 1; this.jolt = 5; this.say('hurt', this.hero.x, this.hero.y + 16); if (this.health <= 0) { this.hero.die(); this.wait = 0; this.deaths++; this.say('death', this.hero.x, this.hero.y + 16); } }
  private restart(checkpoint: number) {
    const x = Zone.CHECKPOINTS[checkpoint], y = this.yard, h = this.hero; this.checkpoint = checkpoint; this.scene = 'road'; this.fight = null; this.health = this.max; this.ambush = null; this.fought = Zone.AMBUSHES.filter(a => a.x < x).length; this.slam = null; this.slams = Zone.HANDS.filter(a => a < x).length; this.coals = []; this.fires = []; this.calm(); y.foes = []; y.bolts = [];
    this.coming = Zone.SPAWNS.filter(s => s.x > x + 60); h.floor = (a, b) => Zone.floorAt(a, b, this.time); h.shots = []; h.rise(x, 0); h.grounded = true; h.dir = 1; this.safe = x; this.cam = clamp(x + 60, 192, Zone.END - 192); this.dark = 1;
  }
  private calm() { this.lungs = Zone.LUNGS.map(Lungs.rest); this.chase = -1; this.struck = 0; this.fist = null; if (this.slam?.nth !== undefined) this.slam = null; }
  private enter(phase: number, again = false) { const h = this.hero; this.flesh.back(); this.waves = []; this.scene = 'saint'; this.fight = Saint.begin(this.level, phase); this.fight.wait = again ? 1.5 : 3.2; this.health = this.max; this.rise = again ? .7 : 0; h.floor = () => 0; h.shots = []; h.rise(-150, 0); h.grounded = true; h.dir = 1; this.dark = 1; this.say('bossRise', 0); }

  step(dt: number, keys: Keys, half: number) {
    const go = this.halt.pass(keys); if (!go) return; keys = go;
    if (this.cheats.breath) this.hero.stamina = 1; this.events.length = 0; this.time += dt; if (this.scene !== 'won') this.seconds += dt; const h = this.hero, T = this.target, road = this.scene === 'road' || this.scene === 'gate';
    const held = this.ambush ? Zone.AMBUSHES[this.ambush.at].x : 0; h.bounds = road ? held ? [held - 178, held + 178] : [12, Zone.END - 80] : [-176, 176];
    h.update(dt, this.scene === 'gate' ? { right: true } : keys, half, this.time); this.hurt = Math.max(0, this.hurt - dt * 3); this.jolt *= 1 - 7 * dt; this.dark = Math.max(0, this.dark - dt * 1.4);
    for (const w of this.waves) w.t += dt; this.waves = this.waves.filter(w => w.t < 1.1); if (road) this.walk(dt, T); else { this.stand(dt, T); this.flesh.step(dt, this.ground); }
    const w = this.was; if (h.fire > .99) this.say('shot', h.x, h.y); if (w.ground && !h.grounded && h.vy > 200) this.say('jump', h.x, h.y); if (!w.ground && h.grounded) this.say('land', h.x, h.y); if (h.grounded && Math.abs(h.vx) > 40) { w.stride += Math.abs(h.vx) * dt; if (w.stride > 25) { w.stride = 0; this.say('step', h.x, h.y); } } if (h.state === 'dash' && !w.dash) this.say('dash', h.x, h.y); if (h.winded && !w.winded) this.say('winded', h.x, h.y); w.dash = h.state === 'dash'; w.winded = h.winded; w.ground = h.grounded;
    for (const e of this.events) this.react(e); this.heard.push(...this.events); if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > (this.fight ? 1.15 : 1.7)) { this.dark = 1; this.say('respawn', h.x); this.heard.push({ kind: 'respawn', x: h.x, y: 0 }); if (this.fight) this.enter(this.fight.phase, true); else this.restart(this.checkpoint); }
  }
  /** Sends a ring through the picture. k is about 1 for a blow that shakes the whole hall. */ private shock(x: number, y: number, k: number, late = 0) { if (!this.still) this.waves.push({ x, y: this.ground + y, t: -late, k }); }
  // Blood, dust and shaking.
  private react(e: Event) {
    const G = this.ground, k = e.kind, cold = k === 'hit' ? e.deep ? 2 : 1 : undefined; if (this.fight && HALT[k]) { this.halt.hold(HALT[k]); this.fight.late = Math.min(.4, this.fight.late + HALT[k] / 60); } const part = k === 'hit' && this.fight && partsAt(this.fight, e.x, e.y); if (part) { const p = part, at = this.flesh.tear(this.body(), p.keys, e, e.x, G + e.y, [p.x, G + p.y], this.cheats.power); this.onHit(...this.cheats.torn ? at : [e.x, G + e.y + 2] as const, cold); } else if (k === 'hit' || k === 'spark' || k === 'coalLand' || k === 'land-') this.onHit(e.x, G + e.y + 2, cold); if (k === 'enemyDie' || k === 'cocoon' || k === 'hurt') { this.onHit(e.x, G + e.y); this.onHit(e.x, G + e.y); } if (k === 'hit') this.hurt = Math.max(this.hurt, this.fight ? .3 : 0);
    if (this.fight) { if (k === 'slam') this.shock(e.x, 0, .45); if (k === 'bite') this.shock(e.x, 8, .85); if (k === 'weight') this.shock(0, 0, 1.1); if (k === 'break') { this.shock(0, 90, 1.15); this.flesh.part(this.fight.phase - 1, this.body()); this.flesh.keep(); } if (k === 'bossDie') { this.shock(0, 90, 1.3); this.shock(0, 70, 1, .22); this.shock(0, 50, .8, .5); this.flesh.part(this.fight.phase, this.body()); } } else if (k === 'slam') this.shock(e.x - this.cam, 0, .5);
    if (k === 'slam') { this.jolt = 5; this.onHit(e.x - 12, G + 3); this.onHit(e.x + 12, G + 3); } if (k === 'bite') { this.jolt = 7; this.onHit(e.x - 45, G + 3); this.onHit(e.x + 45, G + 3); } if (k === 'weight') { this.jolt = 11; for (let i = -5; i <= 5; i++) this.onHit(i * 33, G + 3); } if (k === 'tide') this.jolt = 3; if (k === 'slump') this.jolt = 8; if (k === 'break' || k === 'bossDie') { this.jolt = 9; for (let i = 0; i < 8; i++) this.onHit(Math.sin(i * 2.4) * 40, G + 60 + Math.cos(i * 3.1) * 40); } if (k === 'vent') for (const d of [-7, 7]) this.onHit(e.x + d, G + 4); if (k === 'enemyDie') this.jolt = Math.max(this.jolt, 1.2);
  }
  private walk(dt: number, T: Target) {
    const h = this.hero, y = this.yard, L = LEVELS[this.level], see = this.cam + 214; const spawn = (s: Zone.Spawn) => y.foes.push(hatch(this.born++, s, h.x));
    // The camera leads a little, and stands still in an ambush.
    const goal = this.ambush ? Zone.AMBUSHES[this.ambush.at].x : h.x + h.dir * 26; this.cam += (clamp(goal, 192, Zone.END - 192) - this.cam) * Math.min(1, dt * 3.2);
    this.coming = this.coming.filter(s => { if (s.x > see) return true; spawn(s); return false; });
    const next = Zone.AMBUSHES[this.fought]; if (!this.ambush && next && h.x > next.x - 70 && !this.dying) { this.ambush = { at: this.fought, wave: 0, pause: .7 }; this.say('warn', next.x); }
    if (this.ambush) { const a = this.ambush; if (!y.foes.some(f => f.x > this.cam - 260 && f.x < this.cam + 260) && (a.pause -= dt) <= 0) { const wave = next.waves[a.wave++]; a.pause = .8; if (wave) wave.forEach(spawn); else { this.ambush = null; this.fought++; this.say('clear', h.x); } } }
    Zone.CHECKPOINTS.forEach((x, i) => { if (i > this.checkpoint && h.x > x && h.grounded && !this.dying) { this.checkpoint = i; this.health = this.max; this.say('checkpoint', x); } });
    for (const f of [...y.foes]) if (!f.gone) live(f, T, y, dt); y.foes = y.foes.filter(f => !f.gone && f.x > this.cam - 420);
    for (const b of y.bolts) { b.x += b.vx * dt; b.y += b.vy * dt; if (touches(T, b.x, b.y, b.r)) { b.dead = true; T.blow(b.x, 'Throat spit'); } else if (b.y < 1 && Zone.floorAt(b.x, 1, this.time) === 0) { b.dead = true; this.say('spark', b.x, 1); } } y.bolts = y.bolts.filter(b => !b.dead && Math.abs(b.x - this.cam) < 230 && b.y > -50 && b.y < 210);
    // Coals from the choir. They lead the hero slightly, so standing still and running blindly are both wrong.
    if (Zone.RAINS.some(r => h.x > r.from && h.x < r.to) && !this.dying) { if ((this.rain -= dt) <= 0) { this.rain = .85 * (.4 + .6 * L.warn); const x = h.x + h.vx * .35; if (Zone.floorAt(x, 1, this.time) === 0) { this.coals.push({ x, y: 0, t: 0, fly: 1.25 * Math.max(.85, L.warn), from: [this.cam + (this.born % 2 ? 80 : -60), 78] }); this.born++; this.say('coal', x); } } }
    for (const c of this.coals) { c.t += dt; if (c.t >= c.fly) { if (Math.abs(h.x - c.x) < 18 && h.y < 24) T.blow(c.x, 'Falling coal'); this.fires.push({ x: c.x, t: 0 }); this.say('coalLand', c.x); } } this.coals = this.coals.filter(c => c.t < c.fly);
    for (const f of this.fires) { f.t += dt; if (f.t > .1 && Math.abs(h.x - f.x) < 13 && h.y < 7) T.blow(f.x, 'Fire on the floor'); } this.fires = this.fires.filter(f => f.t < .9);
    for (const x of Zone.VENTS) { const c = this.vent(x); if (c >= 1.6 && c - dt < 1.6 && Math.abs(x - this.cam) < 230) this.say('vent', x); if (c > 1.65 && c < 2.35 && Math.abs(h.x - x) < 13 && h.y < 46) T.blow(x, 'Fire vent'); }
    Lungs.breathe(Zone.LUNGS, this.lungs, this.time, dt, h, T, !this.dying, (k, x, b) => this.say(k, x, b));
    Zone.LUNGS.forEach((l, i) => { const s = this.lungs[i]; if (s.ash > .1 && s.ash - dt <= .1) for (const f of y.foes) if (!f.gone && !f.depth && Math.abs(f.x - l.x) < 24 && f.y < 100) { f.pain = 1; if ((f.hp -= 4) <= 0) { f.gone = f.slain = true; this.say('enemyDie', f.x, f.y + 12); } } });
    // Flocks, on the breath of a lung.
    for (const f of Zone.FLOCKS) if (h.x > f.from && h.x < f.to && !this.dying) { const q = Zone.LUNGS[f.lung], F = Zone.FLOCK, u = this.time + F.ahead - f.meet * Lungs.BREATH; if (Lungs.breath(q, u) < Lungs.breath(q, u - dt)) { const x = q.x + F.speed * F.ahead; for (let i = 0; i < f.long; i++) for (const [j, low] of F.rows.entries()) y.foes.push(flier(this.born++, x + (i - (f.long - 1) / 2 + j * .5 - .25) * F.gap, low, f.a, f.b, F.speed)); this.say('enemyDive', x, 100); } }
    // Along the bridge the hand comes after him. Crushed lungs stay flat until he has to start again.
    const C = Zone.CHASE, row = C.at[0]; /* on Normal there is time for one mistake */ const start = C.start + (this.level === 'normal' ? C.mercy : 0); if (this.chase < 0 && !this.dying && h.x > row - 30 && h.x < row + 200 && !h.grounded) this.chase = 0; else if (this.chase >= 0) { this.chase += dt; const i = this.struck; if (i < C.at.length && !this.slam && this.chase > start + i * C.every - C.warn) { this.struck++; const x = C.at[i], lung = Zone.LUNGS.findIndex(l => l.x === x); this.slam = { x, at: start + i * C.every - this.chase, t: 0, hx: this.fist?.[0] ?? x - 90, hy: this.fist?.[1] ?? 190, hit: false, nth: i, lung: lung < 0 ? undefined : lung }; this.say('warnHand', x); } }
    if (this.chase >= 0) Zone.LUNGS.forEach((l, i) => { if (l.x >= row) this.lungs[i].fear = Math.min(1, this.lungs[i].fear + dt * 6); });
    // The Saint's own hand.
    if (!this.slam && this.slams < Zone.HANDS.length && h.x > Zone.HANDS[this.slams] && !this.dying) { this.slams++; this.slam = { x: h.x, at: .95 * L.warn, t: 0, hx: h.x + 60, hy: 190, hit: false }; this.say('warnHand', h.x); }
    const s = this.slam; if (s) { s.t += dt; const u = s.t - s.at; const low = s.nth === undefined ? 8 : s.lung === undefined ? 4 : -4; if (u < -.27 && s.nth === undefined) s.x = h.x + h.vx * .12; if (u < 0) { s.hx += (s.x - s.hx) * .2; s.hy += (104 - s.hy) * .14; } else if (u < .2) { s.hx = s.x; s.hy = Math.max(low, s.hy - 104 / .12 * dt); if (Math.abs(h.x - s.hx) < 25 && h.y < s.hy + 14) T.blow(s.hx, s.nth === undefined ? 'Hand from above' : 'Hand on the bridge'); if (s.hy === low && !s.hit) { s.hit = true; this.say('slam', s.hx); if (s.lung !== undefined) { this.lungs[s.lung].flat = 0; this.say('lungCrushed', s.hx); } } } else if (u > 1) s.hy += (230 - s.hy) * .07; if (u > (s.nth === undefined || s.nth === C.at.length - 1 ? 1.9 : .26)) { this.fist = s.nth === undefined ? null : [s.hx, s.hy]; this.slam = null; } }
    if (h.grounded && Zone.floorAt(h.x, 0, this.time) === 0 && !(h.x > row && h.x < C.at.at(-1)!)) this.safe = h.x;
    if (h.y < -75 && !this.dying) { h.safe = 0; this.lose('Fell into a pit'); if (this.health > 0) { const [a, b] = Zone.SEGMENTS.find(([a, b]) => this.safe > a && this.safe < b)!; h.rise(clamp(this.safe, a + 22, b - 22), 30); h.grounded = false; this.calm(); } }
    if (this.scene === 'road' && h.x > Zone.GATE - 10 && !this.dying) { this.scene = 'gate'; this.wait = 0; this.say('gate', Zone.GATE); }
    if (this.scene === 'gate') { this.dark = Math.min(1, (this.wait += dt) / .9 + dt * 1.4); if (this.wait > 1.5) this.enter(0); }
  }
  vent = (x: number) => (this.time + x * .37) % 2.7;
  private stand(dt: number, T: Target) {
    const f = this.fight!; this.cam = 0; this.rise = Math.min(1, this.rise + dt / 2.4); if (this.dying) { f.attacks = f.attacks.filter(a => a.kind !== 'bite'); return; } const phase = f.phase;
    Saint.step(f, T, dt); this.events.push(...f.events); if (f.phase !== phase) this.say('phase', f.phase); if (f.won) { if (this.scene !== 'won') this.wait = 0; this.scene = 'won'; this.wait += dt; }
  }

  /** Two halves around one windpipe. They spread as they fill. */
  private lung(X: number, top: number, full: number, dent: number, dead: number, shake: number, put: ReturnType<typeof putter>) { const S = 29 * (.84 + .2 * full) * (1 - .1 * dent), a = .07 - .16 * full - .6 * dead + shake; for (const d of [-1, 1]) put('lobe', X + d * dead * 5, top - S - 5 * dent - 12 * dead, d * a, 34 + d * .2, d, S); }

  /** How the Saint stands at a moment of his animation. */
  private pose(at: number) {
    const f = this.fight!, h = this.hero, G = this.ground, t = this.time, find = (k: Saint.Attack) => f.attacks.find(a => a.kind === k), bite = find('bite'), spit = find('spit'), sweep = find('sweep'), offer = find('offering'), grip = (d: number) => f.attacks.find(a => (a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') && a.side === d), done = f.won ? Math.min(1, this.wait / 4) : 0, sunk = Math.max(1 - ease(this.rise), ease(done * 1.2));
    const hands: Doing['hands'] = {}; for (const d of [-1, 1]) { const a = sweep ?? grip(d); hands[d] = { ...f.hands[d], front: a ? ease(a.t / .4) : 0 }; if (offer) { const since = offer.t - (offer.n ? offer.warn + (offer.n - 1) * (offer.every ?? 4) * Saint.BEAT + Saint.OFFER.lasts : 0), k = ease(since / .4); hands[d].front = offer.n >= offer.times! ? d === Math.sign(offer.x) ? 1 - k : 0 : d === Math.sign(offer.x) ? k : offer.n ? 1 - k : 0; hands[d].y += 2 * Math.sin(at * 3 + d); } else if (!a) { hands[d].x += Math.sin(at * .7 + d) * 5; hands[d].y += Math.sin(at * .9 + d * 2) * 5 - 14; } const low = Saint.slumped(f); if (low) { hands[d].x += (d * 88 - hands[d].x) * low; hands[d].y += (2 - hands[d].y) * low; } }
    const act: Doing = { hands, sunk, lift: Saint.height(f), jaw: f.open > 0 ? .95 * Saint.slumped(f) + .05 * Math.sin(t * 30) : f.change > 0 || f.won ? .85 + .15 * Math.sin(t * 40) : spit ? ease(spit.t / .4) : bite ? ease((bite.t - bite.warn + Saint.SKULL.still) / .12) : .12 + .12 * Math.sin(at * .55) }; if (bite) { const u = bite.t - bite.warn, back = ease((u - Saint.lift(bite)) / .35), jaws = Saint.jaws(bite); act.bite = { x: bite.gap, rise: ease(bite.t / bite.warn / .6) * (1 - back), down: ease((u + .1) / .1) * (1 - back), open: jaws * (1 - back) }; }
    return poseSaint(at, 0, G, 31, [h.x, G + h.y + 24], this.hurt, act);
  }
  private body() { return this.pose(Math.floor(this.time * this.fps) / this.fps).pose; }

  frame(look: Look, _half: number): Frame {
    this.fps = look.animFps;
    const road = this.scene === 'road' || this.scene === 'gate', name = road ? 'procession' : 'ossuary', T = THEMES[name], C = colours(name), G = this.ground, t = this.time, at = Math.floor(t * look.animFps) / look.animFps, h = this.hero, ox = road ? -this.cam : 0, pieces: Piece[] = [], put = putter(pieces), m = this.marks, F = this.foeLimbs, l: Light[] = [], c = lin; m.clear(); F.n = 0;
    const g = h.build(this.limbs, G, ox), flick = .85 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3); let beat = 0, segs = 0;
    const cy = '#59e6ff', shot = h.shots[h.shots.length - 1]; l.push({ at: [g.slit[0] + h.dir * 9, g.slit[1], 66], range: 62, color: c(cy), k: .7 + h.fire * 1.5, air: .16 }); if (shot) l.push({ at: [shot.x + ox, G + shot.y, 58], range: 80, color: c(cy), k: 1.7, air: .38 });
    if (road) {
      const drift = 40 * Math.sin(this.cam * .0016); C.win[0] = 30 - drift; l.push({ at: [C.win[0], C.win[1] + 20, -420], range: 640, color: c('#ff4a6c'), k: 5, air: .0001 }, { at: [-190, 235, 85], range: 430, color: c(T.key), k: 3.4, air: .0001 }, { at: [225, 70, -10], range: 340, color: c(T.fill), k: 2.8, air: .05 });
      for (const [a, b] of Zone.SEGMENTS) if (b > this.cam - 240 && a < this.cam + 240) this.segs.set([a + ox, b + ox], segs++ * 2);
      Zone.SLABS.forEach((s, i) => { const x = s.x + ox, y = G + Zone.slabY(i, t); if (Math.abs(x) > 260) return; put('slab', x, y, Math.sin(at * .8 + i) * .008, 20, i % 2 ? 1 : -1, 33.5); for (const e of [-1, 1]) for (const q of [0, 1]) F.part([x + e * (30 + q * 9), 232, 2 + q * 8], 1.4 - q * .3, [x + e * (37 - q * 3), y + 4, 6 + q * 8], 1.1, q ? 4 : 1, 14); });
      if (Zone.GATE + ox < 330) put('gate', Zone.GATE + ox, G - 1, 0, -18, 1, 36);
      // Vent fire lights the stone around it.
      for (const x of Zone.VENTS) { const k = this.vent(x), h = ease((k - 1.6) / .12) * (1 - ease((k - 2.2) / .2)); if (h > 0 && Math.abs(x + ox) < 230) l.push({ at: [x + ox, G + 10 + 18 * h, 62], range: 40 + 120 * h, color: c(T.fire), k: 2.9 * h * flick, air: .1 + .3 * h }); }
      const near = [...this.yard.foes].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)); for (const f of this.yard.foes) drawFoe(f, ox, G, at, this.level, put, F);
      // An enemy flares before it strikes.
      for (const f of near) { const o = heart(f); if (o && l.length < 7 && Math.abs(f.x + ox) < 220) l.push({ at: [o[0] + ox + f.dir * 8, G + o[1] + 4, 62], range: 74, color: c('#ff7a4a'), k: 1.7 * flick + f.pain * 2 + (f.mode === 'coil' || f.mode === 'lock' || f.mode === 'open' || f.mode === 'tear' ? 2.4 * ease(f.t / .3) : 0), air: .22 }); }
      for (const b of this.yard.bolts) m.bolt(b.x + ox, G + b.y, b.vx, b.vy, 4.5);
      for (const k of this.coals) { const u = k.t / k.fly, e = u * u; m.coal(k.from[0] + (k.x - k.from[0]) * e + ox, G + k.from[1] * (1 - e) + Math.sin(u * Math.PI) * 74, 13, 1 - u, k.x); }
      for (const x of Zone.VENTS) if (Math.abs(x + ox) < 230) { const k = this.vent(x), X = x + ox, hot = k < 1.6 ? .12 + .9 * ease((k - .9) / .7) : k < 2.4 ? 1 : .5; for (const q of [-15, -10, -5, 5, 10, 15]) F.part([X + q * .9, G - 2, 46], 2.3, [X + q * 1.12, G + 4 + Math.abs(q) * .45, 46], .5, 3, 2); m.vent(X, G + 1, 11, hot, k >= 1.6 && k < 2.4 ? 58 * ease((k - 1.6) / .12) * (1 - ease((k - 2.2) / .2)) : 0, x); }
      // Lungs: two halves around one windpipe. They spread as they fill, and pale light shows through when they are about to throw.
      Zone.LUNGS.forEach((q, i) => {
        const X = q.x + ox; if (Math.abs(X) > 250) return; const s = this.lungs[i], f = Lungs.swell(q, t, s), dead = s.flat >= 0 ? ease(s.flat / .1) : 0, hot = s.cough >= 0 ? 1 - s.cough / Lungs.ASH.wait : s.ash >= 0 ? 1 : 0, shake = hot * Math.sin(t * 60) * .03, Y = G + Lungs.top(q, t, s) - 29 * (.84 + .2 * f) * (1 - .1 * s.dent) - 5 * s.dent - 12 * dead;
        this.lung(X, G + Lungs.top(q, t, s), f, s.dent, dead, shake, put);
        if (Zone.floorAt(q.x, 0, t) < 0) for (const [b, r, m] of [[0, 5, 1], [-12, 2.2, 4], [13, 2.6, 1]]) F.part([X + b * .6, Y + 2, 14], r, [X + b * .8, -8, 12], r * 1.2, m, 12);
        const w = dead ? 0 : Lungs.throwing(q, t, s) ? 1 : .25; if (l.length < 7 && Math.abs(X) < 220) l.push(hot ? { at: [X, G + Lungs.top(q, t, s), 60], range: 80, color: c(T.fire), k: 2.4 * hot * flick, air: .3 } : { at: [X, G + Lungs.top(q, t, s) + 4, 74], range: 100, color: c('#d8b4ff'), k: 1.5 + 2.4 * w * (.4 + .6 * f), air: .16 * w });
        const h2 = Lungs.ashes(s); if (h2 > .02) m.fire(X, G + Lungs.top(q, t, s) - 4, 11, Lungs.ASH.high * h2, q.x);
      });
      // Checkpoints: a candle grown from a finger. Unlit until he passes.
      Zone.CHECKPOINTS.forEach((x, i) => { if (!i || Math.abs(x + ox) > 230) return; const X = x + ox, lit = i <= this.checkpoint; F.part([X, G - 1, 20], 3.4, [X + 1, G + 9, 20], 2.1, 3, 3); F.part([X + 1, G + 9, 20], 2.2, [X - .5, G + 18, 20], 1.5, 3, 2); if (lit) { const w = Math.sin(at * 7 + i) * .9; F.part([X - .5, G + 19, 22], 1.7, [X - .5 + w, G + 25, 22], .3, 6, 0, 1.6); if (l.length < 7) l.push({ at: [X, G + 28, 60], range: 90, color: c(cy), k: 2.2 * flick, air: .5 }); } });
      const s = this.slam; if (s) { const X = s.hx + ox, Y = G + s.hy + 22, S = 27; arm(put, X + 46, Y + 74, X, Y, S, 1, 36, ['upper', 'fore']); for (const q of [0, 1, 2]) F.part([X + 78 + q * 8, 236, 20 + q], 3.4 - q * .6, [X + 46 + q * 3, Y + 74, 30 + q], 2.6, q === 1 ? 1 : 4, 9); }
    } else {
      const f = this.fight!, find = (k: Saint.Attack) => f.attacks.find(a => a.kind === k), bite = find('bite'), spit = find('spit'), alms = find('alms'), lit = find('litany'), sweep = find('sweep'), tide = find('tide'), offer = find('offering'), grip = (d: number) => f.attacks.find(a => (a.kind === 'hand' || a.kind === 'toll' || a.kind === 'tide') && a.side === d);
      const p = this.pose(at); if (this.cheats.torn) { this.flesh.dress(p.pose); this.flesh.draw(F); } beat = p.beat; pieces.push(...p.pose); for (const [a, b, x, y] of p.sinew) for (const q of [-1, 0, 1]) F.part([a + q * 5, b + q * 4, 10], 3, [x + q * 3, y, 14], 2, q ? 4 : 1, 8);
      C.win[0] = 0; const swell = (a?: Saint.Act) => a ? ease(a.t / a.warn) : 0, hot = Math.max(swell(alms), swell(lit)); const palm = (d: number, k: number): Light => ({ at: [f.hands[d].x, G + f.hands[d].y + 16, 62], range: 105, color: c(T.fire), k: k * 3.6 * flick, air: .55 });
      const bare = Saint.slumped(f), core: Light = bare > .02 ? { at: [p.core[0], p.core[1], 58], range: 190, color: c('#ffd9a8'), k: 4.6 * bare * (.8 + .2 * Math.sin(t * 22)), air: .8 } : { at: [p.core[0], p.core[1], 44], range: 150, color: c(T.fire), k: (1.05 * flick + beat * .8 + this.hurt * .3 + hot * 1.4) * (1 - .8 * swell(bite)) * (1 - .5 * swell(tide)), air: .5 }, maw: Light = { at: [p.mouth[0], p.mouth[1] + 4, 40], range: 85, color: c(T.fire), k: (.5 + p.jawOpen * 1.1 + swell(spit) * 2.6) * (1 - bare), air: .4 };
      // His parts can strike together, so each one that does has its own light. When both hands do, the light of the hero's shot gives way.
      l.push(core, bite ? { at: [bite.gap, G + (bite.t < bite.warn ? 96 : 40), 62], range: 130, color: c(T.fire), k: (1.1 * swell(bite) + 2 * ease((bite.t - bite.warn + Saint.SKULL.still) / .15) * (bite.t < bite.warn + .1 ? 1 : 0) + 2.6 * Saint.jaws(bite)) * flick + this.hurt, air: .5 } : maw, { at: [0, C.win[1] + 40, -330], range: 640, color: c(T.key), k: 7, air: .0001 }, { at: [-190, 235, 85], range: 420, color: c(T.key), k: 3.1, air: .0001 }, { at: [215, 60, -10], range: 330, color: c(T.fill), k: 3.2, air: .06 });
      for (const d of [-1, 1]) { const k = swell(sweep ?? grip(d)); if (k > .1) { if (l.length > 7) l.splice(1, 1); l.push(palm(d, k)); } }
      // The hand he holds out shines pale: the one place under him that is not about to be crushed.
      if (offer && offer.n < offer.times!) { const d = Math.sign(offer.x); if (l.length > 7) l.splice(1, 1); l.push({ at: [f.hands[d].x, G + f.hands[d].y + 2, 64], range: 120, color: c('#ffd9a8'), k: 5 * swell(offer) * flick, air: .7 }); }
      // His lungs, broken up through the floor.
      f.lungs.forEach((q, i) => { const u = ease(f.rise); if (u < .02) return; this.lung(q.x, G + Saint.lungTop(f, i), Lungs.swell(q, f.t, this.awake), f.dents[i], 0, 0, put); for (const [b, w, y] of [[-34, 5, 5], [-25, 4, 9], [26, 4, 8], [35, 5, 5]]) F.part([q.x + b * .92, G - 3, 48], w * u, [q.x + b * 1.12, G - 2 + y * u, 48], 1.2 * u, 3, 2); if (l.length < 8) l.push({ at: [q.x, G + Saint.lungTop(f, i) + 4, 74], range: 100, color: c('#d8b4ff'), k: u * (Lungs.throwing(q, f.t, this.awake) ? 3.6 : 1.8), air: .16 }); });
      // The wall of ash: tall at its front, ragged behind, with embers in it.
      if (tide && tide.t > tide.warn) { const W = Saint.TIDE, d = tide.side, n = 9; for (let i = n - 1; i >= 0; i--) { const u = i / (n - 1), x = tide.x + d * (u * 2 - 1) * (W.half - 9); if (Math.abs(x) < 215) m.fire(x, G - 3, 14, W.high * (1.02 - .3 * u + .1 * Math.sin(t * 8 + i * 2.1)), i * 3.7); } for (let i = 0; i < 16; i++) { const a = i * 2.399 + t * 3, x = tide.x + Math.cos(a) * W.half * .9 * ((i % 5 + 1) / 5), y = 10 + (i * 17 + t * 60) % (W.high - 8); if (Math.abs(x) < 215) m.coal(x, G + y, 2.6, 0, i); } }
      // Where his weight lands, the floor bursts open from wall to wall. Only the hand holds it down.
      if (offer) { const n = offer.t >= offer.warn ? Math.min(offer.times! - 1, Math.floor((offer.t - offer.warn) / ((offer.every ?? 4) * Saint.BEAT))) : -1, v = offer.t - offer.warn - n * (offer.every ?? 4) * Saint.BEAT, safe = n % 2 ? -offer.side : offer.side; if (n >= 0 && v < .36) for (let i = 0; i < 17; i++) { const x = -184 + i * 23, high = 120 * ease(v / .07) * (1 - ease((v - Saint.OFFER.lasts) / .12)) * (.75 + .25 * Math.sin(i * 2.7 + 1)); if (Math.abs(x - safe * Saint.OFFER.x) > Saint.OFFER.half + 8 && high > 3) m.fire(x, G - 3, 13, high, i * 5.3); } }
      // Dust runs off him while he hangs up there, everywhere but over the hand.
      if (offer && offer.n < offer.times!) { const u = swell(offer); for (let i = 0; i < 34; i++) { const x = (i * 83.7) % 372 - 186; if (Math.abs(x - offer.x) < Saint.OFFER.half + 6) continue; const y = 1 - (i * .381 + t * (.55 + i % 4 * .12)) % 1; m.coal(x, G + 172 * y, .7 + 1.1 * u * (i % 3) / 2 + .5 * u, .2, i); } }
      // No marks on the floor. The Saint's light leaves its heart for whatever is about to strike, and that is also what can be hurt.
      for (const a of f.attacks) {
        // The next ring gathers around the heart before it flies, and the hole in it is already there.
        if (a.kind === 'litany' && a.open && a.rings!.length > a.n) { const since = a.n ? a.rings![a.n - 1].at : 0, u = ease((a.t - since) / (a.rings![a.n].at - since)); for (let i = 0; i < 40; i++) { const g = i / 40 * Math.PI * 2 - Math.PI, off = Math.abs((g - a.open.angle + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (off > a.open.wide) m.coal(Saint.HEART[0] + Math.cos(g) * (12 + 14 * u), G + Saint.HEART[1] + Math.sin(g) * (12 + 14 * u), 1 + 2.2 * u, 0); } }
      }
      for (const o of f.coals) { const k = o.t / o.fly, e = k * k; m.coal(o.x * k, G + Saint.HEART[1] * (1 - e) + 95 * 2.2 * k * (1 - k) + 6 * k, 13, 1 - k, o.x); }
      for (const b of f.bolts) b.ring ? m.coal(b.x, G + b.y, 4, 0) : m.bolt(b.x, G + b.y, b.vx, b.vy, 5); for (const q of f.fires) m.fire(q.x, G - 2, 11, 30 * (1 - q.t / Saint.FIRE), q.x); for (const w of f.waves) if (w.fire) for (let i = 0; i < 3; i++) m.fire(w.x - w.d * i * 8, G - 2, 10 - i, (38 - i * 9) * Math.min(1, w.t / .1 + .3), i * 3 + w.d); else for (let i = 0; i < 3; i++) m.fire(w.x - w.d * i * 5, G - 2, 7, 26 - i * 6, i * 3 + w.d);
    }
    for (const f of this.fires) m.fire(f.x + ox, G - 2, 11, 30 * (1 - f.t / .9), f.x);
    let big = 0, danger = -1; for (let i = 0; i < m.n; i++) if (m.data[i * 8] < 2 && m.data[i * 8 + 3] > big) { big = m.data[i * 8 + 3]; danger = i; } if (danger >= 0 && l.length < 8) l.push({ at: [m.data[danger * 8 + 1], m.data[danger * 8 + 2], 62], range: 70 + big * 6, color: c(T.fire), k: 1.6, air: .35 });
    const busy = !!this.fight?.attacks.some(a => a.kind !== 'spit' && a.kind !== 'alms' && a.kind !== 'litany'), j = this.still ? 0 : this.jolt;
    return { marks: m, time: t, cam: 0, ground: G, pieces, limbs: this.limbs, foes: F, sprites: h.sprites(t, G, ox), lights: l, colours: C, hurt: Math.min(1, this.hurt), beat, focus: [h.x + ox, G + h.y + 24], fade: Math.min(1, Math.max(ease(this.dark), this.dying ? ease((this.wait - (this.fight ? .7 : 1.2)) / .45) : 0)), calm: road ? 0 : busy ? .2 : .6, room: road ? 'choir' : 'ossuary', open: road ? 1 : .35, waves: !this.cheats.torn ? [] : this.waves.filter(w => w.t >= 0).map(w => { const u = w.t / 1.1; return { x: w.x, y: w.y, radius: 6 + 330 * w.t, push: 8.5 * w.k * (1 - u) ** 1.6 * Math.min(1, w.t / .05) }; }), shake: [Math.sin(t * 91) * j, Math.cos(t * 73) * j * .6], ...(road ? { road: { x: this.cam, far: 'choir', near: 'columns', segs: this.segs, n: segs } } : {}) };
  }
}
