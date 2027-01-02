// The moment in which she drags him into her world, held: at the height of the storm time almost stops. Everything hangs in the air, the camera goes once round him, and then time snaps back. Nothing of the scene is changed, and nothing in it can hurt.
import { CROSS } from './Crossing';
import { clamp, ease } from '../combat';
import { mixShot, type Shot as Shot3, type V3 } from '../colossus/space';
import { WEAPONS, type Shot as Pulse } from '../weapons';
import type { Keys } from '../player/Hero';
const { PI, max, min, sin, cos, atan2, hypot } = Math,
  mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** from: on the clock of her coming. lasts: seconds of the one who watches. stops, goes: how long time takes to stop and to go on. rate: how fast it runs in between. */
export const SLOW = { from: CROSS.tears + 0.6, lasts: 4.2, stops: 0.55, goes: 0.3, rate: 0.022 };
/** So many pictures of him, from all sides: see tools/hero/clips.ts. */
export const ROUND = 96;
/** u: 0..1 through the moment. How far the camera has gone round him, how far he has turned towards her, and how much he has been torn off his feet. */
export function round(u: number): { yaw: number; heading: number; held: number } {
  const q = max(0, min(1, u)),
    held = ease(q / 0.2) * (1 - ease((q - 0.84) / 0.16));
  return { yaw: 2 * PI * (0.35 * q + 0.65 * ease(q)), heading: held * 1.35, held };
}
/** How fast time runs, r seconds into it. */
export const pace = (r: number) =>
  r < 0 || r > SLOW.lasts
    ? 1
    : SLOW.rate + (1 - SLOW.rate) * max((1 - min(1, r / SLOW.stops)) ** 2, 1 - ease((SLOW.lasts - r) / SLOW.goes));
/** Seconds before a fresh jump or dash skips the rest. */
const SKIP = 0.8,
  /** How far before him she stands in it, and how much further off while the camera goes through between them, so that no leg covers it. */
  STANDS = 104,
  AWAY = 62,
  /** When the last three shots leave the gun, and how high they hang. */
  FIRES = [0.26, 0.36, 0.5],
  HANGS = 41;
type Shot = Pulse & { high: number; hangs?: number };
/** The storm drags him to where she wants him. c: on the clock of her coming, x and z: from her to him. Where he is after dt. */
export function dragged(c: number, dt: number, x: number, z: number): [number, number] {
  const u = (c - CROSS.tears) / (SLOW.from - CROSS.tears);
  if (u < 0 || u > 1) return [x, z];
  const left = (t: number) => 1 - ease(min(1, t)),
    k = min(1, 1 - left(u + dt / (SLOW.from - CROSS.tears)) / max(1e-4, left(u))),
    a = atan2(x, z),
    d = hypot(x, z);
  return [sin(a * (1 - k)) * (d + (STANDS - d) * k), cos(a * (1 - k)) * (d + (STANDS - d) * k)];
}
/** The moment while it lasts. Only looks: the rules go on, at the pace it gives them. */
export class Slow {
  /** Real seconds into it. */
  r = 0;
  private held = true;
  private fired = 0;
  /** side: which way he faces. The camera goes round him on that side. */
  constructor(readonly side: number) {}
  get on() {
    return this.r < SLOW.lasts;
  }
  /** One step of real time. Returns how much of it passes in the world. */
  step(dt: number, keys: Keys): number {
    const press = !!(keys.jump || keys.dash);
    if (press && !this.held && this.r > SKIP) this.r = SLOW.lasts;
    else this.r += dt;
    this.held = press;
    return this.on ? dt * pace(this.r) : dt;
  }
  /** What he fires while time stops leaves the gun, and hangs between him and her. */
  fire(shots: Pulse[], x: number, z: number, to: { x: number; z: number }) {
    const { held } = round(this.r / SLOW.lasts),
      gun = WEAPONS.rifle;
    while (this.fired < FIRES.length && this.r >= FIRES[this.fired]) {
      const n = this.fired++ - 1,
        a = atan2(to.z - z, to.x - x) + 0.07 * n * this.side,
        v = gun.speed * 1.15;
      shots.push({
        gun,
        power: gun.power,
        t: 0,
        x: x + cos(a) * 19 + 7 * this.side,
        y: z + sin(a) * 19,
        vx: cos(a) * v,
        vy: sin(a) * v,
        high: HANGS,
        hangs: HANGS + 2 * n,
      } as Shot);
    }
    for (const q of shots as Shot[]) if (q.hangs) q.high = this.on ? 24 + (q.hangs - 24) * held : 24;
  }
  /** Where the camera is. base: where it would be without this. */
  shot(base: Shot3, at: { eye: number[]; him: number[]; her: number[] }, lift: number): { p: V3; shot: Shot3 } {
    const k = ease(this.r / 0.9) * (1 - ease((this.r - SLOW.lasts + 0.75) / 0.75)),
      { yaw } = round(this.r / SLOW.lasts),
      // From the side he and she stand against each other; before his face there is only him.
      side = max(0, sin(yaw)) ** 1.5,
      front = max(0, -cos(yaw)),
      back = max(0, -sin(yaw)),
      both = 0.4 * side + 0.34 * back,
      shot = mixShot(
        base,
        {
          half: mix(mix(54, 76, max(side, back)), 31, front ** 1.5),
          x: 0,
          y: mix(mix(24, 34, max(side, back)), 27, front) + lift,
          yaw: 0,
          pitch: mix(mix(0.34, 0.1, side), 0.17, max(front, 0.7 * back)),
          roll: 0.1 * sin(yaw) * this.side,
        },
        k,
      ),
      on = (i: number) => mix(at.eye[i], mix(at.him[i], at.her[i], both), k);
    shot.yaw = yaw * this.side;
    return { p: [on(0), 0, on(1)], shot };
  }
  /** How far he has been lifted off his feet. */
  get lift() {
    return round(this.r / SLOW.lasts).held * (13 + 1.5 * sin(this.r * 1.7));
  }
  /** What the picture needs: how still the storm hangs, which picture of him, how much of the shaking is left, how far she is pushed back, and whether his shots are nearer than he is. */
  get picture() {
    const u = this.r / SLOW.lasts,
      { yaw, held } = round(u);
    return {
      hang: 1 - clamp((pace(this.r) - SLOW.rate) / (1 - SLOW.rate), 0, 1),
      frame: min(ROUND - 1, Math.round(u * (ROUND - 1))),
      shakes: 1 - held,
      back: AWAY * ease((0.05 - cos(yaw)) / 0.75),
      before: cos(yaw) < 0,
    };
  }
}
