// The blow that ends her, held: the last shot is on its way, and time almost stops. The camera goes once round him, past the shot and her, and then time snaps back and it hits. It only comes when that shot has really met her, and nothing in it can hurt.
import { clamp, ease } from '../combat';
import { mixShot, type Shot as Shot3, type V3 } from '../colossus/space';
import { WEAPONS, type Shot as Pulse } from '../weapons';
import type { Keys } from '../player/Hero';
const { PI, abs, max, min, sin, cos, atan2, hypot } = Math,
  mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** lasts: seconds of the one who watches. stops, goes: how long time takes to stop and to go on. rate: how fast it runs in between. skip: seconds before a fresh jump or dash ends it. */
export const SLOW = { lasts: 4.2, stops: 0.45, goes: 0.22, rate: 0.022, skip: 1.3 };
/** So many pictures of him, from all sides: see tools/hero/clips.ts. */
export const ROUND = 96;
/** How near she may be in it: nearer, and she is shown a little further off. And how much further while the camera goes through between them. */
const NEAR = 92,
  AWAY = 250,
  /** How far the shot has come: where it is seen first, and where it is when time goes on. */
  SHOT = [0.34, 0.6];
/** How far the camera has gone round him, u: 0..1 through the moment. */
export const turned = (u: number) => 2 * PI * (0.3 * clamp(u, 0, 1) + 0.7 * ease(u));
/** How fast time runs, r seconds into it. */
export const pace = (r: number) =>
  r < 0 || r > SLOW.lasts
    ? 1
    : SLOW.rate + (1 - SLOW.rate) * max((1 - min(1, r / SLOW.stops)) ** 2, 1 - ease((SLOW.lasts - r) / SLOW.goes));
export type Last = Pulse & { high: number; hangs?: boolean };
/** The moment while it lasts. Only looks: the rules go on, at the pace it gives them. */
export class Slow {
  /** Real seconds into it. */
  r = 0;
  private held = true;
  /** Which way he faces. The camera goes round him on that side. */
  readonly side: number;
  /** Where she is from him, 0: to his front, a quarter turn: up the field. And how far. */
  private to: number;
  private far: number;
  private from: [number, number];
  /** his, hers: where they stand. hit: where the shot has met her. lift: how high he is in a jump. */
  constructor(
    private his: { x: number; z: number },
    private hers: { x: number; z: number },
    readonly shot: Last,
    private hit: [number, number],
    private lift = 0,
  ) {
    const X = hers.x - his.x,
      Z = hers.z - his.z,
      a = atan2(hit[1] - his.z, hit[0] - his.x);
    this.side = X < 0 ? -1 : 1;
    this.to = atan2(-Z, abs(X));
    this.far = hypot(X, Z);
    this.from = [his.x + cos(a) * 16, his.z + sin(a) * 16];
    shot.hangs = true;
    this.place();
  }
  get on() {
    return this.r < SLOW.lasts;
  }
  /** One step of real time. Returns how much of it passes in the world. */
  step(dt: number, keys: Keys): number {
    const press = !!(keys.jump || keys.dash);
    if (press && !this.held && this.r > SLOW.skip) this.r = SLOW.lasts;
    else this.r += dt;
    this.held = press;
    return this.on ? dt * pace(this.r) : dt;
  }
  /** The shot creeps on, and is let go with the rest. */
  place() {
    const s = this.shot,
      go = 1 - ease((SLOW.lasts - this.r) / SLOW.goes),
      f = mix(mix(SHOT[0], SHOT[1], this.r / SLOW.lasts), 1, go);
    s.x = mix(this.from[0], this.hit[0], f) + this.off[0] * f;
    s.y = mix(this.from[1], this.hit[1], f) + this.off[1] * f;
    s.high = 24 + (9 + this.lift * 0.8) * this.k * (1 - go);
    s.t = 0;
  }
  /** 0..1 and back: how much everything is as this moment wants it. */
  private get k() {
    return ease(this.r / 0.7) * (1 - ease((this.r - SLOW.lasts + 0.6) / 0.6));
  }
  private get yaw() {
    return turned(this.r / SLOW.lasts);
  }
  /** From where one sees him: 0 from his right side, and on round him. */
  private get view() {
    return this.yaw - this.to * ease(this.r / 0.5) * (1 - ease((this.r - SLOW.lasts + 0.5) / 0.5));
  }
  /** How far off she is shown from where she is. */
  get off(): [number, number] {
    const before = ease((sin(this.view) - 0.15) / 0.6),
      n = this.k * (max(0, NEAR - this.far) * (1 - before) + AWAY * before),
      d = max(1, this.far);
    return this.far < 1 ? [0, -n] : [((this.hers.x - this.his.x) / d) * n, ((this.hers.z - this.his.z) / d) * n];
  }
  /** Where the camera is. base: where it would be without this. */
  shoot(base: Shot3, eye: number[], lift: number): { p: V3; shot: Shot3 } {
    const { k, yaw, view } = this,
      // She stands beside him, behind him, or is at the back of whoever looks.
      beside = abs(cos(view)),
      behind = max(0, -sin(view)),
      front = max(0, sin(view)),
      far = max(NEAR, this.far),
      both = 0.5 * beside * (1 - 0.6 * front) + 0.3 * behind,
      shot = mixShot(
        base,
        {
          half: 34 + (beside * (0.5 * far + 8) + behind * (26 + 0.12 * far)) * (1 - 0.75 * front),
          x: 0,
          y: mix(25, 32, max(beside, behind)) + lift,
          yaw: 0,
          pitch: 0.12 + 0.16 * behind,
          roll: 0.09 * sin(yaw) * this.side,
        },
        k,
      ),
      at = (i: 0 | 1, a: number, b: number) => mix(eye[i], mix(a, a + ((b - a) * far) / max(1, this.far), both), k);
    shot.yaw = yaw * this.side;
    return { p: [at(0, this.his.x, this.hers.x), 0, at(1, this.his.z, this.hers.z)], shot };
  }
  /** What the picture needs: which picture of him, how much of the shaking is left, and whether his shot is nearer than he is. */
  get picture() {
    const a = this.view / (2 * PI);
    return {
      frame: Math.round((a - Math.floor(a)) * ROUND) % ROUND,
      shakes: 1 - this.k,
      before: sin(this.view) > 0,
    };
  }
}
/** What is fired when something else than a shot has ended her. */
export const last = (): Last => ({ gun: WEAPONS.rifle, power: 0, t: 0, x: 0, y: 0, vx: 1, vy: 0, high: 24 }) as Last;
