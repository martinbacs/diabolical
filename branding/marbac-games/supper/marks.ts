// The plate of the Supper intro: the name, laid out in spaghetti. The shape lives in ../spaghetti/sculpt/spaghetti.glsl,
// and the man and his fork are borrowed from ../spaghetti.
import type { Sculpture } from '../../../engine/renderer/Carvings';
export const SUPPER_MARKS: Record<string, Sculpture> = {
  platter: { program: 'spaghetti', piece: 11, box: [0, 0, 4.5, 2.85], range: [-2, 2], zScale: 34, lines: 1000 },
};
