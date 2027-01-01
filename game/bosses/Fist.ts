// The way out of the hall. Something outside has felt him: it lays itself over the window, finger by finger, and closes. The hall breaks, and the
// air takes him with it. Only looks and sounds until it takes hold of him; game/colossus/Cast.ts goes on from the very same picture.
import { swing, type Frame, type Light, type Shards } from '../../engine/renderer/Renderer';
import { clamp, ease, type Event } from '../combat';
import type { Keys } from '../player/Hero';
import { SUN } from '../colossus/giant';
import { Camera, T } from '../colossus/space';
import { swell, view } from '../colossus/Cast';
import { BREACH, COVER, CRACKS, DARK, END, GLOW, HOLE, IN, LEAN, breach, eye, seen, shards } from './Hole';
export { BREACH, CRACKS, DARK, END, GAP } from './Hole';
const { exp, sin, max, min } = Math;
export const SOUNDS: [number, string, number][] = [
  [0, 'giantGroan', 0.28],
  [COVER + 0.1, 'handRise', 0.3],
  [COVER + 0.5, 'land', 1],
  [COVER + 0.95, 'rubble', 0.4],
  [COVER + 1.4, 'handSlap', 0.35],
  [DARK, 'giantHeart', 0.9],
  [DARK + 0.02, 'rubble', 0.5],
  [CRACKS[0], 'blastCrack', 0.7],
  [CRACKS[1], 'blastCrack', 0.85],
  [CRACKS[1], 'boneLand', 1],
  [CRACKS[2], 'blastCrack', 1],
  [CRACKS[2], 'collapse', 0.8],
  [BREACH, 'caulTear', 0.8],
  [BREACH + 0.05, 'sunPull', 0.7],
  [END - 0.1, 'blast', 0.8],
];
export class Fist {
  t = 0;
  private held = true;
  private from: [number, number] | null = null;
  /** The player has had enough. */
  skipped = false;
  /** What comes next is loaded. Until then it holds still in the dark. */
  ready = true;
  private waited = 0;
  /** Its grip: he can no longer move. */
  get grips() {
    return this.t >= BREACH;
  }
  get over() {
    return this.t >= END;
  }
  /** One step. Moves the hero once the air has taken him: feet, on the flat floor. */
  step(dt: number, keys: Keys, hero: { x: number; y: number }, ground: number): Event[] {
    const was = this.t,
      out: Event[] = [],
      press = !!(keys.jump || keys.dash);
    if (!this.ready && was < DARK + 0.4 && was + dt >= DARK + 0.4 && (this.waited += dt) < 12) return out;
    this.t = min(END, was + dt);
    if (press && !this.held && was > CRACKS[0]) {
      this.skipped = true;
      this.t = END;
      return out;
    }
    this.held = press;
    for (const [at, kind, level] of SOUNDS) if (was <= at && this.t > at) out.push({ kind, x: 0, y: 0, level });
    if (this.grips) {
      this.from ??= [hero.x, hero.y];
      const k = clamp((this.t - BREACH) / (END - BREACH), 0, 1),
        q = k * k * (1.6 - 0.6 * k),
        lift = 26 * ease(k / 0.35) * (1 - q);
      hero.x = this.from[0] * (1 - q) + HOLE[0] * q;
      hero.y = this.from[1] * (1 - q) + (HOLE[1] - ground - 24) * q + lift;
    }
    return out;
  }
  /** How small he is by now, seen from the hall. */
  get size() {
    const k = clamp((this.t - BREACH) / (END - BREACH), 0, 1);
    return 1 / (1 + 1.45 * k ** 1.7);
  }
  /** How far the whole hall leans, in radians. */
  private get lean() {
    const t = this.t;
    return (
      LEAN *
      (0.3 * ease((t - DARK) / 0.5) +
        0.2 * ease((t - CRACKS[0]) / 0.12) +
        0.2 * ease((t - CRACKS[1]) / 0.12) +
        0.3 * ease((t - CRACKS[2]) / 0.12))
    );
  }
  /** How far down the floor he is pulled a second. */
  get slide() {
    return this.t > CRACKS[0] && !this.grips ? 420 * this.lean : 0;
  }
  dress(f: Frame): Frame {
    const t = this.t,
      shut = clamp((t - COVER) / (DARK - COVER), 0, 1),
      cover = ease(shut),
      gone = 1 - 0.93 * cover,
      crack =
        [0, 1, 2].reduce((n, i) => n + ease((t - CRACKS[i]) / 0.22) * [46, 62, 90][i], 0) +
        260 * ease((t - BREACH) / 0.8),
      burst = ease((t - BREACH) / (END - BREACH)),
      lean = this.lean;
    const o = eye(lean, t),
      dim = (c: number[], k: number) => c.map(v => v * k),
      C = f.colours,
      own = (l: Light) => l.color[2] > l.color[0] * 1.6 && l.range < 200;
    const m = f.marks;
    for (let i = 0; i < m.n; i++) {
      const q = i * 8,
        [x, y] = swing(o, m.data[q + 1], m.data[q + 2], 58);
      m.data[q + 1] = x;
      m.data[q + 2] = y;
    }
    const lights = f.lights.map(l => {
        const [x, y] = swing(o, l.at[0], l.at[1], max(-480, l.at[2]));
        return {
          ...l,
          at: [x, y, l.at[2]] as Light['at'],
          k: l.k * (own(l) ? 1 + 0.5 * cover : gone),
          air: l.air * (own(l) ? 1 : gone),
        };
      }),
      hole = seen(o);
    // Light breaks in where the wall gives.
    if (crack > 0) {
      lights.splice(2, 0, {
        at: [...swing(o, HOLE[0], HOLE[1], 0), 30],
        range: 90 + crack * 0.8,
        color: GLOW,
        k: 0.4 + crack / 260 + 0.5 * burst,
        air: 0.05 + 0.06 * burst,
      });
    }
    const jolt = this.still(t);
    return {
      ...f,
      lights: lights.slice(0, 8),
      orbit: o,
      colours: {
        ...C,
        hazeIn: dim(C.hazeIn, gone),
        hazeOut: dim(C.hazeOut, gone * 0.8 + 0.02),
        amb: dim(C.amb, 0.35 + 0.65 * gone),
        win: swing(o, C.win[0], C.win[1], -480),
      },
      outside: { k: shut, tilt: 0.12 - lean * 0.4, squeeze: ease((t - CRACKS[0]) / 1.4) },
      focus: swing(o, ...f.focus, 60),
      shake: [f.shake![0] + jolt * sin(t * 91), f.shake![1] + jolt * 0.6 * sin(t * 73 + 1)],
      fade: max(f.fade ?? 0, 0),
      ...(t > CRACKS[0] - 0.5 ? { breach: breach(t, hole, behind()) } : {}),
      ...(crack > 0
        ? {
            shards: {
              ...shards(0),
              reach: crack,
              heave: 0.25 + 0.35 * ease((t - CRACKS[1]) / 0.3) + 0.5 * burst,
              hole,
              power: 0.7 + 0.3 * ease((t - CRACKS[2]) / 0.2) + 0.5 * burst,
              cam: [0, 0, IN * burst, 0] as Shards['cam'],
            },
          }
        : {}),
    };
  }
  /** How hard the hall shakes. */
  private still(t: number) {
    let j = 0;
    for (const at of [COVER + 0.5, COVER + 0.95, COVER + 1.4, DARK]) if (t > at) j += 1.6 * exp(-(t - at) * 7);
    CRACKS.forEach((at, i) => {
      if (t > at) j += (4 + 2 * i) * exp(-(t - at) * 5);
    });
    return j + (t > CRACKS[0] ? 0.7 : 0) + 2.2 * ease((t - BREACH) / 0.8);
  }
}
/** What the camera outside sees first. */
const behind = () => {
  const c = new Camera(),
    v = view(0);
  c.aim(v.spot, v.shot, 16 / 9);
  return {
    turn: [...c.right, ...c.up, ...c.back],
    lens: T,
    sun: SUN as unknown as number[],
    size: swell(0),
    east: c.eye[0],
  };
};
