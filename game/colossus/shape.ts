// Measurements that the sculpture, the rules and the drawing share. Stage units; the hero stands 40 tall.
/** Open wounds in the giant's arm: from, to. You have to jump them. */
export const WOUNDS: [number, number][] = [[1010, 1068], [1955, 2016], [2170, 2234], [2430, 2494], [2570, 2636], [2790, 2852], [2985, 3050], [3130, 3196]];
/** The arm: wrist at 0. The elbow bends between these two. */
export const ELBOW = 1800, BEND = 260, SHOULDER_AT = 3560;
/** The halo: a ring of this radius around the head, in equal pieces. */
export const RING = 600, TILES = 52, TILE = 2 * Math.PI * RING / TILES;
/** How far below the middle of the head the halo floats. */
export const HALO_Y = -110;
/** Fingers of the slapping hand: how far each is from the middle, and half its width. */
export const FINGERS = [-198, -66, 66, 198], FINGER = 34;
/** The throat. */
export const THROAT = 250, RIB = 320;
/** Eyes, from the middle of the head. */
export const EYES: [number, number, number][] = [[-168, 45, 330], [168, 45, 330], [0, 215, 345]];
