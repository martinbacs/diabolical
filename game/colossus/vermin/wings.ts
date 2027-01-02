// How the lava bats over the fires look: the same carvings as on the climb (ascent/carvings.ts). Reads their rules (Flock.ts), never changes them. Each is a black rag of a thing until the fire rises in its throat.
import type { Piece } from '../../../engine/renderer/Renderer';
import type { Blood } from '../../Blood';
import type { Foe } from '../../enemies/Brood';
import { clamp, ease, type Level } from '../../combat';
import { THROWN, isBat, risen } from './Flock';
const { sin, cos, max, PI } = Math;
/** Keeps its own dark colours with a black line around it; `heat`, 0..1, turns what burns red like iron in a fire. */
const own = (heat: number): [number, number] => {
  const q = 0.3 + 0.6 * heat;
  return [-1000 * q, 1000 * (1 - q)];
};
/** A unit of its body, its head and a wing. */
const BODY = 9.2,
  HEAD = 9.6,
  WING = 15.5,
  /** The fast one is lean, the slow one heavy. */
  SIZE = { swift: 0.82, lavabat: 1.12 },
  /** Seconds a dead one is seen to fall. */
  FALLS = 1.1;
interface Pose {
  x: number;
  y: number;
  way: number;
  pitch: number;
  /** how far its wings have beaten */
  beat: number;
  /** wings laid back: 0 as it hangs in the air, 1 as it shoots along */
  swept: number;
  swell: number;
  spat: number;
  size: number;
  limp: number;
}
function draw(o: Pose, out: Piece[]): [number, number] {
  const { way, pitch, swell, spat, size: S, limp } = o,
    w = o.beat * 2 * PI,
    /* Down hard and up slowly. */
    beat = sin(w + 0.45 * sin(w)) * (1 - limp),
    after = sin(w - 0.95 + 0.45 * sin(w - 0.95)) * (1 - limp),
    c = cos(pitch),
    s = sin(pitch),
    bx = o.x,
    by = o.y - 2.2 * beat + 1.5 * swell,
    at = (x: number, y: number): [number, number] => [
      bx + way * (x * c - y * s) * BODY * S,
      by + (x * s + y * c) * BODY * S,
    ],
    put = (piece: string, p: [number, number], a: number, z: number, k: number, heat: number, mirror = way) =>
      out.push({
        piece,
        x: p[0],
        y: p[1],
        angle: way * a,
        z,
        mirror,
        scale: k * S,
        flail: 0,
        keen: 1,
        lip: own(heat),
      });
  for (const far of [1, 0]) {
    /* The shoulder leads and the hand follows. */
    const up = 1.7 + 0.85 * beat * (1 - 0.35 * swell) + far * -0.5 + 0.55 * o.swept + 0.9 * limp,
      fold = 0.3 - 0.55 * after + 0.45 * max(0, -beat) + 0.35 * o.swept + 0.9 * limp,
      a = pitch + up,
      shoulder = at(0.42 - far * 0.1, 0.16),
      k = WING * (far ? 0.9 : 1),
      wrist: [number, number] = [shoulder[0] + way * cos(a) * k * S, shoulder[1] + sin(a) * k * S];
    /* The skin of a wing lies behind its bone, seen from the head: the same piece turned over. */
    put('lavabattip', wrist, a + fold + PI, far ? 20 : 46, k, 0.1, -way);
    put('lavabatwing', shoulder, a + PI, far ? 21 : 45, k, 0.1, -way);
  }
  const neck = at(0.98, 0.22),
    nod = pitch * (limp ? 1 : 0.35) - 0.1 - 0.12 * beat + 0.32 * swell - 0.25 * spat,
    gape = 0.28 + 0.62 * swell + 0.5 * spat;
  put('lavabat', [bx, by], pitch, 36, BODY, 0.15 + 0.8 * swell);
  put('lavabatjaw', [neck[0] + way * 1.2, neck[1] - 0.9], nod - gape, 39, HEAD, 0.1 + 0.9 * swell);
  put('lavabathead', neck, nod + 0.25 * swell, 40, HEAD, 0.1 + 0.7 * swell);
  return [neck[0] + way * cos(nod) * 6 * S, neck[1] + (sin(nod) * 6 - 1.5) * S];
}
/** All of them, and the dead for as long as they fall. */
export class Flock {
  private seen: Foe[] = [];
  private dead: { f: Foe; t: number }[] = [];
  step(foes: readonly Foe[], dt: number) {
    for (const f of this.seen) if (f.slain && f.gone) this.dead.push({ f, t: 0 });
    this.seen = foes.filter(f => isBat(f.kind));
    for (const d of this.dead) d.t += dt;
    this.dead = this.dead.filter(d => d.t < FALLS);
  }
  clear() {
    this.seen = [];
    this.dead = [];
  }
  draw(out: Piece[], g: Blood, t: number, level: Level) {
    for (const f of this.seen) {
      if (f.gone) continue;
      const swift = f.kind === 'swift',
        swell = ease(risen(f, level)),
        spat = f.cool > 0 && /hover|cross/.test(f.mode) ? max(0, 1 - f.t / 0.25) * +(f.n > 0 || f.t < 0.25) : 0,
        fly = f.vx * f.dir,
        mouth = draw(
          {
            x: f.x + f.pain * sin(t * 80) * 1.5,
            y: f.y,
            way: f.dir || 1,
            /* Nose down at speed, and lower still to look at him below. */
            pitch: clamp(
              (swift ? -0.12 : 0.25) - (swift ? 0.25 : 0.55) * swell + 0.2 * spat + f.vy * 0.0022,
              -0.9,
              0.9,
            ),
            beat: f.from[0] + f.id * 0.37,
            swept: swift ? clamp(fly / 200, 0, 1) * (0.6 + 0.4 * swell) : 0,
            swell,
            spat,
            size: SIZE[f.kind as keyof typeof SIZE] * (f.mode === 'burst' ? 0.75 + 0.25 * ease(f.t / THROWN) : 1),
            limp: 0,
          },
          out,
        );
      if (swell) g.drop(mouth[0], mouth[1], f.vx, f.vy, 1 + 2.6 * swell, f.id);
    }
    /* A dead one folds up and drops, turning. */
    for (const { f, t: u } of this.dead)
      draw(
        {
          x: f.x + f.vx * 0.5 * u,
          y: f.y + 45 * u - 260 * u * u,
          way: f.dir || 1,
          pitch: -5 * u * (1 + 0.15 * (f.id % 3)),
          beat: f.from[0],
          swept: 0,
          swell: 0,
          spat: 0,
          size: SIZE[f.kind as keyof typeof SIZE],
          limp: ease(u / 0.25),
        },
        out,
      );
  }
}
