// The hook claw: what it can bite, which one it goes for, and how it, its cable and a hook are drawn.
import type { Limbs, V } from './Limbs';
const { sin, cos, PI, hypot, abs, atan2, max, min } = Math;
/** Something the claw can bite. light: it doesn't carry him, the claw tears it loose. */
export interface Hook {
  id: number;
  x: number;
  y: number;
  light?: boolean;
}
/** out: flying. held: he hangs from it. back: on its way home, empty or with what it tore loose. */
export interface Claw {
  state: 'out' | 'held' | 'back';
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  /** the hook it goes for or holds */
  id: number | null;
  load: boolean;
}
/** How far it bites, from his shoulder. */
export const REACH = 170;
export const CLAW = {
  speed: 1150,
  /** what it flies when there is nothing to bite */
  miss: 125,
  /** One haul when it bites, until his feet clear the ground, or up to `short` while he keeps the key for up pressed. */
  reel: 460,
  haul: 0.35,
  /** by hand, slowly: up, down, and how fast that gets going */
  wind: 75,
  unwind: 95,
  heave: 300,
  short: 40,
  /** What his legs add when he swings the way he is already going, and what they take when he works against it. Gravity is 620: he can't hold himself off to one side. */
  pump: 190,
  brake: 90,
  /** How high his own swinging gets him, as a share of the cable: about 70 degrees. */
  high: 0.66,
  /** what the swing loses per second: while he works at it, and while he just hangs */
  drag: 0.22,
  calm: 0.5,
  top: 300,
  /** speed he must at least leave with, sideways and up */
  leave: 140,
  up: 135,
};
/** The hook he means: the one he points at, otherwise the best one ahead of him and above. from: his shoulder. way: where he wants to go. */
export function pick(
  hooks: readonly Hook[],
  from: [number, number],
  mark: [number, number] | null,
  way: number,
  not: number | null = null,
): Hook | null {
  let best: Hook | null = null,
    top = 1e9;
  for (const h of hooks) {
    const x = h.x - from[0],
      y = h.y - from[1],
      L = hypot(x, y);
    if (h.id === not || L > REACH || L < 12) continue;
    const off = (a: number, b: number) => abs(atan2(a * y - b * x, a * x + b * y));
    // Pointing straight at one always wins. While he aims at something else, his feet decide.
    const near = mark ? off(mark[0], mark[1]) : 9,
      v = near < 0.3 ? near - 10 : y < 14 && !h.light ? 1e9 : off(way * 0.7, 0.72) + L * 0.002;
    if (v < top) {
      top = v;
      best = h;
    }
  }
  return best;
}
/** The claw and its cable. from: the hand that holds it. */
export function drawClaw(r: Limbs, c: Claw, from: V, ox: number, G: number) {
  const X = ox + c.x,
    Y = G + c.y,
    dx = X - from[0],
    dy = Y - from[1],
    L = max(1, hypot(dx, dy)),
    ux = dx / L,
    uy = dy / L,
    loose = c.state === 'held' ? max(0, 1 - c.t / 0.22) * 4 : c.state === 'out' ? 4.5 * min(1, L / 60) : 6,
    n = 16;
  let a: V = from;
  for (let i = 1; i <= n; i++) {
    const f = i / n,
      w = sin(f * PI) * loose * sin(f * 9 - c.t * 46),
      b: V = [from[0] + dx * f - uy * w, from[1] + dy * f + ux * w, from[2] + (58 - from[2]) * f];
    r.part(a, 0.85, b, 0.85, 1, 5);
    if (c.state === 'held' && i % 4 === 0) r.part(b, 1.15, [b[0] - ux * 3, b[1] - uy * 3, b[2] + 1], 0.5, 6, 0, 0.7);
    a = b;
  }
  // Three talons around a cold bead: spread in flight, shut on what they hold.
  const open = c.state === 'out' ? 1 : c.load || c.state === 'held' ? 0.1 : 0.5,
    turn = atan2(uy, ux);
  r.part([X - ux * 6, Y - uy * 6, 60], 2.4, [X - ux, Y - uy, 60], 1.7, 1, 3);
  r.part([X - ux * 4, Y - uy * 4, 62], 1.1, [X - ux * 2, Y - uy * 2, 62], 1, 6, 0, 1);
  for (const s of [-1, 0, 1]) {
    const p = turn + s * (0.62 + 0.5 * open),
      q = turn - s * (0.62 - 0.75 * open),
      k: V = [X + cos(p) * 6.5, Y + sin(p) * 6.5, 61 - abs(s)];
    r.part([X - ux * 2, Y - uy * 2, 60], 1.7, k, 1.5, 2);
    r.part(k, 1.5, [k[0] + cos(q) * 6.5, k[1] + sin(q) * 6.5, 61], 0.35, 3);
  }
}
/** A ring of old iron through a strap of hide, for places that have none of their own. big: above 1 also worn pale, for dark places. x, y: where the claw bites. lit: 1 when the claw would go there. pull: how hard he hangs in it, sideways. */
export function drawRing(r: Limbs, x: number, y: number, t: number, lit = 0, pull = 0, long = 26, big = 1) {
  const a = sin(t * 1.3 + x) * 0.07 + pull,
    R = 5.8 * big,
    cx = x,
    cy = y + R - 0.5,
    up = cy + R,
    hang: V = [cx + sin(a) * long, up + cos(a) * long, 26],
    knot: V = [cx + sin(a) * 6, up + 5, 31];
  // Two sinews pulled together into a knot, worn thin where the iron has cut in.
  for (const d of [-1, 1]) {
    r.part([hang[0] + d * 6, hang[1], 24], 3.4, [knot[0] + d * 0.8, knot[1] + 3, 30], 1.4, d < 0 ? 4 : 2, 7);
    r.part([knot[0] + d * 2, knot[1], 32], 1.5, [cx + d * 0.8, up - 1.6, 36], 0.9, 4);
  }
  r.part(knot, 2.6, [knot[0], knot[1] + 3, 32], 2, 4, 3);
  for (let i = 0; i < 12; i++) {
    const p = (k: number): V => {
        const g = (k / 12 + 0.25) * 2 * PI + a;
        return [cx + cos(g) * R, cy + sin(g) * R, 34 + 3 * cos(g)];
      },
      w = (k: number) => (0.8 + 0.75 * sin((k / 12) * PI)) * big,
      low = i > 3 && i < 8;
    r.part(p(i), w(i), p(i + 1), w(i + 1), i % 4 === 2 ? 1 : big > 1 ? 3 : 2);
    if (lit > 0 && low)
      r.part([p(i)[0], p(i)[1], 38], 0.55 * lit, [p(i + 1)[0], p(i + 1)[1], 38], 0.55 * lit, 6, 0, lit);
  }
}
