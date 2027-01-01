// The Unhallowed: a slender assassin in black living armour, lit from inside through its gills and cracks.
// His heart is a cell of cold light set in his spine, and the rifle fires his own pulse.
import type { Sprite } from '../../engine/renderer/Sprites';
import { HERO } from './sheet';
import { MIGHT, ROLL, WEAPONS, seek, spread, type Shot, type Weapon } from '../weapons';
import { drawLoaded, drawShot } from './shots';
import type { Limbs, V } from './Limbs';
import { CLAW, REACH, drawClaw, pick, type Claw, type Hook } from './claw';
const { sin, cos, PI, hypot, min, max, abs, sign, round, floor } = Math;
/** strike and strike2: fire the first and the second weapon; both together plant him where he is. hold: stand still and aim. dash: slide, or dash in the air. down on its own: lie flat. down and dash on a platform: drop through it. aim: from the shoulder to the point a mouse or stick aims at; it takes the place of up, down and facing. */
export interface Keys {
  left?: boolean;
  right?: boolean;
  up?: boolean;
  down?: boolean;
  jump?: boolean;
  strike?: boolean;
  strike2?: boolean;
  hold?: boolean;
  dash?: boolean;
  sprint?: boolean;
  /** throws the hook claw */
  claw?: boolean;
  /** picks up what lies there for the weapon he fired last */
  swap?: boolean;
  /** sets off a nuke */
  nuke?: boolean;
  aim?: [number, number] | null;
}
/** Height above the feet that aiming is measured from. */
export const SHOULDER = 24;
export type { Shot, Weapon };
/** World units per sculpture unit. He stands 40 tall. */
const /** An aim nearer to his shoulder than this is right at the gun. */ CLOSE = 42,
  SIZE = 1.05,
  STRIDE = 50,
  RUN = 105,
  SPRINT = 150,
  GLIDE = 134,
  JUMP = 286,
  FALL = 620,
  DROP = 760,
  CUT = 1250,
  DASH = 370,
  DASH_TIME = 0.16,
  SLIDE = 275,
  SLIDE_SAFE = 0.2,
  CRAWL = 34,
  /** how far under its top a platform is asked for what lies beneath it */
  THIN = 6,
  TORSO_HIP = 20.6;
/** Share of the stamina bar that one slide or one air dash takes. */
export const COST = 0.4;
/** What a sprinting bounce takes. Most of it comes back before he lands. */
export const PUSH = 0.28;
/** Where the far rifle lies when he holds two and hangs or is thrown, seen from the near one: along the barrel, and above it. */
const TWIN_AIR = [8, 3.6],
  /** turns a second, in a somersault, and with both weapons: slower, so that two shots in a row never leave far apart */
  TURNS = 2.75,
  ROLLS = 1.9,
  /** how long he takes to plant himself */
  PLANT = 0.1,
  /** In the field from above nothing reaches him in the middle of a jump, so after a spray he stands for so long before the next one. A jump without it is free at once. */
  STAND = 0.25;
/** Height of his gripping hand above his feet when he hangs. */
export const HANG = 46;
/** Moves the arm with the rifle to his shoulder in each pose that has it separate. */
const ARMS: Record<string, [number, number]> = {
  spin: [3, -7],
  wall: [9, -1],
  bar: [5, -3],
  flung: [3, -7],
  rope: [0.3, -3],
};
/** The middle of his body above his feet, and from there up to the hand on the cable. On the cable he turns about the middle, so nothing jumps when he lets go. */
const MID = 22,
  GRIP = 24;
type State = 'free' | 'slide' | 'dash' | 'hurt' | 'dead';
const clip = (name: string, i: number) => {
  const [at, n] = HERO.clips[name];
  return at + max(0, min(n - 1, floor(i)));
};
/** A movement that goes round: k runs 0..1 through it, and on. However many pictures it has, its speed is the same. */
const turning = (name: string, k: number) => clip(name, (((k % 1) + 1) % 1) * HERO.clips[name][1]);
export class Hero {
  x = -96;
  y = 0;
  vx = 0;
  vy = 0;
  dir = 1;
  fire = 0;
  shots: Shot[] = [];
  /** Height of the ground under a point, at or below y. A level replaces this; -Infinity is a pit. A platform he can jump up through answers with what is under it when asked from below, and that is all it takes for him to drop through it too: see drops. */
  floor: (x: number, y: number) => number = () => 0;
  /** How far he may walk. Without it, the width of the screen. */
  bounds: [number, number] | null = null;
  grounded = true;
  /** What there is to hold at a point: 'wall' for a surface he can climb all over, a number for the height of a bar, tendon or ledge there, or nothing. */
  grip: ((x: number, y: number) => 'wall' | number | null) | null = null;
  /** Speed of whatever is at a point, so moving ground and walls take him along. */
  carry: ((x: number, y: number) => [number, number]) | null = null;
  /** What his claw can bite. The level fills it in anew each step; null while he has no claw. */
  hooks: Hook[] | null = null;
  claw: Claw | null = null;
  /** The hook the claw would go for now. */
  aimed: number | null = null;
  /** A light hook torn loose in this step. */
  yanked: number | null = null;
  /** What the claw did in this step, for sound: thrown, bitten, missed, let go. */
  clawed: 'throw' | 'bite' | 'miss' | 'leave' | null = null;
  private rope = 0;
  private slack = 0;
  private tilt = 0;
  private wantClaw = 0;
  private kept = 0;
  /** flying on with the speed of a swing */
  private loose = false;
  /** A sideways wind, units a second. */
  gust = 0;
  /** Gravity, 1 is normal. */
  gravity = 1;
  /** How far from him his shots live, up and down. */
  sight = 230;
  /** The long fall, seen from behind: he steers inside a circle around 0,0 or a window while the world rushes by. x and y are the middle of his body. His shots are left to the level: see fired. */
  falling: { r: number } | { x: [number, number]; y: [number, number] } | null = null;
  /** Thrown: he hangs limp and turns over. The level moves him; he can still shoot. */
  flung = false;
  /** 0..1: he is firing. Rises and falls slowly, so that light which follows it stays steady through a burst. fire jumps with every shot. */
  heat = 0;
  private pressed = 0;
  /** Every shot of this step: which hand and weapon, and where the muzzle is. */
  fired: {
    hand: number;
    gun: Weapon;
    x: number;
    y: number;
  }[] = [];
  /** What a seeker can go after: x, y of everything that can be hurt now. The level fills it in before each step. */
  prey: readonly (readonly number[])[] = [];
  /** Seconds in which a nuke shields him. */
  ward = 0;
  /** Holding on: to a wall, a bar, or nothing but air in the long fall. */
  on: 'wall' | 'bar' | 'fall' | 'flung' | 'rope' | null = null;
  private slip = 0;
  private crept = 0;
  /** He climbs by digging his own claws in: hand over hand, with weight, faster on Shift for as long as he has breath, and a fall that is caught rakes down before it stops. */
  claws = false;
  /** The wall he climbs is seen from the side: 1 it is to his right, -1 to his left, 0 he is seen from behind. */
  side: -1 | 0 | 1 = 0;
  /** Seconds since his claws caught hold after a leap or a fall, and how fast he was. */
  caught = { t: 9, v: 0 };
  private drift = 0;
  state: State = 'free';
  /** seconds in this state */
  since = 0;
  /** seconds left without being hurt */
  safe = 0;
  prone = false;
  /** aim in steps of 22.5 degrees, -4 straight down to 4 straight up: wanted (a mouse lands between steps), and shown */
  aim = 0;
  private shown = 0;
  private stride = 0;
  private air = 0;
  private open = false;
  private landed = 1;
  private held: Keys = {};
  private want = 0;
  private mark: [number, number] | null = null;
  /** Breath for sprinting, 0 to 1. */
  stamina = 1;
  /** Ran it empty: no sprint until some of it is back. */
  winded = false;
  sprinting = false;
  /** Above 0 for a moment after he asked for a slide or dash he had no breath for. */
  refused = 0;
  /** Left and right hand. With nothing in the second he can't fire two. */
  weapons: [Weapon, Weapon | null] = [WEAPONS.rifle, null];
  /** Firing both: on the ground he plants himself and aims, in a jump he rolls and they fire away from each other. */
  twin = false;
  /** The field is seen from above: he turns upright, and his shots go round over the ground. Their y is then how far towards us. */
  above = false;
  private planted = 0;
  /** His last jump was a spray. */
  private sprayed = false;
  /** the hand that fired last */
  hand = 0;
  private cool = [0, 0];
  private breath = 0;
  private rest = 0;
  private wantDash = 0;
  private armed = 0;
  /** his one dash in this jump is used */
  private dashed = false;
  private trail = 0;
  /** in the air because he jumped */
  private leap = false;
  /** in the air because the ground ended */
  private edge = false;
  /** took off sprinting */
  swift = false;
  /** The height of the platform he is dropping through; it can't catch him again. */
  private past = Infinity;
  /** which way he somersaults and dashes; his gun may point the other way */
  private roll = 1;
  private dust: { x: number; y: number; vx: number; t: number }[] = [];
  /** The part that can be hit: centre and half size. Shoulders, blades and gun never count. */
  get box(): [number, number, number, number] {
    if (this.immune) return [this.x, -1e5, 0, 0];
    if (this.on)
      return this.on === 'fall'
        ? [this.x, this.y, 8, 7]
        : this.on === 'flung'
          ? [this.x, this.y + 24, 7, 7]
          : this.on === 'rope'
            ? [this.x, this.y + MID, 5, 9]
            : [this.x, this.y + 23, 5, 11];
    const low = this.prone || this.state === 'slide';
    return low
      ? [this.x, this.y + 6, 5, 6]
      : !this.grounded && (!this.open || this.rolling)
        ? [this.x, this.y + 19, 5, 7]
        : [this.x, this.y + 14, 5, 11];
  }
  /** Nothing can touch him: all through an air dash, and in the first part of a slide. */
  get immune() {
    return this.ward > 0 || this.dodging;
  }
  private get dodging() {
    return this.state === 'dash' || (this.state === 'slide' && this.since < SLIDE_SAFE);
  }
  /** A blow from the given side. Returns false while he cannot be hurt. ghost: he only flickers, and counts as hit. */
  hit(from: number, ghost = false): boolean {
    if (this.safe > 0 || this.immune || this.state === 'dead') return false;
    if (ghost) {
      this.safe = 1.6;
      return true;
    }
    this.go('hurt');
    this.drop();
    this.safe = 1.6;
    this.vx = (sign(this.x - from) || -this.dir) * 90;
    this.vy = 120;
    this.on = null;
    this.slip = 0.45;
    this.drift = 0;
    this.grounded = false;
    this.open = true;
    this.prone = this.leap = this.edge = this.sprinting = false;
    return true;
  }
  die() {
    if (this.state !== 'dead') {
      this.go('dead');
      this.drop();
      this.on = null;
      this.vx = -this.dir * 60;
      this.prone = false;
      this.open = true;
    }
  }
  /** Back on his feet, for a moment beyond harm. */
  rise(x = this.x, y = this.y) {
    this.go('free');
    this.claw = null;
    this.loose = false;
    this.safe = 2;
    this.on = null;
    this.slip = this.drift = 0;
    this.stamina = 1;
    this.winded = this.dashed = this.leap = this.edge = this.swift = this.sprinting = false;
    this.x = x;
    this.y = y;
    this.vx = this.vy = 0;
  }
  /** Thrown up by whatever he landed on. He somersaults, and may dash again. With sprint held he pushes off: faster through the air, for some of his breath. */
  bounce(up: number) {
    const k = this.held;
    this.swift = !!k.sprint && !this.winded && this.stamina > 0;
    if (this.swift) {
      this.stamina = max(0, this.stamina - PUSH);
      this.breath = 0.45;
      if (!this.stamina) this.winded = true;
    }
    if (this.state === 'slide' || this.state === 'dash') this.go('free');
    this.vy = up;
    this.drop();
    this.on = null;
    this.drift = 0;
    this.grounded = this.leap = this.edge = this.dashed = this.prone = this.open = false;
    this.air = 0;
    if (abs(this.vx) > 20) this.roll = sign(this.vx);
    this.puff(0, 3);
  }
  /** Is there a way down through what he stands on? Solid ground still answers with its own height from a little below its top. */
  private drops() {
    const y = this.y - THIN;
    return this.floor(this.x, y) < y;
  }
  private go(s: State) {
    this.state = s;
    this.since = 0;
  }
  update(dt: number, k: Keys, half: number, t: number) {
    const was = this.held,
      way = (k.right ? 1 : 0) - (k.left ? 1 : 0),
      both = this.both(k),
      w = both && (this.grounded || this.on) ? 0 : way,
      v = (k.up ? 1 : 0) - (k.down ? 1 : 0),
      ground = this.grounded,
      free = this.state === 'free',
      tap = (n: keyof Keys) => !!k[n] && !was[n];
    this.held = { ...k };
    this.fired = [];
    this.since += dt;
    this.safe = max(0, this.safe - dt);
    this.rest = max(0, this.rest - dt);
    this.refused = max(0, this.refused - dt);
    this.slip = max(0, this.slip - dt);
    this.ward = max(0, this.ward - dt);
    this.trail = this.dodging ? 1 : max(0, this.trail - dt * 7);
    this.armed = (k.strike || (k.strike2 && this.weapons[1])) && free ? 0.3 : max(0, this.armed - dt);
    // A press is remembered for a moment, so one that comes just before landing still counts.
    const stands = this.above && both && ground && this.sprayed && this.landed < STAND;
    this.want = tap('jump') ? 0.12 : stands ? this.want : max(0, this.want - dt);
    this.wantDash = tap('dash') ? 0.12 : max(0, this.wantDash - dt);
    if (this.state === 'hurt' && this.since > 0.38) this.go('free');
    if (this.state === 'slide' && this.since > 0.34) this.go('free');
    if (this.state === 'dash' && this.since > DASH_TIME) {
      this.go('free');
      if (this.falling) {
        this.vx *= 0.4;
        this.vy *= 0.4;
      } else this.vx = this.roll * (this.swift ? GLIDE : RUN);
    }
    // Pointing at his own shoulder says nothing, so the last facing stays.
    this.mark = k.aim && hypot(...k.aim) > 4 ? [k.aim[0], k.aim[1]] : null;
    if (free) {
      if (k.aim) {
        if (abs(k.aim[0]) > 2) this.dir = sign(k.aim[0]);
      } else if (way) this.dir = way;
    }
    // Held down he lies flat, and left or right crawls. With keys alone, down while running aims down instead, so he has to lie down first.
    this.prone = free && ground && !both && !!k.down && (!w || !!k.aim || this.prone) && !k.hold && !k.jump;
    // One button: a slide on the ground, and once in every jump a level dash through the air.
    // Down and dash, with neither left nor right: straight down through a platform. It takes no breath. When dash came a moment before down, the slide it began is taken back.
    const late = this.state === 'slide' && this.since < 0.06 && tap('down');
    if (k.down && !way && ground && !this.on && ((free && this.wantDash > 0) || late) && this.drops()) {
      if (late) {
        this.stamina = min(1, this.stamina + COST);
        this.rest = 0;
        this.go('free');
      }
      this.past = this.y;
      this.wantDash = this.want = this.vx = this.air = 0;
      this.vy = -60;
      this.grounded = this.prone = this.leap = this.edge = this.swift = this.sprinting = this.dashed = false;
      this.open = true;
      this.puff(0, 3);
    } else if (free && this.wantDash > 0 && !this.rest && (ground || !this.dashed) && this.stamina < COST) {
      this.wantDash = 0;
      this.refused = 0.3;
    }
    if (free && this.wantDash > 0 && this.grounded && !this.rest) {
      this.spend();
      this.roll = way || this.dir;
      this.go('slide');
      this.wantDash = 0;
      this.dir = way || this.dir;
      this.vx = this.dir * SLIDE;
      this.prone = false;
      this.puff(-this.dir, 3);
    } else if (free && this.wantDash > 0 && !ground && !this.dashed && !this.rest) {
      this.spend();
      this.go('dash');
      this.wantDash = 0;
      this.dashed = true;
      this.leap = false;
      this.roll = way || this.dir;
      this.vx = this.roll * DASH;
      this.vy = 0;
      if (this.falling && v) {
        const n = way ? Math.SQRT1_2 : 1;
        this.vx = way * DASH * n;
        this.vy = v * DASH * n;
      }
    }
    if (this.falling && this.state === 'dash') {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.hem(this.falling);
      this.crept += dt * 22;
    } else if (this.reel(dt, k, way, v, was)) {
      this.open = true;
      this.dashed = this.leap = this.edge = this.prone = this.swift = this.sprinting = false;
      this.want = this.air = 0;
    } else if (this.cling(dt, k, both ? 0 : way, both && this.on ? 0 : v)) {
      this.open = true;
      this.dashed = this.leap = this.edge = this.prone = this.swift = this.sprinting = false;
      this.want = this.air = 0;
    } else this.walk(dt, k, w, half, free, ground);
    const flying = !this.grounded;
    if (flying && this.state === 'free' && this.vx * this.roll < -30) this.roll = -this.roll;
    // Eight directions. Up or down alone goes straight; with left or right, or while holding still on the ground looking down, it goes diagonal.
    this.aim = this.prone
      ? 0
      : k.aim
        ? this.mark
          ? Math.atan2(this.mark[1], abs(this.mark[0])) / (PI / 8)
          : this.aim
        : v > 0
          ? way
            ? 2
            : 4
          : v < 0
            ? way || !flying
              ? -2
              : -4
            : 0;
    this.shown += max(-dt * 40, min(dt * 40, this.aim - this.shown));
    this.stride += (this.vx * this.dir * dt) / (this.fast ? STRIDE * 1.3 : STRIDE);
    this.dust = this.dust.filter(d => ((d.t += dt), (d.x += d.vx * dt), (d.vx *= 1 - 5 * dt), d.t < 0.34));
    // The rifle's flash is gone before its next shot, or the gun would never seem to move.
    this.fire = max(0, this.fire - dt * (this.weapons[this.hand]?.id === 'rifle' ? 12 : 7));
    this.pressed = max(0, this.pressed - dt);
    this.heat += ((this.pressed > 0 ? 1 : 0) - this.heat) * min(1, dt * (this.pressed > 0 ? 11 : 6));
    this.pull(dt, k);
    // What burst or struck in the last step is gone now. A missile that meets the ground stays one step longer, so that it can burst there.
    this.shots = this.shots.filter(s => !s.dead);
    for (const s of this.shots) {
      const g = s.gun;
      s.t += dt;
      seek(s, this.prey, dt);
      if (s.tail) {
        s.tail.unshift([s.x, s.y]);
        if (s.tail.length > 9) s.tail.pop();
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (g?.wide) s.wide = g.wide[0] + (g.wide[1] - g.wide[0]) * min(1, s.t / (g.life ?? 1));
      if (g?.life && s.t > g.life) s.dead = s.burst = true;
      if (g?.blast && s.y <= this.floor(s.x, s.y + 8)) s.dead = true;
    }
    this.shots = this.shots.filter(
      s =>
        !(s.dead && s.burst) &&
        (s.dead ||
          (abs(s.x - this.x) < half * 2 + 40 && s.y > this.floor(s.x, s.y) - 4 && abs(s.y - this.y) < this.sight)),
    );
  }
  /** Lets go of the claw without a leap. */
  private drop() {
    if (this.claw && this.claw.state !== 'back') {
      this.claw.state = 'back';
      this.claw.t = 0;
      this.claw.id = null;
    }
    if (this.on === 'rope') {
      this.on = null;
      this.slip = 0.15;
    }
    this.loose = false;
  }
  /** The hook claw. A press throws it. On the cable he swings; left and right give it more, up and down wind it. Space leaps off, another press goes on to the next hook, and if he kept the key down, letting go lets go. True while he hangs. */
  private reel(dt: number, k: Keys, w: number, v: number, was: Keys): boolean {
    this.yanked = null;
    this.clawed = null;
    const H = this.hooks,
      free = this.state === 'free' && !this.falling && !this.flung,
      cx = this.x,
      cy = this.y + SHOULDER;
    this.wantClaw = k.claw && !was.claw ? 0.15 : max(0, this.wantClaw - dt);
    if (this.grounded) this.loose = false;
    if (!free || !H) {
      if (this.on === 'rope' || this.claw?.state === 'out') this.drop();
    }
    const next =
      H && free
        ? pick(
            H,
            [cx, cy],
            this.mark,
            w || (this.on === 'rope' ? sign(this.vx) : 0) || this.dir,
            this.on === 'rope' ? this.claw!.id : null,
          )
        : null;
    this.aimed = next?.id ?? null;
    const c = this.claw,
      ready = !c || c.state === 'held' || (c.state === 'back' && c.load);
    if (free && H && this.wantClaw > 0 && ready) {
      this.wantClaw = 0;
      if (this.on === 'rope') this.leave(next ? 0.4 : 1);
      if (next || c?.state !== 'back') {
        const m = this.mark,
          d = next ? [next.x - cx, next.y - cy] : (m ?? [this.dir * 0.7, 0.72]),
          L = hypot(d[0], d[1]);
        if (next || !c) {
          this.claw = {
            state: 'out',
            x: cx + this.dir * 3,
            y: cy + 4,
            vx: (d[0] / L) * CLAW.speed,
            vy: (d[1] / L) * CLAW.speed,
            t: 0,
            id: next?.id ?? null,
            load: false,
          };
          this.clawed = 'throw';
        }
      }
    }
    const q = this.claw;
    if (!q) return false;
    q.t += dt;
    const h = H?.find(h => h.id === q.id);
    if (q.state === 'out') {
      if (h) {
        const X = h.x - q.x,
          Y = h.y - q.y,
          L = hypot(X, Y),
          go = CLAW.speed * dt;
        if (L > go) {
          q.x += (X / L) * go;
          q.y += (Y / L) * go;
        } else {
          q.x = h.x;
          q.y = h.y;
          this.clawed = 'bite';
          q.t = 0;
          if (h.light) {
            q.state = 'back';
            q.load = true;
            this.yanked = h.id;
          } else {
            q.state = 'held';
            this.catch(h, k);
          }
        }
      } else {
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        if (hypot(q.x - cx, q.y - cy) > CLAW.miss || q.id !== null) {
          q.state = 'back';
          q.t = 0;
          q.id = null;
          this.clawed = 'miss';
        }
      }
    } else if (q.state === 'back') {
      const X = cx - q.x,
        Y = cy - q.y,
        L = hypot(X, Y),
        go = (700 + 2600 * q.t) * dt;
      if (L <= go + 3) this.claw = null;
      else {
        q.x += (X / L) * go;
        q.y += (Y / L) * go;
      }
    }
    if (this.on !== 'rope') return false;
    if (!h) {
      this.drop();
      return false;
    }
    this.catchBreath(dt);
    if (k.claw && q.t > 0.3) this.kept = 1;
    if (this.want > 0) {
      this.leave(1, true, w);
      return false;
    }
    if (!k.claw && this.kept) {
      this.leave(1);
      return false;
    }
    // The hook may move; he follows it on the cable.
    const G = 620 * this.gravity,
      hx = h.x,
      hy = h.y;
    q.x = hx;
    q.y = hy;
    let X = this.x - hx,
      Y = this.y + MID - hy;
    const under = this.floor(hx, hy),
      low = under > -1e4 ? hy - under - MID - 10 : 1e9;
    // At first the claw winds itself in until his feet clear the ground.
    if (this.slack > 0 && !(v > 0 && this.slack < 30)) {
      const s = min(this.slack, CLAW.reel * dt);
      this.rope -= s;
      this.slack -= s;
    } else if (v && !k.hold)
      ((this.slack = 0),
        (this.rope = max(
          CLAW.short,
          min(
            REACH,
            max(this.rope, low) === this.rope ? this.rope : low,
            this.rope - v * (v > 0 ? CLAW.wind : CLAW.unwind) * dt,
          ),
        )));
    const R0 = max(1, hypot(X, Y)),
      tx = -Y / R0,
      ty = X / R0;
    let along = this.vx * tx + this.vy * ty,
      push = 0;
    if (w && Y < 0) {
      const goal = sign(tx) * w;
      push = CLAW.pump * goal * max(0, -Y / R0) * (abs(along) > CLAW.top && sign(along) === goal ? 0 : 1);
    }
    this.vx += push * tx * dt;
    this.vy += push * ty * dt - G * dt;
    if (!w) {
      const calm = abs(X) < R0 * 0.45 ? 2.6 : 0.5;
      this.vx *= 1 - calm * dt;
    }
    this.vx += this.gust * dt;
    X += this.vx * dt;
    Y += this.vy * dt;
    const R = hypot(X, Y);
    if (R > this.rope) {
      const ux = X / R,
        uy = Y / R,
        out = this.vx * ux + this.vy * uy,
        tight = min(1.03, max(1, R0 / max(1, this.rope)));
      X = ux * this.rope;
      Y = uy * this.rope;
      if (out > 0) {
        this.vx -= out * ux;
        this.vy -= out * uy;
      }
      if (this.slack > 0) {
        this.vx *= tight;
        this.vy *= tight;
      }
    }
    const [lo, hi] = this.bounds ?? [-1e9, 1e9];
    this.x = max(lo, min(hi, hx + X));
    if (this.x !== hx + X) this.vx = 0;
    this.y = hy + Y - MID;
    const ground = this.floor(this.x, this.y + 12);
    if (this.y < ground) {
      this.y = ground;
      this.vy = max(0, this.vy);
    }
    along = lean2(this.x - hx, hy - this.y - MID);
    this.tilt = along;
    this.crept += abs(this.vx) * dt * 0.03;
    return true;
  }
  private catch(h: Hook, k: Keys) {
    const X = this.x - h.x,
      Y = this.y + MID - h.y,
      R = hypot(X, Y),
      under = this.floor(h.x, h.y),
      low = h.y - (under > -1e4 ? under : min(this.y, 20)) - MID - 8;
    this.wantClaw = 0;
    this.on = 'rope';
    this.rope = R;
    this.slack = max(0, R - max(CLAW.short, min(low, 118, R * 0.86)));
    this.kept = 0;
    this.grounded = false;
    this.drift = 0;
    this.tilt = lean2(X, -Y);
    // It jerks him off his feet: he keeps his speed, and gets some if he had none.
    const w = (k.right ? 1 : 0) - (k.left ? 1 : 0) || -sign(X) * +(abs(X) > 20);
    if (w && this.vx * w < 150) this.vx = 150 * w;
    if (this.swift || abs(this.vx) > RUN) this.vx *= 1.12;
  }
  /** Off the cable with the speed of the swing. share: how much of the push upwards he gets. */
  private leave(share: number, leap = false, w = 0) {
    this.drop();
    this.slip = 0.28;
    this.clawed = 'leave';
    this.want = 0;
    this.loose = true;
    this.leap = this.edge = false;
    this.dashed = false;
    this.air = 0;
    this.open = abs(this.vx) < 60 && !leap;
    const d = w || sign(this.vx) * +(abs(this.vx) > 60);
    if (d && this.vx * d < CLAW.leave && this.vx * d > -40) this.vx = CLAW.leave * d;
    this.vx = max(-CLAW.top, min(CLAW.top, this.vx));
    this.vy = leap ? max(JUMP * 0.9, this.vy + 90) : abs(this.vx) > 60 ? max(this.vy, CLAW.up * share) : this.vy;
    this.vy = min(this.vy, 340);
    this.roll = sign(this.vx) || this.dir;
  }
  // Everything he does on his feet or in a jump.
  private walk(dt: number, k: Keys, w: number, half: number, free: boolean, ground: boolean) {
    const deck = this.grounded && this.carry ? this.carry(this.x, this.y) : null;
    if (deck) {
      this.y += deck[1] * dt;
      this.drift = deck[0];
    } else if (this.grounded) this.drift = 0;
    this.move(dt, k, w);
    const [lo, hi] = this.bounds ?? [-half + 16, half - 16];
    this.x = max(lo, min(hi, this.x + (this.vx + this.drift + this.gust * (this.grounded ? 0.5 : 1)) * dt));
    // Just after walking off an edge he can still jump.
    if (
      this.want > 0 &&
      !(this.above && this.sprayed && ground && this.landed < STAND && k.strike && k.strike2) &&
      (free || this.state === 'slide') &&
      (ground || (!this.leap && !this.dashed && this.state === 'free' && this.air < 0.09 && this.edge))
    ) {
      this.swift = this.sprinting;
      this.vy = this.swift ? JUMP + 15 : JUMP;
      this.grounded = false;
      this.want = 0;
      this.air = 0;
      this.open = this.sprayed = false;
      this.leap = true;
      this.edge = false;
      this.prone = false;
      this.roll = sign(this.vx) * +(abs(this.vx) > 20) || w || this.dir;
      this.puff(0, 4);
      if (this.state === 'slide') this.go('free');
    }
    // Asked from where he was, so he lands on a ledge he falls onto and passes one he jumps up through.
    if (this.grounded || this.vy > 0 || this.y < this.past - 9) this.past = Infinity;
    const under = this.floor(this.x, min(this.y + 0.5, this.past - THIN));
    if (this.grounded) {
      if (under > this.y - 3) this.y = under;
      else {
        this.grounded = false;
        this.open = true;
        this.vy = 0;
        this.air = 0;
        this.prone = false;
        this.leap = false;
        this.edge = true;
        this.swift = this.sprinting;
      }
    }
    if (!this.grounded) {
      // Letting go of jump early ends the climb sooner. He comes down a little faster than he went up.
      if (this.state === 'dash') this.vy = 0;
      else this.vy = max(-420, this.vy - (this.vy <= 0 ? DROP : this.leap && !k.jump ? CUT : FALL) * this.gravity * dt);
      this.y += this.vy * dt;
      this.air += dt;
      if (this.vy <= 0 && this.y <= under) {
        if (this.vy < -200) this.puff(0, 4);
        if (this.state === 'dash') this.go('free');
        this.y = under;
        this.vy = 0;
        this.grounded = true;
        this.landed = 0;
        this.air = 0;
        this.dashed = this.leap = this.edge = this.swift = false;
      }
    }
    this.landed += dt;
  }
  private spend() {
    this.stamina -= COST;
    this.breath = 0.45;
    this.rest = 0.5; /* never two in one breath, so there is always a moment when he can be hit */
  }
  /** Keeps him inside the window of the long fall. */
  private hem(F: NonNullable<Hero['falling']>) {
    if ('r' in F) {
      const d = hypot(this.x, this.y);
      if (d > F.r) {
        this.x *= F.r / d;
        this.y *= F.r / d;
      }
    } else {
      this.x = max(F.x[0], min(F.x[1], this.x));
      this.y = max(F.y[0], min(F.y[1], this.y));
    }
  }
  private both(k: Keys) {
    return (
      this.state === 'free' &&
      !!k.strike &&
      !!k.strike2 &&
      !!this.weapons[1] &&
      (!this.on || this.on === 'fall' || this.on === 'flung' || this.on === 'rope')
    );
  }
  /** Climbing, hanging and the long fall. False when he is on his feet or in a jump. */
  private cling(dt: number, k: Keys, w: number, v: number): boolean {
    const free = this.state === 'free',
      [lo, hi] = this.bounds ?? [-1e9, 1e9],
      G = this.grip;
    if (this.flung && this.state !== 'dead') {
      this.on = 'flung';
      this.grounded = false;
      this.vx = this.vy = 0;
      this.crept += dt * 9;
      this.catchBreath(dt);
      return true;
    }
    if (this.falling && (free || this.state === 'hurt')) {
      const F = this.falling,
        go = free ? 1 : 0,
        slow = w && v ? 0.75 : 1,
        ease = (a: number, b: number) => a + sign(b - a) * min(abs(b - a), 900 * dt);
      this.on = 'fall';
      this.grounded = false;
      this.crept += dt * 16;
      this.catchBreath(dt);
      this.vx = ease(this.vx, w * 135 * slow * go);
      this.vy = ease(this.vy, v * 135 * slow * go);
      this.x += (this.vx + this.gust) * dt;
      this.y += this.vy * dt;
      this.hem(F);
      return true;
    }
    if (this.on === 'fall' || this.on === 'flung' || !G || !free) {
      if (this.on === 'wall' || this.on === 'bar') this.slip = 0.15;
      this.on = null;
      return false;
    }
    if (!this.on) {
      if (this.slip > 0) return false;
      const bar = G(this.x, this.y + HANG);
      if (v > 0 && !k.hold && G(this.x, this.y + 26) === 'wall') this.on = 'wall';
      else if (!this.grounded && !k.down && this.vy < 60 && typeof bar === 'number' && abs(bar - this.y - HANG) < 7)
        this.on = 'bar';
      else return false;
      this.grounded = false;
      this.drift = 0;
      this.caught = { t: 0, v: Math.hypot(this.vx, this.vy) };
    }
    const hurry = this.claws && !!k.sprint && !!(w || v) && !k.hold && !this.winded && this.stamina > 0;
    if (hurry) {
      this.stamina = max(0, this.stamina - dt / 1.8);
      this.breath = 0.45;
      if (!this.stamina) this.winded = true;
    } else this.catchBreath(dt);
    this.caught.t += dt;
    const wall = this.on === 'wall',
      [cx, cy] = this.carry?.(this.x, this.y + (wall ? 26 : HANG)) ?? [0, 0],
      at = (x: number, y: number) => {
        const g = G(x, y + (wall ? 26 : HANG));
        return wall ? g === 'wall' : typeof g === 'number' && abs(g - y - HANG) < 12;
      };
    if (this.want > 0) {
      this.on = null;
      this.slip = this.claws ? 0.36 : 0.28;
      this.want = 0;
      this.air = 0;
      this.open = !!k.down;
      this.leap = !k.down;
      this.vy = k.down ? 0 : JUMP * 0.92;
      this.vx = w * 118;
      this.drift = cx;
      this.roll = w || this.dir;
      return false;
    }
    let ux = k.hold ? 0 : w * (wall ? 62 : 68),
      uy = k.hold || !wall ? 0 : v > 0 ? 62 : v < 0 ? -84 : 0;
    if (this.claws && wall) {
      /* Each pull is a heave: quickest when the arm has just caught, slowest when the other one reaches. */
      const heave = (hurry ? 1.55 : 1.08) * (1 + 0.34 * Math.cos((this.crept * PI) / 2)) * (w && v ? 0.8 : 1),
        slow = ux || uy ? 900 : this.caught.t < 0.35 ? 620 : 1300,
        near = (a: number, b: number) => a + sign(b - a) * min(abs(b - a), slow * dt);
      ux = near(this.vx, ux * heave);
      uy = near(this.vy, uy * heave);
    }
    this.x += cx * dt;
    this.y += cy * dt;
    if (!at(this.x, this.y)) {
      this.on = null;
      this.slip = 0.1;
      this.open = true;
      this.vx = this.vy = 0;
      return false;
    }
    if (ux && !at(this.x + ux * dt, this.y)) ux = 0;
    this.x = max(lo, min(hi, this.x + ux * dt));
    // At the top of a wall he hops onto the ledge, if there is one.
    if (uy > 0 && !at(this.x, this.y + uy * dt)) {
      uy = 0;
      const up = this.floor(this.x, this.y + 40) - this.y;
      if (up > 1) {
        this.on = null;
        this.slip = 0.35;
        this.air = 0;
        this.open = false;
        this.leap = false;
        this.vx = 0;
        this.vy = Math.sqrt(2 * FALL * this.gravity * (up + 9));
        return false;
      }
    }
    if (uy < 0) {
      const under = this.floor(this.x, this.y + 0.5);
      if (this.y + uy * dt <= under) {
        this.y = under;
        this.on = null;
        this.slip = 0.1;
        this.grounded = true;
        this.landed = 0;
        this.vx = this.vy = 0;
        return false;
      }
      if (!at(this.x, this.y + uy * dt)) uy = 0;
    }
    this.y += uy * dt;
    if (!wall) {
      const g = G(this.x, this.y + HANG);
      if (typeof g === 'number') this.y = g - HANG;
    }
    this.vx = ux;
    this.vy = uy;
    this.crept += ((abs(ux) + abs(uy)) * dt) / (wall ? 3.4 : 4.4);
    return true;
  }
  // Each hand keeps its own time. Fired together, they take turns.
  private pull(dt: number, k: Keys) {
    const c = this.cool,
      free = this.state === 'free',
      was = this.twin,
      [one, two] = this.weapons;
    c[0] = max(0, c[0] - dt);
    c[1] = max(0, c[1] - dt);
    this.twin = this.both(k);
    const rolls = this.rolling,
      rolled = this.rolled;
    this.rolled = rolls;
    if (rolls) this.sprayed = true;
    this.planted = this.twin && this.grounded ? (rolled ? PLANT : min(PLANT, this.planted + dt)) : 0;
    if (!free) return;
    // In the roll two of the same kind fire at once, so that they draw one figure.
    if (rolls && !rolled && one.gap === two?.gap) c[0] = c[1] = min(c[0], c[1]);
    if (this.twin && !rolls && (!was || rolled)) {
      const late = c[0] <= c[1] ? 1 : 0;
      c[late] = max(c[late], c[1 - late] + this.weapons[late]!.gap / 2);
    }
    if (k.strike && c[0] <= 1e-6) {
      c[0] = one.gap;
      this.shoot(0, one);
    }
    if (k.strike2 && two && (this.twin || !k.strike) && c[1] <= 1e-6) {
      c[1] = two.gap;
      this.shoot(1, two);
    }
  }
  /** Speed along the ground or through the air, and the breath that sprinting costs. */
  private move(dt: number, k: Keys, w: number) {
    const free = this.state === 'free',
      ground = this.grounded,
      on = this.sprinting;
    if (this.state === 'dash') return;
    this.sprinting = free && ground && !!k.sprint && !!w && !k.hold && !this.prone && !this.winded && this.stamina > 0;
    if (this.sprinting) {
      this.stamina = max(0, this.stamina - dt / 1.6);
      this.breath = 0.45;
      if (!this.stamina) this.winded = true;
      if (!on) this.puff(-w, 3);
    } else this.catchBreath(dt);
    if (!free) {
      this.vx += -this.vx * min(1, dt * (this.state === 'slide' ? 1.6 : 4));
      return;
    }
    const top = ground ? (this.sprinting ? SPRINT : RUN) : this.swift ? GLIDE : RUN,
      goal = k.hold && ground ? 0 : w * (this.prone ? CRAWL : top),
      turning = goal * this.vx < 0;
    if (turning && ground && abs(this.vx) > 80) this.puff(sign(this.vx), 2);
    // Turning is the quickest of all; in the air he keeps some of his swing when nothing is held.
    const rate =
        this.loose && !ground && !turning && abs(this.vx) > abs(goal)
          ? goal
            ? 110
            : 190
          : turning
            ? ground
              ? 2100
              : 1150
            : goal && abs(this.vx) > abs(goal)
              ? 700
              : goal
                ? ground
                  ? 950
                  : 800
                : ground
                  ? 1300
                  : this.twin
                    ? 1300
                    : 480,
      gap = goal - this.vx;
    this.vx += sign(gap) * min(abs(gap), rate * dt);
  }
  private catchBreath(dt: number) {
    if (this.breath > 0) {
      this.breath -= dt;
      return;
    }
    this.stamina = min(1, this.stamina + dt / 1.7);
    if (this.stamina > 0.35) this.winded = false;
  }
  private puff(d: number, n: number) {
    for (let i = 0; i < n; i++)
      this.dust.push({
        x: this.x + (i - (n - 1) / 2) * 3,
        y: this.y,
        vx: d ? d * (40 + i * 22) : (i - (n - 1) / 2) * 42,
        t: i * 0.02,
      });
  }
  /** Where the rifle is: the frame that holds it, and how far that frame is moved. */
  private barrel(fire: boolean): [string, number, number] {
    if (this.prone) return ['prone', 0, this.crawling ? 1.4 : 0];
    if (this.split) return [fire ? 'armFire' : 'arm', ...this.arm];
    if (this.twin && !this.falling) return [this.hand ? 'twinFar' : 'twinNear', ...this.waist()];
    return [this.torso(fire), ...this.waist()];
  }
  /** Which of the nine leans of the long fall. */
  private get lean() {
    const n = (v: number) => (v < -45 ? 0 : v > 45 ? 2 : 1);
    return n(this.vy) * 3 + n(this.vx);
  }
  /** Both weapons, in the air, with nothing to hold on to. */
  private get rolling() {
    return this.twin && !this.grounded && !this.on && this.state === 'free' && this.air > 0.07;
  }
  /** The picture of the roll, and which way the far weapon points in it. */
  private get turned() {
    return turning(this.above ? 'whirl' : 'wheel', this.air * ROLLS);
  }
  private get bearing(): [number, number] {
    const a = this.air * ROLLS * 2 * PI;
    return this.above ? [cos(a), sin(a)] : [cos(a) * this.roll, -sin(a)];
  }
  private muzzle(aim = this.aim, hand = this.hand): [number, number] {
    if (this.on === 'fall') {
      const f = HERO.frames[clip('plunge', this.lean)];
      return [f[8] * SIZE - (this.twin && hand ? 22 : 0), (f[9] - 24) * SIZE];
    }
    if (this.rolling) {
      const f = HERO.frames[this.turned],
        at = hand ? 10 : 8;
      return [f[at] * SIZE * (this.above ? 1 : this.roll), (f[at + 1] + (this.above ? 0 : 4)) * SIZE];
    }
    let [n, x, y] = this.barrel(false);
    // The one that hasn't kicked lies still.
    if (this.twin && !this.split) n = hand ? 'twinNear' : 'twinFar';
    const i = this.prone ? 0 : round(aim) + 4,
      f = HERO.frames[clip(n, i)];
    if (this.twin && hand && !this.split) return [(x + f[10]) * SIZE * this.dir, (y + f[11]) * SIZE];
    // Of the two that are drawn on their own, the far one always lies the same way from the near one.
    if (this.twin && hand) {
      const a = ((i - 4) * PI) / 8,
        [u, v] = TWIN_AIR;
      x += u * cos(a) - v * sin(a);
      y += u * sin(a) + v * cos(a);
    }
    return [(x + f[8]) * SIZE * this.dir, (y + f[9]) * SIZE];
  }
  private count = 0;
  private rolled = false;
  /** He faces a boss: his Arsenal says so. */
  duel = false;
  /** How much stronger everything he fires is, here. */
  get might() {
    return this.duel ? MIGHT.bosses : MIGHT.mobs;
  }
  private shoot(hand: number, gun: Weapon) {
    this.fire = 1;
    this.pressed = gun.gap + 0.1;
    this.hand = hand;
    const a = (this.aim * PI) / 8,
      rolls = this.rolling,
      far = this.mark ? hypot(...this.mark) : undefined;
    let [mx, my] = this.muzzle(),
      ux = cos(a) * this.dir,
      uy = sin(a);
    // From the muzzle through the very point aimed at. What is so close that the gun nearly reaches it is shot along the line from his shoulder, and from in front of it.
    if (rolls) {
      const e = hand ? 1 : -1;
      [ux, uy] = this.bearing.map(v => v * e);
    } else if (far && !this.prone) {
      if (far > CLOSE) {
        const X = this.mark![0] - mx,
          Y = this.mark![1] + SHOULDER - my,
          L = hypot(X, Y);
        ux = X / L;
        uy = Y / L;
      } else {
        [ux, uy] = this.mark!.map(v => v / far);
        const r = max(6, min(far - 10, hypot(mx, my - SHOULDER)));
        if (!this.falling) {
          mx = ux * r;
          my = SHOULDER + uy * r;
        }
      }
    }
    this.fired.push({ hand, gun, x: this.x + mx, y: this.y + my });
    if (this.falling) return;
    // Flames waver a little. Everything else leaves straight for the point he aims at, seekers too; they bend afterwards.
    const n = this.count++,
      off = gun.id === 'flame' ? 0.07 * sin(n * 2.4) : 0;
    if (off) {
      const c = cos(off),
        q = sin(off);
      [ux, uy] = [ux * c - uy * q, ux * q + uy * c];
    }
    const many = gun.fan?.[0] ?? 1,
      side = gun.fan ? spread(gun.fan, this.prone || rolls ? undefined : far) : 0;
    for (let i = 0; i < many; i++) {
      const w = many > 1 ? side * ((2 * i) / (many - 1) - 1) : 0,
        c = cos(w),
        q = sin(w),
        s: Shot = {
          x: this.x + mx,
          y: this.y + my,
          vx: (ux * c - uy * q) * gun.speed,
          vy: (ux * q + uy * c) * gun.speed,
          t: 0,
          gun,
          tight: gun.tight?.[1],
          power:
            gun.power *
            (rolls && gun.turn ? ROLL : 1) *
            this.might *
            (this.duel ? (gun.boss ?? 1) : 1) *
            (gun.tight?.[1] ?? 1),
          wide: gun.wide?.[0],
        };
      if (rolls) s.stray = true;
      if (gun.turn) s.tail = [];
      this.shots.push(s);
    }
  }
  /** Flickers while he cannot be hurt. */
  /** Doesn't blink while he can't be hurt: he throws a shadow that would blink with him. */
  whole = false;
  private get blink() {
    return !this.whole && this.safe > 0 && this.state === 'free' && floor(this.safe * 24) % 4 === 1;
  }
  private get crawling() {
    return this.prone && abs(this.vx) > 6;
  }
  private get running() {
    return this.grounded && abs(this.vx) > 24;
  }
  /** Moving at sprinting speed, and forwards. */
  private get fast() {
    return this.grounded && this.vx * this.dir > 118;
  }
  /** In the turning part of a somersault. */
  private get curled() {
    return !this.grounded && !this.open && this.state === 'free' && this.air > 0.07 && this.vy > -290;
  }
  /** The arm with the rifle is drawn apart from his body. */
  private get split() {
    return !!this.on || this.curled;
  }
  private get arm(): [number, number] {
    const o = ARMS[this.on ?? 'spin'] ?? ARMS.spin;
    if (this.on !== 'rope') return o;
    const a = this.tilt * this.dir,
      x = o[0] - 2.9 - 2 * this.trailing,
      y = o[1] + 31.7 - MID / SIZE;
    return [x * cos(a) - y * sin(a) + 2.9, x * sin(a) + y * cos(a) + MID / SIZE - 31.7];
  }
  private torso(fire: boolean) {
    return (this.fast ? 'dive' : this.running ? 'lean' : 'aim') + (fire ? 'Fire' : '');
  }
  private legs(t: number) {
    if (!this.grounded) return clip('air', this.vy > 30 ? 2 - this.vy / 60 : 3 - (this.vy + 20) / 70);
    if (this.running) return turning(this.fast ? 'sprint' : 'run', this.stride);
    if (this.twin && !this.on) return clip('plant', this.landed < 0.08 ? 3 : min(2, (this.planted / PLANT) * 2.99));
    return this.landed < 0.09 ? clip('land', 0) : turning('stand', t * 0.8);
  }
  private last = 0;
  private breathing = 0;
  /** How far this frame's hips are from where the torso was carved. */
  private waist(): [number, number] {
    const f = HERO.frames[this.legs(this.last)];
    return [f[6], f[7] - TORSO_HIP];
  }
  /** Pose now, as sheet frames: one whole body, or legs and torso. */
  sprites(t: number, G: number, ox = 0): Sprite[] {
    this.last = t;
    const one = (frame: number, x = 0, y = 0, d = this.dir, z = 44): Sprite => ({
      frame,
      x: ox + this.x + x * SIZE * d,
      y: G + this.y + y * SIZE,
      z,
      scale: SIZE,
      mirror: d,
      glow: max(0, min(1, 0.74 + 0.16 * pulse(t) + this.heat * 0.16)),
    });
    if (this.state === 'dead')
      return [one(clip('death', [0.12, 0.3, 0.46, 0.62, 1, 1.16].filter(q => this.since > q).length))];
    if (this.blink) return [];
    if (this.on === 'rope') return this.hung(one);
    if (this.state === 'hurt') return [one(clip('hurt', this.since * 6))];
    if (this.state === 'slide') return [one(clip('slide', this.since < 0.05 || this.since > 0.29 ? 0 : 1))];
    if (this.prone)
      return this.crawling && this.fire <= 0.45
        ? [one(turning('crawl', (this.stride * STRIDE) / 20))]
        : [one(clip('prone', this.fire > 0.45 ? 1 : 0), 0, this.crawling ? 1.4 : 0)];
    if (this.falling && (this.on === 'fall' || this.state === 'dash')) {
      const hot = this.fire > 0.45;
      return [
        one(
          hot
            ? clip(this.twin ? 'plungeTwin' : 'plungeFire', this.lean)
            : clip('plunge', this.lean + (floor(this.crept) % 2) * 9),
          0,
          -24,
          1,
        ),
      ];
    }
    if (this.on === 'flung' && this.armed <= 0) return [one(clip('flung', this.crept % 8))];
    if (this.state === 'dash') return [one(clip('dash', 0), 0, 0, this.roll)];
    if (this.rolling) return [this.above ? one(this.turned, 0, 0, 1) : one(this.turned, 0, 4, this.roll)];
    // The somersault never stops for a shot: the body turns with his flight, the rifle stays on the target.
    if (this.split) {
      const i = this.on ? this.crept / 8 : this.air * TURNS,
        flank = this.on === 'wall' && this.side !== 0,
        body = flank
          ? 'scale'
          : this.on
            ? { wall: 'climb', bar: 'hang', fall: 'plunge', flung: 'flungBall' }[this.on]
            : 'ball',
        q = round(this.shown),
        a = (q * PI) / 8,
        gun = (hand: number) => clip(this.fire > 0.45 && this.hand === hand ? 'armFire' : 'arm', q + 4),
        [u, v] = TWIN_AIR;
      return this.on || this.armed > 0
        ? [
            ...(this.twin
              ? [
                  one(
                    gun(1),
                    this.arm[0] + u * cos(a) - v * sin(a),
                    this.arm[1] + u * sin(a) + v * cos(a),
                    this.dir,
                    34,
                  ),
                ]
              : []),
            this.on
              ? one(turning(body, i), 0, 0, flank ? this.side : this.dir)
              : one(turning(body, i), 0, 4, this.roll),
            one(this.twin ? gun(0) : clip(this.barrel(this.fire > 0.45)[0], q + 4), ...this.arm, this.dir, 50),
          ]
        : [one(turning('spin', i), 0, 4, this.roll)];
    }
    const [x, y] = this.waist();
    return [
      one(this.legs(t)),
      one(clip(this.twin ? this.barrel(true)[0] : this.torso(this.fire > 0.45), round(this.shown) + 4), x, y),
    ];
  }
  /** On the cable: his body turns with it, his legs trail behind the swing, and the rifle stays on the target. */
  private hung(one: (frame: number, x?: number, y?: number, d?: number, z?: number) => Sprite): Sprite[] {
    const a = this.tilt,
      c = cos(a),
      s = sin(a),
      body = one(clip('swing', 3 + 3 * this.trailing));
    body.x += s * MID;
    body.y += MID - c * MID;
    body.angle = a;
    const q = round(this.shown),
      g = (q * PI) / 8,
      [x, y] = this.arm,
      [u, v] = TWIN_AIR,
      gun = (hand: number) => clip(this.fire > 0.45 && this.hand === hand ? 'armFire' : 'arm', q + 4);
    return [
      ...(this.twin ? [one(gun(1), x + u * cos(g) - v * sin(g), y + u * sin(g) + v * cos(g), this.dir, 34)] : []),
      body,
      one(gun(0), x, y, this.dir, 50),
    ];
  }
  /** Which way his legs trail: -1 swinging backwards, 1 forwards, in thirds. */
  private get trailing() {
    return max(-3, min(3, round((this.vx * this.dir) / 75))) / 3;
  }
  /** The hand on the cable. */
  private get fist(): [number, number] {
    return this.on === 'rope'
      ? [this.x - sin(this.tilt) * GRIP, this.y + MID + cos(this.tilt) * GRIP]
      : [this.x + this.dir * 4, this.y + (this.prone ? 8 : 27)];
  }
  /** Shots and muzzle fire, shifted sideways by ox. Also says where the light in his visor and rifle is. */
  build(r: Limbs, G: number, ox = 0) {
    r.n = 0;
    const d = this.dir;
    /* as the gun is drawn, which turns a little later than he aims */ const a =
        ((this.prone ? 0 : this.shown) * PI) / 8,
      rolls = this.rolling,
      pair = this.twin && !this.falling,
      /* Both burn all the time, or the light would jump from hand to hand with every shot. */ ends = (
        pair ? [0, 1] : [this.hand]
      ).map(hand => {
        const [mx, my] = this.muzzle(this.shown, hand),
          e = hand ? 1 : -1,
          [bx, by] = this.bearing;
        return {
          m: [ox + this.x + mx, G + this.y + my, 60] as V,
          // Seen from above, what points towards us is drawn lower.
          u: rolls ? [bx * e, by * e * (this.above ? -0.5 : 1)] : [cos(a) * d, sin(a)],
          gun: this.weapons[hand] ?? this.weapons[0],
          fire: hand === this.hand ? this.fire : 0,
        };
      }),
      m: V = rolls ? [ox + this.x, G + this.y + SHOULDER, 60] : ends[0].m;
    // What fires fast keeps one small flame at its mouth that only shivers. A flash with every shot would make the whole picture blink.
    for (const {
      m,
      u: [ux, uy],
      gun,
      fire,
    } of ends) {
      const big = gun.id === 'missile',
        k = big ? fire : 0.45 + 0.2 * fire;
      if ((big ? fire > 0.35 : this.pressed > 0.04) && this.state === 'free' && !this.falling) {
        r.part(
          [m[0] - ux * 3, m[1] - uy * 3, 62],
          2.6 * k,
          [m[0] + ux * 9 * k, m[1] + uy * 9 * k, 62],
          0.3,
          6,
          0,
          big ? 1 : 0.78,
        );
        if (big)
          for (const s of [1, -1])
            r.part(
              [m[0] - ux * 2, m[1] - uy * 2, 61],
              1.3 * k,
              [m[0] + (ux * 3 - uy * 6 * s) * k, m[1] + (uy * 3 + ux * 6 * s) * k, 61],
              0.2,
              6,
              0,
              1,
            );
      }
      if (this.state === 'free' && !this.falling && !this.blink)
        drawLoaded(r, gun, m, ux, uy, (this.breathing += 0.016 / ends.length));
    }
    if (this.claw) {
      const [x, y] = this.fist;
      drawClaw(r, this.claw, [ox + x, G + y, 40], ox, G);
    }
    for (const q of this.dust)
      if (q.t > 0) {
        const u = q.t / 0.34,
          X = ox + q.x,
          Y = G + q.y + 1.5 + u * 5;
        r.part([X, Y, 47], 1.9 * (1 - u), [X + q.vx * 0.05, Y + 1.5, 47], 1.2 * (1 - u), 2);
      }
    // A dash tears three threads of his light out behind him, and they fade just after it.
    if (this.trail > 0 && !this.falling) {
      const e = this.roll,
        k = this.trail;
      for (const [y, l, w] of this.grounded
        ? [
            [15, 26, 0.6],
            [9, 42, 1.1],
            [4, 30, 0.7],
          ]
        : [
            [25, 32, 0.8],
            [19, 46, 1.2],
            [14, 28, 0.6],
          ])
        r.part(
          [ox + this.x - e * 6, G + this.y + y, 36],
          w * k,
          [ox + this.x - e * (6 + l * k), G + this.y + y + 1, 34],
          0.2,
          6,
          0,
          0.75 * k,
        );
    }
    for (const s of this.shots) drawShot(r, s, ox, G);
    const low = this.prone || this.state === 'slide' || this.state === 'dead';
    return { slit: [ox + this.x + d * 3, G + this.y + (this.falling ? 0 : low ? 18 : 36), 60] as V, muzzle: m };
  }
}
/** How far the cable leans: he hangs x to the right of the hook and y below it. Positive turns him to the left, as sprites do. */
const lean2 = (x: number, y: number) => Math.atan2(x, y);
/** Two quick beats, then a rest. */
export const pulse = (t: number) => {
  const f = (t * 1.15) % 1,
    b = (c: number) => Math.exp(-(((f - c) / 0.06) ** 2));
  return b(0.12) + 0.7 * b(0.32);
};
