// The last shot: the hit that ends the Saint makes time stop, but not its own light. The camera swings round the flat scene while the light
// goes in through his ribs, up his spine and out of his face; then everything comes back at once. Only looks: the rules wait until it is over.
import { swing, type Frame, type Light, type Orbit } from '../../engine/renderer/Renderer';
import { clamp, ease, type Event } from '../combat';
import { lin } from '../levels/themes';
import type { Keys } from '../player/Hero';
type Point = [number, number, number];
/** Seconds that time stands still, how long it takes to run at full speed again, and how long the player has to have seen it before a fresh jump or dash skips the rest. */
export const STILL = 5.2,
  WAKE = 1.1,
  SKIP = 0.8;
/** When its sounds come, as a share of the standstill. */
const SOUNDS: [number, string, number][] = [
  [0, 'solid', 1],
  [0, 'sunOut', 0.8],
  [0.02, 'lost', 0.5],
  [0.4, 'nukeDraw', 0.7],
  [0.84, 'warnBreath', 0.55],
];
export class LastShot {
  t = 0;
  private debt = 0;
  private held = true;
  private path: Point[];
  /** Which side the camera goes to first: the hero's. */
  private side: number;
  /** hit: where the shot met him, and which way it flew. body, face: the middle of his ribs and of his skull. All on the stage. */
  constructor(
    private hero: [number, number],
    hit: Event,
    ground: number,
    body: [number, number],
    private face: [number, number],
  ) {
    const L = Math.hypot(hit.vx ?? 0, hit.vy ?? 0),
      dx = L ? hit.vx! / L : -Math.sign(hero[0]),
      dy = L ? hit.vy! / L : 0,
      x = hit.x,
      y = hit.y + ground,
      [bx, by] = body,
      [fx, fy] = face;
    this.side = hero[0] > 0 ? -1 : 1;
    this.path = [
      [x - dx * 26, y - dy * 26, 90],
      [(x + bx) / 2, (y + by) / 2, 34],
      [bx + 8 * this.side, by + 14, -28],
      [(bx + fx) / 2 - 6 * this.side, (by + fy) / 2 + 8, -34],
      [fx, fy, 6],
      [fx, fy + 6, 70],
    ];
  }
  /** Time still stands. */
  get still() {
    return this.t < STILL;
  }
  /** The picture has come all the way back. */
  get over() {
    return this.t >= STILL + WAKE;
  }
  /** One step of 1/60 s, whatever the world does. Says what is heard. */
  step(dt: number, keys: Keys): Event[] {
    const was = this.t,
      press = !!(keys.jump || keys.dash),
      out: Event[] = [];
    this.t += dt;
    if (was < STILL && this.t > SKIP && press && !this.held) this.t = STILL;
    this.held = press;
    if (this.t > STILL && was < STILL) this.t = STILL;
    if (this.still)
      for (const [at, kind, level] of SOUNDS)
        if (was <= at * STILL && this.t > at * STILL) out.push({ kind, x: this.face[0], y: 0, level });
    return out;
  }
  /** Afterwards time runs slowly at first. False: the world waits another step. */
  runs(): boolean {
    this.debt += 0.25 + 0.75 * ease((this.t - STILL) / WAKE);
    if (this.debt < 1) return false;
    this.debt--;
    return true;
  }
  /** The frozen picture, seen by the moving camera. */
  dress(f: Frame): Frame {
    const { t, side, face } = this,
      s = Math.min(1, t / STILL),
      k = ease(s / 0.2) * (1 - ease((t - STILL) / (WAKE * 0.8))),
      end = ease((s - 0.84) / 0.16),
      near = clamp(this.hero[0] * 0.5, -46, 46),
      far = clamp((Math.abs(this.hero[0]) - 80) / 90, 0, 1); // from the wall, the camera keeps further away
    // Out to his side, slowly round to the other, and in towards the light.
    const o: Orbit = {
      x: -(100 - 40 * far) * side * Math.sin(Math.min(1, s * 1.05) * Math.PI * 1.5) * k,
      y: -26 * Math.sin(s * Math.PI) * k,
      far: 520,
      roll: 0.05 * side * Math.sin(s * Math.PI * 1.5) * k,
      pivot: [0, 110, 20],
      zoom: 1 + (0.3 - 0.2 * far + 0.24 * ease(s)) * k,
      at: [(near + (face[0] * 0.4 - near) * ease(s)) * k, 108 + (15 + clamp((face[1] - 168) * 0.5, 0, 26)) * k],
      relief: 1.7,
    };
    const m = f.marks;
    for (let i = 0; i < m.n; i++) {
      const q = i * 8,
        [x, y] = swing(o, m.data[q + 1], m.data[q + 2], 58);
      m.data[q + 1] = x;
      m.data[q + 2] = y;
    }
    // The light of the shot goes on alone, and everything else gives way to it.
    const v = Math.min(4.999, ease(s * 1.12) * 5),
      i = Math.floor(v),
      P = [0, 1, 2].map(j => this.path[i][j] + (this.path[i + 1][j] - this.path[i][j]) * (v - i)) as Point,
      [X, Y] = swing(o, ...P);
    const lights: Light[] = f.lights.slice(0, 7).map(l => {
      const [x, y] = swing(o, l.at[0], l.at[1], Math.max(-480, l.at[2]));
      return { ...l, at: [x, y, l.at[2]], k: l.k * (1 - 0.78 * k), air: l.air * (1 - 0.6 * k) };
    });
    lights.unshift({
      at: [X, Y, P[2]],
      range: 150 + 190 * end,
      color: lin('#a0f9ff').map((c, j) => c * [1, 1.05, 1.1][j]),
      k: (4.2 + 5 * clamp(-P[2] / 25, 0, 1) + 12 * end) * Math.min(1, k * 4),
      air: 0.28 + 0.7 * end,
    });
    const dim = (c: number[], d: number) => c.map(x => x * (1 - d * k)),
      C = f.colours,
      win = swing(o, C.win[0], C.win[1], -480);
    // Two flashes: a short one as time stops, and the light breaking out.
    const flash =
      t < STILL
        ? Math.max(0.55 * Math.exp(-t * 14), 0.8 * ease((s - 0.975) / 0.025))
        : 0.8 * Math.exp(-(t - STILL) * 9);
    return {
      ...f,
      lights,
      colours: { ...C, hazeIn: dim(C.hazeIn, 0.8), hazeOut: dim(C.hazeOut, 0.5), amb: dim(C.amb, 0.55), win },
      orbit: k > 0.001 ? o : undefined,
      focus: swing(o, ...f.focus, 60),
      fade: (f.fade ?? 0) > 0 ? f.fade : -flash,
      shake: this.still ? [0, 0] : f.shake,
    };
  }
}
