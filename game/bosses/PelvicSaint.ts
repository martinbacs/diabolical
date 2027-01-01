// The Pelvic Saint: a pelvis worn as a skull, hung by its own spine over the furnace in its ribs.
import type { Limbs, V } from '../player/Limbs';
import type { Sculpture } from '../../engine/renderer/Carvings';
import type { Piece } from '../../engine/renderer/Renderer';
export const SAINT: Record<string, Sculpture> = {
  body: { program: 'boss', piece: 0, box: [0, 0.35, 3, 3.3], range: [-2, 2], zScale: 34, lines: 1100 },
  skull: { program: 'boss', piece: 1, box: [0, 0.45, 1.75, 1.85], range: [-1.5, 1.5], zScale: 34, lines: 760 },
  jaw: { program: 'boss', piece: 2, box: [0, -0.1, 0.9, 1], range: [-1.5, 1.5], zScale: 34, lines: 420 },
  upper: { program: 'boss', piece: 3, box: [0, -0.7, 0.75, 1.1], range: [-1, 1], zScale: 34, lines: 420 },
  fore: { program: 'boss', piece: 4, box: [0, -1.1, 0.9, 1.35], range: [-1, 1], zScale: 34, lines: 520 },
};
export type Pose = Piece;
/** His forms. Every phase leaves another body standing when the picture has burnt through: whole, then torn open, then coal. Only looks: nothing here can hurt, and nothing can be hit here.
 *  open: his ribs have been broken outwards and stand behind him like wings of bone. char: how far he has burnt, 0 bone to 1 coal. crown: thorns of burnt spine round the place where his skull hangs. They belong to his neck, so they stay when the skull comes down. pale: his skull and jaw are burnt clean, white in front of all that black, so that the skull that falls is the easiest thing in the hall to see. */
export interface Form {
  open: number;
  char: number;
  crown: number;
  pale: number;
}
export const FORMS: Form[] = [
  { open: 0, char: 0, crown: 0, pale: 0 },
  { open: 1, char: 0.65, crown: 0, pale: 0.3 },
  { open: 1.2, char: 1, crown: 1, pale: 1 },
];
/** How his bones give way: at once, too far, and back a little. */
export const SNAP = { at: 0.53, takes: 0.07 };
/** between: seconds since the phase began, while one breaks out of the other. */
export function formAt(phase: number, since = 9): Form {
  const a = FORMS[max(0, phase - 1)],
    b = FORMS[phase],
    u = since - SNAP.at,
    k = smooth(u / SNAP.takes),
    over = u > 0 ? 0.42 * k * exp(-u * 5) * cos(u * 13) : 0.05 * smooth((u + 0.3) / 0.3),
    mix = (q: keyof Form) => a[q] + (b[q] - a[q]) * k;
  return phase ? { open: mix('open') + over, char: mix('char'), crown: mix('crown'), pale: mix('pale') } : b;
}

const { sin, cos, atan2, exp, hypot, min, max } = Math,
  smooth = (x: number) => {
    x = max(0, min(1, x));
    return x * x * (3 - 2 * x);
  };
/** What a fight asks of the body. hands: palm positions, from the Saint's centre and the floor. jaw 0..1. bite: the skull leaves the body, hangs over x, comes down on it (down) and cracks its jaws (open). sunk 0..1: still below the floor. lift: how far his body is above where it belongs; his hands stay. */
export interface Doing {
  hands?: Record<number, { x: number; y: number; front: number }>;
  jaw?: number;
  bite?: { x: number; rise: number; down: number; open: number };
  sunk?: number;
  lift?: number;
}
/** What his forms add behind him: the broken ribs and the crown. x, y: the middle of his body. */
export function drawForm(
  F: Limbs,
  f: Form,
  x: number,
  y: number,
  S: number,
  t: number,
  /** built of his hall's bones */
  bone = false,
) {
  const mat = f.char > 0.7 && !bone ? 7 : 2,
    tip = f.char > 0.7 && !bone ? 1 : 3;
  // Each rib leaves his side, bends out and up, and ends in a point. They spread as he breathes.
  if (f.open > 0.01)
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const long = (100 - 10 * Math.abs(i - 2.6)) * min(1.5, f.open),
          grow = min(1, f.open),
          a0 = -0.62 + i * 0.3,
          bend = (1.05 - 0.06 * i) * (0.55 + 0.45 * grow) + 0.05 * sin(t * 0.9 + i * 0.5);
        let p: V = [x + s * 0.55 * S, y + (-0.55 + i * 0.33) * S, -26 - i],
          a = a0;
        for (let j = 0; j < 6; j++) {
          const u = j / 6,
            step = long / 6;
          a += bend / 6;
          const q: V = [p[0] + s * cos(a) * step, p[1] + sin(a) * step, p[2] - 1];
          F.part(p, 5.6 * (1 - u) + 0.7, q, 5.6 * (1 - u - 1 / 6) + 0.5, j > 1 ? tip : mat, j < 4 ? 1 : 0);
          p = q;
        }
      }
  // Thorns, long and short by turns, wide at the root.
  if (f.crown > 0.01)
    for (let i = 0; i < 9; i++) {
      const k = i / 8,
        a = -0.12 + k * (Math.PI + 0.24),
        long = (i % 2 ? 44 : 68) * (0.8 + 0.2 * sin(a)) * f.crown,
        X = x,
        Y = y + 1.45 * S,
        w = 0.03 * sin(t * 0.7 + i),
        c = cos(a + w),
        q = sin(a + w),
        h = 0.06 * ((i % 3) - 1);
      F.part(
        [X + cos(a) * 20, Y + q * 20, -30],
        5.4,
        [X + cos(a + h) * (20 + long * 0.55), Y + sin(a + h) * (20 + long * 0.55), -31],
        3.2,
        mat,
        3,
      );
      F.part(
        [X + cos(a + h) * (20 + long * 0.55), Y + sin(a + h) * (20 + long * 0.55), -31],
        3.2,
        [X + c * (20 + long), Y + q * (20 + long), -32],
        0.3,
        mat,
      );
    }
}
export function poseSaint(
  t: number,
  X: number,
  G: number,
  S: number,
  look: [number, number],
  hurt: number,
  act: Doing = {},
) {
  const br = sin(t * 0.9),
    sway = sin(t * 0.37) * 5 + sin(t * 0.83) * 1.6,
    bx = X + sway * 0.4,
    by = G + 80 + br * 1.8 - (act.sunk ?? 0) * 230 + (act.lift ?? 0),
    out: Pose[] = [],
    sinew: [number, number, number, number][] = [];
  const add = (piece: string, x: number, y: number, angle: number, z: number, mirror = 1, scale = S, flail = 0) =>
    out.push({ piece, x, y, angle, z, mirror, scale, flail });
  add('body', bx, by, sway * 0.0035, -14, 1, S, 1);
  const jawOpen =
      (act.jaw === undefined ? smooth(0.5 + 0.75 * sin(t * 0.55) + hurt) : act.jaw) * 21 + 3 + sin(t * 7) * 0.35,
    tilt =
      sway * 0.012 + max(-0.16, min(0.16, (look[0] - X) * 0.0011)) + sin(t * 0.31) * 0.05 + hurt * 0.09 * sin(t * 40),
    hx = bx + sway + sin(t * 0.31) * 2,
    hy = by + 1.42 * S + br * 2.4 + hurt * 5,
    sk = S * 0.92;
  // arms: shoulders are bone, hands crawl
  for (const s of [-1, 1]) {
    const sx = bx + s * 1.42 * S,
      sy = by + 1.1 * S + br * 1.2,
      ph = (t * 0.16 + (s > 0 ? 0.5 : 0)) % 1,
      lift = ph < 0.22 ? sin((ph / 0.22) * Math.PI) : 0,
      stepX = (ph < 0.22 ? smooth(ph / 0.22) : 1 - (ph - 0.22) / 0.78) * 15 - 7,
      wx = X + s * (s < 0 ? 104 : 88) + stepX,
      wy = G + 40 + lift * 24 + sin(t * 0.7 + s) * 1.3,
      L1 = 1.62 * S,
      L2 = 1.5 * S;
    if (act.hands) {
      const m = act.hands[s],
        tx = X + m.x,
        ty = G + m.y + 24 - (act.sunk ?? 0) * 230,
        reach = hypot(tx - sx, ty - sy),
        k = 1 + 0.22 * m.front,
        far = max(0, reach - (L1 + L2) * k + 2),
        qx = sx + ((tx - sx) / reach) * far,
        qy = sy + ((ty - sy) / reach) * far;
      if (far > 4) sinew.push([sx, sy, qx, qy]);
      // An arm that reaches too far tears loose at the shoulder and hangs on by its sinews.
      const a1 = L1 * k,
        a2 = L2 * k,
        D = min(hypot(tx - qx, ty - qy), a1 + a2 - 0.5),
        a = Math.acos(max(-1, min(1, (a1 * a1 + D * D - a2 * a2) / (2 * a1 * D)))),
        u = atan2(ty - qy, tx - qx) + a * s,
        ex = qx + cos(u) * a1,
        ey = qy + sin(u) * a1;
      add('upper', qx, qy, u + Math.PI / 2, 8 + 14 * m.front, -s, S * k);
      add(
        'fore',
        ex,
        ey,
        atan2(ty - ey, tx - ex) + Math.PI / 2,
        30 + 12 * m.front - 28 * (act.bite?.rise ?? 0),
        -s,
        S * k,
      );
      continue;
    }
    const dx = wx - sx,
      dy = wy - sy,
      D = min(hypot(dx, dy), L1 + L2 - 0.5),
      a = Math.acos(max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))),
      base = atan2(dy, dx),
      u = base + a * s,
      ex = sx + cos(u) * L1,
      ey = sy + sin(u) * L1,
      f = atan2(wy - ey, wx - ex);
    add('upper', sx, sy, u + Math.PI / 2, 8, -s);
    add('fore', ex, ey, f + Math.PI / 2, 30 + lift * 5, -s);
  }
  if (act.bite) {
    const { x, rise, down, open } = act.bite,
      z = 1 + 0.9 * rise,
      K = sk * z,
      px = hx + (X + x - hx) * rise,
      py = hy + (G + 168 - 104 * down - hy) * rise,
      gape = (3 + 13 * (act.jaw ?? 0)) * z * (1 - down);
    add('jaw', px, py - 0.42 * K - gape, 0, 4 + 14 * rise, 1, K);
    add('skull', px, py + 20 * open, sin(t * 9) * 0.03 * (1 - down) + sin(t * 31) * 0.012 * open, 12 + 14 * rise, 1, K);
  } else {
    add('jaw', hx + sin(tilt) * (0.42 * sk + jawOpen), hy - cos(tilt) * (0.42 * sk + jawOpen), tilt * 1.25, 24, 1, sk);
    add('skull', hx, hy, tilt, 34, 1, sk);
  }
  const eye = (s: number): [number, number] => [
    hx + cos(tilt) * s * 0.37 * sk + sin(tilt) * 0.27 * sk,
    hy + sin(tilt) * s * 0.37 * sk - cos(tilt) * 0.27 * sk,
  ];
  return {
    pose: out,
    sinew,
    core: [bx, by - 0.42 * S] as [number, number],
    eyes: [eye(-1), eye(1)],
    mouth: [hx + sin(tilt) * 0.8 * sk, hy - cos(tilt) * (0.8 * sk + jawOpen * 0.5)] as [number, number],
    jawOpen: jawOpen / 24,
    beat: Math.pow(max(0, sin(t * 2.4)), 6) + 0.6 * Math.pow(max(0, sin(t * 2.4 - 0.7)), 8),
  };
}
