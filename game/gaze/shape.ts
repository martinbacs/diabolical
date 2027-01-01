// The third zone, its first rooms: where things are. x along the road, y above it. Nothing here moves.
/** Places that let nobody out until it is over: from, to, where it begins. */
export const HALL = {
    a: 1750,
    b: 2270,
    at: 1960,
  },
  /** Water that carries him. at: its middle; it begins when he is past `wake`. */
  SEA = {
    a: 2500,
    b: 3040,
    at: 2770,
    wake: 2660,
  },
  CHOIR = { a: 3230, b: 3770, at: 3390, x: 3500, high: 168, gate: 78, sill: 112 };
/** The last hall, where the Watcher is: its middle, half its width, and where he has to stand for it to wake. */
export const WATCH = { x: CHOIR.b + 550, half: 180, at: CHOIR.b + 450 };
/** Ground that is always there: from, to, in steps of 40, because its meshes are that long. */
export const SOLID: [number, number][] = [
  [-400, 400],
  [560, 1080],
  [1720, 2360],
  [2480, 3060],
  [3180, WATCH.x - WATCH.half],
];
/** Ground that is only there while someone looks: middle, half width, height. */
export const SLABS: [number, number, number][] = [
  [480, 74, 0],
  [1148, 50, 0],
  [1274, 50, 0],
  [1400, 50, 12],
  [1526, 50, 4],
  [1652, 50, 0],
  [2420, 54, 0],
  [3120, 54, 0],
];
/** Walls that are only there while someone looks. */
export const WALLS = [890, 2310];
/** Where he comes back: one before every new thing. */
export const CHECKPOINTS = [-60, 940, 1790, 2514, 3210, WATCH.x - 290];
/** How far a look reaches round the point it rests on. */
export const LOOK = 26;
/** Between two stripes of the choir's fire. */
export const STRIPE = 88;
