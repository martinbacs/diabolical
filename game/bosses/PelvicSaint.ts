// The Pelvic Saint: a pelvis worn as a skull, hung by its own spine over the furnace in its ribs.
import type { Sculpture } from '../../engine/renderer/Carvings';
export const SAINT: Record<string, Sculpture> = {
  body: { program: 'boss', piece: 0, box: [0, .35, 3, 3.3], range: [-2, 2], zScale: 34, lines: 1100 },
  skull: { program: 'boss', piece: 1, box: [0, .45, 1.75, 1.85], range: [-1.5, 1.5], zScale: 34, lines: 760 },
  jaw: { program: 'boss', piece: 2, box: [0, -.1, .9, 1], range: [-1.5, 1.5], zScale: 34, lines: 420 },
  upper: { program: 'boss', piece: 3, box: [0, -.7, .75, 1.1], range: [-1, 1], zScale: 34, lines: 420 },
  fore: { program: 'boss', piece: 4, box: [0, -1.1, .9, 1.35], range: [-1, 1], zScale: 34, lines: 520 },
};
export interface Pose { piece: string; x: number; y: number; angle: number; scale: number; mirror: number; z: number; flail: number }
const { sin, cos, atan2, hypot, min, max } = Math, smooth = (x: number) => { x = max(0, min(1, x)); return x * x * (3 - 2 * x); };
/** What a fight asks of the body. hands: palm positions, from the Saint's centre and the floor. jaw 0..1. bite: the skull leaves the body, hangs over x, comes down on it (down) and cracks its jaws (open). sunk 0..1: still below the floor. lift: how far his body is above where it belongs; his hands stay. */
export interface Doing { hands?: Record<number, { x: number; y: number; front: number }>; jaw?: number; bite?: { x: number; rise: number; down: number; open: number }; sunk?: number; lift?: number }
export function poseSaint(t: number, X: number, G: number, S: number, look: [number, number], hurt: number, act: Doing = {}) {
  const br = sin(t * .9), sway = sin(t * .37) * 5 + sin(t * .83) * 1.6, bx = X + sway * .4, by = G + 80 + br * 1.8 - (act.sunk ?? 0) * 230 + (act.lift ?? 0), out: Pose[] = [], sinew: [number, number, number, number][] = [];
  const add = (piece: string, x: number, y: number, angle: number, z: number, mirror = 1, scale = S, flail = 0) => out.push({ piece, x, y, angle, z, mirror, scale, flail });
  add('body', bx, by, sway * .0035, -14, 1, S, 1);
  const jawOpen = (act.jaw === undefined ? smooth(.5 + .75 * sin(t * .55) + hurt) : act.jaw) * 21 + 3 + sin(t * 7) * .35, tilt = sway * .012 + max(-.16, min(.16, (look[0] - X) * .0011)) + sin(t * .31) * .05 + hurt * .09 * sin(t * 40), hx = bx + sway + sin(t * .31) * 2, hy = by + 1.42 * S + br * 2.4 + hurt * 5, sk = S * .92;
  // arms: shoulders are bone, hands crawl
  for (const s of [-1, 1]) {
    const sx = bx + s * 1.42 * S, sy = by + 1.1 * S + br * 1.2, ph = (t * .16 + (s > 0 ? .5 : 0)) % 1, lift = ph < .22 ? sin(ph / .22 * Math.PI) : 0, stepX = (ph < .22 ? smooth(ph / .22) : 1 - (ph - .22) / .78) * 15 - 7, wx = X + s * (s < 0 ? 104 : 88) + stepX, wy = G + 40 + lift * 24 + sin(t * .7 + s) * 1.3, L1 = 1.62 * S, L2 = 1.5 * S;
    if (act.hands) { const m = act.hands[s], tx = X + m.x, ty = G + m.y + 24 - (act.sunk ?? 0) * 230, reach = hypot(tx - sx, ty - sy), k = 1 + .22 * m.front, far = max(0, reach - (L1 + L2) * k + 2), qx = sx + (tx - sx) / reach * far, qy = sy + (ty - sy) / reach * far; if (far > 4) sinew.push([sx, sy, qx, qy]);
      // An arm that reaches too far tears loose at the shoulder and hangs on by its sinews.
      const a1 = L1 * k, a2 = L2 * k, D = min(hypot(tx - qx, ty - qy), a1 + a2 - .5), a = Math.acos(max(-1, min(1, (a1 * a1 + D * D - a2 * a2) / (2 * a1 * D)))), u = atan2(ty - qy, tx - qx) + a * s, ex = qx + cos(u) * a1, ey = qy + sin(u) * a1;
      add('upper', qx, qy, u + Math.PI / 2, 8 + 14 * m.front, -s, S * k); add('fore', ex, ey, atan2(ty - ey, tx - ex) + Math.PI / 2, 30 + 12 * m.front - 28 * (act.bite?.rise ?? 0), -s, S * k); continue; }
    const dx = wx - sx, dy = wy - sy, D = min(hypot(dx, dy), L1 + L2 - .5), a = Math.acos(max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), base = atan2(dy, dx), u = base + a * s, ex = sx + cos(u) * L1, ey = sy + sin(u) * L1, f = atan2(wy - ey, wx - ex);
    add('upper', sx, sy, u + Math.PI / 2, 8, -s); add('fore', ex, ey, f + Math.PI / 2, 30 + lift * 5, -s);
  }
  if (act.bite) { const { x, rise, down, open } = act.bite, z = 1 + .9 * rise, K = sk * z, px = hx + (X + x - hx) * rise, py = hy + (G + 168 - 104 * down - hy) * rise, gape = (3 + 13 * (act.jaw ?? 0)) * z * (1 - down); add('jaw', px, py - .42 * K - gape, 0, 4 + 14 * rise, 1, K); add('skull', px, py + 20 * open, sin(t * 9) * .03 * (1 - down) + sin(t * 31) * .012 * open, 12 + 14 * rise, 1, K); }
  else { add('jaw', hx + sin(tilt) * (.42 * sk + jawOpen), hy - cos(tilt) * (.42 * sk + jawOpen), tilt * 1.25, 24, 1, sk); add('skull', hx, hy, tilt, 34, 1, sk); }
  const eye = (s: number): [number, number] => [hx + cos(tilt) * s * .37 * sk + sin(tilt) * .27 * sk, hy + sin(tilt) * s * .37 * sk - cos(tilt) * .27 * sk];
  return { pose: out, sinew, core: [bx, by - .42 * S] as [number, number], eyes: [eye(-1), eye(1)], mouth: [hx + sin(tilt) * .8 * sk, hy - cos(tilt) * (.8 * sk + jawOpen * .5)] as [number, number], jawOpen: jawOpen / 24, beat: Math.pow(max(0, sin(t * 2.4)), 6) + .6 * Math.pow(max(0, sin(t * 2.4 - .7)), 8) };
}
