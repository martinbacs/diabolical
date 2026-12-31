// The dark, as a World: one small room of the third zone as it could become. Moves the camera and draws; the rules are in Room.ts, the places in shape.ts.
import { Arsenal, type Field } from '../Arsenal'; import { NUKE, type Shot as Pulse } from '../weapons'; import { bombLook, drawKit, kitLights } from '../player/shots'; import type { World } from '../../engine/core/Stage'; import type { Mesh } from '../../engine/renderer/Deep'; import type { Look } from '../../engine/renderer/settings'; import type { Frame, Light, Piece, Sky, Strand } from '../../engine/renderer/Renderer';
import { FILES as GIANT, place } from '../colossus/giant'; import { Camera, T as TAN, lift, mixShot, type Shot, type Spot, type V3 } from '../colossus/space'; import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../combat'; import { Halt } from '../halt'; import { FAIR, type Cheats } from '../admin/cheats'; import { colours } from '../Encounter'; import { lin } from '../levels/themes'; import { Marks } from '../Marks'; import { Hero, SHOULDER, type Keys } from '../player/Hero'; import { Limbs } from '../player/Limbs';
import { FILES as OWN } from '../gaze/undecided'; import { along } from '../gaze/waves'; import { Room, type Wave } from './Room'; import { BOWL, CHECKPOINTS, END, HOLES, PLACES, SOLID, WHEEL } from './shape';
const { sin, cos, abs, min, max, floor, PI, atan2, hypot } = Math, ASP = 16 / 9;
export const SKIES: Sky[] = ['unseen'];
export const FILES: Record<string, string> = { ...Object.fromEntries(Object.entries(OWN).filter(([n]) => /^(road|slab|blade|w-heart|d-)/.test(n))), ball: GIANT.ball };
/** The act's own colour of danger. Only a sketch until it is chosen. */ const DANGER = '#ff2470';
const WALK: Shot = { half: 112, x: 0, y: 70, yaw: -.04, pitch: .045, roll: 0 }, NEAR: Shot = { half: 62, x: 0, y: 26, yaw: .1, pitch: .02, roll: -.03 }, BENT: Shot = { half: 142, x: 0, y: 108, yaw: -.02, pitch: .03, roll: 0 }, RUN: Shot = { half: 126, x: 0, y: 62, yaw: -.05, pitch: .05, roll: 0 }, GREAT: Shot = { half: 168, x: 0, y: 118, yaw: 0, pitch: .02, roll: 0 };
/** Seconds before he can move, and from the end of the room to its last picture. */ const ARRIVE = .8, FINALE = 2.4;
/** What each kind of wave looks like: its length, how high it swings, how bright. The heavier, the shorter. */ const LOOKS = { stone: [9, 6.5, .75], brief: [21, 9, .7], held: [52, 11, .6] } as const;
const spot = (s: number): Spot => ({ p: [s, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] });
export class Dark implements World {
  time = 0; pointer: [number, number] | null = null; onHit: (x: number, y: number, cold?: 1 | 2 | 3) => void = () => {}; readonly places = ['hide']; readonly meshes = FILES; readonly skies = SKIES; hero = new Hero(); readonly kit: Arsenal; private field: Field; private halt = new Halt(); health: number; deaths = 0; seconds = 0; heard: Event[] = []; still = false; cheats: Cheats = FAIR; room: Room; checkpoint = 0; since = 0; /** Seconds since he left the room. */ ending = 0; readonly boss = null; white = 1;
  readonly camera = new Camera(); private shot: Shot = NEAR; private camS = 0; private base = 0; private wait = 0; private dark = 0; private hurt = 0; private jolt = 0; private limbs = new Limbs(); private none = new Limbs(); private marks = new Marks(256); private target: Target; private was = { ground: true, stride: 0, dash: false, winded: false };
  /** The way each shot has come, so that its bend can be seen. */ private ways = new Map<Pulse, [number, number][]>(); /** Where light fell last. */ private glow = { x: 0, y: 0, k: 0 };
  constructor(readonly level: Level = 'normal', seed = 1, checkpoint = 0) {
    this.health = this.max; const h = this.hero, me = this; h.sight = 330; this.room = new Room(level);
    this.kit = new Arsenal(h, seed); this.field = { hero: h, get events() { return me.room.events; }, floor: (x, y) => me.room.floorAt(x, y), drops: false, get live() { return !me.ending && me.since > ARRIVE; }, blast: () => {}, nuke: () => { me.jolt = 6; me.room.nuke(); } };
    this.target = { get x() { return h.x; }, get y() { return h.y; }, get vx() { return h.vx; }, get box() { return h.box; }, get shots() { return h.shots; }, blow: (x, what) => me.blow(x, what) };
    h.floor = (x, y) => this.room.floorAt(x, y); h.bounds = [-180, 2625]; this.restart(checkpoint, checkpoint === 0);
  }
  get max() { return LEVELS[this.level].lives; } get dying() { return this.hero.state === 'dead'; } get finished() { return this.ending > FINALE; } get ear() { return this.hero.x; }
  private restart(n: number, first = false) { const h = this.hero; this.checkpoint = n; this.room = new Room(this.level); this.room.skip(CHECKPOINTS[n]); const [x, y] = [CHECKPOINTS[n], this.room.firm(CHECKPOINTS[n])[1]]; h.rise(x, y); h.grounded = true; h.shots = []; h.dir = 1; this.ways.clear(); this.health = this.max; this.camS = x + (first ? 0 : 20); this.base = y; this.since = 0; this.shot = first ? { ...NEAR } : { ...WALK }; if (!first) this.white = 0; this.dark = first ? 0 : 1; this.aimCamera(); }
  private say(kind: string, x: number, y = 0) { this.room.events.push({ kind, x, y }); }
  private blow(from: number, what = 'Something') { if (this.ending || !this.hero.hit(from, this.cheats.immune)) return false; this.lose(what); return true; }
  private lose(what: string) { const h = this.hero; this.cheats.struck?.(what, h.x, h.y); if (!this.cheats.immune) this.health--; this.hurt = 1; this.jolt = 5; this.say('hurt', h.x, h.y + 16); if (this.health <= 0) { h.die(); this.wait = 0; this.deaths++; this.say('death', h.x, h.y + 16); } }
  aim(p: [number, number]): [number, number] { const h = this.hero, [x, y] = this.camera.pick(p, spot(h.x)); return [x, y - h.y - SHOULDER]; }
  private aimCamera() { this.camera.aim(spot(this.camS), { ...this.shot, y: this.shot.y + this.base }, ASP); }
  private see(x: number, y: number, z = 0) { return this.camera.see(lift(spot(x), y, z)); }
  step(dt: number, keys: Keys, _half: number) {
    const go = this.halt.pass(keys); if (!go) return; keys = go; const h = this.hero, r = this.room, arriving = this.since < ARRIVE && this.checkpoint === 0 && this.deaths === 0; if (this.cheats.breath) h.stamina = 1; this.time += dt; this.since += dt; if (!this.ending) this.seconds += dt;
    // The great hole lifts him while he is in the air. On the ground he is as heavy as ever.
    const d = r.draw(h.x, h.y); h.gust = h.grounded ? 0 : d.gust; h.gravity = h.grounded ? 1 : d.gravity; h.update(dt, this.ending ? { right: true } : arriving ? {} : keys, 300, this.time); r.step(dt, this.target, !this.dying && !arriving && !this.ending); this.trace();
    if (d.in && !this.dying && !this.ending) this.fall('Swallowed by the hole'); else if (h.y < r.firm(h.x)[1] - 130 && !this.dying) this.fall('Fell into the dark');
    this.hurt = max(0, this.hurt - dt * 3); this.jolt *= 1 - 6 * dt; this.dark = max(0, this.dark - dt * 1.6); this.white = max(0, this.white - dt / .9); this.glow.k = max(0, this.glow.k - dt * 1.6);
    const c = CHECKPOINTS.reduce((q, x, i) => h.x > x - 25 && h.grounded ? i : q, 0); if (c > this.checkpoint && !this.dying) { this.checkpoint = c; this.health = this.max; this.say('checkpoint', h.x); }
    if (h.x > END && h.grounded && !this.ending) this.ending = dt; else if (this.ending) this.ending += dt;
    this.kit.step(dt, keys, this.field); this.steps(dt); this.follow(dt, arriving); this.aimCamera(); for (const e of r.events) this.react(e); this.heard.push(...r.events); r.events.length = 0; if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > 1.7) { this.heard.push({ kind: 'respawn', x: h.x, y: 0 }); this.kit.lose(); this.restart(this.checkpoint); }
  }
  private fall(what: string) { const h = this.hero; h.safe = 0; this.lose(what); if (this.health > 0) { const [x, y] = this.room.firm(min(h.x, CHECKPOINTS[this.checkpoint] + 120)); h.rise(x, y + 24); h.grounded = false; h.shots = []; this.ways.clear(); } }
  private trace() { const live = new Set(this.hero.shots); for (const s of this.ways.keys()) if (!live.has(s)) this.ways.delete(s); for (const s of live) { if (s.gun?.id === 'flame') continue; const w = this.ways.get(s) ?? []; w.unshift([s.x, s.y]); if (w.length > 22) w.pop(); this.ways.set(s, w); } }
  private steps(dt: number) { const h = this.hero, w = this.was; if (w.ground && !h.grounded && h.vy > 200) this.say('jump', h.x, h.y); if (!w.ground && h.grounded) this.say('land', h.x, h.y); if (h.grounded && abs(h.vx) > 40) { w.stride += abs(h.vx) * dt; if (w.stride > 25) { w.stride = 0; this.say('step', h.x, h.y); } } if (h.state === 'dash' && !w.dash) this.say('dash', h.x, h.y); if (h.winded && !w.winded) this.say('winded', h.x, h.y); w.dash = h.state === 'dash'; w.winded = h.winded; w.ground = h.grounded; }
  private follow(dt: number, arriving: boolean) {
    const h = this.hero, x = h.x; let want = WALK, at = x + h.dir * 22 + clamp(h.vx * .25, -34, 34); if (arriving) { want = NEAR; at = x; } else if (x > 730 && x < 1090) { want = BENT; at = x < 960 ? 900 + (x - 900) * .3 : at; } else if (x > 1330 && x < 1930) { want = RUN; at = x + 46; } else if (x > 1985 && x < 2360) { want = GREAT; at = 2190 + (x - 2190) * .4; }
    const [, g] = this.room.firm(x), y = h.grounded ? h.y : max(min(h.y, this.base), g - 40); this.base += (y - this.base) * min(1, dt * 3); this.camS += (at - this.camS) * min(1, dt * 3.4); this.shot = mixShot(this.shot, want, min(1, dt * (arriving ? 6 : 1.8)));
  }
  private react(e: Event) {
    const k = e.kind, puff = (x: number, y: number, cold?: 1 | 2) => { const p = this.see(x, y); if (p.k > .3) this.onHit(p.x, p.y, cold); };
    if (k === 'nukeLand') this.halt.hold(NUKE.hold); if (k === 'hit' || k === 'swallow') puff(e.x, e.y, 1); if (k === 'solid' || k === 'held' || k === 'knot') { this.glow = { x: e.x, y: e.y, k: 1 }; for (const d of k === 'knot' ? [-20, 0, 20] : [0]) puff(e.x + d, e.y + 6, 2); } if (k === 'knot') { this.jolt = 4; const w = PLACES.find(p => p.knot)!; for (const d of [-50, 0, 50]) puff(w.x + d, w.y + 3, 2); } if (k === 'thorn') this.jolt = max(this.jolt, 1.5); if (k === 'wheel') { this.jolt = 4; for (const a of [0, 2, 4]) puff(e.x + cos(a) * 20, e.y + sin(a) * 20); } if (k === 'hurt') for (const d of [-5, 0, 5]) puff(e.x + d, e.y);
  }
  frame(look: Look, _half: number): Frame {
    const C = colours('unseen'), t = this.time, h = this.hero, r = this.room, cam = this.camera, m = this.marks, l: Light[] = [], meshes: Mesh[] = [], strands: Strand[] = [], ice = lin('#59e6ff'), warm = lin('#e8e4ff'), hot = lin(DANGER), wide = this.shot.half * 2.2, at = (x: number, y: number) => this.see(x, y); m.clear(); this.none.n = 0;
    const near = (x: number, w = 0) => abs(x - this.camS) < wide + w, light = (x: number, y: number, z: number, range: number, color: number[], k: number, air: number) => { const q = at(x, y); if (l.length < 8 && k > .02 && abs(q.x) < 240 + range * q.k) l.push({ at: [q.x, q.y, z], range: range * q.k, color, k, air }); };
    h.build(this.limbs, 0, 0); drawKit(this.kit, this.limbs, m, h.shots, 0, 0, t); const sprites = h.sprites(t, 0, 0);
    // He gives a little light himself. The rest comes from what he fires, and from what it finds.
    light(h.x + h.dir * 6, h.y + 30, 60, 84, ice, 1.35 + h.fire, .3); for (const [x, y, range, k, air] of kitLights(this.kit, h)) light(x, y, 60, range, ice, k, air);
    const q = r.wheel; if (q.real > .3) light(q.x, WHEEL.y, 60, 100, hot, 2.4 * q.real, .5); for (const o of r.thorns) if (o.real > .2) light(o.x, o.y, 60, 75, hot, 2 * o.real, .5);
    light(this.glow.x, this.glow.y + 12, 60, 130, warm, 2.6 * this.glow.k, .3); const held = r.waves.filter(w => w.kind !== 'stone' && w.real > .3).sort((a, b) => abs(a.x - h.x) - abs(b.x - h.x))[0]; if (held) light(held.x, held.y + 14, 58, 90, warm, 1.3 * held.real, .2); h.shots.filter(s => s.gun?.id !== 'flame').slice(-4).forEach(s => light(s.x, s.y, 50, 74, lin('#9ff2ff'), 2, .4));
    const put = (mesh: string, x: number, y: number, z = 0, o: Partial<Mesh> = {}, k = 1) => meshes.push({ mesh, model: place([x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], [k, k, k]), tile: 90, ...o });
    for (const [a, b, y] of SOLID) for (let x = a; x < b; x += 40) if (near(x + 20, 60)) put(`road${((floor(x / 40) % 5) + 5) % 5}`, x + 20, y);
    if (near(BOWL.x, 80)) put('d-bowl', BOWL.x, BOWL.y, 0, { tile: 70 });
    for (const w of r.waves) if (near(w.x, w.w + 40)) this.wave(w, meshes, strands, at);
    for (const o of r.thorns) if (near(o.x, 40)) this.thorn(meshes, strands, o.x, o.y, o.r, o.real, t * .5, at); if (near(q.x, 60)) this.thorn(meshes, strands, q.x, WHEEL.y, WHEEL.r, q.real, q.turn, at);
    // What ties two waves together: the bowl and the ground it decides, the bridge and the great thorn.
    const tied = r.waves.find(w => w.knot)!; if (near(BOWL.x, 330) && tied.real < 1) { const k = 1 - tied.real; strands.push(...along([[BOWL.x, BOWL.y + 14], [BOWL.x + 58, BOWL.y + 34], [BOWL.x + 130, BOWL.y - 2], [BOWL.x + 200, tied.y + 26], [tied.x - 44, tied.y + 2]], 3.4, 13, (.42 + .5 * tied.stir) * k, 2, at, tied.stir * .5)); const p = at(BOWL.x, BOWL.y + 15); strands.push({ x: p.x, y: p.y, half: 40 * p.k, high: 10 * p.k, end: 0, angle: 0, long: 9 * p.k, string: false, focus: .25 + .2 * sin(t * 3), phase: 0, bright: k, seed: 3 }); }
    if (near(1420, 160)) strands.push(...along([[q.x + 18, WHEEL.y + 8], [(q.x + 1500) / 2, WHEEL.y + 30 - 8 * q.real], [max(q.x + 20, 1500), WHEEL.y - 26]], 2.6, 13, -.4 * (1 - .5 * q.real), 5, at));
    // The light each shot leaves on its way.
    for (const [s, w] of this.ways) { if (s.dead || strands.length > 88) continue; for (let i = 0; i + 4 < w.length && i < 16; i += 4) { const a = at(...w[i]), b = at(...w[i + 4]), d = hypot(b.x - a.x, b.y - a.y); if (d < 1) continue; strands.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, half: d / 2 + .5, high: .5, end: .5, angle: atan2(b.y - a.y, b.x - a.x), long: 60, string: true, focus: .8, phase: 0, bright: .75 * (1 - i / 18), seed: 0 }); } }
    this.flatten(this.limbs, m); for (const s of sprites) { const p = at(s.x, s.y); s.x = p.x; s.y = p.y; s.scale *= p.k; s.z *= min(1.4, p.k); }
    const j = this.still ? 0 : this.jolt, focus = at(h.x, h.y + 24), sun: V3 = [0, .2, -.98], holes = HOLES.filter(o => near(o.x, 120)).map(o => { const p = at(o.x, o.y); return { x: p.x, y: p.y, r: o.r * p.k }; });
    return { holes, strands, marks: m, ...bombLook(this.kit, h, (x, y) => { const p = at(x, y); return [p.x, p.y]; }, this.still), time: t, cam: 0, ground: -9999, pieces: [] as Piece[], limbs: this.limbs, foes: this.none, sprites, lights: l, colours: { ...C, fire: hot as typeof C.fire, win: [0, 160] }, hurt: min(1, this.hurt), beat: 0, focus: [focus.x, focus.y], calm: .1, fade: clamp(max(ease(this.dark), this.dying ? ease((this.wait - 1.2) / .5) : 0, this.ending ? ease((this.ending - FINALE + 1) / .8) : 0), 0, 1), shake: [sin(t * 91) * j, cos(t * 73) * j * .6],
      scene: { meshes, pv: cam.pv, turn: [...cam.right, ...cam.up, ...cam.back], eye: cam.eye, far: cam.far, unit: 108 / (cam.far * TAN), lens: TAN, sun, sunSize: .2, fog: [-150, -420], eyes: new Array(9).fill(0), unseen: { gaze: [h.x, h.y + 26, 0], reach: 44, open: 0, dark: .92 } } };
  }
  /** Ground: a wave, or stone, or on its way from one to the other. */
  private wave(w: Wave, meshes: Mesh[], strands: Strand[], at: (x: number, y: number) => { x: number; y: number; k: number }) {
    const p = at(w.x, w.y - 3), [long, high, bright] = LOOKS[w.kind], shy = w.knot ? .55 : 1, loose = w.kind === 'stone' ? 0 : clamp(1 - w.left / .7, 0, 1), aim = this.pointer && this.see(w.x, w.y), seen = aim ? clamp(1 - hypot(aim.x - this.pointer![0], aim.y - this.pointer![1]) / (w.w * aim.k + 14), 0, 1) : 0;
    // Before it lets go it trembles, and its wave shows through.
    if (w.real > 0) meshes.push({ mesh: 'slab', model: place([w.x, w.y + (w.real >= 1 ? loose * .7 * sin(this.time * 61 + w.x) : 0), 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [w.w / 48, 1, 1]), tile: 70, solid: w.real, fades: w.left <= 0 && w.kind !== 'stone', spread: [0, 5, 0], pale: w.kind === 'held' ? .55 : 0 });
    const k = max(1 - w.real, w.real > 0 ? loose * .5 : 0); if (k > .02) strands.push({ x: p.x, y: p.y, half: w.w * 1.3 * p.k, high: high * (1 + .5 * w.stir) * p.k, end: 0, angle: 0, long: long * p.k, string: false, focus: max(w.real * .6, w.stir * .4, seen * .35), phase: 0, bright: bright * k * shy * (1 + .5 * seen), seed: w.x });
  }
  /** A thorn: two crossed waves in the colour of danger, or a knot of blades. */
  private thorn(meshes: Mesh[], strands: Strand[], x: number, y: number, R: number, real: number, turn: number, at: (x: number, y: number) => { x: number; y: number; k: number }) {
    const p = at(x, y), k = R / 24, n = 11; if (real < 1) for (const [a, l] of [[0, 5], [PI / 2, 7]] as const) strands.push({ x: p.x, y: p.y, half: R * 1.5 * p.k, high: R * .62 * p.k, end: 0, angle: a + .1 * sin(this.time), long: l * p.k * (R / 20), string: false, focus: 0, phase: 0, bright: -.6 * (1 - real), seed: l });
    if (real <= 0) return; const solid = real < 1 ? { solid: real, spread: [6, 6, 0] as [number, number, number] } : {}; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + turn, s = sin(a), c = cos(a); meshes.push({ mesh: 'blade', model: [c * k, s * k, 0, 0, -s * k, c * k, 0, 0, 0, 0, k, 0, x + s * 7 * k, y - c * 7 * k, 0, 1], heat: [0, 0, 0, .24], tile: 50, dim: 1, ...solid }); }
    meshes.push({ mesh: 'w-heart', model: place([x, y, 4], [1, 0, 0], [0, 1, 0], [0, 0, 1], [k, k, k]), heat: [0, 0, 0, 1.1], tile: 50, ...solid });
  }
  private flatten(limbs: Limbs, m: Marks) {
    const d = limbs.data; for (let i = 0; i < limbs.n * 12; i += 4) { if (i % 12 === 8) continue; const q = this.see(d[i], d[i + 1]); d[i] = q.x; d[i + 1] = q.y; d[i + 2] *= q.k; d[i + 3] *= q.k; }
    for (let i = 0; i < m.n * 8; i += 8) { const a = m.data, kind = a[i], q = this.see(a[i + 1], a[i + 2]); if (kind === 3) { const e = this.see(a[i + 4], a[i + 5]); a[i + 4] = e.x; a[i + 5] = e.y; } if (kind === 4) a[i + 4] *= q.k; a[i + 1] = q.x; a[i + 2] = q.y; a[i + 3] *= q.k; }
  }
}
