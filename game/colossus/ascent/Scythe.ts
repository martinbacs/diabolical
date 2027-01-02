// How a scythe is held: where its pieces are for a given point of its blade. The rules ask it where the raw flesh is, the drawing where everything else is, so that the two can't differ.
import type { Mesh } from '../../../engine/renderer/Deep';
import * as Giant from '../giant';
import { add, type V3 } from '../space';
import { SCYTHE } from './shape';
const { sin, cos } = Math;
export const SIZE = 0.85;
/** How far blade and jaws swing at their widest, in radians. */
const WIDE = [0.62, 0.52];
type P2 = [number, number];
const spin = ([x, y]: P2, a: number): P2 => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
const round = (p: P2, a: number): P2 => {
  const [x, y] = spin([p[0] - SCYTHE.hinge[0], p[1] - SCYTHE.hinge[1]], a);
  return [x + SCYTHE.hinge[0], y + SCYTHE.hinge[1]];
};
/** From the point of the blade to another place on it. lean: how far the whole finger is turned; open: 0 shut to 1. */
export function from(place: P2, lean: number, open: number): P2 {
  const tip = spin(round(SCYTHE.tip, WIDE[0] * open), lean),
    q = spin(place, lean);
  return [(q[0] - tip[0]) * SIZE, (q[1] - tip[1]) * SIZE];
}
export interface Held {
  /** The point of its blade. */
  p: V3;
  lean: number;
  open: number;
  /** Right, up and towards us, for the finger as it was sculpted. */
  axes?: [V3, V3, V3];
  size?: number;
}
const turned = ([x, y]: [V3, V3], a: number): [V3, V3] => [
  add([x[0] * cos(a), x[1] * cos(a), x[2] * cos(a)], y, sin(a)),
  add([y[0] * cos(a), y[1] * cos(a), y[2] * cos(a)], x, -sin(a)),
];
const FLAT: [V3, V3, V3] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const LOOK = { tile: 46 };
/** Its four pieces. parts: which; loose: the hand's end of it, when it is no longer where it belongs. */
export function scythe(h: Held, parts: 'whole' | 'head' = 'whole'): Mesh[] {
  const A = h.axes ?? FLAT,
    k = h.size ?? SIZE,
    [x, y] = turned([A[0], A[1]], h.lean),
    t = round(SCYTHE.tip, WIDE[0] * h.open),
    o = add(add(h.p, x, -t[0] * k), y, -t[1] * k),
    piece = (mesh: string, a: number): Mesh => {
      const [u, v] = turned([x, y], a),
        [hx, hy] = SCYTHE.hinge,
        q = a ? add(add(add(add(o, x, hx * k), y, hy * k), u, -hx * k), v, -hy * k) : o;
      return { mesh, model: Giant.place(q, u, v, A[2], [k, k, k]), ...LOOK };
    };
  const out = [
    piece('scythe-head', 0),
    piece('scythe-blade', WIDE[0] * h.open),
    piece('scythe-jaw', -WIDE[1] * h.open),
  ];
  if (parts === 'whole') out.push(piece('scythe-stump', 0));
  return out;
}
/** What is left of a finger: knuckle is where it was snapped off. */
export function stump(knuckle: V3, lean: number, size = SIZE): Mesh {
  const [x, y] = turned([FLAT[0], FLAT[1]], lean),
    [a, b] = SCYTHE.knuckle;
  return {
    mesh: 'scythe-stump',
    model: Giant.place(add(add(knuckle, x, -a * size), y, -b * size), x, y, FLAT[2], [size, size, size]),
    ...LOOK,
  };
}
