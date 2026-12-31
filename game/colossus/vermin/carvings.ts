// The giant's own vermin. Small, so they are carved at few lines, as the Saint's children are.
import type { Sculpture } from '../../../engine/renderer/Carvings';
const small = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({ program: 'vermin', piece, box, range: [-1.6, 1.6], zScale: 14, lines });
export const VERMIN: Record<string, Sculpture> = {
  mound: small(0, [-.05, .3, 1.3, .5], 150), spike: small(1, [.1, .95, .55, 1.25], 220), tick: small(2, [.05, .1, 1.5, .95], 230),
  sty: small(3, [0, 1.05, 1.05, 1.35], 280), orb: small(4, [0, 0, .6, .6], 130), lid: small(5, [0, .2, .85, .62], 130),
  lash: small(6, [0, .32, 1.45, .55], 150), barb: small(7, [.04, .5, .6, .65], 110), molar: small(8, [0, .62, .95, .92], 220), root: small(9, [.2, -.7, .55, 1], 170), blister: small(10, [0, .05, .9, 1.2], 260),
};
