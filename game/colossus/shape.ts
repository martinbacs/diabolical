// Measurements that the sculpture, the rules and the drawing share. Stage units; the hero stands 40 tall.
/** Open wounds in the giant's arm: from, to. You have to jump them. A run carries 91, a sprint 123, and a dash in the air adds 64. The first four lie in a row with strips that hold between them, each strip narrower than the last, and fire runs through them (FIRES in Climb.ts). The two of about 100 want a sprint or a dash. Two more lie in the way of whoever runs from the hand. */
export const WOUNDS: [number, number][] = [
  [672, 746],
  [812, 886],
  [944, 1018],
  [1068, 1142],
  [1955, 2016],
  [2170, 2234],
  [2318, 2376],
  [2440, 2548],
  [2850, 2958],
  [3058, 3118],
  [3214, 3280],
];
/** The iron ring over the raised arm (in store, see HOOK in Climb.ts): along the road, above it. It hangs free: the hoops of rib that stood round the arm are gone with the claw. */
export const HANGS: [number, number] = [1515, 160];
/** The arm: wrist at 0. The elbow bends between these two. */
export const ELBOW = 1800,
  BEND = 260,
  SHOULDER_AT = 3560;
/** The halo: a ring of this radius around the head, in equal pieces. */
export const RING = 600,
  TILES = 52,
  TILE = (2 * Math.PI * RING) / TILES;
/** How far below the middle of the head the halo floats. */
export const HALO_Y = -110;
/** Fingers of the slapping hand: how far each is from the middle, and half its width. */
export const FINGERS = [-198, -66, 66, 198],
  FINGER = 34;
/** The same at the head, where it spreads them and they are thinner: the room between two is what he has to find. */
export const CLAWS = FINGERS.map(f => f * 1.2),
  CLAW = 26;
/** The throat. */
export const THROAT = 250,
  RIB = 320;
/** A gulp is an iris that shuts beside the middle. From its own place to the iris's, where the hole has a radius of 84. The carving and the rule use the same sum. */
export const gulpAt = (x: number, y: number): [number, number] => {
  const w = Math.max(0, Math.min(1, (262 - Math.hypot(x, y)) / 130)),
    k = 1 + 0.3 * w;
  return [(x - 78 * w) * k, y * k];
};
/** Eyes, from the middle of the head. */
export const EYES: [number, number, number][] = [
  [-168, 45, 330],
  [168, 45, 330],
  [0, 215, 345],
];
/** Inside its chest: the rim he runs on and the heart in the middle, as radii. */
export const CHEST = { R: 560, r: 120 };
