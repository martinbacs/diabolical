// Who fights whom on the cover, and how it is lit.
import { REST, type Pose } from '../../hero/poses';
export type V3 = [number, number, number];
export interface Body {
  B: number[][];
  W?: number[][];
  head: V3;
  chest: V3;
  size: number;
  bulk: number;
  snout: number;
  jaw: number;
  /** 0 none, 1 a bull's, 2 swept back, 3 a crown */
  horns: number;
  tail?: boolean;
  gaunt?: number;
  skin: number[];
  horn: number;
  eye: number;
}
export interface Figure {
  kind: 'hero' | 'beast' | 'worm';
  /** yaw, pitch, roll */
  turn: V3;
  /** the point of it that stands at `at`, heights from the middle of the picture */
  mid: V3;
  at: [number, number];
  /** how many of its units a picture is high */
  high: number;
  /** how near the eye is: the smaller, the wilder */
  lens: number;
  ball: number;
  layer: number;
  seed?: number;
  pose?: Pose;
  body?: Body;
}
export interface Scene {
  sky: number;
  figures: Figure[];
  hotDir: V3;
  hot: V3;
  coldDir: V3;
  cold: V3;
  amb: V3;
  mist: V3;
  spark: V3;
  /** Without a place a flash sits at his muzzle. */
  flashes: { at?: [number, number]; z: number; way?: number; size: number; light: number; c: V3 }[];
  /** His own shots: from and to along the barrel, and how thick. */
  shots?: [number, number, number][];
  bolts: { line: [number, number, number, number]; w: number; c: V3 }[];
}
const n = (v: number[]) => v.map(x => x / Math.hypot(...v));
/** A body by its joints. Arms: elbow, wrist, where the fingers point, where the palm looks, size, how far the claws are bent. Faces +z. */
type Limb = [V3, V3, V3, V3, number, number];
const body = (
  pelvis: V3,
  chest: V3,
  head: V3,
  sh: number,
  up: number,
  hip: number,
  l: [Limb, Limb, Limb, Limb],
  tail: V3 = [0, 0, 0],
) => {
  const B: number[][] = Array.from({ length: 24 }, () => [0, 0, 0, 0]),
    set = (i: number, v: number[], w = 0) => (B[i] = [...v.slice(0, 3), w]);
  set(0, pelvis);
  set(1, chest);
  set(2, head);
  // shoulders and hips may be moved with a fourth number
  l.forEach(([e, w, d, pn, size, curl], i) => {
    const s = i % 2 ? -1 : 1,
      o = i < 2 ? [chest[0] + s * sh, chest[1] + up, chest[2]] : [pelvis[0] + s * hip, pelvis[1] - 0.3, pelvis[2]];
    const j = 3 + i * 3;
    set(j, o);
    set(j + 1, e);
    set(j + 2, w);
    const h = i < 2 ? 15 : 19,
      q = i % 2,
      dd = n(d);
    const dot = pn[0] * dd[0] + pn[1] * dd[1] + pn[2] * dd[2];
    set(h + q, dd, size);
    set(h + 2 + q, n(pn.map((x, k) => x - dd[k] * dot)), curl);
  });
  set(23, tail);
  return B;
};
/** Two wings: shoulder, elbow, wrist, four fingers of the right one; the left is its mirror unless given. */
const wings = (r: V3[], l?: V3[]) => [...r, ...(l ?? r.map(([x, y, z]) => [-x, y, z] as V3))].map(v => [...v, 0]);
const PI = Math.PI;
// It hangs in the air with its claws out towards him.
const fiend = (o: Partial<Body> = {}): Body => ({
  B: body([0, -2.1, -0.4], [0, 0, 0], [0, 1.55, 0.75], 1.45, 0.75, 0.55, [
    [[2.7, 0.2, 0.9], [2.5, 0.9, 2.7], [-0.1, 0.35, 1], [0, -1, 0.3], 0.85, 0.5],
    [[-2.7, 1.3, 0.3], [-3.0, 2.9, 1.2], [0.1, 1, 0.5], [0.2, -0.3, 1], 0.85, 0.5],
    [[1.2, -3.4, 1.0], [1.3, -5.0, -0.3], [0.1, -0.8, 0.6], [0, -0.5, -1], 0.6, 0.5],
    [[-1.0, -3.9, 0.3], [-1.3, -5.3, -1.3], [0, -1, 0.1], [0, -0.3, -1], 0.6, 0.5],
  ]),
  W: wings([
    [0.7, 0.8, -0.7],
    [3.0, 2.6, -1.3],
    [5.0, 4.2, -1.0],
    [8.6, 3.4, -1.2],
    [8.0, 0.4, -1.5],
    [5.9, -1.9, -1.6],
    [3.2, -2.6, -1.4],
  ]),
  head: [0, 0.1, 0],
  chest: [0, 0.15, 0],
  size: 0.85,
  bulk: 1,
  snout: 0.1,
  jaw: 0.75,
  horns: 2,
  skin: [0x5a1512, 0xc8452a, 0x7a1a18],
  horn: 0xd8c49a,
  eye: 0xffe04a,
  ...o,
});
/** All fours, in the middle of a leap. */
const hound = (o: Partial<Body> = {}): Body => ({
  B: body(
    [0, 0.3, -3.4],
    [0, 0, 0],
    [0, 0.75, 1.7],
    0.95,
    -0.1,
    0.55,
    [
      [[1.5, -1.3, 0.3], [1.7, -1.5, 2.5], [0.1, 0.1, 1], [0, -1, 0.4], 0.62, 0.6],
      [[-1.4, -1.6, 0.2], [-1.4, -2.7, 2.0], [-0.1, -0.5, 1], [0, -1, 0], 0.62, 0.6],
      [[1.3, -1.3, -3.2], [1.1, -2.0, -5.4], [0, -0.6, -1], [0, -1, 0.4], 0.5, 0.4],
      [[-1.3, -1.5, -3.0], [-1.1, -2.6, -4.9], [0, -0.7, -1], [0, -1, 0.4], 0.5, 0.4],
    ],
    [0.8, 2.6, -7.5],
  ),
  head: [0, 0.1, 0],
  chest: [0, 1.25, 0],
  size: 0.8,
  bulk: 0.86,
  snout: 0.55,
  jaw: 0.85,
  horns: 3,
  tail: true,
  gaunt: 0.5,
  skin: [0x241a3a, 0x7a5a9a],
  horn: 0xcdbb96,
  eye: 0xff3a1a,
  ...o,
});
/** Broad as a gate, and it comes with both hands. */
const brute = (o: Partial<Body> = {}): Body => ({
  B: body([0, -2.5, -0.8], [0, 0, 0], [0, 1.1, 1.35], 2.1, 0.85, 0.8, [
    [[3.6, -0.5, 1.2], [3.3, 0.5, 3.4], [-0.3, 0.3, 1], [-0.3, -0.5, 0.6], 1.25, 0.55],
    [[-3.6, 1.4, 0.8], [-3.9, 3.5, 2.2], [0.2, 0.9, 0.6], [0.3, -0.4, 1], 1.25, 0.55],
    [[1.7, -4.3, 0.6], [1.8, -6.6, -0.4], [0, -0.3, 1], [0, -1, 0], 0.9, 0.2],
    [[-1.7, -4.3, 0.4], [-2.0, -6.6, -0.8], [0, -0.3, 1], [0, -1, 0], 0.9, 0.2],
  ]),
  head: [0, 0.05, 0],
  chest: [0, 0.35, 0],
  size: 1.15,
  bulk: 1.5,
  snout: 0.25,
  jaw: 0.8,
  horns: 1,
  skin: [0x16243e, 0x6a8ab0],
  horn: 0xe2cfa0,
  eye: 0xff5a1a,
  ...o,
});
const worm = (bend: V3, end: V3, thorns: V3, head: V3, o: Partial<Body> = {}): Body => ({
  B: [[0, 0, 0, 0], [...bend, 0], [...end, 0], [...thorns, 0], ...Array.from({ length: 20 }, () => [0, 0, 0, 0])],
  head,
  chest: [0, 0, 0],
  size: 1,
  bulk: 1,
  snout: 0,
  jaw: 0.95,
  horns: 0,
  skin: [0x3a2414, 0xb08a4a],
  horn: 0xe2cfa0,
  eye: 0,
  ...o,
});
const BASE: Omit<Scene, 'sky' | 'figures'> = {
  hotDir: [-0.55, 0.45, -0.7],
  hot: [1.25, 0.78, 0.4],
  coldDir: [0.85, 0.3, 0.2],
  cold: [0.25, 0.6, 1.3],
  amb: [0.2, 0.12, 0.26],
  mist: [0.5, 0.14, 0.1],
  spark: [1.2, 0.6, 0.15],
  flashes: [],
  bolts: [],
};
const FIRE: V3 = [1.3, 0.75, 0.18];
const leap: Pose = {
  ...REST,
  hip: [0, 21],
  lean: -0.28,
  aim: -0.22,
  footN: [9, 15.5, -0.5],
  footF: [-11, 9.5, -0.9],
  bendN: 0.9,
  spread: 4,
  headYaw: 0.25,
  open: 1,
};
export const SCENES: Scene[] = [
  {
    // He leaps out of the burning city, and it comes after him.
    ...BASE,
    sky: 1,
    figures: [
      {
        kind: 'beast',
        turn: [PI + 0.3, -0.1, 0.12],
        mid: [0, 0, 0],
        at: [-0.5, 0.06],
        high: 52,
        lens: 30,
        ball: 10,
        layer: 1.6,
        seed: 0.7,
        body: fiend({ skin: [0x3a1a3a, 0xa05a6a, 0x5a2038], horns: 3 }),
      },
      {
        kind: 'beast',
        turn: [PI - 0.5, 0, -0.2],
        mid: [0, 0, 0],
        at: [-0.22, 0.09],
        high: 72,
        lens: 30,
        ball: 10,
        layer: 1.8,
        seed: 0.2,
        body: fiend({ skin: [0x3a1a3a, 0xa05a6a, 0x5a2038], horns: 3 }),
      },
      {
        kind: 'beast',
        turn: [PI - 0.3, -0.12, 0.1],
        mid: [0, 0, 0],
        at: [0.6, 0.21],
        high: 12.5,
        lens: 13,
        ball: 10,
        layer: 0.8,
        seed: 0.3,
        body: fiend({ size: 1.1 }),
      },
      {
        kind: 'beast',
        turn: [PI - 0.6, 0.15, 0.1],
        mid: [0, 0.4, 0],
        at: [-0.2, -0.33],
        high: 11,
        lens: 12,
        ball: 8,
        layer: 0.5,
        seed: 0.5,
        body: hound({ size: 1 }),
      },
      {
        kind: 'worm',
        turn: [0, 0, 0],
        mid: [0, 5, 0],
        at: [0.79, -0.3],
        high: 15.5,
        lens: 18,
        ball: 8,
        layer: 0.3,
        seed: 0.9,
        body: worm([3, 7, 1], [-2.0, 7.3, -2], [1, 0.3, 0.2], [PI + 0.75, 0.1, 0]),
      },
      {
        kind: 'hero',
        turn: [2.25, -0.18, 0.22],
        mid: [0, 4.6, 0],
        at: [0.29, -0.05],
        high: 9.6,
        lens: 9,
        ball: 5.5,
        layer: 0,
        pose: leap,
      },
    ],
    flashes: [{ z: 0, size: 0.3, light: 0.35, c: FIRE }],
    shots: [[9, 13, 0.012]],
  },
  {
    // He stands, and they come from everywhere.
    ...BASE,
    sky: 2,
    mist: [0.08, 0.2, 0.42],
    hotDir: [-0.75, 0.05, -0.55],
    coldDir: [0.7, 0.55, 0.15],
    cold: [0.35, 0.8, 1.5],
    amb: [0.1, 0.14, 0.3],
    figures: [
      {
        kind: 'beast',
        turn: [PI - 0.35, -0.1, 0],
        mid: [0, 0, 0],
        at: [0.58, 0.14],
        high: 11,
        lens: 13,
        ball: 8.5,
        layer: 0.9,
        seed: 0.3,
        body: brute({
          size: 1.4,
          B: body([0, -2.5, -0.8], [0, 0, 0], [0, 1.0, 1.35], 2.1, 0.85, 0.8, [
            [[3.9, 0.0, 0.8], [4.3, 2.0, 2.0], [0.1, 0.5, 0.9], [0.1, -0.7, 0.5], 1.1, 0.6],
            [[-3.6, -0.6, 0.8], [-3.4, 0.4, 2.6], [0.2, 0.5, 0.9], [0.3, -0.6, 0.6], 1.1, 0.5],
            [[1.7, -4.3, 0.6], [1.8, -6.6, -0.4], [0, -0.3, 1], [0, -1, 0], 0.9, 0.2],
            [[-1.7, -4.3, 0.4], [-2.0, -6.6, -0.8], [0, -0.3, 1], [0, -1, 0], 0.9, 0.2],
          ]),
        }),
      },
      {
        kind: 'beast',
        turn: [PI + 0.9, 0.25, -0.35],
        mid: [0, 0, 0],
        at: [-0.27, 0.0],
        high: 25,
        lens: 16,
        ball: 10,
        layer: 0.7,
        seed: 0.2,
        body: fiend({ skin: [0x4a3a14, 0xc8a850, 0x6a4a1a], horns: 2, size: 1.1 }),
      },
      {
        kind: 'beast',
        turn: [PI - 1.1, 0.1, 0.25],
        mid: [0, 0, -1],
        at: [-0.3, -0.33],
        high: 13.5,
        lens: 12,
        ball: 8,
        layer: 0.4,
        seed: 0.5,
        body: hound({ skin: [0x4a1210, 0xc04a30], size: 1 }),
      },
      {
        kind: 'hero',
        turn: [2.5, -0.12, 0],
        mid: [0, 4.2, 0],
        at: [0.24, -0.08],
        high: 10,
        lens: 12,
        ball: 5.5,
        layer: 0,
        pose: { ...REST, aim: 0.16, hip: [0, 18.5], footN: [-9, 2.75, 0], footF: [9, 2.75, 0], spread: 4, open: 1 },
      },
      {
        kind: 'beast',
        turn: [PI + 0.9, 0.45, 0.2],
        mid: [0, 0, 0],
        at: [0.68, -0.5],
        high: 10.5,
        lens: 11,
        ball: 8,
        layer: -0.2,
        seed: 0.8,
        body: fiend({ W: undefined, gaunt: 1, horns: 0, bulk: 0.75, size: 1.15, skin: [0x243a2a, 0x8aa878] }),
      },
    ],
    flashes: [{ z: 0, size: 0.27, light: 0.35, c: FIRE }],
    shots: [[10, 15, 0.01]],
  },
  {
    // Straight at the biggest of them.
    ...BASE,
    sky: 3,
    mist: [0.34, 0.07, 0.1],
    hotDir: [-0.35, -0.35, -0.75],
    coldDir: [0.5, 0.75, 0.1],
    cold: [0.25, 0.5, 1.4],
    figures: [
      {
        kind: 'beast',
        turn: [PI - 0.25, 0.05, 0.05],
        mid: [0, 0.9, 1],
        at: [0.4, 0.12],
        high: 6.4,
        lens: 9,
        ball: 8,
        layer: 1.4,
        seed: 0.35,
        body: brute({
          skin: [0x4a1018, 0xd05a38],
          eye: 0xffe860,
          jaw: 1.0,
          size: 1.45,
          B: body([0, -2.5, -0.8], [0, 0, 0], [0, 0.9, 1.3], 2.1, 0.85, 0.8, [
            [[3.9, -1.6, 0.4], [3.5, -2.5, 2.4], [-0.35, 0.55, 0.7], [-0.7, 0.4, -0.3], 1.0, 0.5],
            [[-3.6, -0.2, 0.6], [-3.3, 1.4, 1.8], [0.2, 0.9, 0.5], [0.6, -0.2, 0.8], 1.0, 0.5],
            [[1.7, -4.3, 0.6], [1.8, -6.6, -0.4], [0, -0.3, 1], [0, -1, 0], 0.9, 0.2],
            [[-1.7, -4.3, 0.4], [-2.0, -6.6, -0.8], [0, -0.3, 1], [0, -1, 0], 0.9, 0.2],
          ]),
        }),
      },
      {
        kind: 'beast',
        turn: [PI + 0.6, 0.1, 0.3],
        mid: [0, 0, 0],
        at: [-0.3, -0.06],
        high: 33,
        lens: 20,
        ball: 10,
        layer: 0.8,
        seed: 0.6,
        body: fiend({ skin: [0x1a2a4a, 0x6a90c0, 0x2a3a6a], horns: 3, size: 1.1 }),
      },
      {
        kind: 'hero',
        turn: [-0.95, 0.1, 0.28],
        mid: [0, 4.6, 0],
        at: [-0.02, -0.15],
        high: 13,
        lens: 10,
        ball: 5.5,
        layer: 0,
        pose: { ...leap, aim: 0.3, lean: -0.1 },
      },
    ],
    flashes: [{ z: 0.3, size: 0.2, light: 0.35, c: FIRE }],
    shots: [
      [9, 13, 0.007],
      [18, 24, 0.006],
    ],
  },
  {
    ...BASE,
    sky: 1,
    figures: [
      {
        kind: 'beast',
        turn: [PI - 0.5, 0, 0],
        mid: [0, 1.4, 1.2],
        at: [-0.45, 0],
        high: 4.2,
        lens: 9,
        ball: 3,
        layer: 1.4,
        seed: 0.35,
        body: fiend(),
      },
      {
        kind: 'beast',
        turn: [PI + 0.4, 0, 0],
        mid: [0, 1.1, 1.8],
        at: [0.42, 0],
        high: 5.2,
        lens: 9,
        ball: 3,
        layer: 1.4,
        seed: 0.35,
        body: brute(),
      },
      {
        kind: 'hero',
        turn: [2.25, -0.18, 0.22],
        mid: [0, 4.6, 0],
        at: [3, 0],
        high: 9.4,
        lens: 10,
        ball: 5.5,
        layer: 0,
        pose: leap,
      },
    ],
  },
];
