// Measurements that the sculpture, the rules and the drawing of the ascent share. x across the arm, y up along it, 0 where he first digs his claws in.
/** Half the width his claws find hold in, and where the climb ends. */
export const HALF = 138,
  TOP = 960;
/** The bone that grows across the flesh, in pieces this wide and this tall. His claws find nothing in it. */
export const PIECE = 40,
  TALL = 42;
/** Each row: how high, and the first and the last of its pieces, counted from the middle. A row from -4 to 4 shuts the whole arm. */
export const ROWS: [number, number, number][] = [
  [150, 0, 4],
  [316, -4, 4],
  [470, -4, -2],
  [470, 2, 4],
  [580, -4, 4],
  [700, -1, 1],
  [800, -4, 4],
  [872, -4, -3],
  [872, 3, 4],
];
/** Where a new try begins: in front of each row that shuts the arm. */
export const RESTS = [0, 250, 515, 735];
/** The rib he can stand on below the first hold. */
export const LEDGE = -34;
/** Where on the giant's arm the climb begins (s in space.ts). */
export const FOOT = 800;
