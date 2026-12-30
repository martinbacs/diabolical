// The platter of the Supper intro, spelled right and spelled wrong. The shapes live in ../spaghetti/sculpt/spaghetti.glsl,
// and the man and his fork are borrowed from ../spaghetti.
import type { Sculpture } from '../../../engine/renderer/Carvings';
const one = (piece: number): Sculpture => ({ program: 'spaghetti', piece, box: [0, 0, 4.5, 2.85], range: [-2, 2], zScale: 34, lines: 760 });
export const SUPPER_MARKS: Record<string, Sculpture> = { platter: one(11), plattre: one(12) };
