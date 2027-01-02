// Measurements that the sculptures, the rules and the drawing of the hold share: the hand that holds the halo up. x along the halo, y above it, 0 under the middle of the hand.
/** Where its four fingers are dug into the halo, and how long each is beside the sculpture. */
export const FEET = [-141, -47, 47, 141],
  TALL = [0.9, 1.05, 1, 0.84];
/** They come together towards the hand: how much of the way to its middle they are at the joint. */
export const SPLAY = 0.24;
/** The same for a place on a finger, y and z as in its sculpture: 1 at the point of the nail, 0 at the joint. */
export const loose = (y: number, z = 0) => 1 - (0.25 * y) / JOINT[0] - (0.75 * z) / JOINT[1];
/** Half of what his claws find hold on, and between which heights. Below is nail, above is the knuckle. */
export const WIDE = 20,
  LOW = 24,
  HIGH = 140;
/** The top of a knuckle, where he can stand, and half its width. */
export const KNUCKLE = 182,
  STAND = 25;
/** The cord that runs over the knuckle: its middle above the collar of bone, and the stretch in front that the collar hides. */
export const CORD: [number, number] = [0, 184],
  CORD_LOW: [number, number] = [0, 150];
/** The collar of bone: half its width, from and to. */
export const COLLAR = { half: 25, from: 120, to: 168 };
/** How deep behind his plane the nails stand, and the joint each finger turns on. */
export const DEEP = -26,
  JOINT: [number, number] = [92, -196];
/** Pieces of the halo that are left on each side of the hand. */
export const REACH = 290;
