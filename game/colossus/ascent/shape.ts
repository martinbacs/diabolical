// Measurements that the sculpture, the rules and the drawing of the ascent share. x across the arm, y up along it, 0 where he first digs his claws in.
/** Half the width his claws find hold in, and how long the sculpture of the forearm is. The climb is longer: it is laid end to end. */
export const HALF = 138,
  TOP = 1420;
/** The bone that grows across the flesh, in pieces this wide and this tall. His claws find nothing in it. */
export const PIECE = 40,
  TALL = 42;
/** Each row: how high, and the first and the last of its pieces, counted from the middle. A row from -4 to 4 shuts the whole arm. */
export const ROWS: [number, number, number][] = [
  [190, 0, 4],
  [430, -4, 4],
  [620, -4, -1],
  [740, 1, 4],
  [900, -2, 1],
  [1040, -4, 4],
  [1190, -1, 1],
  [1330, -4, -2],
  [1330, 2, 4],
  [1500, -4, 0],
  [1670, -4, 4],
  [1830, -4, -2],
  [1830, 2, 4],
  [1990, -1, 2],
  [2150, -4, -1],
  [2300, -4, 4],
  [2600, -4, 4],
  [2860, -4, 4],
];
/** Where a new try begins: behind each row that shuts the arm, where something new comes. */
export const RESTS = [0, 475, 1085, 1715, 2345];
/** The rib he can stand on below the first hold. */
export const LEDGE = -34;
/** Where on the giant's arm the climb begins (s in space.ts). */
export const FOOT = 340;
/** Where a new try on its side begins. In a game played through it is wherever he was when the arm twisted. */
export const FLANK = 3200;
/** The same sculpture of the forearm once more, so much higher up. Its lowest rib lies over the topmost of the first. */
export const AGAIN = TOP - LEDGE;
/** How far up the whole climb leads on the giant. What lies behind him is stretched to fit: on the front it passes by at this share of his own pace, and on the side ever more slowly. */
export const END = TOP + AGAIN,
  PACE = 0.45;
/** The claw on the side has three tempers, each of them a resting point. */
export const TEMPERS = 3;
/** How thick the arm is from its middle to the skin. */
export const ROUND = 176;
/** The places that count on a scythe (tools/colossus/scythe.ts): the point of its blade while it is shut, what the blade and the jaws turn about, the raw flesh between them, and the knuckle where it snaps off. */
export const SCYTHE = {
  tip: [114, -26] as [number, number],
  hinge: [-8, 2] as [number, number],
  gum: [14, -1] as [number, number],
  knuckle: [-128, 40] as [number, number],
};
