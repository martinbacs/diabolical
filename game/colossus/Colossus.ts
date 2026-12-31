// The second zone, The One Who Kneels: joins the climb, the throw, the fight round its head and the fall, and moves the camera. Rules are in Climb, CrownFight and Fall.
import type { Frame, Light, Piece } from '../../engine/renderer/Renderer'; import type { Mesh } from '../../engine/renderer/Deep'; import type { Look } from '../../engine/renderer/settings'; import type { World } from '../../engine/core/Stage'; import type { Sprite } from '../../engine/renderer/Sprites';
import { colours } from '../Encounter'; import { THEMES, lin } from '../levels/themes'; import { Limbs } from '../player/Limbs'; import { Hero, SHOULDER, type Keys } from '../player/Hero'; import { Marks } from '../Marks';
import { FAIR, type Cheats } from '../admin/cheats'; import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../combat'; import { heart, type Yard } from '../enemies/Brood'; import { burn, menace } from './vermin/draw'; import { VERMIN } from './vermin/carvings'; import { drawFoe, putter } from '../enemies/draw'; import { BROOD } from '../enemies/carvings';
import { drawRing } from '../player/claw'; import * as Up from './Climb'; import * as Crown from './CrownFight'; import * as Down from './Fall'; import * as Giant from './giant'; import { EYES, FINGERS, RING, RINGS, TILE, TILES, WOUNDS } from './shape';
import { CROWN_SHOT, Camera, T as TAN, add, between, eyeOnPlane, lift, mixShot, onArm, onHalo, type Shot, type Spot, type V3 } from './space'; import { gullet, winding } from './throat';
export type Scene = 'climb' | 'throw' | 'crown' | 'swallow' | 'fall' | 'won';
/** For starting anywhere: a checkpoint of the climb, an eye phase of the fight, or the fall. */ export interface From { checkpoint?: number; crown?: number; fall?: boolean }
const ASP = 16 / 9, THROW = 4.2, SWALLOW = 5, DEEP: Shot = { half: 150, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 }, HOLE: Spot = { p: [0, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
const CLOSE: Shot = { half: 80, x: 26, y: 44, yaw: -.24, pitch: .04, roll: 0 }, WALK: Shot = { half: 122, x: 24, y: 70, yaw: -.08, pitch: .06, roll: 0 }, VAST: Shot = { half: 3300, x: 1500, y: 900, yaw: 0, pitch: 0, roll: 0 }, SWAT: Shot = { half: 200, x: 0, y: 118, yaw: -.12, pitch: .1, roll: 0 }, TURN: Shot = { half: 172, x: 0, y: 100, yaw: .12, pitch: .06, roll: 0 }, OVER: Shot = { half: 2700, x: 900, y: -900, yaw: 0, pitch: 0, roll: 0 }, RUN: Shot = { half: 158, x: -14, y: 86, yaw: .34, pitch: .12, roll: 0 }, RING_SHOT: Shot = { ...CROWN_SHOT, x: 0, yaw: 0, pitch: 0, roll: 0 };
export class Colossus implements World {
  time = 0; pointer: [number, number] | null = null; onHit: (x: number, y: number) => void = () => {}; readonly places = [...Object.keys(BROOD), ...Object.keys(VERMIN), 'hide']; readonly meshes = Giant.FILES;
  hero = new Hero(); scene: Scene = 'climb'; health: number; deaths = 0; seconds = 0; heard: Event[] = []; still = false; /** Admin mode. */ cheats: Cheats = FAIR; climb: Up.Climb; fight: Crown.Fight | null = null; fall: Down.Fall | null = null; checkpoint = 0;
  /** Seconds in this scene. */ since = 0; private wait = 0; private dark = 1; private hurt = 0; private jolt = 0; private born = 0; private safe = 0; private flat = 0;
  readonly camera = new Camera(); private shot: Shot = CLOSE; private camS = 0; private spot: Spot = HOLE; private air: Spot | null = null; private from: Spot = HOLE; private dropped = 0; private burning = false;
  private events: Event[] = []; private yard!: Yard; private target: Target; private was = { ground: true, stride: 0, dash: false, winded: false };
  private limbs = new Limbs(); private foeLimbs = new Limbs(); private marks = new Marks(700);
  constructor(readonly level: Level = 'normal', from: From = {}) {
    this.health = LEVELS[level].lives; const h = this.hero, me = this; h.bounds = [-1e9, 1e9];
    this.target = { get x() { return h.x; }, get y() { return h.y; }, get vx() { return h.vx; }, get box() { return h.box; }, get shots() { return h.shots; }, blow: (x, what) => me.blow(x, what), get power() { return me.cheats.power; } };
    this.climb = new Up.Climb(level); if (from.fall) this.plunge(); else if (from.crown !== undefined) this.enter(from.crown); else this.restart(from.checkpoint ?? 0);
  }
  get max() { return LEVELS[this.level].lives; } get dying() { return this.hero.state === 'dead'; } get finished() { return this.scene === 'won' && this.since > 2.2; } get foes() { return this.yard.foes; } get bolts() { return this.yard.bolts; } get locked() { return this.climb.locked; }
  /** Which track belongs here. */ get song(): 'zone' | 'boss' | null { return this.scene === 'crown' || this.scene === 'fall' ? 'boss' : this.scene === 'climb' && this.climb.part !== 'reveal' ? 'zone' : null; }
  get boss() { const f = this.fight; return f && this.scene === 'crown' ? { name: 'The One Who Kneels', phase: f.won ? 'Blind' : Crown.PHASES[f.phase].name, share: f.won ? 0 : f.hp.reduce((a, b) => a + b, 0) / (f.full * f.hp.filter(v => v > 0).length), index: f.phase } : null; }
  /** Where sound is heard from. */ get ear() { return this.hero.x; }
  aim(p: [number, number]): [number, number] {
    const h = this.hero; if (this.scene === 'fall' || this.scene === 'won') { const k = DEEP.half / 108; return [p[0] * k - h.x, (p[1] - 108) * k - h.y]; }
    const [x, y] = this.camera.pick(p, this.at(h.x)); return [x, y - h.y - SHOULDER];
  }
  private say(kind: string, x: number, y = 0) { this.events.push({ kind, x, y }); }
  /** Where a point of the road is on the stage. */ place(x: number, y: number): [number, number] { const p = this.scene === 'fall' || this.scene === 'won' ? this.camera.see([x, y, 0]) : this.show(x, y); return [p.x, p.y]; }
  /** Where on the halo the camera is. */ get eye() { return this.camS; }
  private blow(from: number, what = 'Something') { if (this.scene === 'throw' || this.scene === 'swallow' || this.scene === 'won' || this.fight?.won && this.scene === 'crown' || !this.hero.hit(from, this.cheats.immune)) return false; this.lose(what); return true; }
  private lose(what: string) { this.cheats.struck?.(what, this.hero.x, this.hero.y); if (!this.cheats.immune) this.health--; this.hurt = 1; this.jolt = 5; this.say('hurt', this.hero.x, this.hero.y + 16); if (this.health <= 0) { this.hero.die(); this.wait = 0; this.deaths++; this.say('death', this.hero.x, this.hero.y + 16); } }
  private fresh(scene: Scene) { const h = this.hero; this.scene = scene; this.since = 0; this.air = null; h.shots = []; h.flung = false; h.falling = null; h.gust = 0; h.sight = 300; h.hooks = scene === 'climb' ? HOOKS : null; this.yard = { foes: [], bolts: [], events: this.events, level: this.level, floor: x => Up.floorAt(x), next: () => this.born++ }; }
  private restart(checkpoint: number) { const h = this.hero, x = Up.CHECKPOINTS[checkpoint]; this.checkpoint = checkpoint; this.fresh('climb'); this.fight = null; this.climb = new Up.Climb(this.level, checkpoint); h.floor = a => Up.floorAt(a); h.rise(x, 0); h.grounded = true; h.dir = 1; this.health = this.max; this.dark = 1; this.camS = x; this.shot = this.want(); this.look(); }
  /** Onto the halo. */ private enter(phase: number, keep = false) { const h = this.hero; this.fresh('crown'); this.fight = Crown.begin(this.level, phase); this.heard.push({ kind: 'crown', x: phase, y: 0 }); h.floor = Crown.floorAt; this.health = this.max; if (!keep) { h.rise(0, 0); h.grounded = true; this.camS = 0; this.shot = RING_SHOT; this.dark = 1; } this.safe = 0; this.look(); }
  private plunge(t = 0) { const h = this.hero; this.fresh('fall'); this.fight = null; this.fall = Down.begin(this.level, t); h.rise(0, 0); h.safe = 1.5; h.grounded = false; h.falling = { r: Down.ROOM }; this.health = this.max; this.dark = 1; this.look(); }
  /** The place on the giant that a point of the flat road stands for. */ private at(s: number): Spot { return this.scene === 'climb' ? onArm(s, this.climb.pose) : this.scene === 'crown' ? onHalo(s) : this.scene === 'throw' || this.scene === 'swallow' ? this.air ? { ...this.air, p: add(this.air.p, this.air.t, s) } : this.spot : HOLE; }
  /** What the camera wants to see now. */
  private want(): Shot {
    const c = this.climb; switch (c.part) {
      case 'offering': return mixShot(CLOSE, WALK, ease((this.hero.x - 260) / 330));
      case 'reveal': { const t = c.reveal, k = ease(t / 3.5) * (1 - ease((t - Up.REVEAL.hold) / (Up.REVEAL.end - Up.REVEAL.hold))); return mixShot(WALK, VAST, k); }
      case 'swat': return this.hero.x > Up.SWAT.from - 40 ? SWAT : WALK; case 'turning': { const t = c.turn; return t < 0 ? TURN : mixShot(TURN, OVER, ease(t / 1.9) * (1 - ease((t - 3.4) / 1.9))); } default: return c.rake === null ? TURN : RUN;
    }
  }
  private look() {
    const e = this.scene, t = this.since; if (e === 'climb') this.spot = onArm(this.camS, this.climb.pose); else if (e === 'crown') { this.spot = onHalo(this.camS); } else if (e === 'fall' || e === 'won') { this.spot = HOLE; this.shot = DEEP; }
    else if (e === 'throw') { // one slow turn around him, past the whole of its face
      const k = ease(t / THROW), a = this.from, b = onHalo(0), q = between(a, b, k), up = Math.sin(Math.PI * Math.min(1, t / THROW)); q.p = add(add(q.p, [0, 1, 0], 520 * up), [0, 0, 1], 1250 * up); this.air = this.spot = q; const s = mixShot(mixShot(RUN, { ...VAST, half: 380, x: 0, y: 40 }, ease(t / 1.1)), RING_SHOT, ease((t - THROW + 1.3) / 1.3)); this.shot = { ...s, yaw: this.still ? s.yaw * (1 - k) : s.yaw * (1 - k) - Math.PI * 2 * ease((t - .25) / (THROW - .5)), pitch: s.pitch + .32 * up };
    } else { const k = ease((t - 1.1) / (SWALLOW - 1.5)), m = this.maw(), b: Spot = { ...this.from, p: m }; const q = between(this.from, b, k); q.p = add(q.p, [0, 1, 0], 330 * Math.sin(Math.PI * k) * (1 - k * .4)); this.air = this.spot = q; this.shot = mixShot(mixShot(RING_SHOT, { half: 640, x: 0, y: 40, yaw: 0, pitch: 1.05, roll: 0 }, ease((t - .9) / 1.7)), { half: 270, x: 0, y: 20, yaw: 0, pitch: 1.2, roll: 0 }, ease((t - 2.7) / 2)); }
    this.camera.aim(this.spot, this.shot, ASP);
  }
  /** How the head is held. */
  private head(): Giant.Head {
    const f = this.fight, t = this.time, sway = Math.sin(t * .45) * .03; if (this.scene === 'crown' || this.scene === 'swallow') { const g = f!, u = this.scene === 'swallow' ? ease(this.since / 1.6) : 0; return { yaw: g.face / RING, pitch: .1 * g.nod + (g.hp[0] <= 0 && g.hp[1] <= 0 ? -.35 : -.7) * Math.max(0, g.lean) - .3 * Math.max(0, -g.lean) + sway - 1.15 * u, roll: .1 * Math.sin(t * .7) * (g.lean < 0 ? 3 : 1) * (1 - u), jaw: Math.max(g.jaw, u, .06 + .05 * Math.sin(t * .8)), eyes: g.hp.map((v, i) => v <= 0 ? -1 : .22 + .78 * g.heat[i]) as V3, push: 60 * Math.max(0, g.lean) + 25 * g.nod, time: t }; }
    const r = this.climb.reveal, open = (i: number) => r < 0 ? 0 : ease((r - Up.REVEAL.eyes[i]) / .35), roar = r < 0 ? 0 : ease((r - Up.REVEAL.roar) / .4) * (1 - ease((r - Up.REVEAL.hold) / 1.2)), thrown = this.scene === 'throw' ? ease(this.since / 2) : 0; return { yaw: -.75 * ease((r - 3.4) / 1.6) * (1 - thrown), pitch: .28 * ease((r - 3.4) / 1.6) * (1 - thrown) - .22 * roar + sway, roll: 0, jaw: .05 + .95 * roar + .35 * thrown, eyes: [open(0), open(1), open(2)], time: t };
  }
  /** The point of the flat road that is seen in the same place as a point of the world. */ private seen(p: V3): [number, number] { const q = this.camera.see(p); let x = this.camS, y = 100; for (let i = 0; i < 5; i++) { const s = this.show(x, y); if (s.k <= 0) break; x += (q.x - s.x) / s.k; y += (q.y - s.y) / s.k; } return [x, y]; }
  /** Where the eyes are seen from the road, with the head as it sways now. Null for one that is turned away. */ private eyes(): ([number, number] | null)[] { const f = this.fight!, h = this.head(), cs = this.camS; return EYES.map((e, i) => eyeOnPlane(i, cs + Crown.way(f.face, cs), cs) && this.seen(Giant.onHead(h, [e[0], e[1], e[2] + 30]))); }
  /** The middle of the open mouth, in the world. */ private maw(): V3 { return Giant.onHead(this.head(), [0, -150, 260]); }

  step(dt: number, keys: Keys, half: number) {
    if (this.cheats.breath) this.hero.stamina = 1; this.events.length = 0; this.time += dt; this.since += dt; if (this.scene !== 'won') this.seconds += dt; const h = this.hero, c = this.climb, e = this.scene; if (e === 'climb') h.bounds = c.bounds; else h.bounds = [-1e9, 1e9];
    if (e === 'climb') h.gust = c.locked && c.turn > 0 && c.turn < Up.ARENA.turn ? -30 * Math.sin(c.turn / Up.ARENA.turn * Math.PI) : 0;
    h.update(dt, e === 'won' ? {} : keys, Math.max(half, 300), this.time); this.hurt = Math.max(0, this.hurt - dt * 3); this.jolt *= 1 - 6 * dt; this.dark = Math.max(0, this.dark - dt * 1.4);
    if (e === 'climb') this.rise(dt); else if (e === 'crown') this.ring(dt); else if (e === 'throw') { h.x = 0; h.y = -24 * (1 - ease((this.since - THROW + .5) / .5)); if (this.since >= THROW) { h.flung = false; h.rise(0, 0); h.grounded = true; this.camS = 0; this.shot = RING_SHOT; this.enter(0, true); this.say('landHalo', 0); this.jolt = 7; } }
    else if (e === 'swallow') this.gulp(dt); else if (e === 'fall') this.drop(dt, keys);
    this.steps(dt); this.follow(dt); this.look();
    for (const q of this.events) this.react(q); this.heard.push(...this.events); if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > 1.7) { this.say('respawn', h.x); this.heard.push({ kind: 'respawn', x: h.x, y: 0 }); if (this.fall && this.scene === 'fall') this.plunge(this.fall.t > 13 ? 11.6 : 0); else if (this.fight) this.enter(this.fight.phase); else this.restart(this.checkpoint); }
  }
  private steps(dt: number) { const h = this.hero, w = this.was; if (h.clawed) this.say({ throw: 'clawThrow', bite: 'clawBite', miss: 'clawMiss', leave: 'clawLeave' }[h.clawed], h.x, h.y + 24); if (h.fire > .99) this.say('shot', h.x, h.y); if (w.ground && !h.grounded && h.vy > 200) this.say('jump', h.x, h.y); if (!w.ground && h.grounded) this.say('land', h.x, h.y); if (h.grounded && Math.abs(h.vx) > 40) { w.stride += Math.abs(h.vx) * dt; if (w.stride > 25) { w.stride = 0; this.say('step', h.x, h.y); } } if (h.state === 'dash' && !w.dash) this.say('dash', h.x, h.y); if (h.winded && !w.winded) this.say('winded', h.x, h.y); w.dash = h.state === 'dash'; w.winded = h.winded; w.ground = h.grounded; }
  private follow(dt: number) {
    const h = this.hero; if (this.scene === 'climb') { const c = this.climb, goal = c.locked ? Up.ARENA.x + (h.x - Up.ARENA.x) * .35 : h.x + (c.part === 'reveal' ? 0 : h.dir * 14); this.camS += (goal - this.camS) * Math.min(1, dt * 4); const w = this.want(), k = c.part === 'reveal' || c.locked && c.turn > 0 && c.turn < 5.4 ? .35 : Math.min(1, dt * 1.9); this.shot = mixShot(this.shot, w, k); }
    else if (this.scene === 'crown') { this.camS += (h.x - this.camS) * Math.min(1, dt * 5); this.shot = mixShot(this.shot, RING_SHOT, Math.min(1, dt * 3)); }
  }
  private pit(back: (x: number) => number) { const h = this.hero; if (h.y > -75 || this.dying) return; h.safe = 0; this.lose('Fell off'); if (this.health > 0) { h.rise(back(h.x), 34); h.grounded = false; } }
  private rise(dt: number) {
    const c = this.climb, h = this.hero, part = c.part; c.step(dt, this.target, this.yard, !this.dying); this.pit(x => c.out(x));
    if (c.part !== part && !this.dying) { const i = c.part === 'swat' ? 1 : c.part === 'turning' ? 2 : c.part === 'scraping' ? 3 : 0; if (i > this.checkpoint) { this.checkpoint = i; this.health = this.max; if (i > 1) this.say('checkpoint', h.x); } }
    if (c.rake !== null) this.jolt = Math.max(this.jolt, 1.1); if (c.locked && c.turn > 0 && c.turn < Up.ARENA.turn) this.jolt = Math.max(this.jolt, .8);
    if (c.done && this.scene === 'climb') { this.from = onArm(h.x, c.pose); this.fresh('throw'); this.checkpoint = 4; h.flung = true; h.x = h.y = 0; this.say('throw', 0); this.say('giantGroan', 0); this.jolt = 9; }
  }
  private ring(dt: number) {
    const f = this.fight!, h = this.hero; if (this.dying) return; h.x += f.wind * dt; const phase = f.phase; f.eyes = this.eyes(); Crown.step(f, this.target, dt, this.camS); h.hooks = Crown.hooks(f, h.x); for (const e of f.events) this.say(NAMES[e.kind] ?? e.kind, e.kind === 'hit' || e.kind === 'coalLand' || e.kind === 'spark' || e.kind === 'phase' ? e.x : h.x, e.y); const burns = f.attacks.some(a => a.kind === 'breath' && a.t > a.warn && a.t < a.warn + a.long); if (this.burning && !burns) this.say('breathEnd', h.x); this.burning = burns; if (f.phase !== phase) this.health = this.max;
    if (!f.won) this.pit(Crown.firm); if (f.won && (this.wait = f.won && this.since > 0 ? this.wait + dt : 0) > 1.5) { this.wait = 0; this.from = onHalo(h.x); this.flat = h.x; const g = this.fight; this.fresh('swallow'); this.fight = g; this.dropped = 0; this.say('haloBreak', h.x); }
  }
  /** The halo goes to pieces and he drops into its mouth. */
  private gulp(dt: number) { const h = this.hero, t = this.since; void dt; h.flung = t > 1.1; h.x = 0; if (t < 1.1) { h.floor = () => 0; h.y = 0; h.grounded = true; } else h.y = -24; const n = Math.floor(t * 5); if (n > this.dropped && t < 3) { this.dropped = n; this.say('rubble', 0); this.jolt = Math.max(this.jolt, 5); } if (t > 3.4 && t - dt <= 3.4) this.say('swallow', 0); this.dark = ease((t - SWALLOW + 1.3) / .8) + dt * 1.4; if (t >= SWALLOW) this.plunge(); }
  private drop(dt: number, keys: Keys) {
    const h = this.hero, f = this.fall!; if (this.dying) { f.t += dt * .4; return; }
    for (const q of h.fired) Down.shoot(f, q.x, q.y, this.sight(keys, q.x, q.y)); const me = this; Down.step(f, { get x() { return h.x; }, get y() { return h.y; }, get vx() { return h.vx; }, get vy() { return h.vy; }, blow: (x, what) => me.blow(x, what), power: this.cheats.power }, dt); this.events.push(...f.events); h.falling = { r: Down.ROOM }; if (f.done) { this.scene = 'won'; this.since = 0; h.falling = null; }
  }
  /** What he aims at far below: a moth under the pointer, otherwise the point the pointer covers. Without a mouse, the nearest moth. */
  private sight(keys: Keys, mx: number, my: number): [number, number, number] {
    const f = this.fall!, h = this.hero, far = Down.travel(f.t), E = DEEP.half / TAN, W = (z: number): [number, number] => winding(far, z), P = keys.aim ? [keys.aim[0] + h.x, keys.aim[1] + h.y] : null; let best: [number, number, number] | null = null, top = P ? 34 : 1e9;
    for (const m of f.moths) { const [wx, wy] = W(m.z), k = E / (E + m.z), d = P ? Math.hypot((m.x + wx) * k - P[0], (m.y + wy) * k - P[1]) : m.z; if (d < top) { top = d; const z = m.z * Down.DART / (Down.DART + Down.MOTH); best = [m.x, m.y, Math.max(60, z)]; } }
    if (best) return best; if (!P) return [mx, my, 1500]; const Z = 1500, [wx, wy] = W(Z), k = (E + Z) / E; return [P[0] * k - wx, P[1] * k - wy, Z];
  }
  /** A flat point on the stage. */ private show(x: number, y: number, z = 0) { return this.camera.see(lift(this.at(x), y, z)); }
  private react(e: Event) {
    const k = e.kind, puff = (x: number, y: number) => { const p = this.scene === 'fall' ? this.camera.see([x, y, 0]) : this.show(x, y); if (p.k > .3) this.onHit(p.x, p.y); };
    if (k === 'hit' || k === 'spark' || k === 'weepLand') puff(e.x, e.y + 2); if (k === 'enemyDie' || k === 'cocoon' || k === 'hurt') { puff(e.x, e.y); puff(e.x, e.y); } if (k === 'dust') { puff(e.x - 18, 3); puff(e.x + 18, 3); }
    if (k === 'handSlap') this.jolt = 10; if (k === 'giantRoar') this.jolt = 7; if (k === 'eyeBurst') { this.jolt = 12; for (let i = 0; i < 9; i++) puff(e.x + Math.sin(i * 2.4) * 30, e.y + Math.cos(i * 3.1) * 30); this.hurt = 1; } if (k === 'haloBreak') this.jolt = 12; if (k === 'gullet') this.jolt = 3; if (k === 'hit' && this.fight) this.hurt = Math.max(this.hurt, .2);
  }

  frame(look: Look, _half: number): Frame {
    const T = THEMES.giant, C = colours('giant'), t = this.time, at = Math.floor(t * look.animFps) / look.animFps, h = this.hero, cam = this.camera, m = this.marks, F = this.foeLimbs, l: Light[] = [], c = lin, flick = .85 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3), pieces: Piece[] = [], put = putter(pieces), fell = this.scene === 'fall' || this.scene === 'won', k0 = 108 / this.shot.half; m.clear(); F.n = 0;
    const g = h.build(this.limbs, 0, 0), sprites = h.sprites(t, 0, 0), meshes: Mesh[] = []; let win: [number, number];
    if (fell) win = this.under(l, m, put, meshes, sprites, flick);
    else {
      win = Giant.sunAt(cam); const head = this.head(), beat = Math.max(0, Math.sin(t * 2.2)) ** 6; meshes.push(Giant.body(.7 + .5 * beat), ...Giant.head(head, .6 + .4 * beat), ...Giant.arm(this.climb.pose), ...Giant.OTHERS); const lit = this.scene === 'climb' ? .55 : 1;
      l.push({ at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200], range: 640, color: c(T.key), k: 2.4, air: .0001 }, { at: [-210, 215, 85], range: 430, color: c(T.key), k: 1.1 * lit, air: .0001 }, { at: [240, 40, -10], range: 360, color: c(T.fill), k: 1.9, air: .04 });
      if (this.scene === 'climb') this.arm(l, m, F, put, meshes, at, flick); else if (this.scene === 'crown') this.crown(l, m, F, meshes, flick); else this.between(l, meshes, m, flick);
      this.flatten(pieces, F, m); this.flatten([], this.limbs, null); for (const s of sprites) { const q = this.show(s.x, s.y), sp = this.at(s.x); s.x = q.x; s.y = q.y; s.scale *= q.k; s.z *= Math.min(1.4, q.k); s.angle = (s.angle ?? 0) + cam.lean(sp); }
      const eye = this.show(g.slit[0] + h.dir * 9, g.slit[1]), shot = h.shots[h.shots.length - 1]; l.splice(3, 0, { at: [eye.x, eye.y, 66], range: Math.max(30, 62 * k0), color: c('#59e6ff'), k: (.8 + h.fire * 1.5) * (k0 < .2 ? 2.4 : 1), air: k0 < .2 ? 1.2 : .18 }); if (shot) { const q = this.show(shot.x, shot.y); l.splice(4, 0, { at: [q.x, q.y, 58], range: 80 * Math.max(.5, k0), color: c('#59e6ff'), k: 1.6, air: .35 }); }
    }
    const j = this.still ? 0 : this.jolt, focus = fell ? cam.see([h.x, h.y, 0]) : this.show(h.x, h.y + 24); if (l.length > 8) l.length = 8;
    return { marks: m, time: t, cam: 0, ground: -9999, pieces, limbs: this.limbs, foes: F, sprites, lights: l, colours: { ...C, win }, hurt: Math.min(1, this.hurt), beat: 0, focus: [focus.x, focus.y], calm: .12, scene: Giant.scene(cam, meshes, .15, fell), fade: this.scene === 'won' ? 1 : clamp(Math.max(ease(this.dark), this.dying ? ease((this.wait - 1.2) / .5) : 0), 0, 1), shake: [Math.sin(t * 91) * j, Math.cos(t * 73) * j * .6] };
  }
  /** From the flat road to the picture: moves, leans and sizes everything drawn on it. */
  private flatten(pieces: Piece[], limbs: Limbs, m: Marks | null) {
    const cam = this.camera; for (const p of pieces) { const q = this.show(p.x, p.y); p.angle += cam.lean(this.at(p.x)); p.x = q.x; p.y = q.y; p.scale *= q.k; p.z *= q.k; }
    const d = limbs.data; for (let i = 0; i < limbs.n * 12; i += 4) { if (i % 12 === 8) continue; const q = this.show(d[i], d[i + 1]); d[i] = q.x; d[i + 1] = q.y; d[i + 2] *= q.k; d[i + 3] *= q.k; }
    if (m) for (let i = 0; i < m.n * 8; i += 8) { const a = m.data, kind = a[i], q = this.show(a[i + 1], a[i + 2]), lean = cam.lean(this.at(a[i + 1])); if (kind === 3) { const e = this.show(a[i + 4], a[i + 5]); a[i + 4] = e.x; a[i + 5] = e.y; } else if (kind === 1) a[i + 4] += lean; else { a[i + 6] = lean; if (kind === 4) a[i + 4] *= q.k; } a[i + 1] = q.x; a[i + 2] = q.y; a[i + 3] *= q.k; }
  }
  private arm(l: Light[], m: Marks, F: Limbs, put: ReturnType<typeof putter>, meshes: Mesh[], at: number, flick: number) {
    const c = this.climb, h = this.hero, t = this.time, fire = lin(THEMES.giant.fire), wide = this.shot.half > 600, reach = this.shot.half * 2.1; for (const [a, b] of WOUNDS) if (!wide && b > this.camS - reach && a < this.camS + reach) for (let x = a + 9; x < b; x += 14) m.fire(x, -34, 10, 34 + 8 * Math.sin(t * 3 + x), x);
    const near = WOUNDS.map(w => (w[0] + w[1]) / 2).sort((a, b) => Math.abs(a - h.x) - Math.abs(b - h.x)).slice(0, 2); if (!wide) for (const x of near) { const q = this.show(x, -12); if (q.k > .2 && Math.abs(q.x) < 240) l.push({ at: [q.x, q.y, 40], range: 105 * q.k, color: fire, k: 2.4 * flick, air: .4 }); }
    if (!wide) { for (const f of this.yard.foes) { drawFoe(f, 0, 0, at, this.level, put, F); burn(f, m, t); } for (const f of [...this.yard.foes].sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))) { const o = heart(f); if (!o || l.length > 6) continue; const q = this.show(o[0] + f.dir * 8, o[1] + 4); if (Math.abs(q.x) < 220) l.push({ at: [q.x, q.y, 62], range: 100 * q.k, color: lin('#ffb894'), k: 2.7 * flick + f.pain * 2 + 2.4 * menace(f), air: .22 }); } }
    if (!wide) for (const q of HOOKS) if (Math.abs(q.x - this.camS) < reach) drawRing(F, q.x, q.y, t, h.aimed === q.id ? 1 : 0, h.on === 'rope' && h.claw?.id === q.id ? clamp((h.x - q.x) / 160, -.6, .6) : 0);
    for (const b of this.yard.bolts) m.bolt(b.x, b.y, b.vx, b.vy, 4.5);
    const s = c.slap; if (s) { const up = Up.reach(s.t, s.warn), low = clamp(1 - up / 420, 0, 1); meshes.push(...Giant.slap(this.at(s.x), up + 78, 44, .9)); const f = FINGERS.map(f => s.x + f).sort((a, b) => Math.abs(a - h.x) - Math.abs(b - h.x))[0], q = this.show(f, 10); if (q.k > .1 && low > 0) l.push({ at: [clamp(q.x, -230, 230), q.y, 40], range: (40 + 60 * low) * q.k, color: fire, k: 2.6 * low * low * flick, air: .25 * low }); }
    if (c.wipe) { const w = c.wipe, moving = w.t > w.warn; meshes.push(...Giant.slap(this.at(w.x + Up.WIPE.wide / 2), Up.wiped(w) - 90 + (moving ? 4 * Math.sin(w.x * .09) : 0), 0, 0, true)); if (w.landed) /* Its whole width burns as high as it hurts, as at the head. */ for (let d = 6; d < Up.WIPE.wide; d += 17) if (Math.abs(w.x + d - h.x) < 460) m.fire(w.x + d, -5, 11, (d < 50 ? 62 : 48) * (moving ? 1 : .55) + 8 * Math.sin(t * 15 + d), d); const q = this.show(w.x, 20); if (q.k > .1 && w.landed) l.push({ at: [clamp(q.x, -230, 230), q.y, 66], range: 170 * q.k, color: fire, k: 3.4 * flick, air: .5 }); }
    if (c.rake !== null) { const x = c.rake - Up.RAKE.reach, n = c.raked; meshes.push(...Giant.slap(this.at(x), 66 + 7 * Math.sin(n * .11), 44, .9 + .05 * Math.sin(n * .05))); for (const f of FINGERS.slice(1)) for (const d of [-20, 6, 28]) m.fire(x + f + d, -6, 8, 24 + 12 * Math.sin(t * 17 + f + d), f + d); const q = this.show(c.rake, 16); if (q.k > .1) l.push({ at: [clamp(q.x, -230, 230), q.y, 66], range: 150 * q.k, color: fire, k: 3 * flick, air: .5 }); }
  }
  private crown(l: Light[], m: Marks, F: Limbs, meshes: Mesh[], flick: number) {
    const f = this.fight!, cs = this.camS, h = this.hero, t = this.time, fire = lin(THEMES.giant.fire), home = (x: number) => h.x + Crown.way(x, h.x), eyes = this.eyes(), eye = (i: number) => { const p = this.camera.see(Giant.onHead(this.head(), [EYES[i][0], EYES[i][1], EYES[i][2] + 30])); return p; };
    meshes.push(...Giant.halo(i => Crown.GAPS.includes(i)));
    // Where the halo is broken it burns inside, like the wounds in the arm, so that a gap is seen from far off.
    for (const g of Crown.GAPS) { const X = home((g + .5) * TILE); if (Math.abs(X - cs) < 420) for (const q of [-24, -8, 8, 24]) m.fire(X + q, -36, 10, 32 + 7 * Math.sin(t * 3 + g + q), g * 7 + q); }
    const hot = f.heat.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]); for (const [v, i] of hot.slice(0, 2)) if (v > .05) { const p = eye(i); l.push({ at: [p.x, p.y, 30], range: 120, color: fire, k: 3.4 * v * flick, air: .5 * v }); }
    if (f.jaw > .1) l.push(Giant.breath(this.camera, this.head(), 1, t));
    for (const q of Crown.hooks(f, h.x, true)) drawRing(F, q.x, q.y, t, h.aimed === q.id ? 1 : 0, h.on === 'rope' && h.claw?.id === q.id ? clamp((h.x - q.x) / 160, -.6, .6) : 0, 60);
    for (const a of f.attacks) {
      const u = a.t - a.warn; if (a.kind === 'gaze' && u >= 0) { const e = eyes[a.eye], x = home(a.x); if (e) { m.beam(e[0], e[1], x, 2, 9, 1); for (let i = 0; i < 4; i++) m.fire(x - a.dir * i * 11, -2, 9, 30 - i * 6, i * 3); const q = this.show(x, 8); l.push({ at: [q.x, q.y, 62], range: 85, color: fire, k: 2.6 * flick, air: .22 }); } }
      // The hand of the climb, with the same movement, upright so that each finger comes down in his own plane, where it hurts.
      if (a.kind === 'slap') { const up = u < .3 ? Up.reach(a.t, a.warn) : 500 * ease((u - .3) / .4), X = home(a.x), q = this.show(X, 150); meshes.push(...Giant.slap(this.at(X), up + 78, 130, .9)); if (l.length < 7) l.push({ at: [q.x, Math.min(200, q.y + up * .2), 120], range: 230, color: lin('#b9a4e6'), k: 2.2 * ease(a.t / .5) * (1 - ease((u - .3) / .4)), air: .04 }); }
      // The flat hand of the climb, with the same movement, from either side.
      if (a.kind === 'wipe') { const x = home(a.x), low = a.hit && Crown.wiped(a) < 30; meshes.push(...Giant.slap(this.at(x - a.dir * Crown.WIPE.wide / 2), Crown.wiped(a) - 75 + (u > 0 ? 4 * Math.sin(a.x * .09) : 0), 60, .12, a.dir < 0, true)); /* It burns along its whole width, as high as it hurts, so that nobody looks for a place between these fingers. */ if (low) for (let d = 6; d < Crown.WIPE.wide; d += 17) if (Math.abs(x - a.dir * d - cs) < 330) m.fire(x - a.dir * d, -5, 11, (d < 50 ? 62 : 48) * (u > 0 ? 1 : .55) + 8 * Math.sin(t * 15 + d), d); const q = this.show(x, 20); if (low && q.k > .1) l.push({ at: [clamp(q.x, -230, 230), q.y, 66], range: 170 * q.k, color: fire, k: 3.4 * flick, air: .5 }); }
      // It lifts its face until the open mouth stands behind the halo, the furnace in its throat wakes, and the air streams in. A beam shows an eye only; this shows teeth.
      if (a.kind === 'breath' && u < 0) { const k = ease(a.t / (a.warn * .8)), M = this.seen(this.maw()), q = this.show(M[0], M[1]); l.unshift({ at: [q.x, q.y - 22, 46], range: 120 + 50 * k, color: fire, k: 5.5 * k * flick, air: .5 * k });
        for (let i = 0; i < 40; i++) { const c = (t * 1.1 + i * .618) % 1, r = (1 - c) * (1 - c) * (170 + 110 * ((i * .37) % 1)), g = i * 2.4 + c, y = M[1] - 14 + Math.sin(g) * r * .75; if (y > 3) m.bolt(M[0] + Math.cos(g) * r * 1.3, y, -Math.cos(g) * 1.3, -Math.sin(g) * .75, (.8 + 1.1 * k) * Math.min(1, 5 * c)); } }
      if (a.kind === 'breath' && u >= 0) { const e = home(a.edge), L = u < a.long ? 1 : 1 - ease((u - a.long) / .8), mouth = this.seen(this.maw()); for (let i = 0; i < 46; i++) { const x = e - a.dir * i * 13, w = Math.sin(t * 11 + i * 1.7); if (Math.abs(x - cs) < 350) m.fire(x, -4, 12, (i < 3 ? 60 + 25 * i : 104 + 26 * w) * L, i * 5 + 1); } if (mouth && u < a.long) for (const d of [-60, 0, 60]) m.beam(mouth[0], mouth[1], home(a.x) + d, 6, 26, 1); const q = this.show(e, 40); if (l.length < 7) l.push({ at: [clamp(q.x, -230, 230), q.y, 62], range: 190, color: fire, k: 3.6 * L * flick, air: .6 }); }
    }
    for (const o of f.coals) { const k = o.t / o.fly, e = eyes[o.eye] ?? [cs, 330], X = home(o.x), q = k * k; m.coal(e[0] + (X - e[0]) * k, e[1] * (1 - q) + 60 * Math.sin(Math.PI * k) * (1 - k), 14, 1 - k, o.x); }
    for (const q of f.fires) m.fire(home(q.x), -2, 10, 30 * (1 - q.t / .9), q.x); for (const q of f.teeth) { const k = q.t / q.fly, X = home(q.x), M = home(f.face), x = M + (X - M) * k, y = 4 + 95 * Math.sin(Math.PI * k) * (1 - .35 * k); m.bolt(x, y, X - M, 95 * Math.PI * Math.cos(Math.PI * k), 3 + 4 * k); }
  }
  private between(l: Light[], meshes: Mesh[], m: Marks, flick: number) {
    const fire = lin(THEMES.giant.fire), t = this.since, p = this.camera.see(this.maw()); void m; if (p.k > 0 && this.scene === 'swallow') l.push({ at: [clamp(p.x, -200, 200), clamp(p.y, 0, 216), 40], range: 260, color: fire, k: 5 * ease(t / 1.4) * flick, air: .6 });
    if (this.scene === 'throw') meshes.push(...Giant.halo(i => Crown.GAPS.includes(i))); else { const mine = ((this.flat / TILE | 0) % TILES + TILES) % TILES; meshes.push(...Giant.halo(i => Crown.GAPS.includes(i), i => { const far = Math.abs((i - mine + TILES * 1.5) % TILES - TILES / 2), u = Math.max(0, t - Math.max(.95, 0) + (far > 0 ? Math.min(.85, .035 * far) : 0)); return 900 * u * u; })); }
  }
  private under(l: Light[], m: Marks, put: ReturnType<typeof putter>, meshes: Mesh[], sprites: Sprite[], flick: number): [number, number] {
    const f = this.fall!, h = this.hero, T = THEMES.giant, far = Down.travel(f.t), cam = this.camera, fire = lin(T.fire), cy = lin('#59e6ff'), at = (x: number, y: number, z: number) => { const [a, b] = winding(far, z); return cam.see([x + a, y + b, -z]); }; meshes.push(...gullet(far, f.gates)); this.limbs.n = 0;
    const me = cam.see([h.x, h.y, 0]), end = at(0, 0, 2600); for (const s of sprites) { const q = cam.see([s.x, s.y, 0]); s.x = q.x; s.y = q.y; s.scale *= q.k; }
    l.push({ at: [end.x, end.y, -160], range: 420, color: fire, k: 1.2 + 5 * f.heat, air: .1 + .6 * f.heat }, { at: [-150, 215, 90], range: 330, color: lin('#8a5cff'), k: 2.2, air: .0001 }, { at: [170, 10, 80], range: 330, color: lin('#ff4a3a'), k: 1.8, air: .0001 }, { at: [me.x, me.y, 60], range: 95, color: cy, k: 1.3 + h.fire, air: .05 });
    const flyers = [...f.moths].sort((a, b) => b.z - a.z); for (const q of flyers) { const p = at(q.x, q.y, q.z), S = 17 * p.k, flap = Math.sin(this.time * 17 + q.id) * .7, z = 40 * p.k - q.z * .02; if (S < .7) continue; put('wing', p.x, p.y + 2 * p.k, flap, z - 6, 1, S * 1.35); put('wing', p.x, p.y + 2 * p.k, -flap, z - 6, -1, S * 1.35); put('moth', p.x, p.y, Math.sin(this.time * 3 + q.id) * .3, z, 1, S * 1.1); }
    const close = flyers[flyers.length - 1]; if (close) { const p = at(close.x, close.y, close.z); l.push({ at: [p.x, p.y, 50], range: 60 + 60 * p.k, color: lin('#ff7a4a'), k: 2 * flick + close.pain * 2, air: .3 }); }
    for (const e of f.embers) { const p = at(e.x, e.y, e.z); m.coal(p.x, p.y, Math.max(1.2, 15 * p.k), 0, e.dx * 900); } const e0 = f.embers[0]; if (e0) { const p = at(e0.x, e0.y, e0.z); l.push({ at: [p.x, p.y, 60], range: 60 + 90 * p.k, color: fire, k: 2.6 * flick, air: .4 }); }
    for (const d of f.darts) { const p = at(d.x, d.y, d.z), q = at(d.x - d.dx * 150, d.y - d.dy * 150, Math.max(0, d.z - 150)); this.limbs.part([p.x, p.y, 58], Math.max(.5, 3 * p.k), [q.x, q.y, 58], Math.max(.3, 1.2 * q.k), 6, 0, 1); } const d0 = f.darts[f.darts.length - 1]; if (d0) { const p = at(d0.x, d0.y, d0.z); l.push({ at: [p.x, p.y, 58], range: 40 + 60 * p.k, color: cy, k: 1.8, air: .35 }); }
    return [end.x, end.y];
  }
}
/** What the fight's events are called in the sound list. The giant sounds bigger than the Saint. */
/** The iron rings on the climb, for his claw. */ const HOOKS = RINGS.map(([x, y], id) => ({ id, x, y }));
const NAMES: Record<string, string> = { coal: 'weep', coalLand: 'weepLand', spit: 'teeth', slam: 'handSlap', lie: 'handSlap', wipe: 'handScrape', warnWipe: 'handRise', break: 'eyeBurst', bossDie: 'giantDie' };
