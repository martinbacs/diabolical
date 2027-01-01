// The third zone, its first rooms, as a World: moves the camera, turns the cursor into a look, and draws. The rules are in Room.ts.
import { Arsenal, type Field } from '../Arsenal';
import { NUKE } from '../weapons';
import { bombLook, drawKit, kitLights } from '../player/shots';
import type { World } from '../../engine/core/Stage';
import type { Mesh } from '../../engine/renderer/Deep';
import type { Look } from '../../engine/renderer/settings';
import type { Frame, Light, Piece, Sky, Strand } from '../../engine/renderer/Renderer';
import { FILES as GIANT, place } from '../colossus/giant';
import { Camera, T as TAN, lift, mixShot, type Shot, type Spot, type V3 } from '../colossus/space';
import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../combat';
import { Halt } from '../halt';
import { FAIR, type Cheats } from '../admin/cheats';
import { colours } from '../Encounter';
import { THEMES, lin } from '../levels/themes';
import { Marks } from '../Marks';
import { Hero, SHOULDER, type Keys } from '../player/Hero';
import { Limbs } from '../player/Limbs';
import { Room, fire, song, type Gaze, type Stray } from './Room';
import { CHECKPOINTS, CHOIR, HALL, LOOK, SEA, SLABS, SOLID, WALLS, WATCH } from './shape';
import { FILES as OWN, chest, undecided } from './undecided';
import { pose, vigil, weight } from './Vigil';
import { choir } from './choir';
import { stones, watcher, type Lamp } from './eye';
import { LAST, PHASES as WATCHED, share } from './Watcher';
import { arms, flames, heart, pose as pair, vow } from './Vow';
import { Waves, along } from './waves';
import { DEEP, bites, body, core, long, open as gapes } from './Many';
const { sin, cos, abs, min, max, floor, hypot, PI, exp } = Math,
  ASP = 16 / 9;
export const SKIES: Sky[] = ['unseen'];
export const FILES: Record<string, string> = {
  ...OWN,
  ball: GIANT.ball,
  'ball-far': GIANT['ball-far'],
  lid: GIANT.lid,
  'lid-far': GIANT['lid-far'],
};
const WALK: Shot = { half: 116, x: 0, y: 76, yaw: -0.05, pitch: 0.05, roll: 0 },
  NEAR: Shot = { half: 64, x: 0, y: 26, yaw: 0.12, pitch: 0.02, roll: -0.03 },
  OVER: Shot = { half: 134, x: 0, y: 92, yaw: -0.03, pitch: 0.07, roll: 0 },
  TIDE: Shot = { half: 143, x: 0, y: 104, yaw: 0, pitch: 0.075, roll: 0 },
  STILL: Shot = { half: 190, x: 0, y: 150, yaw: 0, pitch: 0.05, roll: 0 },
  SUNG: Shot = { half: 146, x: 0, y: 116, yaw: 0, pitch: 0.03, roll: 0 },
  EYED: Shot = { half: 140, x: 0, y: 112, yaw: 0, pitch: 0.03, roll: 0 },
  INTO: Shot = { half: 92, x: 0, y: 122, yaw: 0, pitch: 0.01, roll: 0 },
  END: Shot = { half: 520, x: 60, y: 330, yaw: 0, pitch: -0.1, roll: 0 };
/** Great blows make everything stand still for a few steps, so that they are felt. */
const HALT: Record<string, number> = { gaze: 3, spear: 3, slam: 4, hurt: 7, slump: 9, eyeBurst: 16, watcherDie: 20 };
/** He stands there when the white clears, and the ground settles outwards from his feet. Seconds before he can move. */
const ARRIVE = 0.8,
  FINALE = 6;
const spot = (s: number): Spot => ({ p: [s, 0, 0], t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] });
/** They stand on both sides of nothing and keep their eyes shut. */
const WATCHERS: [number, number, number, number, number][] = [];
for (let i = 0; i < 18; i++) {
  const k = (i * 0.618) % 1,
    far = i % 3 === 0 ? 0 : 1;
  WATCHERS.push([
    -420 + i * 330 + 150 * k,
    -150 - 170 * far,
    far ? -900 - 700 * ((k * 3) % 1) : -430 - 120 * k,
    0.3 * sin(i * 2.4),
    far ? 2.5 + 1.6 * ((k * 5) % 1) : 1.5 + 0.4 * k,
  ]);
}
export class Unseen implements World {
  time = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: number) => void = () => {};
  readonly places = ['hide'];
  readonly meshes = FILES;
  readonly skies = SKIES;
  hero = new Hero();
  /** His weapons, nukes, and what enemies leave behind. */
  readonly kit: Arsenal;
  private field: Field;
  private halt = new Halt();
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  still = false;
  cheats: Cheats = FAIR;
  room: Room;
  checkpoint = 0;
  since = 0;
  /** What he looks at, on the road's plane. */
  gaze: Gaze = null;
  /** Seconds since the last fire went out. */
  ending = 0;
  readonly camera = new Camera();
  private shot: Shot = NEAR;
  private camS = 0;
  private wait = 0;
  private dark = 0;
  /** How much of the white he came through is left. The page lays it over the picture. */
  white = 1;
  private hurt = 0;
  private jolt = 0;
  private limbs = new Limbs();
  private none = new Limbs();
  private waves = new Waves();
  private marks = new Marks(500);
  private target: Target;
  private was = { ground: true, stride: 0, dash: false, winded: false };
  private eyes = 0;
  constructor(
    readonly level: Level = 'normal',
    private seed = 1,
    checkpoint = 0,
  ) {
    this.health = this.max;
    const h = this.hero,
      me = this;
    h.sight = 260;
    this.kit = new Arsenal(h, seed);
    this.field = {
      hero: h,
      get events() {
        return me.room.events;
      },
      floor: (x, y) => me.room.floorAt(x, y),
      get drops() {
        return !me.room.choir.on && !me.room.watcher && !(me.room.many.on && !me.room.many.over);
      },
      get live() {
        return !me.ending && me.since > ARRIVE;
      },
      blast: (x, y, r, harm) => me.room.scorch(x, y, r, harm * me.cheats.power),
      nuke: () => {
        me.jolt = 6;
        me.room.nuke(h.x, NUKE.small * me.cheats.power);
      },
    };
    this.target = {
      get x() {
        return h.x;
      },
      get y() {
        return h.y;
      },
      get vx() {
        return h.vx;
      },
      get box() {
        return h.box;
      },
      get shots() {
        return h.shots;
      },
      blow: (x, what) => me.blow(x, what),
      get power() {
        return me.cheats.power;
      },
    };
    h.floor = (x, y) => this.room.floorAt(x, y);
    this.room = new Room(level, seed);
    this.restart(checkpoint, checkpoint === 0);
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get finished() {
    return this.ending > FINALE;
  }
  get ear() {
    return this.hero.x;
  }
  get boss() {
    const c = this.room.choir,
      q = this.room.many,
      e = this.room.watcher;
    if (e)
      return e.won || (!e.phase && e.bar < 0 && e.wait > 1.5)
        ? null
        : { name: 'The Watcher', phase: WATCHED[e.phase].name, share: share(e) };
    return q.on && !q.over
      ? { name: 'The Many', phase: q.hp < q.full * 0.55 ? 'The sea remembers' : 'The sea stirs', share: q.hp / q.full }
      : c.on && !c.over
        ? { name: 'The Choir', phase: c.hp < c.full * 0.55 ? 'It wavers' : 'It sings', share: c.hp / c.full }
        : null;
  }
  private restart(n: number, first = false) {
    const h = this.hero;
    this.checkpoint = n;
    this.room = new Room(this.level, this.seed + this.deaths * 77 + 1);
    this.waves = new Waves();
    this.room.skip(n);
    h.bounds = this.room.bounds;
    h.rise(CHECKPOINTS[n], 0);
    h.grounded = true;
    h.shots = [];
    h.dir = 1;
    this.health = this.max;
    this.camS = h.x + (first ? 0 : 20);
    this.since = 0;
    this.shot = first ? { ...NEAR } : { ...WALK };
    if (!first) this.white = 0;
    this.dark = first ? 0 : 1;
    if (CHECKPOINTS[n] > CHOIR.a - 100) this.kit.lay(h.x + 34, 0);
    this.aimCamera();
  }
  private say(kind: string, x: number, y = 0) {
    this.room.events.push({ kind, x, y });
  }
  private blow(from: number, what = 'Something') {
    if (this.ending || !this.hero.hit(from, this.cheats.immune)) return false;
    this.lose(what);
    return true;
  }
  private lose(what: string) {
    const h = this.hero;
    this.cheats.struck?.(what, h.x, h.y);
    if (!this.cheats.immune) this.health--;
    this.hurt = 1;
    this.jolt = 5;
    this.say('hurt', h.x, h.y + 16);
    if (this.health <= 0) {
      h.die();
      this.wait = 0;
      this.deaths++;
      this.say('death', h.x, h.y + 16);
    }
  }
  aim(p: [number, number]): [number, number] {
    const h = this.hero,
      [x, y] = this.camera.pick(p, spot(h.x));
    return [x, y - h.y - SHOULDER];
  }
  private aimCamera() {
    this.camera.aim(spot(this.camS), this.shot, ASP);
  }
  /** Where a point of the road is on the stage. */
  place(x: number, y: number): [number, number] {
    const p = this.see(x, y);
    return [p.x, p.y];
  }
  private see(x: number, y: number, z = 0) {
    return this.camera.see(lift(spot(x), y, z));
  }
  step(dt: number, keys: Keys, _half: number) {
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    const h = this.hero,
      r = this.room,
      arriving = this.since < ARRIVE && this.checkpoint === 0 && this.deaths === 0;
    if (this.cheats.breath) h.stamina = 1;
    this.time += dt;
    this.since += dt;
    if (!this.ending) this.seconds += dt;
    // With keys alone he looks along his gun.
    const a = (h.aim * PI) / 8;
    this.gaze =
      this.ending || this.dying || arriving
        ? null
        : keys.aim
          ? [h.x + keys.aim[0], h.y + SHOULDER + keys.aim[1]]
          : [h.x + cos(a) * h.dir * 105, h.y + SHOULDER + sin(a) * 105];
    r.look(this.gaze);
    const x0 = h.x;
    h.bounds = r.bounds;
    h.prey = r.soft();
    h.update(dt, this.ending || arriving ? {} : keys, 300, this.time);
    r.step(dt, this.target, this.gaze, !this.dying && !arriving);
    this.waves.step(dt, r.strays);
    // A wall that is seen is a wall. One that isn't was never there.
    WALLS.forEach((x, i) => {
      const t = r.walls[i];
      if (h.y > 185 || this.dying) return;
      const side = x0 < x ? -1 : 1,
        reach = 13;
      if (t.solid >= 0.5 && abs(h.x - x) < reach) {
        const inside = abs(x0 - x) < reach - 3;
        h.x = inside ? x + (h.vx >= 0 ? reach : -reach) : x + side * reach;
        h.vx = 0;
        if (h.state === 'dash' || h.state === 'slide') this.say('blocked', x, h.y + 20);
      } else if (t.solid < 0.5 && (x0 - x) * (h.x - x) < 0) this.say('tunnel', x, h.y + 20);
      for (const s of h.shots) if (t.solid >= 0.5 && abs(s.x - x) < 8 && s.y < 188) s.dead = true;
    });
    this.hurt = max(0, this.hurt - dt * 3);
    this.jolt *= 1 - 6 * dt;
    this.dark = max(0, this.dark - dt * 1.6);
    this.white = max(0, this.white - dt / 0.9);
    if (h.y < -75 && !this.dying) {
      h.safe = 0;
      if (r.watcher) r.watcher.clean = false;
      this.lose('Fell where nobody looked');
      if (this.health > 0) {
        h.rise(r.firm(h.x), 30);
        h.grounded = false;
      }
    }
    const c = CHECKPOINTS.reduce((q, x, i) => (h.x > x && h.grounded ? i : q), 0);
    if (c > this.checkpoint && !this.dying) {
      this.checkpoint = c;
      this.health = this.max;
      this.say('checkpoint', h.x);
      if (CHECKPOINTS[c] > CHOIR.a - 100) this.kit.lay(h.x + 60, 0);
    }
    if (r.done && !this.ending) this.ending = dt;
    else if (this.ending) this.ending += dt;
    if (this.ending > 1.6 && this.ending - dt <= 1.6) {
      this.say('giantRoar', h.x);
      this.jolt = 6;
    }
    this.kit.step(dt, keys, this.field);
    this.steps(dt);
    this.follow(dt, arriving);
    this.aimCamera();
    for (const e of r.events) this.react(e);
    this.heard.push(...r.events);
    if (this.heard.length > 200) this.heard.splice(0, 100);
    this.eyes += (clamp(r.looks / 34, 0, 0.8) - this.eyes) * min(1, dt * 0.8);
    if (this.dying && (this.wait += dt) > 1.7) {
      this.heard.push({ kind: 'respawn', x: h.x, y: 0 });
      this.kit.lose();
      this.restart(this.checkpoint);
    }
  }
  private steps(dt: number) {
    const h = this.hero,
      w = this.was;
    if (w.ground && !h.grounded && h.vy > 200) this.say('jump', h.x, h.y);
    if (!w.ground && h.grounded) this.say('land', h.x, h.y);
    if (h.grounded && abs(h.vx) > 40) {
      w.stride += abs(h.vx) * dt;
      if (w.stride > 25) {
        w.stride = 0;
        this.say('step', h.x, h.y);
      }
    }
    if (h.state === 'dash' && !w.dash) this.say('dash', h.x, h.y);
    if (h.winded && !w.winded) this.say('winded', h.x, h.y);
    w.dash = h.state === 'dash';
    w.winded = h.winded;
    w.ground = h.grounded;
  }
  private follow(dt: number, arriving: boolean) {
    const h = this.hero,
      r = this.room,
      c = r.choir;
    let want = WALK,
      at = h.x + h.dir * 16 + clamp(h.vx * 0.22, -34, 34);
    if (arriving) {
      want = NEAR;
      at = h.x;
    } else if (this.ending) {
      want = this.ending > 1.4 ? END : EYED;
      at = WATCH.x;
    } else if (r.watcher) {
      want = r.watcher.phase === 3 ? mixShot(EYED, INTO, ease(0.25 + (0.75 * r.watcher.into) / LAST.long)) : EYED;
      at = WATCH.x + (h.x - WATCH.x) * 0.3;
    } else if (r.many.on && r.many.over < 3) {
      want = r.many.over ? STILL : TIDE;
      at = SEA.at + (h.x - SEA.at) * 0.22;
    } else if (c.on && c.over < 1.6) {
      want = SUNG;
      at = CHOIR.x + (h.x - CHOIR.x) * 0.3;
    } else if (h.x > 1070 && h.x < 1700) want = OVER;
    else if (r.vow) at = r.vow.x;
    else if (r.hall.on) at = clamp(at, HALL.a + 190, HALL.b - 190);
    this.camS += (at - this.camS) * min(1, dt * 3.6);
    this.shot = mixShot(this.shot, want, min(1, dt * (this.ending ? 0.9 : arriving ? 6 : 1.7)));
  }
  private react(e: Event) {
    if (e.kind === 'nukeLand') this.halt.hold(NUKE.hold);
    const q = this.room.watcher;
    if (q && HALT[e.kind]) {
      this.halt.hold(HALT[e.kind]);
      q.late = min(0.4, q.late + HALT[e.kind] / 60);
    }
    if (q && (e.kind === 'spear' || e.kind === 'slam' || e.kind === 'gaze')) this.jolt = max(this.jolt, 3.5);
    if (q && e.kind === 'slump') this.jolt = 6;
    if (e.kind === 'watcherDie') this.jolt = 10;
    const k = e.kind,
      puff = (x: number, y: number) => {
        const p = this.see(x, y);
        if (p.k > 0.3) this.onHit(p.x, p.y, k === 'hit' ? (e.deep ? 2 : 1) : undefined);
      };
    if (k === 'hit' || k === 'rocketBoom') puff(e.x, e.y);
    if (k === 'enemyDie' || k === 'hurt') for (let i = 0; i < 3; i++) puff(e.x + i * 5 - 5, e.y + i * 4);
    if (k === 'boneLand') this.jolt = max(this.jolt, 2.5);
    if (k === 'eyeBurst') {
      this.jolt = 11;
      this.hurt = 1;
      for (let i = 0; i < 9; i++) puff(e.x + sin(i * 2.4) * 28, e.y + cos(i * 3.1) * 28);
    }
    if (k === 'choirFire') this.jolt = 3;
    if (k === 'manyRise' || k === 'manyLand') {
      this.jolt = k === 'manyLand' ? 8 : 5;
      for (let i = -3; i < 4; i++) puff(e.x + i * 11, 6 + 9 * (3 - abs(i)));
    }
    if (k === 'manyDie') {
      this.jolt = 10;
      for (let i = 0; i < 9; i++) puff(e.x + sin(i * 2.4) * 30, e.y + cos(i * 3.1) * 40);
    }
  }
  frame(look: Look, _half: number): Frame {
    const T = THEMES.unseen,
      C = colours('unseen'),
      t = this.time,
      h = this.hero,
      r = this.room,
      cam = this.camera,
      m = this.marks,
      l: Light[] = [],
      meshes: Mesh[] = [],
      hot = lin(T.fire),
      pale = lin('#cfc8ff'),
      flick = 0.85 + 0.15 * sin(t * 9) * sin(t * 5.3),
      reach = this.shot.half * 2.2,
      open = this.ending ? ease((this.ending - 1.4) / 1.3) : 0;
    m.clear();
    this.none.n = 0;
    const light = (x: number, y: number, z: number, range: number, color: number[], k: number, air: number) => {
      const q = this.see(x, y, 0);
      if (l.length < 8 && abs(q.x) < 240 + range * q.k)
        l.push({ at: [q.x, q.y, z], range: range * q.k, color, k, air });
    };
    l.push(
      { at: [-60, 230, 60], range: 420, color: lin(T.key), k: 0.9, air: 0.01 },
      { at: [230, 40, -20], range: 360, color: lin(T.fill), k: 1.1, air: 0.02 },
    );
    const g = h.build(this.limbs, 0, 0);
    drawKit(this.kit, this.limbs, m, h.shots, 0, 0, t);
    const sprites = h.sprites(t, 0, 0),
      q0 = this.see(h.x + h.dir * 9, h.y + 32);
    l.push({ at: [q0.x, q0.y, 66], range: 62, color: lin('#59e6ff'), k: 0.8 + h.fire * 1.5, air: 0.18 });
    void g;
    for (const [x, y, range, k, air] of kitLights(this.kit, h)) light(x, y, 60, range, lin('#59e6ff'), k, air);
    // The look itself is a pale light.
    if (this.gaze) light(this.gaze[0], this.gaze[1], 52, LOOK * 2.7, pale, 1.25 + 0.7 * r.held, 0.3);
    const put = (mesh: string, x: number, y: number, z = 0, o: Partial<Mesh> & { k?: number; turn?: number } = {}) => {
      const { k = 1, turn = 0, ...rest } = o,
        c = cos(turn),
        s = sin(turn);
      meshes.push({ mesh, model: place([x, y, z], [c, 0, -s], [0, 1, 0], [s, 0, c], [k, k, k]), tile: 90, ...rest });
    };
    // The road, in pieces of 200, cut where it isn't. While he arrives it still has to make up its mind.
    const settle = (x: number) =>
        this.checkpoint === 0 && this.deaths === 0
          ? ease((this.since - 0.3 - max(0, abs(x - CHECKPOINTS[0]) - 45) / 170) / 0.5)
          : 1,
      rift = r.rift;
    for (const [a, b] of SOLID)
      for (let x = a; x < b; x += 40)
        if ((x < SEA.a - 20 || x >= SEA.b - 20) && abs(x + 20 - this.camS) < reach + 60) {
          const torn = rift && x + 40 > rift.a && x < rift.b;
          const born = abs(x + 20 - CHECKPOINTS[0]) < 45 ? 1 : settle(x + 20);
          put(`road${((floor(x / 40) % 5) + 5) % 5}`, x + 20, 0, 0, {
            solid: torn ? min(born, rift.thing.solid) : born,
            fades: !!torn && rift.thing.keep <= 0,
            spread: [0, 5, 0],
          });
        }
    const W = r.watcher,
      loose = W?.phase === 1 ? 1 - ease((2.2 - W.change) / 0.5) : W?.phase === 2 ? 1 - ease((W.change - 1.7) / 0.4) : 1;
    if (loose > 0)
      for (let x = WATCH.x - WATCH.half; x < WATCH.x + WATCH.half + 40; x += 40)
        if (abs(x + 20 - this.camS) < reach + 60)
          put(`road${floor(x / 40) % 5}`, x + 20, 0, 0, { solid: loose, fades: W?.phase === 1, spread: [0, 5, 0] });
    if (W) meshes.push(...stones(W));
    SLABS.forEach(([x, w, y], i) => {
      if (abs(x - this.camS) < reach + 80) {
        const s = r.slabs[i].solid;
        meshes.push({
          mesh: 'slab',
          fades: r.slabs[i].keep <= 0,
          model: place([x, y, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [w / 48, 1, 1]),
          tile: 70,
          solid: s,
          spread: [0, 5, 0],
        });
      }
    });
    WALLS.forEach((x, i) => {
      if (abs(x - this.camS) < reach + 60)
        put('wall', x, 0, 0, { solid: r.walls[i].solid, fades: r.walls[i].keep <= 0, spread: [7, 0, 0] });
    });
    for (const [x, y, z, turn, k] of WATCHERS)
      if (abs(x - this.camS) < reach * 3.4)
        this.watcher(
          meshes,
          x,
          y,
          z,
          turn,
          k,
          max(this.eyes * (0.35 + ((0.65 * (((x * 0.37) % 1) + 1)) % 1)), open),
          t,
        );
    for (const f of r.strays) this.stray(f, meshes, light, hot, flick);
    if (r.vow) {
      const v = r.vow,
        p = pair(v, this.level),
        k = v.come;
      for (const q of vow(p))
        meshes.push(
          k < 1
            ? { ...q, solid: min(q.solid ?? 1, 0.25 + 0.75 * k), spread: [9, 2, 0], pale: max(q.pale ?? 0, 1 - k) }
            : { ...q, fades: v.dead > 0 },
        );
      const wild = p.told < 1 ? 0 : p.u < 1 ? p.u : p.u < 2 ? 1 : 3 - p.u;
      for (const i of [0, 1]) {
        const [x, y] = heart(p, i);
        light(x, y, 58, 95, hot, (0.9 * k + 2.2 * wild + 3 * p.open[i]) * flick * (1 - v.dead), 0.15 + 0.3 * p.open[i]);
      }
      for (const x of flames(p)) {
        for (const d of [-6, 0, 6]) m.fire(x + d, -3, 7, d ? 15 : 22, x + d);
        light(x, 14, 60, 60, hot, 2.2 * flick, 0.3);
      }
    }
    for (const v of r.vigils) {
      const p = pose(v),
        k = min(v.come, v.dead ? 1 - max(0, v.dead - 0.4) / 0.6 : 1),
        [x, y] = weight(p);
      for (const q of vigil(p))
        meshes.push(k < 1 ? { ...q, fades: v.dead > 0, solid: 0.25 + 0.7 * k, spread: [6, 2, 0] } : q);
      light(x, y, 60, 90, hot, (3 * v.run * flick + v.pain * 2) * (1 - v.dead), 0.4 * v.run);
    }
    // The sea, and what rises from it.
    const q = r.many,
      wet = this.camS > SEA.a - reach * 1.6 && this.camS < SEA.b + reach * 1.6,
      near = q.phase === 'gather' ? 0.15 + 0.85 * min(1, q.t / long(q, this.level)) : 0,
      sea = wet
        ? {
            swells: q.places.map(
              p =>
                [
                  p.x,
                  p.high,
                  p.x === q.x && near ? DEEP.wide - 9 * near : DEEP.wide,
                  p.x === q.x ? near : min(1, p.seen / 0.2),
                ] as [number, number, number, number],
            ),
            from: SEA.a - 14,
            to: SEA.b + 14,
            stir: q.over ? max(0.06, 1 - q.over / 2.5) : 1,
          }
        : undefined;
    if (wet && q.on) {
      for (const e of body(q, this.level)) meshes.push(e);
      const b = bites(q, this.level),
        o = gapes(q, this.level),
        [x, y] = core(q, this.level);
      if (b.length > q.runs.length || o > 0)
        light(x, y, 62, 150, hot, (1.6 + 2.6 * o) * flick * max(0, 1 - q.over / 1.5), 0.4);
      for (const e of q.runs) {
        for (const d of [-5, 0, 5]) m.fire(e.x + d, -3, 6, d ? 11 : 17, e.x + d);
        light(e.x, 12, 60, 55, hot, 2.2 * flick, 0.3);
      }
      for (const p of q.places) if (p.high > 6) light(p.x, p.high * 0.7, 40, 70, lin('#b8b0ff'), p.high / 45, 0.16);
    }
    const c = r.choir;
    if (this.camS > CHOIR.a - 230 && c.over < 2) this.choir(meshes, m, light, hot, flick, c);
    let own: Strand[] = [];
    if (W && this.ending < 2.4) {
      const lamp: Lamp = (x, y, z, range, color, k, air) => light(x, y, z, range, color === 'hot' ? hot : pale, k, air),
        e = watcher(
          W,
          t,
          m,
          lamp,
          (x, y) => this.see(x, y),
          W.phase === 1 ? [W.look, 0] : [h.x, h.y + 24],
          this.ending,
        );
      meshes.push(...e.meshes);
      own = e.strands;
    }
    void exp;
    void hypot;
    this.flatten(this.limbs, m);
    for (const s of sprites) {
      const q = this.see(s.x, s.y);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
      s.z *= min(1.4, q.k);
    }
    if (this.ending)
      sprites.forEach(s => {
        s.glow = max(0, s.glow);
      });
    const at = (x: number, y: number) => this.see(x, y),
      strands = [...this.waves.strands(at), ...own];
    if (r.vow)
      arms(pair(r.vow, this.level)).forEach((q, i) =>
        strands.push(...along(q.line, 5.5, 13, 0.8 * q.k * r.vow!.come, i * 1.3, at, r.vow!.told)),
      );
    const look0 = this.gaze ?? [h.x, h.y + 20];
    const j = this.still ? 0 : this.jolt,
      focus = this.see(h.x, h.y + 24),
      sun: V3 = [0, 0.2, -0.98];
    return {
      strands,
      sea,
      marks: m,
      ...bombLook(this.kit, h, (x, y) => this.place(x, y), this.still),
      time: t,
      cam: 0,
      ground: -9999,
      pieces: [] as Piece[],
      limbs: this.limbs,
      foes: this.none,
      sprites,
      lights: l,
      colours: { ...C, win: [0, 160] },
      hurt: min(1, this.hurt),
      beat: 0,
      focus: [focus.x, focus.y],
      calm: 0.1,
      fade: clamp(
        max(
          ease(this.dark),
          this.dying ? ease((this.wait - 1.2) / 0.5) : 0,
          this.ending ? ease((this.ending - FINALE + 1) / 0.8) : 0,
        ),
        0,
        1,
      ),
      shake: [sin(t * 91) * j, cos(t * 73) * j * 0.6],
      scene: {
        meshes,
        pv: cam.pv,
        turn: [...cam.right, ...cam.up, ...cam.back],
        eye: cam.eye,
        far: cam.far,
        unit: 108 / (cam.far * TAN),
        lens: TAN,
        sun,
        sunSize: 0.2,
        fog: [-150, -420],
        eyes: new Array(9).fill(0),
        unseen: { gaze: [look0[0], look0[1], 0], reach: LOOK * 2, open },
      },
    };
  }
  /** A statue and its eye. open: 0 shut, 1 wide. */
  private watcher(meshes: Mesh[], x: number, y: number, z: number, turn: number, k: number, open: number, t: number) {
    const c = cos(turn),
      s = sin(turn),
      X: V3 = [c, 0, -s],
      Z: V3 = [s, 0, c],
      at = (a: number, b: number, d: number): V3 => [x + (a * c + d * s) * k, y + b * k, z + (d * c - a * s) * k];
    meshes.push({ mesh: 'watcher', model: place([x, y, z], X, [0, 1, 0], Z, [k, k, k]), tile: 130, dim: 0.38 });
    const o = at(0, 222, 10),
      e = k * 0.27,
      v = clamp(open * 1.5 - 0.3 * ((x * 0.013) % 1), 0, 1),
      heat = v * 0.9,
      roll = (a: number, h: number): Mesh => {
        const cr = cos(a),
          sr = sin(a);
        return {
          mesh: 'lid',
          model: place(
            o,
            [X[0] * h, 0, X[2] * h],
            [Z[0] * sr * h, cr * h, Z[2] * sr * h],
            [Z[0] * cr, -sr, Z[2] * cr],
            [e, e, e],
          ),
          tile: 90,
          heat: [heat, heat, heat, 1],
        };
      },
      shut = 0.5 * (1 - v) - 0.1 * v;
    void t;
    meshes.push(
      { mesh: 'ball', model: place(o, X, [0, 1, 0], Z, [e, e, e]), tile: 90, heat: [heat, heat, heat, 1] },
      roll(shut, 1),
      roll(-shut * 0.8, -1),
    );
  }
  private stray(
    f: Stray,
    meshes: Mesh[],
    light: (x: number, y: number, z: number, range: number, color: number[], k: number, air: number) => void,
    hot: number[],
    flick: number,
  ) {
    // Not looked at, it has no body, only a wave (waves.ts) with a faint light where it is likely, and there a glimpse of what it could become.
    if (f.state === 'ghost') {
      const sum = f.spots.reduce((a, s) => a + s.p, 0);
      for (const s of f.spots) {
        const p = s.p / sum,
          hint = clamp(p * 1.15 - 0.2, 0, 0.8) + 0.5 * min(1, s.seen / 0.12);
        light(s.x, s.y + 24, 50, 64, lin('#b8b0ff'), 0.4 + 1.4 * p, 0.1 + 0.25 * p);
        if (hint > 0.08)
          for (const q of undecided({
            x: s.x,
            y: s.y,
            dir: Math.sign(this.hero.x - s.x) || 1,
            state: 'ghost',
            k: 0,
            time: this.time + s.p * 9,
            solid: 0,
          }))
            meshes.push({ ...q, solid: 0.5, spread: [1, 1, 0], hint });
      }
      return;
    }
    const p = this.room.pose(f),
      [x, y] = chest(p);
    for (const q of undecided(p))
      meshes.push(f.solid < 1 ? { ...q, solid: 0.3 + 0.7 * f.solid, fades: f.state === 'dead' } : q);
    light(
      x,
      y,
      60,
      90,
      hot,
      (f.state === 'wind' ? 1.5 + 3 * p.k : f.state === 'leap' ? 4 : f.state === 'dead' ? 2 * (1 - p.k) : 1.4) * flick +
        f.pain * 2,
      f.state === 'leap' || f.state === 'wind' ? 0.45 : 0.2,
    );
  }
  private choir(
    meshes: Mesh[],
    m: Marks,
    light: (x: number, y: number, z: number, range: number, color: number[], k: number, air: number) => void,
    hot: number[],
    flick: number,
    c: Room['choir'],
  ) {
    const s = song(c, LEVELS[this.level].warn),
      t = this.time,
      X = CHOIR.x,
      dead = c.over > 0,
      drop = dead ? 260 * c.over * c.over : 0;
    {
      meshes.push(
        ...choir({
          x: X,
          y: CHOIR.high,
          gate: CHOIR.gate,
          sill: CHOIR.sill,
          open: s.open,
          told: c.told,
          sing: max(s.fly, s.burn),
          pain: c.pain,
          over: c.over,
          time: t,
        }),
      );
    }
    if (dead) return;
    if (s.open > 0) light(X, CHOIR.high - 8, 60, 130, hot, 3.6 * s.open * flick, 0.5 * s.open);
    // The fire leaves each opening as rings, and where two crests cross it is bright.
    if (s.fly > 0)
      for (const e of [-1, 1]) {
        const gx = X + e * CHOIR.gate;
        for (let i = 0; i < 4; i++) m.beam(X + e * 10, CHOIR.high - 14, gx, CHOIR.sill + 6, 3.5, 1);
        const lone = c.told;
        for (let w = 0; w < 5; w++) {
          const R = ((t * 1.7 + w / 5) % 1) * 118;
          if (R > 118 * s.fly && s.burn < 0.5) continue;
          const n = 5 + floor(R / 9);
          for (let i = 0; i <= n; i++) {
            const a = -PI / 2 + (i / n - 0.5) * PI * (1.02 - 0.82 * lone) + 0.02 * sin(t * 5 + i),
              px = gx + cos(a) * R * (1 - 0.5 * lone),
              py = CHOIR.sill - 6 + sin(a) * R;
            if (py < 4) continue;
            const b = lone > 0.5 ? 1 : 0.35 + 1.1 * fire(c, X + (px - X) * (1 + py / 260));
            if (b > 0.5) m.bolt(px, py, cos(a), sin(a), 1.1 + 1.3 * b);
          }
        }
      }
    if (s.burn > 0) {
      for (let x = X - 196; x <= X + 196; x += 9) {
        const f = fire(c, x) * s.burn;
        if (f > 0.22) m.fire(x, -3, 7, 6 + 46 * max(0, f - 0.18), x);
      }
      if (s.burn > 0.5) {
        const xs = c.told > 0.5 ? [-CHOIR.gate, CHOIR.gate] : [-1, 0, 1].map(i => c.shift + i * 88);
        for (const x of xs) light(X + x, 14, 62, 90, hot, 2.4 * flick, 0.35);
      }
    }
  }
  private flatten(limbs: Limbs, m: Marks) {
    const d = limbs.data;
    for (let i = 0; i < limbs.n * 12; i += 4) {
      if (i % 12 === 8) continue;
      const q = this.see(d[i], d[i + 1]);
      d[i] = q.x;
      d[i + 1] = q.y;
      d[i + 2] *= q.k;
      d[i + 3] *= q.k;
    }
    for (let i = 0; i < m.n * 8; i += 8) {
      const a = m.data,
        kind = a[i],
        q = this.see(a[i + 1], a[i + 2]);
      if (kind === 3) {
        const e = this.see(a[i + 4], a[i + 5]);
        a[i + 4] = e.x;
        a[i + 5] = e.y;
      }
      if (kind === 4) a[i + 4] *= q.k;
      a[i + 1] = q.x;
      a[i + 2] = q.y;
      a[i + 3] *= q.k;
    }
  }
}
