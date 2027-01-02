// Measurements that the sculpture, the rules and the drawing share. Stage units; the hero stands 40 tall.
/** Open wounds in the giant's arm: from, to. You have to jump them. */
export const WOUNDS: [number, number][] = [
  [665, 885],
  [1010, 1068],
  [1955, 2016],
  [2170, 2234],
  [2440, 2600],
  [2850, 3010],
  [3214, 3280],
];
/** Hoops of rib over the road: where, and how much higher than the lowest. Iron rings hang from some of them. */
export const HOOPS: [number, number][] = [
  [230, 0],
  [797, 45],
  [1252, 10],
  [1537, 80],
  [2097, 0],
  [2542, 45],
  [2952, 45],
  [3450, 0],
];
/** These are snapped off at their tops: nothing may stand in front of the fight on the raised arm, nor of the picture as the arm tips. */
export const BROKEN = [3, 7];
/** The rings he can hook: along the road, above it. A hoop leans back, so its top is 22 before its foot. */
export const RINGS: [number, number][] = [
  [775, 128],
  [1515, 160],
  [2520, 132],
  [2930, 132],
];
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
