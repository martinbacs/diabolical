// The ascent, a trial: what the stretch on act 2's raised arm could be instead. The giant tips its arm to shake him off, and he climbs it while its free hand stabs at him.
// Rules are in rules.ts. This joins them to the hero, moves the camera and draws. It stands on its own and changes nothing in the climb of today (Climb.ts).
import type { World } from '../../../engine/core/Stage';
import type { Mesh } from '../../../engine/renderer/Deep';
import type { Frame, Light, Sky } from '../../../engine/renderer/Renderer';
import type { Look } from '../../../engine/renderer/settings';
import { Arsenal, type Field } from '../../Arsenal';
import { Blood, flattenBlood } from '../../Blood';
import { colours } from '../../Encounter';
import { Marks } from '../../Marks';
import { FAIR, type Cheats } from '../../admin/cheats';
import { Clear } from '../../clear';
import { LEVELS, clamp, ease, type Event, type Level, type Target } from '../../combat';
import { Halt } from '../../halt';
import { THEMES, lin } from '../../levels/themes';
import { Hero, SHOULDER, type Keys } from '../../player/Hero';
import { Limbs } from '../../player/Limbs';
import { bombLook, drawKit, kitLights } from '../../player/shots';
import * as Giant from '../giant';
import { Camera, add, mixShot, onArm, type Pose, type Shot, type Spot, type V3 } from '../space';
import { Ascent as Rules, DRAG, NAIL, POUR, out } from './rules';
import { FOOT, HALF, RESTS } from './shape';
const { sin, cos, max, min, abs, PI } = Math;
export const FILES: Record<string, string> = {
  ...Giant.FILES,
  ...Object.fromEntries(
    Object.entries(
      import.meta.glob<string>('../../../assets/ascent/*.bin', { eager: true, query: '?url', import: 'default' }),
    ).map(([p, u]) => [p.split('/').pop()!.replace('.bin', ''), u]),
  ),
};
/** The sounds it borrows for now. */
export const SOUND: Record<string, string> = {
  nailDraw: 'handRise',
  nailIn: 'fingerStab',
  boneBreak: 'rubble',
  nailDrag: 'handScrape',
  nailTorn: 'fingerCut',
  skid: 'bone',
  pour: 'vesselSpit',
  tipOver: 'worldTurn',
  digIn: 'clawBite',
  reached: 'landHalo',
};
/** Heard only by the picture. */
const MUTE = new Set(['nailCome', 'handNear', 'close', 'hold']);
/** How the arm is held before and while he climbs. */
const REST: Pose = { fore: 0, elbow: 0.82 },
  UP: Pose = { fore: PI / 2, elbow: -0.5 };
/** From the road on the ridge to the middle of its side, and out to the skin he holds on to. */
const SIDE = 150,
  FRONT = 190;
/** When, in seconds: it begins to tip, he slides, he digs in, he can play. */
export const TIP = { from: 0.9, slide: 2.1, dig: 3.35, end: 4.7 };
const LAST = 5.2;
const NEAR: Shot = { half: 124, x: 0, y: 52, yaw: 0, pitch: -0.07, roll: 0 },
  FAR: Shot = { half: 2500, x: 1250, y: 500, yaw: 0, pitch: 0, roll: 0 };
/** The way a nail points back to the hand: to the right, a little up and towards us. And how the finger lies. */
const S: V3 = [0.62, 0.26, 0.74],
  X: V3 = (() => {
    const d = S[0] + 0.25 * S[1],
      v: V3 = [1 - S[0] * d, 0.25 - S[1] * d, -S[2] * d],
      l = Math.hypot(...v);
    return [v[0] / l, v[1] / l, v[2] / l];
  })(),
  Z: V3 = [X[1] * S[2] - X[2] * S[1], X[2] * S[0] - X[0] * S[2], X[0] * S[1] - X[1] * S[0]],
  SIZE = 0.85;
type Scene = 'tip' | 'climb' | 'top' | 'won';
export class Ascent implements World {
  time = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly places = ['hide'];
  readonly meshes = FILES;
  readonly skies: Sky[] = ['storm'];
  readonly hero = new Hero();
  readonly kit: Arsenal;
  cheats: Cheats = FAIR;
  still = false;
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  readonly boss = null;
  scene: Scene = 'climb';
  since = 0;
  rules: Rules;
  readonly camera = new Camera();
  private shot: Shot = NEAR;
  private cam: [number, number] = [0, 0];
  private pose: Pose = UP;
  /** The world place of 0,0 on the skin, and its axes. */
  private o: V3 = [0, 0, 0];
  private ax: [V3, V3, V3] = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  /** How deep behind the skin's plane he is: only while he slides over the edge of the arm. */
  private deep = 0;
  private events: Event[] = [];
  private field: Field;
  private target: Target;
  private halt = new Halt();
  private clear = new Clear();
  private limbs = new Limbs();
  private foeLimbs = new Limbs();
  private marks = new Marks(300);
  private gore = new Blood();
  private gouges: { x: number; y: number; a: number; t: number }[] = [];
  private stepped = 0;
  private hand = 0;
  private held = true;
  private heldOn: [number, number] = [0, 0];
  private dark = 1;
  private hurt = 0;
  private jolt = 0;
  private wait = 0;
  constructor(
    readonly level: Level = 'normal',
    from: { rest?: number; film?: boolean; seed?: number } = {},
  ) {
    this.health = this.max;
    const h = this.hero,
      w = this;
    this.rules = new Rules(level, from.rest ?? 0);
    this.kit = new Arsenal(h, from.seed);
    h.sight = 300;
    h.bounds = [-HALF - 34, HALF + 34];
    this.field = {
      hero: h,
      events: this.events,
      floor: (x, y) => this.rules.floor(x, y),
      drops: false,
      get live() {
        return w.scene === 'climb';
      },
      blast: () => {},
      nuke: () => {
        this.jolt = 6;
        for (const n of this.rules.nails) n.t = max(n.t, n.warn + NAIL.stuck);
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
      blow: (x, what) => this.blow(x, what),
      get power() {
        return w.cheats.power;
      },
    };
    if (from.film) {
      this.scene = 'tip';
      h.flung = false;
      this.cam = [0, 0];
    } else this.hang(from.rest ?? 0);
    this.look();
  }
  get max() {
    return LEVELS[this.level].lives;
  }
  get dying() {
    return this.hero.state === 'dead';
  }
  get finished() {
    return this.scene === 'won';
  }
  get ending() {
    return this.scene === 'top' || this.scene === 'won';
  }
  get song(): 'zone' | null {
    return this.scene === 'climb' ? 'zone' : null;
  }
  get checkpoint() {
    return this.rules.rest;
  }
  get ear() {
    return this.hero.x;
  }
  soft(): [number, number, number][] {
    return this.scene === 'climb' ? this.rules.nails.flatMap(n => [this.rules.joint(n)].filter(j => !!j)) : [];
  }
  aim(p: [number, number]): [number, number] {
    const h = this.hero,
      q = this.flatAt(p);
    return [q[0] - h.x, q[1] - h.y - SHOULDER];
  }
  place(x: number, y: number): [number, number] {
    const q = this.show(x, y);
    return [q.x, q.y];
  }
  /** A point on the skin, in the world. */
  private on(x: number, y: number, z = 0): V3 {
    return add(add(add(this.o, this.ax[0], x), this.ax[1], y), this.ax[2], z);
  }
  private show(x: number, y: number, z = 0) {
    return this.camera.see(this.on(x, y, z));
  }
  private flatAt([px, py]: [number, number]): [number, number] {
    let x = this.cam[0],
      y = this.cam[1] + 50;
    for (let i = 0; i < 6; i++) {
      const s = this.show(x, y);
      if (s.k <= 0) break;
      x += (px - s.x) / s.k;
      y += (py - s.y) / s.k;
    }
    return [x, y];
  }
  private say(kind: string, x = this.hero.x, y = this.hero.y + 20) {
    this.events.push({ kind, x, y });
  }
  /** He hangs by his claws, at a rest. */
  private hang(rest: number) {
    const h = this.hero,
      y = RESTS[rest] + (rest ? 14 : 0);
    this.scene = 'climb';
    this.since = 0;
    h.grip = (x, y) => (this.rules.soft(x, y) ? 'wall' : null);
    h.floor = this.rules.floor;
    h.flung = false;
    h.shots = [];
    h.rise(0, y);
    h.grounded = false;
    h.on = 'wall';
    h.safe = 1;
    this.heldOn = [0, y];
    this.pose = UP;
    this.deep = 0;
    this.cam = [0, y];
    this.shot = NEAR;
  }
  private blow(from: number, what = 'Something') {
    if (this.scene !== 'climb' || !this.hero.hit(from, this.cheats.immune)) return false;
    this.lose(what);
    return true;
  }
  private lose(what: string) {
    this.cheats.struck?.(what, this.hero.x, this.hero.y);
    if (!this.cheats.immune) this.health--;
    this.hurt = 1;
    this.jolt = 5;
    this.say('hurt');
    if (this.health <= 0) {
      this.hero.die();
      this.wait = 0;
      this.deaths++;
      this.say('death');
    }
  }
  step(dt: number, keys: Keys, half: number) {
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    if (this.cheats.breath) this.hero.stamina = 1;
    this.events.length = 0;
    this.time += dt;
    this.since += dt;
    if (this.scene !== 'won') this.seconds += dt;
    const h = this.hero,
      r = this.rules;
    this.hurt = max(0, this.hurt - dt * 3);
    this.jolt *= 1 - 6 * dt;
    this.dark = max(0, this.dark - dt * 1.4);
    this.clear.step(dt);
    h.prey = this.soft();
    if (this.scene === 'tip') this.slide(dt, keys);
    else {
      /* Falling along the skin he catches hold by himself, unless he wants down. */
      const falls = !h.on && !h.grounded && h.vy < -60 && h.state === 'free' && !keys.down;
      h.update(dt, this.scene === 'climb' ? (falls ? { ...keys, up: true } : keys) : {}, max(half, 300), this.time);
      if (this.scene === 'climb') {
        r.step(dt, this.target, !!keys.up && h.on === 'wall', !this.dying, this.events);
        this.cling(dt);
        if (r.done) {
          this.scene = 'top';
          this.since = 0;
          h.shots = [];
          this.say('reached');
          this.say('giantGroan');
        }
      } else if (this.since > LAST) this.scene = 'won';
      this.kit.step(dt, keys, this.field);
    }
    for (const g of this.gouges) g.t += dt;
    this.follow(dt);
    this.look();
    for (const e of this.events) this.react(e);
    for (const e of this.events) if (!MUTE.has(e.kind)) this.heard.push(e);
    if (this.heard.length > 200) this.heard.splice(0, 100);
    if (this.dying && (this.wait += dt) > 1.3) {
      this.kit.lose();
      this.kit.clear();
      this.health = this.max;
      r.again();
      this.hang(r.rest);
      this.dark = 1;
      this.say('respawn');
      this.heard.push(...this.events.splice(0));
    }
  }
  /** His hands leave marks, and a fall that nobody stops ends where he last held on. */
  private cling(dt: number) {
    const h = this.hero;
    void dt;
    if (h.on === 'wall') {
      if (h.safe <= 0 || !this.heldOn) this.heldOn = [h.x, h.y];
      const d = Math.hypot(h.vx, h.vy) * dt;
      if ((this.stepped += d) > 13) {
        this.stepped = 0;
        this.hand = 1 - this.hand;
        this.gouge(h.x + (this.hand ? 6 : -6), h.y + 33 + 3 * this.hand, 0.25 * (this.hand ? 1 : -1));
        this.say('hold');
      }
    } else if (!this.dying && h.y < this.heldOn[1] - 210) {
      h.safe = 0;
      this.lose('Lost his grip');
      if (this.health > 0) {
        h.rise(this.heldOn[0], this.heldOn[1]);
        h.grounded = false;
        h.on = 'wall';
      }
    }
  }
  private gouge(x: number, y: number, a: number) {
    this.gouges.push({ x, y, a, t: 0 });
    if (this.gouges.length > 90) this.gouges.shift();
  }
  /** The arm tips, he loses his footing, slides over its edge and digs his claws in. A new press of jump skips it. */
  private slide(dt: number, keys: Keys) {
    const h = this.hero,
      t = this.since,
      now = (at: number) => t >= at && t - dt < at;
    if (keys.jump && !this.held && t > 0.4 && t < TIP.dig) this.since = TIP.dig;
    this.held = !!keys.jump;
    if (now(0.25)) this.say('giantGroan');
    if (now(TIP.from)) {
      this.say('tipOver');
      this.jolt = 5;
    }
    const k = ease((this.since - TIP.from) / (TIP.slide + 0.5 - TIP.from));
    this.pose = { fore: REST.fore + (UP.fore - REST.fore) * k, elbow: REST.elbow + (UP.elbow - REST.elbow) * k };
    const u = ease((this.since - TIP.slide) / (TIP.dig - TIP.slide)),
      a = (PI / 2) * (1 - u);
    h.flung = this.since > TIP.slide - 0.5 && this.since < TIP.dig;
    h.x = -SIDE * sin(a);
    this.deep = -FRONT * (1 - cos(a));
    h.y = 160 - 130 * u - 30 * ease((this.since - TIP.dig) / 0.5);
    if (!h.flung && this.since < TIP.dig) h.grounded = true;
    h.floor = () => h.y;
    if (h.flung) h.update(dt, {}, 300, this.time);
    if (this.since >= TIP.dig && this.since - dt < TIP.dig) {
      this.say('digIn');
      this.say('rubble');
      this.jolt = 9;
      this.halt.hold(5);
    }
    if (this.since >= TIP.dig) {
      h.flung = false;
      h.grounded = false;
      h.on = 'wall';
      if (this.since < TIP.dig + 0.5) for (const s of [-1, 1]) this.gouge(h.x + s * 6, h.y + 34, 0.02 * s);
    }
    if (this.since >= TIP.end) {
      const s = this.shot,
        c = this.cam;
      this.hang(0);
      this.shot = s;
      this.cam = c;
      h.safe = 0;
    }
  }
  private follow(dt: number) {
    const h = this.hero,
      t = this.since;
    if (this.scene === 'tip') {
      this.cam = [h.x, h.y];
      const a: Shot = { ...NEAR, half: 96, y: 34 };
      this.shot =
        t < TIP.dig
          ? mixShot(a, FAR, ease((t - 0.7) / 1.1) * (1 - ease((t - TIP.slide + 0.2) / (TIP.dig - TIP.slide + 0.1))))
          : mixShot(a, NEAR, ease((t - TIP.dig - 0.3) / 1));
      return;
    }
    const k = min(1, dt * 4);
    this.cam[0] += (h.x * 0.45 - this.cam[0]) * k;
    this.cam[1] += (h.y - this.cam[1]) * min(1, dt * (h.on ? 4 : 2.4));
    const sway: Shot = { ...NEAR, yaw: this.still ? 0 : 0.05 * sin(this.time * 0.23) - h.x * 0.0005 };
    this.shot =
      this.scene === 'climb'
        ? mixShot(this.shot, sway, min(1, dt * 3))
        : mixShot(NEAR, { ...FAR, half: 2900, x: 1500, y: 700 }, ease((t - 0.5) / 2.6));
  }
  private look() {
    const q = onArm(FOOT, this.pose);
    this.ax = [[-q.u[0], -q.u[1], 0], q.t, [0, 0, 1]];
    this.o = add(add(q.p, q.u, -SIDE), q.n, FRONT);
    const at: Spot = { p: this.on(this.cam[0], this.cam[1], this.deep), t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] };
    this.camera.aim(at, this.shot, 16 / 9);
  }
  private react(e: Event) {
    const k = e.kind,
      puff = (x: number, y: number, c?: 1 | 2 | 3 | 4) => {
        const p = this.show(x, y);
        if (p.k > 0.3) this.onHit(p.x, p.y, c);
      };
    if (k === 'hit') puff(e.x, e.y, 1);
    if (k === 'skid') puff(e.x + 5, e.y);
    if (k === 'hurt') puff(e.x, e.y);
    if (k === 'nailIn') {
      this.jolt = max(this.jolt, 4);
      for (const a of [0, 2, 4]) puff(e.x + 9 * cos(a), e.y + 9 * sin(a), 3);
    }
    if (k === 'boneBreak') {
      this.jolt = max(this.jolt, 7);
      this.halt.hold(3);
      for (let i = 0; i < 6; i++) puff(e.x + 22 * cos(i), e.y + 22 * sin(i), i % 2 ? undefined : 4);
    }
    if (k === 'nailTorn') {
      this.jolt = 7;
      this.halt.hold(5);
      for (let i = 0; i < 6; i++) puff(e.x + 20 + 12 * cos(i), e.y + 9 + 12 * sin(i), 3);
    }
    if (k === 'digIn') for (const s of [-8, 0, 8]) puff(e.x + s, this.hero.y + 34);
    if (k === 'close') {
      this.clear.near = 1;
      const a = Math.atan2(this.hero.y + 23 - e.y, this.hero.x - e.x);
      for (let i = 0; i < 3; i++) puff(e.x + cos(a) * (17 + 8 * i), e.y + sin(a) * (17 + 8 * i), 4);
    }
  }
  /** One finger, its point at a place on the skin, pulled out by up. */
  private finger(x: number, y: number, up: number, roll = 0): Mesh {
    const a = roll,
      c = cos(a),
      s = sin(a),
      Y: V3 = add([S[0] * c, S[1] * c, S[2] * c], X, s),
      W: V3 = add([X[0] * c, X[1] * c, X[2] * c], S, -s);
    return {
      mesh: 'digit',
      model: Giant.place(add(this.on(x, y), S, up), W, Y, Z, [SIZE, SIZE, SIZE]),
      tile: 120,
    };
  }
  frame(look: Look, _half: number): Frame {
    const T = THEMES.giant,
      C = colours('giant'),
      t = this.time,
      at = Math.floor(t * look.animFps) / look.animFps,
      h = this.hero,
      r = this.rules,
      cam = this.camera,
      m = this.marks,
      F = this.foeLimbs,
      G = this.gore,
      l: Light[] = [],
      meshes: Mesh[] = [],
      fire = lin(T.blood!),
      flick = 0.85 + 0.15 * sin(t * 9) * sin(t * 5.3),
      wide = this.shot.half > 330,
      reach = this.shot.half * 1.5;
    m.clear();
    G.clear();
    F.n = 0;
    this.clear.begin();
    const g = h.build(this.limbs, 0, 0);
    drawKit(this.kit, this.limbs, m, h.shots, 0, 0, at);
    const sprites = h.sprites(t, 0, 0),
      win = Giant.sunAt(cam),
      tipped = this.scene === 'tip' ? 0 : 1,
      look_ = this.scene === 'top' ? ease(this.since / 2.5) : 0;
    meshes.push(
      Giant.body(0.8),
      ...Giant.head({
        yaw: -0.75,
        pitch: 0.34 + 0.02 * sin(t * 0.45) + 0.1 * look_,
        roll: 0,
        jaw: 0.1 + 0.5 * look_ + 0.25 * (1 - tipped),
        eyes: [1, 1, 1],
        time: t,
      }),
      ...Giant.OTHERS,
    );
    // Near, its side is the one that was made for climbing; the ribs that stand round the whole arm would hang in front of him.
    const arm = Giant.arm(this.pose);
    meshes.push(...(wide || (this.scene === 'tip' && this.since < TIP.slide + 0.3) ? arm : arm.slice(1)));
    const own = (mesh: string, x: number, y: number, z = 0, a = 0, k = 1, more: Partial<Mesh> = {}): Mesh => {
      const c = cos(a) * k,
        s = sin(a) * k,
        [P, Q, N] = this.ax;
      return {
        mesh,
        model: Giant.place(
          this.on(x, y, z),
          add([P[0] * c, P[1] * c, P[2] * c], Q, s),
          add([Q[0] * c, Q[1] * c, Q[2] * c], P, -s),
          [N[0] * k, N[1] * k, N[2] * k],
        ),
        ...more,
      };
    };
    if (this.scene !== 'tip' || this.since > TIP.slide) meshes.push(own('sleeve', 0, 0, 0, 0, 1, { tile: 190 }));
    const near = (y: number) => abs(y - this.cam[1] - 50) < reach;
    for (const p of r.plates) {
      if ((this.scene === 'tip' && this.since < TIP.slide) || p.off > 1.6 || !near(p.y)) continue;
      const u = max(0, p.off),
        name = ['scute-a', 'scute-b', 'scute-c'][p.look];
      meshes.push(
        own(
          name,
          p.x + 50 * u * sin(p.x * 3 + p.y),
          p.y + 60 * u - 420 * u * u,
          90 * min(u, 0.5),
          u * 4 * sin(p.x + p.y * 7),
          1,
          { tile: 260, pale: 0.45 },
        ),
      );
    }
    if (!wide)
      for (const w of r.wounds) {
        if (w.dry || w.t > 13.8 || !near(w.y)) continue;
        meshes.push(
          own('pock', w.x, w.y, 7, w.id * 2.1, min(1, 0.5 + w.t * 4) * (1 - ease((w.t - 12) / 2)), { tile: 60 }),
        );
        const p = r.pour(w);
        if (p) {
          const n = max(1, Math.ceil((p[1] - p[0]) / 42));
          for (let i = 0; i < n; i++) {
            const a = p[1] + ((p[0] - p[1]) * i) / n,
              b = p[1] + ((p[0] - p[1]) * (i + 1)) / n,
              off = (y: number) => 1.6 * sin(y * 0.11 + w.id);
            G.stream(w.x + off(a), a, w.x + off(b), b, POUR.r * (i === n - 1 ? 0.8 : 1), 0.5, w.id);
          }
          G.drop(w.x, p[0], 0, -POUR.speed, POUR.r + 2, w.id);
          if (l.length < 2) {
            const q = this.show(w.x, (p[0] + p[1]) / 2);
            l.push({ at: [q.x, q.y, 60], range: 90, color: fire, k: 1.7 * flick, air: 0.1 });
          }
        }
      }
    // The marks of his own claws.
    if (!wide)
      for (const g of this.gouges)
        if (near(g.y))
          for (const d of [-3, 0, 3])
            F.part([g.x + d, g.y + 3, 1], 0.6, [g.x + d + 6 * sin(g.a), g.y - 5 + abs(d), 1], 0.25, 7);
    // The hand.
    const shades: [V3, number][] = [];
    for (const n of r.nails) {
      if (n.t < 0) continue;
      const u = n.t - n.warn,
        torn = max(0, n.torn),
        up = out(u, n.warn) + 420 * torn * torn,
        shake = r.hurt[n.i] * 2 * sin(t * 90) + (u > -NAIL.lock && u < -0.09 ? 0.9 * sin(t * 70) : 0),
        calm = n.t > 0 && u < -NAIL.lock ? 3 * sin(t * 3 + n.i) : 0,
        f = this.finger(n.x + shake, n.y + calm * 0.5, up + calm, n.drag > 0 && n.drag < DRAG.far ? 0.12 : 0),
        j = r.joint(n),
        live = u < NAIL.hurts || (n.drag >= 0 && u > DRAG.after - 0.25 && n.drag < DRAG.far);
      /* Only as it is drawn back does its point begin to burn. */
      if (live) this.clear.threat(ease(n.t / 0.5) * (0.28 + 0.5 * ease((u + NAIL.lock) / 0.3)), f);
      if (j) {
        const c = add(this.on(n.x, n.y), S, 62 * SIZE);
        f.quick = { at: [[...c, 30]], cold: 0.5, cord: 12 };
      }
      meshes.push(f);
      if (u < 0) shades.push([this.on(n.x, n.y), up]);
      if (n.drag > 0) G.stream(n.x - n.drag, n.y, n.x - 6, n.y, 2.2, 0.2, n.i);
    }
    if (shades.length) {
      /* One finger alone throws the shadow of all of it, several only of their points. It lies where the nail will land. */
      const [[p, up]] = shades,
        k = clamp(1 - up / 330, 0, 1),
        places =
          shades.length > 1 ? shades.map(s => s[0]) : [0, 1, 2, 3].map(i => add(p, [1, 0.3, 0], i * (30 + 0.1 * up)));
      this.clear.shade(places, up, NAIL.r + 7 + 8 * k, 1, [0, 0, 1]);
      this.clear.casts!.light = 0.4;
    }
    this.clear.dim(meshes, ['sleeve', 'scute-a', 'scute-b', 'scute-c', 'pock']);
    // Light: the sun's from behind, a pale one from in front so that skin and bone can be told apart, and the hand's own.
    l.push(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: lin(T.key),
        k: 2.4,
        air: 0.0001,
      },
      { at: [-210, 215, 85], range: 430, color: lin(T.key), k: 0.9, air: 0.0001 },
      { at: [240, 40, 60], range: 380, color: lin(T.fill), k: 1.5, air: 0.02 },
    );
    const k0 = 108 / this.shot.half;
    if (!wide) {
      const q = this.show(h.x - 40, h.y + 90);
      l.push({ at: [q.x, q.y, 150], range: 340, color: lin('#ffdcc4'), k: 1.6, air: 0.005 });
      const n = r.nails.find(n => n.t > 0 && n.t - n.warn < NAIL.hurts);
      if (n) {
        const p = this.show(n.x + 40, n.y + 20);
        l.push({ at: [p.x, p.y, 130], range: 150, color: lin('#ffdcb8'), k: 0.3 * ease(n.t / 0.5), air: 0.01 });
      }
    }
    for (const L of [this.limbs, F]) {
      const d = L.data;
      for (let i = 0; i < L.n * 12; i += 4) {
        if (i % 12 === 8) continue;
        const q = this.show(d[i], d[i + 1], this.deep);
        d[i] = q.x;
        d[i + 1] = q.y;
        d[i + 2] *= q.k;
        d[i + 3] *= q.k;
      }
    }
    const a = m.data;
    for (let i = 0; i < m.n * 8; i += 8) {
      const q = this.show(a[i + 1], a[i + 2]);
      if (a[i] === 3) {
        const e = this.show(a[i + 4], a[i + 5]);
        a[i + 4] = e.x;
        a[i + 5] = e.y;
      }
      a[i + 1] = q.x;
      a[i + 2] = q.y;
      a[i + 3] *= q.k;
    }
    flattenBlood(
      G,
      (x, y) => this.show(x, y),
      () => 0,
    );
    for (const s of sprites) {
      const q = this.show(s.x, s.y, this.deep);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
      s.z *= min(1.4, q.k);
    }
    const eye = this.show(g.slit[0] + h.dir * 9, g.slit[1], this.deep);
    l.unshift(
      ...kitLights(this.kit, h).map(([x, y, range, k, air]): Light => {
        const q = this.show(x, y);
        return { at: [q.x, q.y, 60], range: range * max(0.5, k0), color: lin('#59e6ff'), k, air };
      }),
      {
        at: [eye.x, eye.y, 66],
        range: max(30, (62 + 40 * this.clear.near) * k0),
        color: lin('#59e6ff'),
        k: (0.8 + h.fire * 1.5 + 5 * this.clear.near ** 2) * (k0 < 0.2 ? 2.4 : 1),
        air: k0 < 0.2 ? 1.2 : 0.18,
      },
    );
    if (l.length > 8) l.length = 8;
    const j = this.still ? 0 : this.jolt,
      focus = this.show(h.x, h.y + 24, this.deep);
    return {
      soft: this.soft().map(([x, y, q]) => {
        const p = this.show(x, y);
        return [p.x, p.y, q * p.k];
      }),
      marks: m,
      blood: G,
      ...bombLook(this.kit, h, (x, y) => this.place(x, y), this.still),
      time: t,
      cam: 0,
      ground: -9999,
      pieces: [],
      limbs: this.limbs,
      foes: F,
      sprites,
      lights: l,
      colours: { ...C, win },
      hurt: min(1, this.hurt),
      beat: 0,
      focus: [focus.x, focus.y],
      calm: 0.12,
      ash: 1,
      scene: { casts: this.clear.casts, ...Giant.scene(cam, meshes) },
      fade: clamp(
        max(
          ease(this.dark),
          this.dying ? ease((this.wait - 1.05) / 0.2) : 0,
          this.scene === 'won' ? 1 : this.scene === 'top' ? ease((this.since - LAST + 0.7) / 0.6) : 0,
        ),
        0,
        1,
      ),
      shake: [sin(t * 91) * j, cos(t * 73) * j * 0.6],
    };
  }
}
