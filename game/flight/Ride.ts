// The flight as a World: runs the rules, keeps the camera still and draws. The rules are in Flight.ts, what things look like in draw.ts.
import type { World } from '../../engine/core/Stage';
import type { Look } from '../../engine/renderer/settings';
import type { Frame, Light, Sky } from '../../engine/renderer/Renderer';
import { Arsenal } from '../Arsenal';
import { FAIR, type Cheats } from '../admin/cheats';
import { clamp, ease, type Event, type Level } from '../combat';
import { Halt } from '../halt';
import { colours } from '../Encounter';
import { THEMES, lin } from '../levels/themes';
import { Marks } from '../Marks';
import { Hero, type Keys } from '../player/Hero';
import { Limbs } from '../player/Limbs';
import { BIKE, HALF, LEGS, TIP, begin, lives, own, step, type Flight } from './Flight';
import { FILES, camera, rider, shaft, star, type Lean } from './draw';
const { sin, cos, PI, abs, hypot, max, min, atan2 } = Math;
/** Rules to stage. */
const K = 108 / HALF;
const near = (a: number, b: number, k: number) => a + atan2(sin(b - a), cos(b - a)) * k;
/** The sounds it borrows for now. */
export const SOUND: Record<string, string> = {
  crush: 'collapse',
  burst: 'lungThrow',
  hurl: 'scatter',
  catch: 'clotHit',
  tips: 'giantGroan',
  landed: 'handSlap',
  struck: 'handSlap',
  leg: 'checkpoint',
  censerOpen: 'warnSpit',
  mawOpen: 'enemyOpen',
  censerFire: 'enemyShot',
  mawFire: 'coal',
  passed: 'gullet',
  out: 'won',
};
/** Seconds from his death to the next try, and from the end to the last picture. */
const AGAIN = 1.3,
  FINALE = 2.2;
export class Ride implements World {
  time = 0;
  pointer: [number, number] | null = null;
  onHit: (x: number, y: number, cold?: 1 | 2 | 3 | 4) => void = () => {};
  readonly places = ['hide'];
  readonly meshes = FILES;
  readonly skies: Sky[] = ['shaft'];
  /** Only so that the page can ask about his breath and his weapons, as everywhere else. */
  hero = new Hero();
  readonly kit: Arsenal;
  cheats: Cheats = FAIR;
  still = false;
  f: Flight;
  health: number;
  deaths = 0;
  seconds = 0;
  heard: Event[] = [];
  readonly boss = null;
  /** Seconds since the end. */
  ending = 0;
  private halt = new Halt();
  private dead = 0;
  private shake = 0;
  private hurt = 0;
  private dark = 1;
  private lean: Lean = { tilt: PI / 2, aim: PI / 2, lag: 0 };
  private was = 0;
  private held = false;
  private limbs = new Limbs();
  private marks = new Marks(8);
  private embers = new Float32Array(256 * 8);
  private waves: { x: number; y: number; t: number; k: number }[] = [];
  constructor(
    readonly level: Level = 'normal',
    private seed = 1,
    leg = 0,
  ) {
    this.kit = new Arsenal(this.hero, seed);
    this.health = this.max;
    this.f = begin(level, leg, seed);
    this.settle();
  }
  get max() {
    return lives(this.level);
  }
  get finished() {
    return this.ending > FINALE;
  }
  get ear() {
    return this.f.x;
  }
  get dying() {
    return this.dead > 0;
  }
  get checkpoint() {
    return this.f.leg;
  }
  private settle() {
    this.lean = { tilt: this.f.way, aim: this.f.way, lag: 0 };
    this.was = this.f.way;
  }
  aim([x, y]: [number, number]): [number, number] {
    return [x / K - this.f.x, (y - 108) / K - this.f.y];
  }
  step(dt: number, keys: Keys, _half: number) {
    const go = this.halt.pass(keys);
    if (!go) return;
    keys = go;
    this.time += dt;
    this.dark = max(0, this.dark - dt * 1.6);
    this.hurt = max(0, this.hurt - dt * 3);
    this.shake *= 1 - 6 * dt;
    for (const w of this.waves) w.t += dt;
    this.waves = this.waves.filter(w => w.t < 0.7);
    if (this.dead) {
      this.dead += dt;
      if (this.dead > AGAIN) {
        this.dead = 0;
        this.health = this.max;
        this.f = begin(this.level, this.f.leg, (this.seed += 1));
        this.dark = 1;
        this.settle();
        this.heard.push({ kind: 'respawn', x: 0, y: 0 });
      }
      return;
    }
    if (this.f.done) {
      this.ending += dt;
      return;
    }
    this.seconds += dt;
    const f = this.f,
      asked = !!keys.jump && !this.held;
    this.held = !!keys.jump;
    if (asked && f.spent) this.hero.refused = 0.3;
    else this.hero.refused = max(0, this.hero.refused - dt);
    step(f, keys, dt);
    this.hero.stamina = f.breath;
    this.hero.winded = f.spent;
    for (const e of f.events) {
      const X = e.x * K,
        Y = 108 + e.y * K;
      if (e.kind === 'hit') this.onHit(X, Y, 1);
      if (e.kind === 'blocked') this.onHit(X, Y, 1);
      if (e.kind === 'enemyDie') this.onHit(X, Y, 4);
      if (e.kind === 'burst') this.waves.push({ x: e.x, y: e.y, t: 0, k: e.level ?? 1 });
      if (e.kind === 'struck') this.shake = 4;
      if (e.kind === 'landed') {
        this.shake = 6;
        this.halt.hold(4);
      }
      this.heard.push({ ...e, x: X });
    }
    if (this.heard.length > 200) this.heard.splice(0, 100);
    if (f.hit) {
      this.cheats.struck?.(f.hit, f.x * K, f.y * K);
      this.hurt = 1;
      this.shake = 5;
      this.halt.hold(5);
      this.heard.push({ kind: 'hurt', x: f.x, y: f.y });
      if (!this.cheats.immune && --this.health <= 0) {
        this.deaths++;
        this.dead = dt;
        this.heard.push({ kind: 'death', x: f.x, y: f.y });
        this.onHit(f.x * K, 108 + f.y * K, 1);
      }
    }
    // The bike points where the shaft goes, and leans into what he asks of it.
    const turning = (f.way - this.was) / dt;
    this.was = f.way;
    const [, w] = own(f, f.vx, f.vy),
      L = this.lean,
      goal = f.way + clamp(w / BIKE.fast, -1, 1) * (f.was ? 0.5 : 0.26);
    L.tilt = near(L.tilt, goal, min(1, dt * 11));
    L.aim = near(L.aim, atan2(f.aim[1], f.aim[0]), min(1, dt * 30));
    L.lag += (clamp(turning * 0.32, -0.7, 0.7) - L.lag) * min(1, dt * 2.4);
  }
  /** For admin mode. */
  place(x: number, y: number): [number, number] {
    return [x * K, 108 + y * K];
  }
  frame(_look: Look, half: number): Frame {
    const f = this.f,
      C = colours('shaft'),
      T = THEMES.shaft,
      c = camera(half),
      S = (x: number, y: number): [number, number] => [x * K, 108 + y * K],
      [hx, hy] = S(f.x, f.y),
      [sx, sy] = S(...star(f, this.lean)),
      crushed = clamp((1 - f.size) / (1 - BIKE.tiny), 0, 1),
      gone = this.dead > 0,
      pulse = 0.85 + 0.15 * sin(this.time * 11);
    const r = this.limbs,
      D = this.embers,
      m = this.marks;
    r.n = 0;
    m.clear();
    let n = 0;
    const ember = (x: number, y: number, size: number, a: number, kind: number, seed: number) => {
      if (n < 256) {
        const [X, Y] = S(x, y);
        D.set([X, Y, size, a, 1, kind, seed, 0], n++ * 8);
      }
    };
    for (const b of f.bolts) {
      const [X, Y] = S(b.x, b.y),
        v = hypot(b.vx, b.vy),
        x = b.vx / v,
        y = b.vy / v;
      if (b.star) ember(b.x, b.y, 5.5, atan2(y, x), 2, b.t);
      else r.part([X, Y, 52], 1.25, [X - x * 10, Y - y * 10, 50], 0.2, 6, 0, 1);
    }
    for (const s of f.shots) ember(s.x, s.y, s.heavy ? 5.4 : 4.6, atan2(s.vy, s.vx), s.heavy ? 1 : 0, s.seed);
    for (const q of f.caught) ember(f.x + cos(q.a) * q.r, f.y + sin(q.a) * q.r, 3.4, q.a + PI / 2, 2, q.seed);
    const l: Light[] = [],
      light = (x: number, y: number, z: number, range: number, color: string, k: number, air: number) => {
        if (l.length < 8) l.push({ at: [x, y, z], range, color: lin(color), k, air });
      };
    light(-70, 250, 60, 460, T.key, 1.5, 0.0001);
    light(90, -60, -40, 300, T.fill, 1.1, 0.03);
    if (!gone) {
      light(
        sx,
        sy,
        34,
        74 + 46 * crushed + 90 * max(0, 1 - f.burst / 0.3),
        '#59e6ff',
        1.2 + 1.5 * crushed + 4 * max(0, 1 - f.burst / 0.25),
        0.2,
      );
    }
    for (const q of [...f.foes]
      .filter(q => q.open > 0 || q.kind === 'moth')
      .sort((a, b) => hypot(a.x - f.x, a.y - f.y) - hypot(b.x - f.x, b.y - f.y))
      .slice(0, 2))
      light(...S(q.x, q.y), 30, q.open > 0 ? 76 : 40, T.fire, q.open > 0 ? 1 : 0.45, 0.15);
    for (const s of [...f.shots].sort((a, b) => hypot(a.x - f.x, a.y - f.y) - hypot(b.x - f.x, b.y - f.y)).slice(0, 2))
      light(...S(s.x, s.y), 24, 46, T.fire, 1, 0.2);
    const tip =
        f.tip === null
          ? 0
          : ease((f.tip - TIP.groans + 0.3) / 0.4) * (1 - ease((f.tip - TIP.groans - TIP.falls) / 0.5)),
      jolt = this.still ? 0 : this.shake + (f.tip !== null && f.tip < TIP.groans ? 1.2 * f.tip : 0);
    return {
      time: this.time,
      cam: 0,
      ground: -400,
      pieces: [],
      limbs: r,
      sprites: [],
      marks: m,
      embers: { data: D, n },
      lights: l,
      colours: C,
      hurt: this.hurt,
      beat: 0,
      focus: [hx, hy],
      scene: shaft(f, c, this.time, this.lean),
      ...(gone
        ? {}
        : {
            rider: rider(f, c, this.lean, this.time),
            well: {
              x: sx,
              y: sy,
              r: 6.2 + (this.still ? 0 : 1.6) * crushed * pulse,
              k: this.still ? 0.4 : 0.3 + 0.7 * crushed,
              ring: 0.55 + 0.45 * crushed,
            },
          }),
      waves: this.still
        ? []
        : this.waves.map(w => {
            const [x, y] = S(w.x, w.y);
            return { x, y, radius: 12 + w.t * 210, push: 5 * w.k * (1 - w.t / 0.7) };
          }),
      shake: [jolt * sin(this.time * 71) * 0.5, jolt * sin(this.time * 83 + 1) * 0.5],
      calm: 0,
      ash: 1,
      fade: max(
        this.dark,
        gone ? ease((this.dead - 0.5) / 0.7) : 0,
        ease((this.ending - 0.6) / 1.4),
        0.3 * tip,
        /* No turning picture for those who asked for none: it goes dark instead. */ this.still ? tip : 0,
      ),
    };
  }
}
