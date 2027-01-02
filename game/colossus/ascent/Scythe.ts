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
  /** How hot its cracks are, 0 cold to 1. */
  ember?: number;
  /** The sac between its jaws, where it can be hurt: how full of light it is, 0 dead to 1, and above 1 struck. Left out, it shows none. */
  flesh?: number;
  /** How far the sac swells, its cheeks spread and its jaws twitch. None of it moves the blade. */
  swell?: number;
  flare?: number;
  twitch?: number;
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
const TILE = 46;
/** Where on a piece its nail begins, still old and stained, and where it is clean. */
const NAILS: Record<string, [number, number]> = { 'scythe-blade': [58, 118], 'scythe-jaw': [40, 86] };
const look = (mesh: string, ember = 0.25): Pick<Mesh, 'tile' | 'char'> => ({
  tile: TILE,
  char: [0.05 + ember, 0, ...(NAILS[mesh] ?? [0, 1])],
});
/** What the cheeks turn about, and the middle of the sac. */
const CHEEK: P2 = [-6, -3],
  SAC: P2 = [16, -1];
/** Its pieces. parts: which; loose: the hand's end of it, when it is no longer where it belongs. */
export function scythe(h: Held, parts: 'whole' | 'head' = 'whole'): Mesh[] {
  const A = h.axes ?? FLAT,
    k = h.size ?? SIZE,
    [x, y] = turned([A[0], A[1]], h.lean),
    t = round(SCYTHE.tip, WIDE[0] * h.open),
    o = add(add(h.p, x, -t[0] * k), y, -t[1] * k),
    piece = (mesh: string, a: number, [hx, hy]: P2 = SCYTHE.hinge): Mesh => {
      const [u, v] = turned([x, y], a),
        q = a ? add(add(add(add(o, x, hx * k), y, hy * k), u, -hx * k), v, -hy * k) : o;
      return { mesh, model: Giant.place(q, u, v, A[2], [k, k, k]), ...look(mesh, h.ember) };
    };
  const out = [
    piece('scythe-head', 0),
    piece('scythe-blade', WIDE[0] * h.open),
    piece('scythe-jaw', -WIDE[1] * h.open + (h.twitch ?? 0)),
    piece('scythe-cheek', -(h.flare ?? 0), CHEEK),
  ];
  if (h.flesh !== undefined) {
    const s = k * (1 + (h.swell ?? 0)),
      [a, b] = SAC;
    out.push({
      mesh: 'scythe-heart',
      model: Giant.place(add(add(o, x, a * (k - s)), y, b * (k - s)), x, y, A[2], [s, s, s]),
      tile: TILE,
      char: [0, 1 + h.flesh, 0, 1],
    });
  }
  if (parts === 'whole') out.push(piece('scythe-stump', 0));
  return out;
}
/** The middle of its sac, in the world. */
export function sac(h: Held): V3 {
  const A = h.axes ?? FLAT,
    k = h.size ?? SIZE,
    [x, y] = turned([A[0], A[1]], h.lean),
    t = round(SCYTHE.tip, WIDE[0] * h.open);
  return add(add(h.p, x, (SAC[0] - t[0]) * k), y, (SAC[1] - t[1]) * k);
}
/** What is left of a finger: knuckle is where it was snapped off. */
export function stump(knuckle: V3, lean: number, size = SIZE): Mesh {
  const [x, y] = turned([FLAT[0], FLAT[1]], lean),
    [a, b] = SCYTHE.knuckle;
  return {
    mesh: 'scythe-stump',
    model: Giant.place(add(add(knuckle, x, -a * size), y, -b * size), x, y, FLAT[2], [size, size, size]),
    ...look('scythe-stump'),
  };
}
