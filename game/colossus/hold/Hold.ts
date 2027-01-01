// The hold, first part of a new battle with the head: the giant itself is the ground. One hand holds its halo up, he climbs its fingers, cuts the cord of each, and when the last lets go the halo goes over.
// Rules are in rules.ts, the places of the hand in draw.ts. This joins them to the hero, moves the camera and lights it. It stands beside today's fight (CrownFight.ts) and changes nothing there.
import type { World } from '../../../engine/core/Stage';
import type { Mesh } from '../../../engine/renderer/Deep';
import type { Frame, Light, Omen, Sky } from '../../../engine/renderer/Renderer';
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
import { Camera, NEAR, add, cross, mixShot, onHalo, sub, unit, type Shot, type Spot, type V3 } from '../space';
import { FILES, HAND, hand, halo, type Held } from './draw';
import { BLOW, Hold as Rules, OTHER, RUN, SHAKE, type Finger } from './rules';
import { DEEP, JOINT, REACH, SPLAY } from './shape';
export { FILES } from './draw';
const { sin, cos, max, min, abs, sign, exp, PI } = Math;
/** The sounds it borrows for now. */
export const SOUND: Record<string, string> = {
  nailShake: 'bone',
  nailDraw: 'handRise',
  nailIn: 'fingerStab',
  nailFlesh: 'fingerStab',
  nailBack: 'clawBite',
  collarBreak: 'boneOut',
  clank: 'boneChip',
  cordHit: 'fingerCut',
  cordCut: 'fingerCut',
  cordTaut: 'armFlex',
  hold: 'climbHold',
  pour: 'vesselSpit',
  bloodLands: 'vesselSpit',
  lurch: 'worldTurn',
  tips: 'standUp',
  slams: 'rubble',
  quiet: 'stands',
  digIn: 'clawBite',
};
/** Heard only by the picture. */
const MUTE = new Set(['nailCome', 'close', 'thud']);
/** In seconds since the last cord: the hand opens, the halo goes over, it jams against the giant, the picture goes. */
export const LOOSE = { open: 0.5, tip: 2, slam: 3.75, end: 7.4 };
/** In seconds: how long the first look at it takes. */
const COME = 4.2;
const SHOT: Shot = {
    half: NEAR.half,
    x: 0,
    y: 86,
    yaw: 0,
    pitch: 0.17,
    roll: 0,
  },
  FIRST: Shot = { half: 430, x: 40, y: 150, yaw: 0.2, pitch: 0.05, roll: 0 };
type Scene = 'come' | 'fight' | 'loose' | 'won';
export class Hold implements World {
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
  scene: Scene = 'come';
  since = 0;
  rules: Rules;
  readonly camera = new Camera();
  private shot: Shot = FIRST;
  private cam: [number, number] = [-120, 0];
  private events: Event[] = [];
  private field: Field;
  private target: Target;
  private halt = new Halt();
  private clear = new Clear();
  private limbs = new Limbs();
  private foeLimbs = new Limbs();
  private marks = new Marks(300);
  private gore = new Blood(320);
  private gouges: { f: number; x: number; y: number; a: number }[] = [];
  private stepped = 0;
  private side = 0;
  private was = 0;
  private held = true;
  private dark = 1;
  private hurt = 0;
  private jolt = 0;
  private roll = 0;
  private wait = 0;
  /** How the halo hung, and where he was, when the last finger let go. */
  private left: [number, number, number] = [0, 0, 0];
  /** Seconds since a cord was cut, and where. */
  private flash: { t: number; x: number; y: number } = { t: 9, x: 0, y: 0 };
  constructor(
    readonly level: Level = 'normal',
    from: { cut?: number[]; film?: boolean; seed?: number } = {},
  ) {
    this.health = this.max;
    const h = this.hero,
      w = this;
    this.rules = new Rules(level, from.cut);
    this.kit = new Arsenal(h, from.seed);
    h.sight = 330;
    h.claws = true;
    h.bounds = [-REACH - 30, REACH + 30];
    h.grip = (x, y) => (this.scene === 'fight' && this.rules.soft(x, y) ? 'wall' : null);
    h.floor = (x, y) => this.rules.floor(x, y, h.on === 'wall');
    this.field = {
      hero: h,
      events: this.events,
      floor: (x, y) => this.rules.floor(x, y),
      drops: false,
      get live() {
        return w.scene === 'fight';
      },
      blast: () => {},
      nuke: () => {
        this.jolt = 6;
        this.rules.runs = [];
      },
    };
    this.target = {
      feet: h,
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
    this.start();
    if (!from.film) {
      this.scene = 'fight';
      this.shot = SHOT;
    }
    this.look();
  }
  private start() {
    const h = this.hero,
      /* on the side that hangs lowest nobody starts under a stump */ x = -REACH + 52;
    h.flung = false;
    h.shots = [];
    h.rise(x, this.rules.top(x));
    h.grounded = true;
    h.on = null;
    h.dir = 1;
    h.safe = 1;
    this.was = this.rules.top(x);
    this.cam = [x * 0.5, 0];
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
    return this.scene === 'loose' || this.scene === 'won';
  }
  get song(): 'boss' | null {
    return this.scene === 'fight' ? 'boss' : null;
  }
  get checkpoint() {
    return this.rules.cuts;
  }
  get ear() {
    return this.hero.x;
  }
  soft(): [number, number, number][] {
    return this.scene === 'fight' ? this.rules.left.flatMap(f => this.rules.cord(f)) : [];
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
  private on(x: number, y: number, z = 0): V3 {
    const q = onHalo(x);
    return add(add(q.p, q.u, y), q.n, z);
  }
  private show(x: number, y: number, z = 0) {
    return this.camera.see(this.on(x, y, z));
  }
  private flatAt([px, py]: [number, number]): [number, number] {
    let x = this.cam[0],
      y = 90;
    for (let i = 0; i < 7; i++) {
      const s = this.show(x, y);
      if (s.k <= 0) break;
      const c = cos(this.roll),
        n = sin(this.roll),
        dx = (px - s.x) / s.k,
        dy = (py - s.y) / s.k;
      x += dx * c - dy * n;
      y += dy * c + dx * n;
    }
    return [x, y];
  }
  private say(kind: string, x = this.hero.x, y = this.hero.y + 20) {
    this.events.push({ kind, x, y });
  }
  private blow(from: number, what = 'Something') {
    if (this.scene !== 'fight' || !this.hero.hit(from, this.cheats.immune)) return false;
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
  /** What he stands or hangs on moves with the halo: he goes with it. */
  private ride() {
    const h = this.hero,
      now = this.rules.top(h.x);
    if (h.on === 'wall' || (h.grounded && h.y > this.was + 30)) h.y += now - this.was;
    else if (h.grounded && abs(h.y - this.was) < 6) h.y = now;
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
    this.flash.t += dt;
    this.clear.step(dt);
    h.prey = this.soft();
    if (this.scene === 'come') {
      if (keys.jump && !this.held) this.since = max(this.since, COME - 0.5);
      if (this.since - dt < 0.9 && this.since >= 0.9) this.say('giantGroan');
      if (this.since >= COME) {
        this.scene = 'fight';
        this.since = 0;
      }
      h.update(dt, {}, max(half, 300), this.time);
    } else if (this.scene === 'loose') this.goes(dt);
    else if (this.scene === 'fight') {
      this.was = r.top(h.x);
      r.step(dt, this.target, !this.dying, this.events);
      this.ride();
      h.update(dt, keys, max(half, 300), this.time);
      this.holds(dt);
      if (r.loose >= 0) {
        this.scene = 'loose';
        this.since = 0;
        h.shots = [];
        this.left = [r.slope, r.at, h.x];
        this.say('quiet');
      }
    }
    this.held = !!keys.jump;
    this.kit.step(dt, this.scene === 'fight' ? keys : {}, this.field);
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
      this.start();
      this.shot = SHOT;
      this.dark = 1;
      this.say('respawn');
      this.heard.push(...this.events.splice(0));
    }
  }
  /** His claws leave marks. Whoever falls past the halo is caught by nothing. */
  private holds(dt: number) {
    const h = this.hero;
    if (h.on === 'wall') {
      const f = this.rules.left.find(f => abs(f.x - h.x) < 24);
      if (f && (this.stepped += Math.hypot(h.vx, h.vy) * dt) > 13) {
        this.stepped = 0;
        this.side = 1 - this.side;
        this.gouges.push({
          f: f.i,
          x: h.x - f.x + (this.side ? 5 : -5),
          y: h.y - this.rules.top(f.x) + 33 + 3 * this.side,
          a: this.side ? 0.25 : -0.25,
        });
        if (this.gouges.length > 60) this.gouges.shift();
        this.say('hold');
      }
    } else if (!this.dying && h.y < this.rules.top(h.x) - 130) {
      h.safe = 0;
      this.lose('Fell from the halo');
      if (this.health > 0) {
        const x = sign(h.x) * (REACH - 60);
        h.rise(x, this.rules.top(x) + 4);
        h.safe = 1.4;
      }
    }
  }
  /** The last finger has let go. Nothing happens; then everything does. */
  private goes(dt: number) {
    const h = this.hero,
      r = this.rules,
      t = this.since,
      now = (at: number) => t >= at && t - dt < at,
      [slope, at, x0] = this.left,
      dir = -sign(slope || -x0) || 1;
    if (now(LOOSE.tip)) {
      this.say('tips');
      this.jolt = 9;
    }
    if (now(LOOSE.slam)) {
      this.say('slams');
      this.say('giantScream');
      this.jolt = 16;
      this.halt.hold(6);
    }
    const u = clamp((t - LOOSE.tip) / (LOOSE.slam - LOOSE.tip), 0, 1),
      v = max(0, t - LOOSE.slam),
      level = slope * (1 - ease(t / LOOSE.tip)),
      over = u ** 2.3 - 0.07 * sin(v * 9) * exp(-v * 3.2) * +(v > 0);
    r.slope = level - dir * 0.86 * over;
    r.at = at * (1 - ease(t / LOOSE.tip));
    /* He drops on to it while it is quiet, and slides with it until his claws hold. */
    const x1 = dir * (REACH - 26),
      k = ease((t - LOOSE.tip - 0.35) / 1.1);
    if (t < LOOSE.tip) {
      h.flung = false;
      h.y = max(h.y, r.top(h.x));
      h.update(dt, {}, 300, this.time);
    } else {
      h.x = x0 + (x1 - x0) * k ** 1.5;
      h.y = r.top(h.x);
      h.vx = h.vy = 0;
      h.grounded = false;
      h.flung = k > 0.02 && k < 0.98;
      if (h.flung) h.update(dt, {}, 300, this.time);
      else if (k >= 0.98) h.on = 'wall';
      if (h.flung) {
        h.x = x0 + (x1 - x0) * k ** 1.5;
        h.y = r.top(h.x) + 26 * sin(k * PI);
      }
    }
    if (t > LOOSE.end) this.scene = 'won';
  }
  private follow(dt: number) {
    const h = this.hero,
      t = this.since;
    if (this.scene === 'come') {
      this.shot = mixShot(FIRST, SHOT, ease((t - 1.5) / (COME - 1.6)));
      this.cam = [h.x * 0.5, 0];
      return;
    }
    if (this.scene === 'fight') {
      const up = max(0, h.y - 46);
      this.cam[0] += (h.x * 0.55 - this.cam[0]) * min(1, dt * 3.4);
      this.cam[1] += (up * 0.68 - this.cam[1]) * min(1, dt * 3);
      const sway: Shot = {
        ...SHOT,
        yaw: this.still ? 0 : 0.03 * sin(this.time * 0.21),
      };
      this.shot = mixShot(this.shot, sway, min(1, dt * 3));
      this.roll += (0.42 * Math.atan(this.rules.slope) - this.roll) * min(1, dt * 6);
      return;
    }
    const d = -sign(this.left[0] || 1),
      away: Shot = {
        half: 690 - 110 * ease((t - LOOSE.slam) / 3),
        x: 60 * d,
        y: 70,
        yaw: -0.12 * d,
        pitch: -0.2,
        roll: 0,
      },
      hush: Shot = { ...SHOT, half: 150, y: 96 };
    this.shot =
      t < LOOSE.tip
        ? mixShot(SHOT, hush, ease(t / LOOSE.tip))
        : mixShot(hush, away, ease((t - LOOSE.tip) / (LOOSE.slam - LOOSE.tip + 0.5)));
    this.cam[0] *= 1 - min(1, dt * 1.2);
    this.cam[1] *= 1 - min(1, dt * 2);
    this.roll *= 1 - min(1, dt * 2);
  }
  private look() {
    const q = onHalo(this.cam[0]),
      at: Spot = { ...q, p: add(q.p, q.u, this.cam[1]) };
    this.camera.aim(at, { ...this.shot, roll: this.shot.roll + this.roll }, 16 / 9);
  }
  /** How the hand is held. It settles on the halo as he comes, and sinks out of sight when it has let go. */
  private hold(): Held {
    const t = this.since;
    if (this.scene !== 'loose' && this.scene !== 'won') return { by: [0, 1.2 * sin(this.time * 0.8), 0], tip: 0 };
    const k = ease((t - LOOSE.open) / 1.6),
      f = max(0, t - LOOSE.tip);
    return {
      by: [-60 * f, -40 * k - 420 * f * f, 30 * k + 160 * f],
      tip: -0.14 * k - 0.35 * f,
    };
  }
  private react(e: Event) {
    const k = e.kind,
      puff = (x: number, y: number, c?: 1 | 2 | 3 | 4) => {
        const p = this.show(x, y);
        if (p.k > 0.3) this.onHit(p.x, p.y, c);
      },
      ring = (n: number, r: number, c?: 1 | 2 | 3 | 4) => {
        for (let i = 0; i < n; i++) puff(e.x + r * cos((i * 2 * PI) / n + n), e.y + r * sin((i * 2 * PI) / n + n), c);
      };
    if (k === 'hit') puff(e.x, e.y, 1);
    if (k === 'clank') puff(e.x, e.y, 4);
    if (k === 'hurt') puff(e.x, e.y);
    if (k === 'nailIn') {
      this.jolt = max(this.jolt, 4.5);
      ring(3, 11);
    }
    if (k === 'nailFlesh') {
      this.jolt = max(this.jolt, 4);
      ring(3, 9, 3);
    }
    if (k === 'nailBack') this.jolt = max(this.jolt, 2);
    if (k === 'collarBreak') {
      this.jolt = max(this.jolt, 7);
      this.halt.hold(4);
      ring(6, 24, 4);
    }
    if (k === 'cordHit') {
      this.jolt = max(this.jolt, 7);
      this.halt.hold(4);
      ring(5, 14, 3);
    }
    if (k === 'cordCut') {
      this.jolt = 11;
      this.halt.hold(9);
      this.flash = { t: 0, x: e.x, y: e.y };
      ring(8, 16, 3);
      this.say('lurch', e.x, 0);
      this.say('giantGroan');
    }
    if (k === 'bloodLands') ring(3, 10, 3);
    if (k === 'close') {
      this.clear.near = 1;
      const a = Math.atan2(this.hero.y + 23 - e.y, this.hero.x - e.x);
      for (let i = 0; i < 3; i++) puff(e.x + cos(a) * (17 + 8 * i), e.y + sin(a) * (17 + 8 * i), 4);
    }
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
      end = this.scene === 'loose' || this.scene === 'won',
      wide = this.shot.half > 330;
    m.clear();
    G.clear();
    F.n = 0;
    this.clear.begin();
    const g = h.build(this.limbs, 0, 0);
    drawKit(this.kit, this.limbs, m, h.shots, 0, 0, at);
    const sprites = h.sprites(t, 0, 0),
      win = Giant.sunAt(cam),
      e = this.since,
      roar = end ? ease((e - LOOSE.slam + 0.15) / 0.4) : 0,
      pain = exp(-this.flash.t * 1.6) * +(this.flash.t < 6),
      stir = end ? ease((e - LOOSE.tip) / 1) : 0;
    /* Its own face fills the sky behind the hand, at its real size. It follows him with its eyes, and every cut makes it throw its head. */
    const face: Giant.Head = {
      yaw: 0.05 * sin(t * 0.37) + 0.1 * clamp(h.x / REACH, -1, 1) * (1 - stir),
      pitch: 0.13 + 0.02 * sin(t * 0.6) - 0.16 * pain - 0.24 * roar,
      roll: 0.03 * sin(t * 0.5) + 0.07 * pain * sin(t * 15),
      jaw: 0.12 + 0.05 * sin(t * 0.8) + 0.5 * pain + 0.95 * roar,
      eyes: [0.55, 0.55, 0.4].map(v => v * (1 - 0.5 * pain) + 0.6 * roar) as [number, number, number],
      push: -190 + 120 * stir,
      time: t,
    };
    const grip = this.hold(),
      H = hand(r, t, grip),
      skull = Giant.head(face, 0.5 + 0.5 * roar);
    for (const q of skull) if (!end) q.dim = 0.62;
    meshes.push(...skull, ...Giant.OTHERS, Giant.body(0.8 + roar));
    if (wide) meshes.push(...Giant.arm({ fore: 0.2, elbow: 0.3 }));
    meshes.push(...H.meshes, ...halo(r, x => (end && e < LOOSE.tip ? 0.9 * sin(t * 50 + x) * ease((e - 1) / 1) : 0)));
    // What threatens him.
    const shades: [V3, number, number][] = [];
    for (const f of r.left) {
      const q = H.fingers[f.i];
      if (!q || f.t < SHAKE) continue;
      const u = f.t - f.warn;
      if (u < BLOW.hurts) {
        this.clear.threat(ease((f.t - SHAKE) / 0.4) * (0.35 + 0.5 * ease((u + BLOW.lock) / 0.3)), q);
        shades.push([this.on(f.tx, f.ty), max(0, 190 * (1 - ease((u + 0.1) / 0.1))), f.ty - r.top(f.tx)]);
      }
    }
    for (const n of r.nails) {
      if (n.t < 0) continue;
      const u = n.t - n.warn,
        come = 1 - ease(n.t / 0.6),
        back = ease((u - OTHER.stuck) / 0.6),
        up =
          u < 0
            ? (64 + 260 * come + 44 * ease((u + BLOW.lock) / 0.34)) * (1 - clamp((u + 0.09) / 0.09, 0, 1) ** 2)
            : 330 * back ** 1.5,
        q: Mesh = this.other(n.x, n.y, up, n.i);
      if (u < BLOW.hurts) {
        this.clear.threat(ease(n.t / 0.5) * (0.35 + 0.5 * ease((u + BLOW.lock) / 0.3)), q);
        shades.push([this.on(n.x, n.y), up, n.y - r.top(n.x)]);
      }
      meshes.push(q);
    }
    if (shades.length) {
      const [p, up, high] = shades[0];
      this.clear.shade([p], up, BLOW.r + 6, 1, high > 20 ? [0, 0, 1] : [0, 1, 0]);
    }
    this.clear.dim(meshes, ['halo', 'finger', 'bridge', 'collar-l', 'collar-r', 'cord', 'cord-back', 'stump']);
    // Blood.
    for (const f of r.fingers) {
      if (f.off < 0 || wide) continue;
      const c = this.stump(f, grip),
        drip = (t * 0.7 + f.i * 0.37) % 1,
        fresh = exp(-f.off * 1.1);
      G.drop(c[0] + 3, c[1] - 6 - 90 * drip * drip, 0, -50 - 140 * drip, 2.6, f.i * 5);
      if (fresh > 0.05 && f.off > 0.12)
        for (let i = 0; i < 5; i++) {
          const u = (t * 2.1 + i * 0.2) % 1;
          G.drop(
            c[0] + (i - 2) * 26 * u,
            c[1] + 90 * u * fresh - 150 * u * u,
            (i - 2) * 30,
            90 - 300 * u,
            (2 + 3.4 * fresh) * (1 - 0.4 * u),
            i + f.i * 7,
          );
        }
      if (l.length < 2) {
        const q = this.show(c[0], c[1]);
        l.push({
          at: [q.x, q.y, 20],
          range: 74,
          color: fire,
          k: (0.8 + 3 * fresh) * flick,
          air: 0.1,
        });
      }
    }
    for (const q of r.runs) {
      if (q.t < 0) {
        /* up out of the stump, over, and down where it will run from */
        const f = r.fingers.find(f => f.x === q.from)!,
          c = this.stump(f, grip),
          u = 1 + q.t / RUN.rise,
          p = (v: number): [number, number] => [
            c[0] + (q.x - c[0]) * v,
            c[1] + (r.top(q.x) - c[1]) * v + 300 * v * (1 - v),
          ];
        for (let i = 0; i < 5; i++) {
          const v = u * 1.12 - i * 0.055;
          if (v <= 0 || v > 1) continue;
          const [x, y] = p(v),
            [x2, y2] = p(min(1, v + 0.03));
          G.drop(x, y, (x2 - x) * 30, (y2 - y) * 30, RUN.r * (1 - 0.13 * i), q.id * 3 + i);
        }
        continue;
      }
      const k = r.heat(q),
        tail = q.x - q.dir * RUN.long;
      G.pool(
        min(q.x, tail) - 30,
        max(q.x, tail) + 10,
        -2,
        x => {
          const d = (q.x - x) * q.dir;
          return d < -6 ? 0 : r.top(x) + 2 + (RUN.high - 4) * k * max(0, 1 - max(0, d) / (RUN.long + 20));
        },
        6,
        true,
      );
      G.wave(q.x - q.dir * 12, r.top(q.x) - 3, 15, (RUN.high + 7) * k, q.dir, q.id);
      const s = this.show(q.x, r.top(q.x) + 10);
      if (l.length < 4)
        l.push({
          at: [s.x, s.y, 62],
          range: 80,
          color: fire,
          k: 1.6 * k * flick,
          air: 0.16,
        });
    }
    // A cord that parts: a whip of light, and its two ends.
    if (this.flash.t < 0.5) {
      const u = this.flash.t,
        k = 1 - u / 0.5,
        { x, y } = this.flash;
      /* one end is thrown up and over, the other drops down the finger */
      for (const [s, turn, bend, n] of [
        [-1, 1.25, -0.24, 10],
        [1, -0.25, -0.13, 7],
      ]) {
        let [px, py] = [x + s * (3 + 74 * u), y + 5 + (s < 0 ? 66 * u - 150 * u * u : -40 * u - 190 * u * u)],
          a = turn - 1.5 * u;
        for (let i = 0; i < n; i++) {
          const nx = px + s * 7 * cos(a),
            ny = py + 7 * sin(a);
          G.stream(px, py, nx, ny, 2.8 * k * (1 - i / (n + 2)), 0, s + 2);
          [px, py] = [nx, ny];
          a += bend * (1 + u) + 0.12 * sin(i * 1.9 + s);
        }
      }
      const q = this.show(x, y);
      l.unshift({
        at: [q.x, q.y, 80],
        range: 300 * (0.5 + u),
        color: lin('#ffb070'),
        k: 7 * k * k,
        air: 0.25 * k,
      });
    }
    // The marks of his own claws, on the finger they are in.
    if (!wide)
      for (const q of this.gouges) {
        const f = r.fingers[q.f];
        if (!r.holds(f)) continue;
        const b = r.top(f.x),
          x = f.x + q.x,
          y = b + q.y;
        for (const d of [-3, 0, 3]) F.part([x + d, y + 3, 1], 0.6, [x + d + 6 * sin(q.a), y - 5 + abs(d), 1], 0.25, 7);
      }
    // Light. The furnace in its throat lights the hand from below and behind, a pale one from above in front tells skin from bone.
    const k0 = 108 / this.shot.half,
      q0 = this.show(h.x * 0.4, 190);
    l.push(
      {
        at: [clamp(win[0], -190, 190), clamp(win[1], 40, 260), -200],
        range: 640,
        color: lin(T.key),
        k: 2.2,
        air: 0.0001,
      },
      {
        at: [-190, 235, 150],
        range: 420,
        color: lin('#ecd8cc'),
        k: 2.9,
        air: 0.005,
      },
      { at: [230, 60, 60], range: 360, color: lin(T.fill), k: 1.5, air: 0.02 },
      {
        at: [q0.x + 20, q0.y, 130],
        range: 260,
        color: lin('#ffdcc4'),
        k: wide ? 0 : 2,
        air: 0.005,
      },
      Giant.breath(cam, face, 0.5 + 2 * roar, t),
    );
    for (const L of [this.limbs, F]) {
      const d = L.data;
      for (let i = 0; i < L.n * 12; i += 4) {
        if (i % 12 === 8) continue;
        const q = this.show(d[i], d[i + 1]);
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
      x => Math.atan(r.steep(x)) - this.roll,
    );
    for (const s of sprites) {
      const q = this.show(s.x, s.y);
      s.x = q.x;
      s.y = q.y;
      s.scale *= q.k;
      s.z *= min(1.4, q.k);
    }
    const eye = this.show(g.slit[0] + h.dir * 9, g.slit[1]);
    l.unshift(
      ...kitLights(this.kit, h).map(([x, y, range, k, air]): Light => {
        const q = this.show(x, y);
        return {
          at: [q.x, q.y, 60],
          range: range * max(0.5, k0),
          color: lin('#59e6ff'),
          k,
          air,
        };
      }),
      {
        at: [eye.x, eye.y, 66],
        range: max(30, (62 + 40 * this.clear.near) * k0),
        color: lin('#59e6ff'),
        k: (0.8 + 5 * this.clear.near ** 2) * (k0 < 0.2 ? 2.4 : 1),
        air: k0 < 0.2 ? 0.7 : 0.18,
      },
    );
    if (l.length > 8) l.length = 8;
    const j = this.still ? 0 : this.jolt,
      focus = this.show(h.x, h.y + 24);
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
          this.scene === 'won' ? 1 : end ? ease((e - LOOSE.end + 0.9) / 0.8) : 0,
        ),
        0,
        1,
      ),
      omen: end && e > LOOSE.open ? this.gasp(e, cam.see(Giant.onHead(face, [0, -290, 330])), fire) : undefined,
      waves:
        end && e > LOOSE.slam && !this.still
          ? [0, 0.16].map(late => {
              const u = max(0, e - LOOSE.slam - late),
                q = cam.see(Giant.onHead(face, [0, -290, 330]));
              return {
                x: q.x,
                y: q.y,
                radius: 20 + 420 * u,
                push: 13 * exp(-u * 2.2) * min(1, u * 12),
              };
            })
          : undefined,
      shake: [sin(t * 91) * j, cos(t * 73) * j * 0.6],
    };
  }
  /** It draws breath, and every light there is goes with it, the sun's too. Then the halo strikes it, and all of it comes back at once out of its throat. */
  private gasp(t: number, mouth: { x: number; y: number; k: number }, hot: number[]): Omen {
    const u = t - LOOSE.slam,
      soft = this.still,
      dark =
        ease((t - LOOSE.open) / (LOOSE.tip - LOOSE.open)) * (u < 0 ? 0.9 : 0.9 * (1 - ease(u / (soft ? 1.6 : 0.7))));
    return {
      kind: 'drink',
      at: [mouth.x, mouth.y],
      hot,
      k: [dark, 0, u < 0 || soft ? -1 : 760 * u * (0.6 + 0.3 * u), soft ? 1 : 0],
      m: [0, 1.5 * exp(-max(0, u) * 0.9), 1, u < 0 ? 0 : soft ? 0.25 * ease(u) * exp(-u) : 1.3 * exp(-u * 2.2)],
    };
  }
  /** Where a stump is, on the flat road: what bleeds from it is drawn there. */
  private stump(f: Finger, g: Held): [number, number] {
    const p = add(add(HAND, [f.x * (1 - SPLAY), JOINT[0], DEEP + JOINT[1] + 34]), g.by),
      q = this.camera.see(p),
      [x, y] = this.flatAt([q.x, q.y]);
    return [x, y];
  }
  /** A nail of the other hand. It comes in from the right, over the top of everything. */
  private other(x: number, y: number, up: number, i: number): Mesh {
    const q = onHalo(x),
      p = add(add(q.p, q.u, y), q.n, 2),
      S = unit([0.5 + 0.08 * i, 0.72, 0.46]),
      X = unit(sub([1, 0.2, -0.2], [S[0] * 0.5, S[1] * 0.5, S[2] * 0.5])),
      Z = unit(cross(X, S)),
      W = cross(S, Z);
    return {
      mesh: 'digit',
      model: Giant.place(add(p, S, up), W, S, Z, [0.85, 0.85, 0.85]),
      tile: 120,
    };
  }
}
