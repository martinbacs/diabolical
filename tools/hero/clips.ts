// Every animation frame the hero has. Legs and torso are separate, so he can run, crouch or fall while aiming anywhere.
import { REST, type Pose } from './poses';
import { ROUND, round } from '../../game/swarm/slow';
const D = Math.PI / 180,
  { sin, cos, abs, max, PI } = Math,
  P = (o: Partial<Pose>): Pose => ({ ...REST, ...o });
/** ball: everything but the near arm and the rifle, which are the part called arm. */
export type Part = 'legs' | 'torso' | 'all' | 'ball' | 'arm';
export interface Clip {
  part: Part;
  /** A file of its own, fetched only where it is needed, with texels of its own size. */
  sheet?: 'round';
  poses: Pose[];
}
/** One foot through a stride. f runs 0..1; the foot is on the ground for the first 38%. */
function step(f: number, reach = 1, lift = 1): { foot: [number, number, number]; bend: number } {
  const S = 0.38;
  if (f < S) {
    const k = f / S;
    return {
      foot: [
        (9.6 - 19.4 * k) * reach,
        2.75 + Math.max(0, k - 0.72) * 7,
        (k < 0.15 ? 14 * (1 - k / 0.15) : -Math.max(0, k - 0.6) * 95) * D,
      ],
      bend: 0,
    };
  }
  const k = (f - S) / (1 - S),
    e = k * k * (3 - 2 * k);
  return {
    foot: [
      (-9.8 + 19.4 * e) * reach,
      4.6 + 8.6 * lift * sin(PI * Math.min(1, k * 1.12)) * (1 - 0.45 * k),
      (-40 * (1 - k) - 22 * sin(PI * k) + 14 * k) * D,
    ],
    bend: 12 * D,
  };
}
const run = Array.from({ length: 24 }, (_, i) => {
  const f = i / 24,
    n = step(f),
    o = step((f + 0.5) % 1);
  return P({
    hip: [0, 19.3 + 1.1 * sin((f * 2 - 0.12) * 2 * PI)],
    pelLean: -8 * D,
    pelYaw: (26 + 12 * cos(f * 2 * PI)) * D,
    footN: n.foot,
    footF: o.foot,
    bendN: n.bend,
    bendF: o.bend,
  });
});
// Flat out: longer steps, higher heels, hips low and thrown forward.
const sprint = Array.from({ length: 24 }, (_, i) => {
  const f = i / 24,
    n = step(f, 1.26, 1.3),
    o = step((f + 0.5) % 1, 1.26, 1.3);
  return P({
    hip: [1, 18.2 + 1.5 * sin((f * 2 - 0.12) * 2 * PI)],
    pelLean: -20 * D,
    pelYaw: (26 + 18 * cos(f * 2 * PI)) * D,
    footN: n.foot,
    footF: o.foot,
    bendN: n.bend,
    bendF: o.bend,
  });
});
/** Nine angles from straight down to straight up. */
export const AIMS = Array.from({ length: 9 }, (_, i) => (i - 4) * 22.5 * D);
const torso = (o: Partial<Pose>, fire: boolean): Clip => ({
  part: 'torso',
  poses: AIMS.map(aim =>
    P({ aim, ...o, ...(fire ? { kick: 1.9, open: 1, beat: 1, lean: (o.lean ?? REST.lean) + 3 * D } : {}) }),
  ),
});
/** What he turns about in a somersault, above his soles: his own middle, so that he spins on the spot. */
const AXIS = 21;
// Folded like a machine: back round, chin in, thighs to his chest, shins locked under them, rifle clamped along them.
const tuck = (spin: number): Pose =>
  P({
    hip: [-5.2, AXIS - 0.4],
    pivot: [5.2, 0.4],
    pelLean: 10 * D,
    lean: -74 * D,
    spine: 5.6,
    headTilt: -74 * D,
    footN: [-3.4, 16, -6 * D],
    footF: [-1.6, 16.6, -6 * D],
    bendN: -6 * D,
    bendF: 2 * D,
    aim: -104 * D,
    reach: -1.2,
    spin,
  });
const kneel: Partial<Pose> = {
  hip: [-1, 10.6],
  pelLean: 4 * D,
  footN: [-7.6, 3.3, -48 * D],
  footF: [7.4, 2.75, 0],
  bendN: -20 * D,
  bendF: 60 * D,
};
type M3 = NonNullable<Pose['view']>;
// Turns the viewer: bank in the picture, then sideways, then up or down.
const look = (tilt: number, side: number, bank: number): M3 => {
  const mix = (a: number[], b: number[], t: number) =>
      a.map((v, i) => v * cos(t) + b[i] * sin(t)) as [number, number, number],
    neg = (a: number[]) => a.map(v => -v);
  let r = [0, 0, -1],
    d = [sin(tilt), cos(tilt), 0],
    u = [-cos(tilt), sin(tilt), 0];
  [r, d] = [mix(r, neg(d), side), mix(d, r, side)];
  [r, u] = [mix(r, u, bank), mix(u, neg(r), bank)];
  return [r, u, d] as M3;
};
const LEANS: [number, number][] = [-1, 0, 1].flatMap(y => [-1, 0, 1].map(x => [x, y] as [number, number]));
const dive = ([x, y]: [number, number], f: number, o: Partial<Pose>): Pose =>
  P({
    hip: [0, 20.6],
    pelYaw: 0,
    chestYaw: 0,
    headYaw: 0,
    pelLean: 8 * D,
    lean: 12 * D,
    headTilt: 26 * D,
    footN: [-9 - f, 6.4 + f * 1.4, -96 * D],
    footF: [-10.5 + f, 8.4 - f * 1.4, -110 * D],
    bendN: -30 * D,
    bendF: -30 * D,
    spread: 5.5,
    aim: 74 * D,
    handF: [2 + f, 6.5 - f * 1.6, 14],
    view: look((44 - 17 * y) * D, 16 * x * D, 24 * x * D),
    ...o,
  });
const limp = (i: number): Pose => {
  const f = (i / 8) * 2 * PI,
    s = sin(f),
    c = cos(f);
  return P({
    hip: [0, 20.6],
    pelYaw: 20 * D,
    chestYaw: (10 + 16 * s) * D,
    pelLean: 10 * D,
    lean: (22 + 8 * c) * D,
    headTilt: (22 + 14 * s) * D,
    footN: [7 + 3 * c, 5 + 2 * s, 20 * D],
    footF: [-6 + 3 * s, 7 - 2 * c, -50 * D],
    bendN: 20 * D,
    bendF: 20 * D,
    spread: 4,
    aim: (-50 + 24 * s) * D,
    handF: [-3 + 3 * c, 8 + 3 * s, 13],
    view: look(90 * D + f, 0.5 * s, f),
  });
};
/** Part of the way from one pose to another. */
const between = (a: Pose, b: Pose, k: number): Pose => {
  const mix = (u: any, v: any): any =>
    typeof u === 'number' && typeof v === 'number'
      ? u + (v - u) * k
      : Array.isArray(u) && Array.isArray(v)
        ? u.map((n, i) => mix(n, v[i]))
        : u;
  return Object.fromEntries(Object.entries(a).map(([n, v]) => [n, mix(v, (b as any)[n])])) as unknown as Pose;
};
const AIR = [
  P({ hip: [0, 20.6], pelLean: -6 * D, footN: [-6.4, 3.4, -52 * D], footF: [4.8, 9.6, -16 * D] }),
  P({ hip: [0, 20.6], footN: [-5, 5.2, -30 * D], footF: [5.8, 6.6, -12 * D] }),
  P({ hip: [0, 20.6], footN: [-6.4, 4.2, -34 * D], footF: [6.6, 5, -16 * D] }),
];
/** Torn off his feet in her storm while time stands still: one turn of the camera round him, see game/swarm/slow.ts. */
const around = Array.from({ length: ROUND }, (_, i) => {
  const { yaw, heading, held: k } = round(i / (ROUND - 1)),
    a = yaw - heading,
    m = (p: number, q: number) => p + (q - p) * k;
  return P({
    hip: [m(-1, 0), m(18.3, 20.6)],
    pelYaw: m(36, 24) * D,
    pelLean: m(6, -12) * D,
    lean: m(11, -21) * D,
    chestYaw: m(40, 26) * D,
    headTilt: m(-5, 10) * D,
    footN: [m(-9.6, -8.5), m(2.75, 4.6), m(0, -66) * D],
    footF: [m(8.6, 7.5), m(2.75, 11.5), m(0, -24) * D],
    bendN: m(10, 14) * D,
    bendF: m(14, 30) * D,
    spread: m(3.6, 4.4),
    low: m(1, 0.7),
    aim: m(45, 16) * D,
    kick: 1.5 * k,
    open: k,
    beat: k,
    view: [
      [cos(a), 0, sin(a)],
      [0, 1, 0],
      [-sin(a), 0, cos(a)],
    ],
  });
});
/** On the wall, turned out from it. f: where he is in his climb, 0 to a whole turn. */
const hangs = (f: number, o: Partial<Pose>): Pose => {
  /* n: how high the near foot is drawn up, 0 to 1; the far one is the other way round */
  const n = (1 + sin(f)) / 2;
  return P({
    hip: [5.4 - 0.7 * n, 18.2 + 0.7 * n],
    pelYaw: -128 * D,
    pelLean: -8 * D,
    chestYaw: (-72 - 6 * n) * D,
    lean: (-20 + 4 * n) * D,
    headYaw: -24 * D,
    headTilt: 8 * D,
    holdF: [-8.4, 45.5 - 7 * n, 4],
    footN: [-5.6, 3 + 8 * n, 112 * D],
    footF: [-5.6, 11 - 8 * n, 112 * D],
    bendN: 84 * D,
    bendF: 84 * D,
    reach: 5.6,
    ...o,
  });
};
const HIP: Partial<Pose> = { low: 1, lean: 11 * D, headTilt: -5 * D, chestYaw: 40 * D };
export const CLIPS: Record<string, Clip> = {
  // Wide, knees bent, his weight on the rear leg.
  stand: {
    part: 'legs',
    poses: [0, 0.08, 0.27, 0.47, 0.55, 0.47, 0.27, 0.08].map(d =>
      P({
        hip: [-1, 18.3 - d],
        pelLean: 6 * D,
        pelYaw: 36 * D,
        footN: [-9.6, 2.75, 0],
        footF: [8.6, 2.75, 0],
        bendN: 10 * D,
        bendF: 14 * D,
        spread: 3.6,
      }),
    ),
  },
  run: { part: 'legs', poses: run },
  sprint: { part: 'legs', poses: sprint },
  crouch: { part: 'legs', poses: [P(kneel)] },
  // In the air, from the push off to the reach for the ground.
  air: {
    part: 'legs',
    poses: [0, 1 / 3, 2 / 3, 1, 1.5, 2].map(k => (k < 1 ? between(AIR[0], AIR[1], k) : between(AIR[1], AIR[2], k - 1))),
  },
  land: { part: 'legs', poses: [P({ hip: [-1, 14.6], footN: [-9.6, 2.75, 0], footF: [8.6, 2.75, 0], spread: 3.6 })] },
  // One rifle, held at the hip: he leans back against it, the rear arm drawn back, the front one out under the barrel.
  aim: torso(HIP, false),
  aimFire: torso(HIP, true),
  lean: torso({ ...HIP, lean: -4 * D, headTilt: 2 * D }, false),
  leanFire: torso({ ...HIP, lean: -4 * D, headTilt: 2 * D }, true),
  dive: torso({ ...HIP, lean: -24 * D, headTilt: 13 * D }, false),
  diveFire: torso({ ...HIP, lean: -24 * D, headTilt: 13 * D }, true),
  // A rifle in each hand. They fire in turns, so every frame has one of them kicking.
  twinNear: {
    part: 'torso',
    poses: AIMS.map(aim => P({ aim, twin: 'near', kick: 1.9, open: 1, beat: 1, lean: -9 * D })),
  },
  twinFar: {
    part: 'torso',
    poses: AIMS.map(aim => P({ aim, twin: 'far', kick: 1.9, open: 1, beat: 1, lean: -9 * D })),
  },
  spin: { part: 'all', poses: Array.from({ length: 16 }, (_, i) => tuck(-i * 22.5 * D)) },
  // Holding on with the far arm, so the near one can aim. Climbing is seen from behind: his back and the cell of light in it. His weight hangs from that one arm: in frame 12, where he rests, it is long and straight, the knee under it is drawn up and the other leg is stretched, one line from his hand to his toes.
  climb: {
    part: 'ball',
    poses: Array.from({ length: 16 }, (_, i) => {
      const f = (i / 16) * 2 * PI,
        n = (1 + sin(f)) / 2;
      return P({
        hip: [1 - 1.8 * n, 20.6 + 0.4 * n],
        pelYaw: (-68 - 10 * n) * D,
        pelLean: (-7 + 9 * n) * D,
        chestYaw: (-60 - 14 * n) * D,
        lean: (-15 + 15 * n) * D,
        headYaw: -44 * D,
        headTilt: 6 * D,
        gun: false,
        holdF: [-7 + 1.2 * n, 49 - 7.5 * n, 4],
        footN: [4.4 + 0.2 * n, 2.6 + 8.8 * n, (-76 + 14 * n) * D],
        footF: [-3.6 - 0.4 * (1 - n), 11.4 - 8.8 * n, (-112 + 8 * n) * D],
        bendN: 52 * D,
        bendF: 128 * D,
        kneeZ: 1,
        aloft: true,
      });
    }),
  },
  // The same seen from the side: the wall is in front of him, his far arm and both feet are on it, and his near arm is free to aim behind him.
  scale: {
    part: 'ball',
    poses: Array.from({ length: 8 }, (_, i) => {
      const f = (i / 8) * 2 * PI,
        u = sin(f),
        c = cos(f);
      return P({
        hip: [-4.6 + 0.5 * c * c, 18.4 + 0.5 * u * u],
        pelYaw: (16 + 7 * u) * D,
        pelLean: -6 * D,
        chestYaw: (12 - 9 * u) * D,
        lean: (-9 + 3 * u) * D,
        headYaw: 10 * D,
        headTilt: 17 * D,
        gun: false,
        handF: [9.2, 10.5 + 5.4 * u, 3.4],
        footN: [4.6 - 0.9 * max(0, c), 7.4 - 5.2 * u, 62 * D],
        footF: [4.6 - 0.9 * max(0, -c), 7.4 + 5.2 * u, 62 * D],
        bendN: 34 * D,
        bendF: 34 * D,
      });
    }),
  },
  // And how he hangs there while he aims out into the air, which is ahead of him in these: his feet and his far hand stay on the wall behind, his back opens to us and his near shoulder swings round, so that the rifle has room.
  scaleOut: { part: 'ball', poses: Array.from({ length: 16 }, (_, i) => hangs((i / 16) * 2 * PI, { gun: false })) },
  armOut: { part: 'arm', poses: AIMS.map(aim => hangs(-PI / 2, { aim })) },
  armOutFire: { part: 'arm', poses: AIMS.map(aim => hangs(-PI / 2, { aim, kick: 1.9, open: 1, beat: 1 })) },
  hang: {
    part: 'ball',
    poses: Array.from({ length: 16 }, (_, i) => {
      const f = (i / 16) * 2 * PI,
        u = sin(f),
        c = cos(f);
      return P({
        hip: [-1 + 1.4 * u, 17.6 + 0.5 * c],
        pelYaw: 30 * D,
        pelLean: (4 + 7 * u) * D,
        chestYaw: (-14 + 10 * u) * D,
        lean: (-3 + 5 * u) * D,
        headYaw: 14 * D,
        headTilt: 6 * D,
        gun: false,
        handF: [1.2, 17.4, 1],
        footN: [-4.6 + 4.6 * u, 2.6 + 1.4 * abs(u), (-52 + 10 * u) * D],
        footF: [-1.4 + 3 * sin(f - 0.7), 4.6 + abs(c), (-46 + 8 * u) * D],
        bendN: 10 * D,
        bendF: 16 * D,
      });
    }),
  },
  // On the cable of his claw, one arm straight up: from swinging backwards to swinging forwards. His legs trail behind and one knee leads.
  swing: {
    part: 'ball',
    poses: Array.from({ length: 7 }, (_, i) => {
      const u = (i - 3) / 3,
        b = max(0, u),
        a = max(0, -u),
        X = -2 - 3.8 * u;
      /* keeps his hand over his middle */ return P({
        hip: [X + 0.4 * u, 17.8 + 0.4 * abs(u)],
        pelYaw: 30 * D,
        pelLean: (4 - 24 * b + 20 * a) * D,
        chestYaw: 6 * D,
        lean: (-2 - 7 * b + 9 * a) * D,
        headYaw: 14 * D,
        headTilt: (6 + 10 * b - 6 * a) * D,
        gun: false,
        handF: [1, 17.6, 1],
        footN: [X - 3.4 - 13 * b + 18 * a, 2.4 + 5.2 * b + 4.6 * a, (-54 - 34 * b + 66 * a) * D],
        footF: [X + 1.6 - 9 * b + 9 * a, 4.8 + 2 * b + 6 * a, (-44 - 26 * b + 54 * a) * D],
        bendN: (10 - 40 * b + 30 * a) * D,
        bendF: (24 + 6 * b + 30 * a) * D,
      });
    }),
  },
  // The long fall, seen from behind and above: he dives head first into the picture. Nine leans, left to right, then down to up; plunge has every one twice, so his limbs shake.
  plunge: { part: 'all', poses: [0, 1].flatMap(f => LEANS.map(l => dive(l, f, {}))) },
  plungeFire: { part: 'all', poses: LEANS.map(l => dive(l, 0, { kick: 1.9, open: 1, beat: 1 })) },
  plungeTwin: {
    part: 'all',
    poses: LEANS.map(l => dive(l, 1, { kick: 1.9, open: 1, beat: 1, twin: 'near', handF: undefined })),
  },
  // Thrown: limp, turning over two ways at once. The second row leaves out the near arm, for shooting.
  flung: { part: 'all', poses: Array.from({ length: 8 }, (_, i) => limp(i)) },
  flungBall: { part: 'ball', poses: Array.from({ length: 8 }, (_, i) => limp(i)) },
  // The same somersault while he shoots: the body turns, the arm with the rifle does not.
  ball: {
    part: 'ball',
    poses: Array.from({ length: 16 }, (_, i) => ({
      ...tuck(-i * 22.5 * D),
      gun: false,
      handF: [5.4, -3.4, 2] as [number, number, number],
    })),
  },
  arm: { ...torso({}, false), part: 'arm' },
  armFire: { ...torso({}, true), part: 'arm' },
  dash: {
    part: 'all',
    poses: [
      P({
        hip: [-5, 19],
        pelLean: -58 * D,
        pelYaw: 26 * D,
        lean: -64 * D,
        chestYaw: 26 * D,
        headTilt: 34 * D,
        footN: [-21, 13.5, -78 * D],
        footF: [-13, 14, -60 * D],
        bendN: -60 * D,
        bendF: -20 * D,
        aim: 0,
        reach: 6,
        beat: 1,
      }),
    ],
  },
  // Flat on his elbows, one knee drawn up after the other.
  crawl: {
    part: 'all',
    poses: Array.from({ length: 16 }, (_, i) => {
      const f = (i / 16) * 2 * PI,
        a = (1 + sin(f)) / 2,
        b = 1 - a,
        s = cos(f);
      return P({
        hip: [-9, 6.4 + 0.5 * abs(s)],
        pelLean: -76 * D,
        pelYaw: (24 + 12 * s) * D,
        lean: -66 * D,
        chestYaw: (22 - 7 * s) * D,
        headTilt: 26 * D,
        footN: [-26.4 + 7 * a, 3.4 + 3.4 * a + 0.8 * Math.max(0, s), (-84 + 14 * a) * D],
        footF: [-26 + 7 * b, 3.6 + 3.4 * b + 0.8 * Math.max(0, -s), (-84 + 14 * b) * D],
        bendN: -90 * D + 60 * D * a,
        bendF: -90 * D + 60 * D * b,
        aim: 0,
        reach: 9,
      });
    }),
  },
  prone: {
    part: 'all',
    poses: [false, true].map(f =>
      P({
        hip: [-9, 5.2],
        pelLean: -76 * D,
        pelYaw: 24 * D,
        lean: -66 * D,
        chestYaw: 22 * D,
        headTilt: 26 * D,
        footN: [-26.6, 3.4, -84 * D],
        footF: [-24.6, 4.2, -84 * D],
        bendN: -90 * D,
        bendF: -90 * D,
        aim: 0,
        reach: 9,
        ...(f ? { kick: 1.6, open: 1, beat: 1 } : {}),
      }),
    ),
  },
  slide: {
    part: 'all',
    poses: [
      P({
        hip: [-3, 10.5],
        pelLean: 22 * D,
        lean: 20 * D,
        headTilt: -14 * D,
        footN: [12.2, 3.6, 14 * D],
        footF: [2.5, 2.9, 0],
        bendF: 60 * D,
        bendN: 70 * D,
        aim: 6 * D,
      }),
      P({
        hip: [-4, 7.4],
        pelLean: 34 * D,
        lean: 32 * D,
        headTilt: -24 * D,
        footN: [13, 3.2, 20 * D],
        footF: [3.5, 2.8, 0],
        bendF: 62 * D,
        bendN: 80 * D,
        aim: 8 * D,
      }),
    ],
  },
  hurt: {
    part: 'all',
    poses: [
      P({
        hip: [-1, 19.6],
        pelLean: 10 * D,
        lean: 24 * D,
        headTilt: 20 * D,
        footN: [-6, 2.75, 0],
        footF: [7.6, 5.4, 24 * D],
        aim: 34 * D,
        beat: 1.4,
        open: 0.6,
      }),
      P({
        hip: [-1.4, 18.2],
        pelLean: -4 * D,
        lean: -16 * D,
        headTilt: -16 * D,
        footN: [-8.4, 2.75, 0],
        footF: [5.4, 2.75, 0],
        aim: -26 * D,
      }),
    ],
  },
  death: {
    part: 'all',
    poses: [
      P({
        hip: [-1, 19.8],
        pelLean: 12 * D,
        lean: 30 * D,
        headTilt: 34 * D,
        footN: [-6, 2.75, 0],
        footF: [7, 4, 18 * D],
        gun: false,
        handN: [-3, -3, -13],
        handF: [3, 7, 13],
        beat: 2.4,
      }),
      P({
        hip: [-1.6, 17.5],
        pelLean: 14 * D,
        lean: 36 * D,
        headTilt: 40 * D,
        footN: [-6, 2.75, 0],
        footF: [6.4, 2.75, 0],
        gun: false,
        handN: [-5, -1, -14],
        handF: [0, 9, 13],
        beat: 3.4,
      }),
      P({
        hip: [-1, 13],
        lean: 16 * D,
        headTilt: 18 * D,
        footN: [-8.4, 3, -34 * D],
        footF: [4.6, 2.75, 0],
        bendF: 60 * D,
        gun: false,
        handN: [3, -8, -12],
        handF: [6, -6, 11],
        beat: 1.5,
        out: 0.25,
      }),
      P({
        hip: [-1, 9.4],
        lean: -8 * D,
        headTilt: -14 * D,
        footN: [-11.5, 3.2, -78 * D],
        footF: [-10, 3.2, -78 * D],
        bendN: -10 * D,
        bendF: -6 * D,
        gun: false,
        handN: [3, -13, -9],
        handF: [6, -12, 9],
        beat: 0.3,
        out: 0.5,
      }),
      P({
        hip: [-1, 8.4],
        lean: -26 * D,
        headTilt: -34 * D,
        footN: [-12, 3.2, -84 * D],
        footF: [-10.6, 3.2, -84 * D],
        bendN: -10 * D,
        bendF: -6 * D,
        gun: false,
        handN: [5, -13, -8],
        handF: [8, -12, 8],
        beat: -0.6,
        out: 0.75,
      }),
      P({
        hip: [0, 7],
        pelLean: -40 * D,
        lean: -62 * D,
        headTilt: -22 * D,
        footN: [-13.4, 3.2, -88 * D],
        footF: [-12, 3.2, -88 * D],
        bendN: -30 * D,
        bendF: -26 * D,
        gun: false,
        handN: [9, -6, -9],
        handF: [11, -3, 9],
        beat: -1.2,
        out: 0.9,
      }),
      P({
        hip: [1, 5],
        pelLean: -72 * D,
        lean: -84 * D,
        headTilt: 8 * D,
        footN: [-15.6, 3, -92 * D],
        footF: [-14.6, 3, -92 * D],
        bendN: -60 * D,
        bendF: -60 * D,
        gun: false,
        handN: [2, 18, -8],
        handF: [1.5, 19.5, 8],
        beat: -1.8,
        out: 1,
      }),
    ],
  },
  round: { part: 'all', poses: around, sheet: 'round' },
};
