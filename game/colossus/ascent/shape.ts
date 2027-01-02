// Measurements that the sculpture, the rules and the drawing of the ascent share. x across the arm, y up along it, 0 where he first digs his claws in.
/** Half the width his claws find hold in, and where the climb ends. */
export const HALF = 138,
  TOP = 1420;
/** The bone that grows across the flesh, in pieces this wide and this tall. His claws find nothing in it. */
export const PIECE = 40,
  TALL = 42;
/** Each row: how high, and the first and the last of its pieces, counted from the middle. A row from -4 to 4 shuts the whole arm. */
export const ROWS: [number, number, number][] = [
  [190, 0, 4],
  [330, -4, 4],
  [520, -4, -1],
  [600, 1, 4],
  [730, -4, 4],
  [850, -1, 1],
  [990, -4, 4],
  [1100, -4, -2],
  [1100, 2, 4],
  [1240, -4, 4],
  [1330, -1, 1],
];
/** Where a new try begins: behind each row that shuts the arm, where something new comes. */
export const RESTS = [0, 375, 775, 1035];
/** The rib he can stand on below the first hold. */
export const LEDGE = -34;
/** Where on the giant's arm the climb begins (s in space.ts). */
export const FOOT = 340;
