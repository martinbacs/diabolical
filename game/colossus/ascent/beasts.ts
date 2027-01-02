// How the lava bats move. Reads their rules (Bats.ts), never changes them. Each is a black rag of a thing until the fire rises in its throat.
import type { Piece } from '../../../engine/renderer/Renderer';
import { LEVELS, ease, type Level } from '../../combat';
import { BAT, type Bat } from './Bats';
const { sin, cos, max, PI } = Math;
/** Keeps its own dark colours with a black line around it; `heat`, 0..1, turns what burns red like iron in a fire. */
const own = (heat: number): [number, number] => {
  const q = 0.3 + 0.6 * heat;
  return [-1000 * q, 1000 * (1 - q)];
};
/** How big one is: a unit of its body, its head and a wing. */
const BODY = 9.2,
  HEAD = 9.6,
  WING = 15.5;
/** x is from the skin, wall is where the skin is. Returns how far the fire has risen, and where its mouth is. */
export function drawBat(f: Bat, t: number, level: Level, out: Piece[], wall: number) {
  const swell = f.mode === 'swell' ? ease(f.t / (BAT.aim * LEVELS[level].warn * 0.85)) : 0,
    spat = f.mode === 'hover' ? max(0, 1 - f.t / 0.25) : 0,
    /* It flies the way it goes, but always looks at him once it is out there. */
    way = f.mode === 'burst' ? -1 : 1,
    /* Down hard and up slowly. */
    w = f.beat * 2 * PI,
    beat = sin(w + 0.45 * sin(w)),
    after = sin(w - 0.95 + 0.45 * sin(w - 0.95)),
    pitch = (f.mode === 'burst' ? 0.25 : 0.42 - 0.3 * swell + 0.16 * spat) - f.vy * 0.0016,
    S = 1 + 0.25 * (f.mode === 'burst' ? ease(f.t / 0.3) - 1 : 0),
    jerk = f.pain * sin(t * 80) * 1.5,
    c = cos(pitch),
    s = sin(pitch),
    bx = f.x + wall + jerk,
    by = f.y - 2.2 * beat + 1.5 * swell,
    at = (x: number, y: number): [number, number] => [
      bx + way * (x * c - y * s) * BODY * S,
      by + (x * s + y * c) * BODY * S,
    ],
    put = (piece: string, p: [number, number], a: number, z: number, k: number, heat = 0.12) => {
      out.push({
        piece,
        x: p[0],
        y: p[1],
        /* Turned over first, then turned. */
        angle: way * a,
        z,
        mirror: way,
        scale: k * S,
        flail: 0,
        keen: 1,
        lip: own(heat),
      });
    };
  for (const far of [1, 0]) {
    /* Its wings are swept back: the shoulder leads and the hand follows. Mirrored about the body's own line, so the skin always hangs behind. */
    const up = 1.7 + 0.85 * beat * (1 - 0.35 * swell) + far * -0.5,
      fold = 0.3 - 0.55 * after + 0.45 * max(0, -beat),
      a = pitch + up,
      shoulder = at(0.42 - far * 0.1, 0.16),
      k = WING * (far ? 0.9 : 1),
      wrist: [number, number] = [shoulder[0] + way * cos(a) * k * S, shoulder[1] + sin(a) * k * S];
    wingPiece('lavabattip', wrist, a + fold, far ? 20 : 46, k);
    wingPiece('lavabatwing', shoulder, a, far ? 21 : 45, k);
  }
  /* The skin of a wing lies behind its bone, seen from the head: the same piece turned over. */
  function wingPiece(piece: string, p: [number, number], a: number, z: number, k: number) {
    out.push({
      piece,
      x: p[0],
      y: p[1],
      angle: way * (a + PI),
      z,
      mirror: -way,
      scale: k * S,
      flail: 0,
      keen: 1,
      lip: own(0.1),
    });
  }
  const neck = at(0.98, 0.22),
    nod = pitch * 0.35 - 0.1 - 0.12 * beat + 0.32 * swell - 0.25 * spat,
    gape = 0.28 + 0.62 * swell + 0.5 * spat;
  put('lavabat', [bx, by], pitch, 36, BODY, 0.15 + 0.8 * swell);
  put('lavabatjaw', [neck[0] + way * 1.2, neck[1] - 0.9], nod - gape, 39, HEAD, 0.1 + 0.9 * swell);
  put('lavabathead', neck, nod + 0.25 * swell, 40, HEAD, 0.1 + 0.7 * swell);
  return {
    swell,
    mouth: [neck[0] + way * cos(nod) * 6, neck[1] + sin(nod) * 6 - 1.5] as [number, number],
  };
}
