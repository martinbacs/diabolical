// The Saint's children. Small, so they are carved at few lines. Their legs are the Saint's own arms, carved again at this size.
import type { Sculpture } from '../../engine/renderer/Carvings';
const small = (piece: number, box: Sculpture['box'], lines: number): Sculpture => ({
  program: 'brood',
  piece,
  box,
  range: [-1.6, 1.6],
  zScale: 14,
  lines,
});
export const BROOD: Record<string, Sculpture> = {
  husk: small(0, [0.02, 0.1, 1.45, 0.95], 220),
  wing: small(1, [0.8, 0.2, 0.95, 1.1], 220),
  moth: small(2, [-0.1, 0, 1.3, 0.95], 220),
  stalk: small(3, [0, 0.5, 1.3, 0.85], 220),
  petal: small(4, [0.15, 0.5, 0.65, 0.65], 170),
  cocoon: small(5, [0, -0.95, 0.65, 1.3], 260),
  /** The matron's ribs: what a husk would be if it had ever been fed. */
  hulk: small(7, [0.02, 0.1, 1.45, 0.95], 220),
  /** Half of a breathing lung in the road; see game/zone/lungs.ts. */
  lobe: small(6, [0.62, 0.5, 0.85, 0.85], 240),
  thigh: { program: 'boss', piece: 3, box: [0, -0.7, 0.75, 1.1], range: [-1, 1], zScale: 12, lines: 130 },
  claw: { program: 'boss', piece: 4, box: [0, -1.1, 0.9, 1.35], range: [-1, 1], zScale: 12, lines: 150 },
};
