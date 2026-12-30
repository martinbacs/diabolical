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
export function poseSaint(t: number, X: number, G: number, S: number, look: [number, number], hurt: number) {
  const br = sin(t * .9), sway = sin(t * .37) * 5 + sin(t * .83) * 1.6, bx = X + sway * .4, by = G + 80 + br * 1.8, out: Pose[] = [];
  const add = (piece: string, x: number, y: number, angle: number, z: number, mirror = 1, scale = S, flail = 0) => out.push({ piece, x, y, angle, z, mirror, scale, flail });
  add('body', bx, by, sway * .0035, -14, 1, S, 1);
  const jawOpen = smooth(.5 + .75 * sin(t * .55) + hurt) * 21 + 3 + sin(t * 7) * .35, tilt = sway * .012 + max(-.16, min(.16, (look[0] - X) * .0011)) + sin(t * .31) * .05 + hurt * .09 * sin(t * 40), hx = bx + sway + sin(t * .31) * 2, hy = by + 1.42 * S + br * 2.4 + hurt * 5, sk = S * .92;
  // arms: shoulders are bone, hands crawl
  for (const s of [-1, 1]) {
    const sx = bx + s * 1.42 * S, sy = by + 1.1 * S + br * 1.2, ph = (t * .16 + (s > 0 ? .5 : 0)) % 1, lift = ph < .22 ? sin(ph / .22 * Math.PI) : 0, stepX = (ph < .22 ? smooth(ph / .22) : 1 - (ph - .22) / .78) * 15 - 7, wx = X + s * (s < 0 ? 104 : 88) + stepX, wy = G + 40 + lift * 24 + sin(t * .7 + s) * 1.3, L1 = 1.62 * S, L2 = 1.5 * S;
    const dx = wx - sx, dy = wy - sy, D = min(hypot(dx, dy), L1 + L2 - .5), a = Math.acos(max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D)))), base = atan2(dy, dx), u = base + a * s, ex = sx + cos(u) * L1, ey = sy + sin(u) * L1, f = atan2(wy - ey, wx - ex);
    add('upper', sx, sy, u + Math.PI / 2, 8, -s); add('fore', ex, ey, f + Math.PI / 2, 30 + lift * 5, -s);
  }
  add('jaw', hx + sin(tilt) * (.42 * sk + jawOpen), hy - cos(tilt) * (.42 * sk + jawOpen), tilt * 1.25, 24, 1, sk); add('skull', hx, hy, tilt, 34, 1, sk);
  const eye = (s: number): [number, number] => [hx + cos(tilt) * s * .37 * sk + sin(tilt) * .27 * sk, hy + sin(tilt) * s * .37 * sk - cos(tilt) * .27 * sk];
  return { pose: out, core: [bx, by - .42 * S] as [number, number], eyes: [eye(-1), eye(1)], mouth: [hx + sin(tilt) * .8 * sk, hy - cos(tilt) * (.8 * sk + jawOpen * .5)] as [number, number], jawOpen: jawOpen / 24, beat: Math.pow(max(0, sin(t * 2.4)), 6) + .6 * Math.pow(max(0, sin(t * 2.4 - .7)), 8) };
}
