// The giant's body, one shape per mesh. y is up and +z comes towards the camera.
import {
  BONE,
  CABLE,
  EYE,
  FIRE,
  HEART,
  SINEW,
  STONE,
  TOOTH,
  abs,
  along,
  atan2,
  clamp,
  cone,
  cos,
  ell,
  exp,
  fbm,
  floor,
  h1,
  hose,
  hypot,
  max,
  min,
  mix,
  muscle,
  PI,
  pow,
  round,
  sign,
  sin,
  smin,
  smax,
  spine,
  sqrt,
  step,
  turn,
  vn,
  type Blend,
  type P,
  type Shape,
} from "./kit.ts";
import type { Part } from "./mesh.ts";
import {
  CHEST,
  ELBOW,
  EYES,
  FINGERS,
  FINGER,
  BROKEN,
  HOOPS,
  RIB,
  SHOULDER_AT,
  gulpAt,
  THROAT,
  TILE,
  WOUNDS,
} from "../../game/colossus/shape.ts";
const rough = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  f: number,
  a: number,
  near: number,
) => {
  if (r.d < near) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
/** Several joined pieces of tube. */
const path = (
  x: number,
  y: number,
  z: number,
  pts: P[],
  ra: number,
  rb: number,
  n: number,
  amp: number,
) => {
  let d = 1e9;
  for (let i = 0; i + 1 < pts.length; i++)
    d = min(
      d,
      hose(
        x,
        y,
        z,
        pts[i],
        pts[i + 1],
        mix(ra, rb, i / (pts.length - 1)),
        mix(ra, rb, (i + 1) / (pts.length - 1)),
        n,
        amp,
      ),
    );
  return d;
};

// ---------- the arm you climb. x runs along the road, its top is y=0
const thick = (s: number) =>
  118 +
  62 * exp(-(((s - 620) / 520) ** 2)) +
  40 * exp(-(((s - ELBOW - 130) / 210) ** 2)) +
  92 * exp(-(((s - 2800) / 640) ** 2)) +
  120 * step(3250, 3700, s) +
  30 * exp(-((s / 150) ** 2));
const arm: Shape = (x, y, z, r) => {
  const R = thick(x),
    cy = y + R * 0.93,
    a = atan2(z, cy) + x * 0.0011,
    d = hypot(cy, z),
    wound = WOUNDS.reduce((m, [p, q]) => max(m, min(x - p, q - x)), -1e9);
  r.add(
    (d -
      R *
        (1 -
          0.1 * abs(sin(a * 7 + 1.4 * sin(x * 0.004))) -
          0.035 * abs(sin(a * 19 + x * 0.01)))) *
      0.75,
    SINEW,
  );
  // Machine veins wound around the muscle.
  for (let i = 0; i < 5; i++) {
    const g =
        i * 1.257 + x * 0.0016 * (i % 2 ? 1 : -1) + 0.3 * sin(x * 0.003 + i),
      q = hypot(cy - cos(g) * R, z - sin(g) * R);
    if (cos(g) < 0.72)
      r.add(
        (q - (15 + 5 * (i % 3)) * (0.86 + 0.14 * abs(sin(x * 0.085)))) * 0.7,
        CABLE,
        16,
      );
  }
  // The road: backbones laid side by side, spikes behind it, teeth hanging in front.
  const id = round(x / 92),
    px = x - id * 92,
    w = 58 + 9 * h1(id + 40);
  if (wound < 6) {
    let p = max(max(abs(px) - 42, abs(z) - w), abs(y + 13) - 9) - 4;
    p = smin(p, ell(px, y + 26, z - w + 4, 30, 22, 20), 14);
    r.add(p * 0.9, BONE, 10);
    const l = 34 + 120 * h1(id + 7) ** 2;
    r.add(
      cone(
        x,
        y,
        z,
        [id * 92 + 8, -14, -w - 4],
        [id * 92 + 8 + 34 * (h1(id + 3) - 0.3), l, -w - 30 - l * 0.25],
        15,
        1.5,
      ),
      BONE,
      16,
    );
    for (let k = -1; k < 2; k++)
      r.add(
        cone(
          px,
          y,
          z,
          [k * 27, -26, w + 2],
          [k * 27 + 3, -52 - 34 * h1(id * 3 + k + 9), w + 13],
          9,
          1,
        ),
        TOOTH,
        8,
      );
  }
  // Hoops of rib that the road runs through.
  for (let hp = 0; hp < HOOPS.length; hp++) {
    const hx = x - HOOPS[hp][0];
    if (abs(hx) > 150 || (hp === BROKEN && z > 26 + 14 * h1(floor(cy / 9))))
      continue;
    const hr = R + 105 + 26 * h1(hp) + HOOPS[hp][1],
      aa = atan2(z, cy);
    r.add(
      (hypot(d - hr + 12 * cos(aa * 2), hx + 22 * cos(aa)) -
        (17 - 6 * max(0, cos(aa))) * (0.88 + 0.12 * abs(sin(aa * 26)))) *
        0.8,
      BONE,
      14,
    );
    for (const q of [-1, 1])
      r.add(
        cone(
          hx,
          cy,
          z,
          [0, cos(0.9) * hr, q * sin(0.9) * hr],
          [-46, cos(0.75) * (hr + 95), q * sin(0.75) * (hr + 95)],
          13,
          1,
        ),
        BONE,
        10,
      );
  }
  // Faces pressing out through the side.
  const fp = round(x / 205),
    fx = x - fp * 205,
    fa = 0.95 + 0.55 * h1(fp + 60),
    f = [fx, cy * cos(fa) + z * sin(fa) - R, -cy * sin(fa) + z * cos(fa)];
  {
    const u = abs(f[0]),
      v = -f[2],
      q = f[1];
    let k = ell(u, v, q, 44, 62, 36);
    k = smax(k, -ell(u - 17, v - 9, q - 32, 12, 15, 20), 7);
    k = smax(k, -ell(u, v + 28, q - 30, 11, 22 + 8 * h1(fp), 20), 6);
    r.add(k * 0.85, BONE, 26);
  }
  // Wounds, burning at the bottom.
  if (wound > -70) {
    r.cut(
      max(
        max(abs(z) - 92, -y - 150 - 12 * sin(z * 0.1), y - 46),
        -(wound + (vn(y * 0.05, z * 0.05, x * 0.01) - 0.5) * 16),
      ),
      9,
    );
    r.add(
      max(d - R * 0.62 - 9 * vn(x * 0.06, z * 0.06, y * 0.06), -wound - 30),
      FIRE,
      0,
    );
  }
  rough(r, x, y, z, 0.03, y > -8 && abs(z) < w ? 2 : 9, 20);
};

// ---------- the offering hand, palm up, with what is left of the church of the first zone standing in it: he was blown out through its roof (game/colossus/Cast.ts). The wrist is x=0
const church = (x: number, y: number, z: number, r: Blend) => {
  // Towers of twisted pipe and rib.
  const T: [number, number, number, number][] = [
      [-250, -150, 700, 62],
      [-250, 120, 520, 50],
      [-420, -20, 980, 84],
      [-560, -190, 640, 56],
      [-590, 150, 560, 54],
      [-720, -10, 720, 64],
      [-140, -200, 380, 40],
      [-850, -130, 400, 44],
    ],
    SNAP = [330, 0, 0, 270, 0, 380, 0, 210];
  for (const [i, [tx, tz, h, w]] of T.entries()) {
    const snap =
        SNAP[i] && SNAP[i] + 70 * (vn((x - tx) * 0.05, z * 0.05, i) - 0.5),
      px = x - tx - 10 * sin(y * 0.012 + tx),
      pz = z - tz,
      k = clamp(y / h, 0, 1),
      R =
        w * (1.25 - 0.95 * k ** 1.6) +
        w * 0.16 * abs(sin(y * 0.021 + tx)) * (1 - k),
      a = atan2(pz, px) + y * 0.003,
      n = round(a / 0.785),
      q = a - n * 0.785,
      l = hypot(px, pz),
      d = max(hypot(l * cos(q) - R * 0.68, l * sin(q)) - R * 0.36, l - R);
    r.add(
      max(d, y - (snap || h + 40 * h1(n + tx))) * 0.62,
      abs(n) % 3 === 0 ? CABLE : BONE,
      14,
    );
    if (snap) continue;
    r.add(
      cone(px, y, pz, [0, h * 0.9, 0], [0, h * 1.24, 0], w * 0.22, 1),
      BONE,
      12,
    );
    for (const s of [-1, 1])
      r.add(
        cone(
          px * s,
          y,
          pz,
          [R * 0.5, h * 0.55, 0],
          [w * 1.5, h * 0.8, 10],
          w * 0.16,
          1,
        ),
        BONE,
        8,
      );
  }
  // Ribs that buttress the nave, a lit wheel in its side.
  for (let i = 0; i < 6; i++) {
    const cx = -190 - i * 118,
      l = hypot(y - 20, z),
      R = 300 - 12 * i;
    r.add(
      max(hypot(l - R, x - cx) - 13 - 3 * abs(sin(atan2(z, y) * 20)), -y) * 0.8,
      BONE,
      12,
    );
  }
  r.add(max(ell(x + 480, y - 20, z, 430, 330, 215), -y) * 0.8, STONE, 20);
  // Its roof is gone, and it still burns inside.
  r.cut(
    ell(x + 500, y - 330, z + 90, 250, 230, 190) +
      46 * (vn(x * 0.03, y * 0.03, z * 0.03) - 0.5),
    8,
  );
  r.add(
    max(
      ell(
        x + 490,
        y - 40,
        z + 20,
        330,
        150 + 60 * vn(x * 0.02, 0, z * 0.02),
        165,
      ),
      -y,
    ),
    FIRE,
  );
  {
    const l = hypot(x + 480, y - 190),
      g = atan2(y - 190, x + 480),
      q = g - round(g / 0.52) * 0.52;
    if (z > 0) {
      r.add(max(l - 104, abs(z - 205) - 26), STONE, 10);
      r.cut(max(l - 86, 190 - z), 4);
      r.add(max(l - 92, abs(z - 178) - 10), FIRE);
      r.add(
        min(
          hypot(l - 88, z - 214) - 12,
          max(hypot(l * sin(q), z - 210) - 6, l - 88),
        ),
        BONE,
        5,
      );
    }
  }
};
const palm: Shape = (x, y, z, r) => {
  r.add(ell(x + 470, y + 150, z, 500, 135, 390) * 0.85, SINEW);
  r.add(
    muscle(x, y, z, [60, -125, 0], [-330, -150, 0], 128, 170, 230, 18),
    SINEW,
    90,
  );
  church(x, y, z, r);
  r.add(
    max(max(abs(z) - 60, abs(y + 14) - 12), max(x - 70, -x - 220)),
    BONE,
    8,
  );
  rough(r, x, y, z, 0.02, 14, 40);
};

/** Its fingers, apart from the hand, because they close when the church bursts. */
const grip: Shape = (x, y, z, r) => {
  // Four fingers and a thumb that curl up around the church like a cage.
  const F: [number, number, number][] = [
    [-255, 1, 0],
    [-90, 1.12, 0.1],
    [85, 1.08, 0.2],
    [255, 0.92, 0.3],
  ];
  for (const [fz, L, o] of F) {
    const a: P = [-830, -165, fz],
      b: P = [-1130 * (0.93 + 0.07 * L), -120 + 40 * o, fz * 1.15],
      c: P = [-1330 * (0.9 + 0.1 * L), 90 * L, fz * 1.2],
      e: P = [-1335 * (0.9 + 0.1 * L), 330 * L, fz * 1.18];
    for (const [p, q, m, n] of [
      [a, b, 86, 66],
      [b, c, 64, 52],
      [c, e, 50, 34],
    ] as [P, P, number, number][]) {
      r.add(muscle(x, y, z, p, q, m, m * 0.92, n, 9), SINEW, 34);
      r.add(
        ell(x - q[0], y - q[1], z - q[2], n * 1.25, n * 1.2, n * 1.15),
        BONE,
        26,
      );
    }
    r.add(
      cone(x, y, z, e, [e[0] + 90, e[1] + 170 * L, e[2]], 32, 3),
      TOOTH,
      14,
    );
    r.add(
      path(
        x,
        y,
        z,
        [
          [-400, -120 - 60 * o, fz],
          [b[0], b[1] - 62, b[2]],
          [c[0] - 58, c[1], c[2]],
        ],
        17,
        12,
        34,
        0.16,
      ),
      CABLE,
      10,
    );
  }
  {
    const a: P = [-250, -170, 300],
      b: P = [-430, -110, 560],
      c: P = [-640, 60, 620],
      e: P = [-760, 260, 560];
    for (const [p, q, m, n] of [
      [a, b, 110, 80],
      [b, c, 78, 60],
      [c, e, 56, 38],
    ] as [P, P, number, number][]) {
      r.add(muscle(x, y, z, p, q, m, m * 0.95, n, 9), SINEW, 40);
      r.add(
        ell(x - q[0], y - q[1], z - q[2], n * 1.2, n * 1.2, n * 1.2),
        BONE,
        26,
      );
    }
    r.add(cone(x, y, z, e, [-770, 420, 480], 34, 3), TOOTH, 14);
  }
  rough(r, x, y, z, 0.02, 14, 40);
};

// ---------- the slapping hand. Its fingers lie across the road along z; their undersides rest on y=0
const claw: Shape = (x, y, z, r) => {
  r.add(ell(x, y - 175, z + 430, 262, 118, 250) * 0.85, SINEW);
  r.add(
    muscle(x, y, z, [0, 190, -560], [0, 250, -1000], 170, 150, 130, 16),
    SINEW,
    70,
  );
  FINGERS.forEach((f, i) => {
    const o = sign(f) * (abs(f) > 100 ? 1 : 0.3),
      a: P = [f * 0.93, 190, -270],
      b: P = [f, 205 - 10 * abs(o), -120],
      c: P = [f, FINGER + 62, 30],
      e: P = [f, FINGER - 14, 104];
    r.add(muscle(x, y, z, a, b, 66, 60, 48, 9), SINEW, 30);
    r.add(muscle(x, y, z, b, c, 46, 44, 37, 8), SINEW, 22);
    r.add(cone(x, y, z, c, e, 37, 31), SINEW, 16);
    for (const [p, k] of [
      [a, 72],
      [b, 55],
      [c, 42],
    ] as [P, number][]) {
      r.add(ell(x - p[0], y - p[1] - 8, z - p[2], k, k * 0.92, k), BONE, 22);
      r.add(
        cone(
          x,
          y,
          z,
          [p[0], p[1] + k * 0.7, p[2]],
          [p[0] + o * 14, p[1] + k * 1.75, p[2] - 34],
          k * 0.26,
          2,
        ),
        BONE,
        10,
      );
    }
    r.add(cone(x, y, z, e, [f, -62, 148], 27, 2.5), TOOTH, 9);
    r.add(
      path(
        x,
        y,
        z,
        [
          [f * 0.5, 296, -420],
          [a[0], a[1] + 72, a[2]],
          [b[0], b[1] + 56, b[2]],
        ],
        13,
        9,
        22,
        0.16,
      ),
      CABLE,
      8,
    );
    if (i < 3) r.add(ell(x - f - 66, y - 196, z + 300, 62, 22, 90), SINEW, 30);
  });
  {
    const a: P = [-250, 170, -480],
      b: P = [-430, 150, -330],
      c: P = [-470, 70, -150];
    r.add(muscle(x, y, z, a, b, 84, 74, 58, 9), SINEW, 40);
    r.add(muscle(x, y, z, b, c, 56, 50, 38, 8), SINEW, 24);
    r.add(ell(x - b[0], y - b[1], z - b[2], 68, 64, 66), BONE, 24);
    r.add(cone(x, y, z, c, [-440, -40, -70], 34, 3), TOOTH, 10);
  }
  for (let i = 0; i < 5; i++)
    r.add(
      cone(
        x,
        y,
        z,
        [(i - 2) * 82, 278 - 12 * abs(i - 2), -440],
        [(i - 2) * 96, 410 - 30 * abs(i - 2), -520],
        26,
        3,
      ),
      BONE,
      18,
    );
  rough(r, x, y, z, 0.025, 11, 30);
};
// ---------- the flat hand, dragged nails first. The nails end at x=0, the wrist is at -440; the halo is y=0 and its back, where he rides, is y=32 around z=0
const drag: Shape = (x, y, z, r) => {
  const TOP = 32;
  for (let i = 0; i < 4; i++) {
    const c = 34 - i * 64,
      l = [0, 26, 14, -30][i],
      j = (px: number, R: number): P => [px + l, TOP - R, c];
    r.add(muscle(x, y, z, j(-62, 26), j(-150, 30), 24, 27, 25, 8), SINEW, 14);
    r.add(
      muscle(x, y, z, j(-150, 31), [-262, TOP - 37, c * 0.92], 27, 33, 31, 8),
      SINEW,
      16,
    );
    for (const [px, R] of [
      [-62, 27],
      [-150, 32],
    ] as [number, number][])
      r.add(
        ell(x - px - l, y - TOP + R - 2, z - c, R * 1.05, R, R * 1.05),
        BONE,
        14,
      );
    r.add(ell(x + 262, y - TOP + 38, z - c * 0.92, 40, 40, 38), BONE, 22);
    // A claw as long as he is tall, and plates of bone along the finger, so that its back reads as ground.
    r.add(
      cone(
        x,
        y,
        z,
        [-66 + l, TOP - 17, c],
        [-26 + l * 0.8, TOP - 12, c],
        17,
        11,
      ),
      TOOTH,
      5,
    );
    r.add(
      cone(x, y, z, [-28 + l * 0.8, TOP - 12, c], [l, -12, c], 11.5, 1),
      TOOTH,
      4,
    );
    for (const [px, w, d] of [
      [-106, 32, 17],
      [-205, 42, 20],
    ] as [number, number, number][]) {
      const q = [
        abs(x - px - l * 0.7) - w,
        abs(y - TOP + 7) - 4,
        abs(z - c) - d + 0.12 * abs(x - px),
      ];
      r.add(
        (hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) +
          min(max(q[0], q[1], q[2]), 0) -
          3) *
          0.9,
        BONE,
        4,
      );
    }
    if (i > 1) {
      r.add(
        cone(x, y, z, [-262, TOP, c], [-306, TOP + 62 + 14 * i, c - 26], 17, 2),
        BONE,
        14,
      );
      r.add(
        cone(
          x,
          y,
          z,
          [-150 + l, TOP - 6, c],
          [-178 + l, TOP + 44, c - 16],
          12,
          1.5,
        ),
        BONE,
        10,
      );
    }
  }
  // The back of the hand, flat where he stands, higher towards the head.
  {
    const q = [abs(x + 350) - 78, abs(y - TOP + 46) - 14, abs(z + 60) - 88];
    r.add(
      (hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) +
        min(max(q[0], q[1], q[2]), 0) -
        32) *
        0.9,
      SINEW,
      26,
    );
  }
  for (let i = 0; i < 4; i++) {
    const c = 34 - i * 64;
    r.add(
      path(
        x,
        y,
        z,
        [
          [-268, TOP - 2, c * 0.92],
          [-350, TOP + 1, c * 0.7 - 16],
          [-430, TOP - 8, c * 0.4 - 40],
        ],
        8,
        7,
        20,
        0.16,
      ),
      CABLE,
      9,
    );
  }
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 3; k++) {
      const px = -308 - i * 46,
        pz = 14 - k * 52 - i * 5,
        q = [
          abs(x - px + 0.1 * (z - pz)) - 18,
          abs(y - TOP + 5) - 4,
          abs(z - pz) - 21,
        ];
      r.add(
        (hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) +
          min(max(q[0], q[1], q[2]), 0) -
          3) *
          0.9,
        BONE,
        5,
      );
    }
  // The thumb, on the side of the camera.
  {
    const a: P = [-330, -14, 62],
      b: P = [-228, -8, 96],
      c: P = [-150, -8, 86];
    r.add(muscle(x, y, z, a, b, 34, 30, 26, 7), SINEW, 20);
    r.add(muscle(x, y, z, b, c, 26, 24, 19, 7), SINEW, 12);
    r.add(ell(x - b[0], y - b[1], z - b[2], 28, 27, 27), BONE, 12);
    r.add(cone(x, y, z, c, [-104, -20, 74], 17, 2), TOOTH, 8);
  }
  // Wrist and forearm, down and away behind the halo.
  r.add(
    muscle(x, y, z, [-400, -44, -64], [-540, -110, -170], 70, 84, 78, 11),
    SINEW,
    34,
  );
  r.add(
    muscle(x, y, z, [-540, -110, -170], [-640, -400, -330], 78, 100, 112, 12),
    SINEW,
    40,
  );
  r.add(ell(x + 545, y + 105, z + 172, 90, 88, 90), BONE, 34);
  for (let i = 0; i < 3; i++)
    r.add(
      cone(
        x,
        y,
        z,
        [-520 - i * 40, -60 - i * 70, -200 - i * 40],
        [-560 - i * 50, 60 - i * 70, -270 - i * 40],
        20,
        2,
      ),
      BONE,
      18,
    );
  rough(r, x, y, z, 0.04, 6, 16);
};
/** A length of arm, 1000 long, stretched between two joints. */
const limb: Shape = (x, y, z, r) => {
  r.add(
    muscle(x, y, z, [0, 0, 0], [1000, 0, 0], 185, 225, 150, 17, 0.16),
    SINEW,
  );
  r.add(ell(x, y, z, 225, 215, 215), BONE, 70);
  r.add(ell(x - 1000, y, z, 190, 175, 175), BONE, 60);
  for (let i = 0; i < 4; i++) {
    const g = i * 1.571 + 0.5;
    r.add(
      hose(
        x,
        y,
        z,
        [60, cos(g) * 205, sin(g) * 205],
        [940, cos(g + 0.9) * 172, sin(g + 0.9) * 172],
        38,
        27,
        24,
        0.16,
      ),
      CABLE,
      20,
    );
  }
  for (let i = 0; i < 6; i++)
    r.add(
      cone(
        x,
        y,
        z,
        [130 + i * 148, 190, 0],
        [90 + i * 148, 330 - 18 * i, -20],
        34,
        4,
      ),
      BONE,
      26,
    );
  rough(r, x, y, z, 0.016, 22, 50);
};

// ---------- the head. Middle of the skull at the origin
/** The pit an eye lies in, with skin of bone folded round it again and again. The eye itself is made apart, finer, so that its lids can move. a turns the slit, open is half its height. */
const pit = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  a: number,
  R: number,
  open: number,
  wide: number,
) => {
  const c = cos(a),
    n = sin(a),
    p = x * c + y * n,
    q = y * c - x * n,
    l = hypot(p, q, z);
  if (l > R + 110) return;
  const gap = open + 34,
    bow = gap * max(0, 1 - (p / (wide + 8)) ** 2) ** 0.5;
  r.add(max(smax(abs(l - R - 16) - 12, bow - abs(q), 9), -z - 60), BONE, 46);
  const f = hypot(p / (wide + 14), q / (open + 48));
  if (f < 2.1 && r.d < 30 && z > -60)
    r.d +=
      11 * (0.5 + 0.5 * sin(f * 17)) * step(0.85, 1, f) * step(2.1, 1.3, f);
};
/** The ball of an eye, 48 across its middle. */
const ball: Shape = (x, y, z, r) => {
  r.add(hypot(x, y, z) - 49, EYE);
};
/** The upper lid, wide open. Turned half round it is the lower one, and the teeth of the two fit between each other. It rolls about x. */
const lid: Shape = (x, y, z, r) => {
  const l = hypot(x, y, z),
    bow = 27 * max(0, 1 - (x / 84) ** 2) ** 0.6,
    edge = exp(-(((y - bow - 5) / 5) ** 2)),
    wrinkle =
      2.6 *
      abs(sin((y - bow) * 0.19 + 0.5 * sin(x * 0.07))) *
      step(4, 14, y - bow);
  r.add(
    max(
      smax(abs(l - 61 + wrinkle) - 6.5 - 3.5 * edge, bow - y, 5),
      -z - 26,
      y - 63,
    ),
    BONE,
  );
  // Raw flesh on the inside of the rim, and teeth where lashes would be.
  {
    const q = max(-1, min(1, x / 80)),
      b = 27 * max(0, 1 - ((q * 80) / 84) ** 2) ** 0.6,
      d = sqrt(max(0, 58 ** 2 - (q * 80) ** 2 - b * b));
    if (l < 90)
      r.add(hypot(x - q * 80, y - b + 0.5, z - d + 3) - 4.2, SINEW, 4);
  }
  for (let i = -4; i <= 4; i++) {
    const u = (i + 0.25) * 14.6,
      h = h1(i + 21);
    if (abs(u) > 58) continue;
    const b = 27 * (1 - (u / 84) ** 2) ** 0.6,
      d = sqrt(max(0, 63 ** 2 - u * u - b * b)),
      t = 11 + 13 * h * (1 - abs(u) / 90);
    r.add(
      cone(x, y, z, [u, b + 7, d], [u * 0.96, b - t * 0.55, d + 6], 5.2, 2.6),
      TOOTH,
      3,
    );
    r.add(
      cone(
        x,
        y,
        z,
        [u * 0.96, b - t * 0.55, d + 6],
        [u * 0.93, b - t, d + 4],
        2.6,
        0.5,
      ),
      TOOTH,
      1,
    );
  }
};
/** What is left of a burst eye: an empty hole, rags of lid hanging over it, and something running out. Down is down. */
const wound: Shape = (x, y, z, r) => {
  const l = hypot(x, y, z),
    a = atan2(y, x),
    rim = 9 * sin(a * 5 + 1) + 6 * sin(a * 11) + 4 * sin(a * 17 + 2),
    f = hypot(x, y);
  r.add(max(abs(l - 62) - 6, z - 22 - rim), CABLE);
  r.add(
    (hypot(f - 57 - rim * 0.3, z - 24 - rim * 0.8) - 7 - 3 * sin(a * 9)) * 0.7,
    SINEW,
    9,
  );
  // Rags: broad where they are still held, thin where they tore.
  for (let i = 0; i < 6; i++) {
    const u = -46 + 18.5 * i,
      h = h1(i + 71),
      top = sqrt(max(0, 58 ** 2 - u * u)),
      len = 34 + 62 * h,
      k = clamp((top - y) / len, 0, 1),
      w = (11 - 9 * k) * (1 + 0.25 * sin(y * 0.3 + i));
    r.add(
      max(
        ell(
          x - u - 7 * sin(k * 3 + i),
          0,
          z - 34 - 22 * sin(k * 2.4),
          w,
          1e4,
          4.5,
        ),
        y - top,
        top - len - y,
      ) * 0.6,
      SINEW,
      2,
    );
  }
  // It runs over the edge and hangs in ropes, each with a drop at its end.
  for (let i = 0; i < 5; i++) {
    const u = -34 + 17 * i,
      h = h1(i + 33),
      low = -sqrt(max(0, 60 ** 2 - u * u)),
      end = low - 26 - 80 * h,
      e: P = [u + 4, end, 46];
    r.add(
      cone(x, y, z, [u, low + 12, 24], [u + 2, low - 8, 44], 8, 6),
      CABLE,
      4,
    );
    r.add(cone(x, y, z, [u + 2, low - 8, 44], e, 6, 2.8), CABLE, 3);
    r.add(ell(x - e[0], y - end, z - 46, 6.5, 11, 6), CABLE, 3);
  }
};
/** A long finger of bone, knuckle by knuckle, ending in a nail. */
const finger = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  pts: P[],
  ra: number,
  rb: number,
  nail: P,
  k = 18,
) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = mix(ra, rb, i / (pts.length - 1)),
      b = mix(ra, rb, (i + 1) / (pts.length - 1));
    line2(r, x, y, z, pts[i], pts[i + 1], a, b, k);
    const q = pts[i + 1];
    r.add(
      ell(x - q[0], y - q[1], z - q[2], b * 1.25, b * 1.2, b * 1.25),
      BONE,
      k,
    );
  }
  const e = pts[pts.length - 1];
  r.add(cone(x, y, z, e, nail, rb * 1.05, 2), TOOTH, 6);
};
const line2 = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  a: P,
  b: P,
  ra: number,
  rb: number,
  k: number,
) => {
  const d = cone(x, y, z, a, b, 1, 1),
    h = along.h;
  r.add(d + 1 - mix(ra, rb, h) * (0.8 + 0.2 * (2 * h - 1) ** 2), BONE, k);
};
/** Something climbed out here. The socket is broken open from within: plates of bone stand up round it, cracks run to the brow and the teeth, and the cheek hangs in strings. */
const burst = (r: Blend, x: number, y: number, z: number) => {
  const X = x - 184,
    Y = y - 44,
    a = atan2(Y, X),
    l = hypot(X, Y),
    edge = (g: number) => 138 + 24 * sin(g * 3 + 1) + 15 * sin(g * 7 + 2),
    rim = edge(a);
  if (l > 640 || z < 0) return;
  // Cracks, wide at the hole and gone where they end. It burns in them.
  if (abs(r.d) < 34 && z > 90)
    for (const [g, L, w] of [
      [2.35, 520, 15],
      [3.05, 470, 17],
      [-1.95, 400, 14],
    ]) {
      const q = a - g - 0.16 * sin(l * 0.024 + g * 3),
        c = abs(atan2(sin(q), cos(q))) * l,
        k = 1 - l / L,
        W = w * k + 4;
      if (k > 0) {
        r.d += 30 * step(W, 0, c) * min(1, k * 4);
        if (c < W * 0.62) r.m = HEART;
      }
    }
  r.cut(
    max(l - rim, 60 - z) + 12 * (vn(x * 0.05, y * 0.05, z * 0.05) - 0.5),
    7,
  );
  r.add(
    max(
      ell(X, Y, z - 80, rim * 1.1, rim * 1.1, 74) +
        26 * (vn(x * 0.022, y * 0.022, 3) - 0.5),
      10 - z,
    ),
    HEART,
  );
  for (let i = 0; i < 9; i++) {
    const g = i * 0.698 + 0.3,
      h = h1(i + 140),
      q = rim * 1.05;
    r.add(
      cone(
        x,
        y,
        z,
        [184 + cos(g) * q, 44 + sin(g) * q, 170],
        [
          184 + cos(g) * (44 + 30 * h),
          44 + sin(g) * (44 + 30 * h),
          190 + 30 * h,
        ],
        20,
        2,
      ),
      BONE,
      7,
    );
  }
  for (let i = 0; i < 1; i++) {
    const g = 0.9,
      h = h1(i + 12);
    r.add(
      path(
        x,
        y,
        z,
        [
          [184 + cos(g) * 136, 44 + sin(g) * 136, 190],
          [184 + cos(g) * 70, 44 + sin(g) * 80, 214 + 30 * h],
          [184 + cos(g + 2.4) * 128, 44 + sin(g + 2.4) * 128, 170],
        ],
        13,
        9,
        9,
        0.18,
      ),
      i % 2 ? SINEW : CABLE,
      9,
    );
  }
  for (let i = 0; i < 12; i++) {
    const g = i * 0.524 + 0.16 * sin(i * 3),
      h = h1(i + 90),
      c = cos(g),
      s = sin(g),
      R = edge(g),
      deep = 316 - 0.3 * abs(c * R) - (c > 0 ? 120 * c : 0),
      o = 40 + 74 * h,
      A: P = [184 + c * (R + 26), 44 + s * (R + 26), deep - 60],
      B: P = [
        184 + c * (R + 26 + o),
        44 + s * (R + 26 + o),
        deep + 74 + 96 * h,
      ];
    r.add(
      smax(
        cone(x, y, z, A, B, 52, 3),
        abs(l - R - 26 - ((z - deep + 60) * o) / (134 + 96 * h)) - 11,
        5,
      ) * 0.8,
      BONE,
      6,
    );
  }
  for (let i = 0; i < 8; i++) {
    const h = h1(i + 55),
      X0 = 70 + 26 * i,
      z0 = 330 - 1.05 * max(0, X0 - 130);
    r.add(
      path(
        x,
        y,
        z,
        [
          [X0, -84 - 12 * h, z0 - 40],
          [X0 - 2, -132, z0 + 22],
          [X0 + 10 * h, -230 - 90 * h, z0 + 12 - 20 * h],
          [X0 + 4, -270 - 170 * h, z0],
        ],
        15,
        3,
        8,
        0.2,
      ),
      i % 3 ? SINEW : CABLE,
      9,
    );
  }
};
/** Naked: horns pushed through temple, brow and cheek, all of them forward, and the mouth torn open to the hinges with teeth the whole way. u: mirrored x. */
const horned = (r: Blend, u: number, y: number, z: number, sx: number) => {
  const horn = (pts: P[], a: number, b: number, n: number) => {
    r.add(path(u, y, z, pts, a, b, n, 0.17), BONE, 26);
    const t = pts[pts.length - 1],
      q = pts[pts.length - 2],
      l = hypot(t[0] - q[0], t[1] - q[1], t[2] - q[2]);
    r.add(
      cone(
        u,
        y,
        z,
        t,
        [
          t[0] + ((t[0] - q[0]) / l) * 90,
          t[1] + ((t[1] - q[1]) / l) * 90 + 26,
          t[2] + ((t[2] - q[2]) / l) * 90,
        ],
        b,
        2,
      ),
      BONE,
      6,
    );
  };
  horn(
    [
      [214, 250, 40],
      [400, 372, 60],
      [520, 392, 220],
      [530, 440, 400],
      [470, 560, 520],
    ],
    78,
    24,
    9,
  );
  horn(
    [
      [150, 330, 210],
      [226, 456, 300],
      [250, 580, 400],
      [214, 730, 440],
    ],
    50,
    15,
    8,
  );
  horn(
    [
      [262, 30, 150],
      [390, 0, 250],
      [440, 26, 390],
    ],
    44,
    14,
    7,
  );
  horn(
    [
      [60, 440, 210],
      [84, 600, 250],
      [70, 740, 220],
    ],
    42,
    12,
    7,
  );
  // Teeth from the corner of the mouth back to the ear, bared.
  for (let i = 0; i < 6; i++) {
    const k = i / 5,
      q = h1(i * 3 + sx + 11),
      a: P = [214 + 46 * k, -176 + 66 * k, 262 - 210 * k];
    r.add(ell(u - a[0], y - a[1] - 8, z - a[2], 27, 24, 30), SINEW, 10);
    r.add(
      cone(u, y, z, a, [a[0] + 10, a[1] - 92 - 46 * q, a[2] + 12], 18, 2),
      TOOTH,
      4,
    );
  }
  // The empty sockets on both sides, ringed with splinters.
  const X = u - 168,
    Y = y - 45,
    l = hypot(X, Y);
  r.cut(max(l - 84 - 9 * sin(atan2(Y, X) * 6), 170 - z), 12);
  for (let i = 0; i < 7; i++) {
    const g = i * 0.9 + 0.4,
      q = h1(i + 31);
    r.add(
      cone(
        u,
        y,
        z,
        [168 + cos(g) * 104, 45 + sin(g) * 100, 296 - 60 * max(0, cos(g))],
        [
          168 + cos(g) * (62 - 20 * q),
          45 + sin(g) * (58 - 20 * q),
          330 - 50 * max(0, cos(g)),
        ],
        15,
        2,
      ),
      BONE,
      8,
    );
  }
};
/** form 0: whole. 1: the eye on its +x side has burst, and the bone round it with it. 2: the flesh is gone, and what grew inside has come through: it is all horn and teeth. */
const face =
  (form: 0 | 1 | 2): Shape =>
  (x, y, z, r) => {
    const u = abs(x),
      sx = sign(x) || 1,
      torn = form === 1 && x > 0,
      bare = form === 2;
    // Tall and starved, drawn out behind.
    let d = ell(u, y - 110, z - 10, 280, 400, 350);
    d = smin(d, ell(u, y - 210, z + 170, 235, 270, 250), 120);
    d = smin(d, ell(u, y + 178, z - 205, 128, 168, 172), 70);
    // A brow like a blade, low in the middle. Cheekbones, and nothing under them.
    d = smin(d, cone(u, y, z, [14, 74, 418], [300, 236, 215], 32, 60), 40);
    d = smin(d, cone(u, y, z, [128, -62, 356], [322, -18, 78], 34, 40), 36);
    d = smax(d, -ell(u - 262, y + 152, z - 190, 108, 118, 190), 40);
    d = smax(d, -ell(u - 325, y - 95, z - 40, 88, 120, 170), 50);
    if (bare) {
      d = smax(d, -ell(u - 250, y + 130, z - 210, 104, 128, 210), 34);
      d = smax(d, -ell(u - 318, y - 110, z - 60, 104, 140, 190), 40);
    }
    d = smax(d, -ell(u - 168, y - 45, z - 386, 100, 74, 104), 30);
    d = smax(d, -ell(u, y - 215, z - 402, 70, 112, 92), 30);
    // The nose rotted down to two slits. A dark roof to the mouth.
    d = smax(
      d,
      -max(cone(u, y, 0, [15, 4, 0], [43, -132, 0], 7, 25), 262 - z),
      10,
    );
    if (y < -150 && y > -330 && z > 120)
      d += 9 * abs(sin(atan2(u, z - 90) * 9.5)) * step(-150, -215, y);
    d = smax(d, -ell(u, y + 345, z - 190, 128, 130, 235), 24);
    r.add(d * 0.82, BONE);
    r.add(ell(u, y + 40, z + 120, 215, 320, 240), SINEW, 40);
    // Grooves worn by weeping, from the eyes to the teeth, and wrinkles packed above the brow.
    if (r.d < 30 && z > 120) {
      if (y < 0 && y > -260)
        r.d +=
          9 * exp(-(((u - 128 - 0.16 * y - 10 * sin(y * 0.04)) / 13) ** 2));
      if (y > 120 && y < 420)
        r.d +=
          6 *
          abs(sin((y - 0.52 * u) * 0.062 + 0.8 * sin(u * 0.02))) *
          step(420, 330, y);
    }
    if (!torn && !bare) pit(r, u - 168, y - 45, z - 296, 0.5, 58, 24, 84);
    pit(
      r,
      u,
      y - 215,
      z - 312,
      PI / 2,
      bare ? 80 : 66,
      bare ? 40 : 28,
      bare ? 122 : 104,
    );
    if (form === 1) burst(r, x, y, z);
    if (bare) horned(r, u, y, z, sx);
    // Torn cheeks.
    for (let i = 0; i < 5; i++) {
      const q = h1(i * 7 + sx + 3),
        a: P = [258 - 20 * i, -48 - 12 * i, 170 + 38 * i];
      r.add(
        path(
          u,
          y,
          z,
          [
            a,
            [a[0] - 6, a[1] - 100, a[2] + 8],
            [a[0] - 30 + 24 * q, a[1] - 190 - 90 * q, a[2] - 12],
          ],
          17,
          4,
          7,
          0.2,
        ),
        SINEW,
        22,
      );
    }
    // Someone holds its head from behind. The nails go in above the brow.
    const F: [P[], P][] = [
      [
        [
          [52, 260, -350],
          [104, 690, -230],
          [128, 700, 90],
          [98, 520, 262],
        ],
        [70, 380, 312],
      ],
      [
        [
          [150, 230, -350],
          [262, 640, -240],
          [286, 610, 60],
          [214, 452, 212],
        ],
        [164, 330, 286],
      ],
      [
        [
          [220, 170, -330],
          [408, 520, -230],
          [416, 460, 30],
          [312, 342, 160],
        ],
        [246, 250, 252],
      ],
      [
        [
          [250, 60, -300],
          [500, 330, -200],
          [492, 250, 20],
          [376, 188, 116],
        ],
        [292, 140, 196],
      ],
    ];
    if (!bare)
      for (const [pts, nail] of F) finger(r, u, y, z, pts, 46, 27, nail);
    // Rays of a saint, grown of bone.
    if (!bare)
      for (let i = 0; i < 6; i++) {
        const g = 0.07 + i * 0.2,
          L = 860 - 44 * i - (i % 2 ? 150 : 0),
          a: P = [sin(g) * 210, 170 + cos(g) * 210, -190],
          b: P = [sin(g) * L, 170 + cos(g) * L, -250];
        r.add(hose(u, y, z, a, b, 30, 9, 13, 0.16), BONE, 14);
      }
    for (let i = 0; i < 5; i++) {
      const a: P = [232 - 6 * i, 40 - 50 * i, -70 - 45 * i],
        b: P = [330 + 26 * i, -220 - 45 * i, -40 - 65 * i];
      r.add(
        path(
          u,
          y,
          z,
          [
            a,
            b,
            [262 + 46 * i, -520 - 60 * h1(i), -90 - 50 * i],
            [250 + 50 * i, -650, -60 - 50 * i],
          ],
          27 - 2 * i,
          12,
          15,
          0.18,
        ),
        i % 2 ? SINEW : CABLE,
        18,
      );
    }
    rough(r, x, y, z, 0.02, 13, 30);
  };
const skull = face(0);
/** One tooth: grown out of its root, bent, a little flat, with worn grooves down its length. in: which way it bends, over its whole length. */
const tooth = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  a: P,
  b: P,
  R: number,
  inward: P,
  seed: number,
) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2],
    L = hypot(dx, dy, dz),
    px = x - a[0],
    py = y - a[1],
    pz = z - a[2];
  if (hypot(px, py, pz) > L + 60) {
    r.add(hypot(px, py, pz) - L - 30, TOOTH);
    return;
  }
  const h = clamp((px * dx + py * dy + pz * dz) / (L * L), -0.05, 1),
    q = max(h, 0),
    c = q * (1 - q) * 4,
    ox = px - dx * h + inward[0] * c,
    oz = pz - dz * h + inward[2] * c,
    oy = py - dy * h + inward[1] * c,
    l = hypot(ox, oy, oz),
    an = atan2(ox, oz);
  const rad =
    R *
      pow(max(0, 1 - q), 0.72) *
      (1 - 0.1 * exp(-(((h - 0.03) / 0.07) ** 2))) *
      (1 - 0.055 * abs(sin(an * 3.5 + seed + h * 1.7))) *
      (1 + 0.14 * cos(an * 2)) +
    0.8;
  r.add((l - rad) * 0.78, TOOTH, 2.5);
};
/** A row of them in its gum. at: middle of a root, n: how many on one side. The gum swells round each root and is torn between them. */
const row = (
  r: Blend,
  x: number,
  y: number,
  z: number,
  n: number,
  at: (i: number) => P,
  tip: (i: number, q: number) => P,
  R: (i: number) => number,
  up: number,
  salt: number,
) => {
  const u = abs(x),
    sx = sign(x) || 1;
  for (let i = 0; i < n; i++) {
    const a = at(i),
      b = at(min(n - 1, i + 1)),
      rr = R(i);
    if (i + 1 < n)
      r.add(
        cone(
          u,
          y,
          z,
          [a[0], a[1] + up * 15, a[2]],
          [b[0], b[1] + up * 15, b[2]],
          21,
          21,
        ),
        SINEW,
        16,
      );
    r.add(
      ell(
        u - a[0],
        y - a[1] - up * 1,
        z - a[2],
        rr * 1.55,
        23 + 7 * h1(i + salt),
        rr * 1.6,
      ),
      SINEW,
      9,
    );
    if (!i)
      r.add(
        cone(
          u,
          y,
          z,
          [0, a[1] + up * 15, a[2] + 2],
          [a[0], a[1] + up * 15, a[2]],
          18,
          19,
        ),
        SINEW,
        14,
      );
  }
  if (r.d < 14)
    r.d += 2.4 * abs(sin(atan2(u, z - 170) * 46 + 2 * sin(y * 0.07)));
  for (let i = 0; i < n; i++) {
    const a = at(i),
      q = h1(i * 3 + 2 * sx + salt);
    tooth(
      r,
      u,
      y,
      z,
      a,
      tip(i, q),
      R(i),
      [a[0] * 0.05, 0, -9 - 8 * q],
      i * 2.1 + sx,
    );
  }
};
/** Its teeth, finer than the rest of it, in pieces of their own: fangs belongs to the skull, tusks to the jaw. */
const fangs: Shape = (x, y, z, r) => {
  const at = (i: number): P => {
    const g = i * 0.232 + 0.115;
    return [sin(g) * 124, -222 + 9 * i, 192 + cos(g) * 162];
  };
  row(
    r,
    x,
    y,
    z,
    7,
    at,
    (i, q) => {
      const a = at(i),
        l = i === 2 ? 205 : 78 + 62 * q;
      return [
        a[0] * (0.92 + 0.1 * q),
        a[1] - l,
        a[2] + (i === 2 ? 14 : 20 - 26 * q),
      ];
    },
    (i) => (i === 2 ? 22 : 16.5 - 0.6 * i),
    1,
    5,
  );
};
const tusks: Shape = (x, y, z, r) => {
  const at = (i: number): P => {
    const g = i * 0.2 + 0.3;
    return [sin(g) * 176, -256 + 11 * i, 160 + cos(g) * 232];
  };
  row(
    r,
    x,
    y,
    z,
    6,
    at,
    (i, q) => {
      const a = at(i);
      return [a[0] * (0.88 + 0.16 * q), a[1] + 84 + 78 * q, a[2] + 16 - 24 * q];
    },
    (i) => 16 - 0.5 * i,
    -1,
    7,
  );
  r.add(ell(abs(x) - 37, y + 332, z - 429, 42, 38, 42), SINEW, 14);
  tooth(r, abs(x), y, z, [36, -330, 430], [30, -112, 500], 25, [0, 0, 16], 1);
};
const jaw: Shape = (x, y, z, r) => {
  // hinge at the origin
  const u = abs(x),
    sx = sign(x) || 1;
  let d = cone(u, y, z, [238, 10, 0], [204, -225, 90], 52, 50);
  d = smin(d, cone(u, y, z, [204, -225, 90], [58, -300, 372], 50, 46), 36);
  // It never grew together at the chin: two tusks, tied by strings of flesh.
  d = smin(d, cone(u, y, z, [58, -300, 372], [40, -372, 440], 48, 30), 30);
  d = smax(d, 13 - u + 9 * sin(y * 0.05), 10);
  r.add(d * 0.88, BONE);
  r.add(
    muscle(u, y, z, [240, 140, 30], [205, -180, 90], 42, 62, 38, 9),
    SINEW,
    30,
  );
  for (let i = 0; i < 5; i++)
    r.add(
      hose(
        x,
        y,
        z,
        [-46, -262 - 24 * i, 395 - 9 * i],
        [46, -272 - 22 * i, 395 - 9 * i],
        8,
        7,
        5,
        0.2,
      ),
      SINEW,
      14,
    );
  // The tongue is a hand.
  r.add(ell(u, y + 285, z - 170, 160, 26, 190), SINEW, 30);
  r.add(cone(x, y, z, [0, -250, -20], [0, -236, 120], 58, 52), SINEW, 30);
  r.add(ell(x, y + 222, z - 175, 84, 32, 78), SINEW, 34);
  for (let i = 0; i < 5; i++) {
    const o = (i - 2) / 2,
      a: P = [o * 60, -216, 215 - 30 * abs(o)],
      b: P = [o * 104, -128 - 14 * abs(o), 300 - 40 * abs(o)],
      c: P = [o * 150 + 5, -112 - 20 * abs(o), 398 - 62 * abs(o)],
      e: P = [o * 172 + 5, -190 - 12 * abs(o), 458 - 74 * abs(o)];
    finger(
      r,
      x,
      y,
      z,
      [a, b, c, e],
      23,
      15,
      [o * 176 + 5, -262, 446 - 74 * abs(o)],
      12,
    );
  }
  for (let i = 0; i < 6; i++)
    r.add(
      path(
        u,
        y,
        z,
        [
          [30 + 32 * i, -330, 360 - 46 * i],
          [34 + 34 * i, -470 - 60 * h1(i + 2), 330 - 50 * i],
          [28 + 36 * i, -540 - 100 * h1(i * 3 + sx), 350 - 50 * i],
        ],
        14,
        4,
        9,
        0.22,
      ),
      i % 2 ? SINEW : CABLE,
      16,
    );
  rough(r, x, y, z, 0.022, 10, 26);
};

// ---------- the body, kneeling. The ground is y=0, far under the clouds
const body: Shape = (x, y, z, r) => {
  const u = abs(x),
    sx = sign(x) || 1;
  // A robe of its own flesh, poured over folded legs and into the clouds.
  {
    const k = clamp((2250 - y) / 2050, 0, 1),
      cz = z - 60 - 420 * k,
      a = atan2(cz, x * 0.9),
      l = hypot(x * 0.9, cz * 0.92),
      R = 400 + 1230 * k ** 1.25,
      fold =
        sin(a * 15 + 1.3 * sin(y * 0.0021 + a * 2)) * 0.075 +
        sin(a * 37 + y * 0.0016) * 0.032;
    let d =
      (l - R * (1 + fold * (0.35 + k)) - 26 * sin(y * 0.021 + 3 * sin(a * 6))) *
      0.6;
    d = smin(d, ell(u - 760, y - 760, z - 1560, 430, 520, 430), 330);
    d = smax(d, y - 2250, 120);
    r.add(d, SINEW);
    for (let i = 0; i < 4; i++)
      r.add(
        path(
          u,
          y,
          z,
          [
            [250 + 130 * i, 2150, 420 - 60 * i],
            [420 + 200 * i, 1450, 960 - 60 * i],
            [500 + 290 * i, 700, 1790 - 230 * i],
            [560 + 330 * i, 210, 2050 - 260 * i],
          ],
          52,
          70,
          26,
          0.16,
        ),
        i % 2 ? BONE : CABLE,
        60,
      );
  }
  // Kneecaps, plated and crowned with thorns.
  for (let i = 0; i < 3; i++)
    r.add(
      smax(
        abs(
          ell(
            u - 760,
            y - 800 - 110 * i,
            z - 1600 + 40 * i,
            420 - 60 * i,
            470 - 60 * i,
            440 - 40 * i,
          ),
        ) - 34,
        1010 + 170 * i - y,
        40,
      ),
      BONE,
      50,
    );
  for (let i = 0; i < 5; i++)
    r.add(
      cone(
        u,
        y,
        z,
        [500 + 130 * i, 1230 - 40 * abs(i - 2), 1760],
        [440 + 160 * i, 1620 + 160 * h1(i + sx * 3 + 5), 1900],
        52,
        5,
      ),
      BONE,
      50,
    );
  // Hip bones like cathedral wings.
  {
    let g = ell(u - 520, y - 2080, z - 40, 470, 400, 330);
    g = smax(g, -ell(u - 470, y - 2230, z - 300, 370, 360, 330), 90);
    r.add(g * 0.9, BONE, 110);
  }
  r.add(
    muscle(x, y, z, [0, 1750, -60], [0, 3000, -160], 350, 250, 400, 20, 0.18),
    SINEW,
    160,
  );
  for (let i = 0; i < 5; i++)
    r.add(
      path(
        u,
        y,
        z,
        [
          [90 + 85 * i, 1900, 330 - 40 * i],
          [80 + 70 * i, 2350, 230 - 20 * i],
          [200 + 120 * i, 2760, 260 - 60 * i],
        ],
        50,
        36,
        17,
        0.15,
      ),
      i % 2 ? SINEW : CABLE,
      50,
    );
  // The furnace, and the face in it.
  {
    let h =
      ell(x, y - 3180, z - 60, 330, 470, 290) +
      34 * sin(y * 0.02 + 3 * vn(x * 0.004, y * 0.004, z * 0.004));
    h = smax(h, -ell(u - 118, y - 3300 + 0.35 * u, z - 330, 78, 62, 130), 30);
    h = smax(h, -ell(u, y - 2990, z - 330, 96, 170, 130), 40);
    r.add(h, HEART);
  }
  // Ribs that hang from the spine and end in points, bent outward: a second mouth, standing open.
  for (let i = 0; i < 9; i++) {
    const k = i / 8,
      cy = 2700 + 1240 * k,
      A = 640 + 440 * sin(0.4 + 2.2 * k),
      B = 520 + 240 * sin(0.4 + 2.2 * k),
      a = atan2(z + 60, u),
      l = hypot(u / A, (z + 60) / B),
      end = 1.02 + 0.16 * sin(i * 2.3 + sx),
      q = clamp((a + 1.4) / (end + 1.4), 0, 1),
      out = 1 + 0.3 * step(0.72, 1, q),
      dy = y - cy + 210 * q * q - 60,
      rib =
        hypot((l - out) * min(A, B), dy) -
        82 *
          (1.12 - 0.98 * step(0.55, 1.02, q)) *
          (0.9 + 0.1 * abs(sin(a * 20)));
    r.add(max(rib, (a - end) * 420) * 0.62, BONE, 34);
  }
  r.add(
    spine(x, y, -(z + 590), 300) + max(0, y - 4700) + max(0, 1700 - y),
    BONE,
    70,
  );
  r.add(
    muscle(u, y, z, [300, 2700, -430], [980, 3950, -360], 240, 350, 300, 18),
    SINEW,
    120,
  );
  // Shoulders that slope from the neck, bowed under what grew on them.
  r.add(
    muscle(u, y, z, [70, 4780, 120], [1450, 4180, -20], 190, 260, 330, 15, 0.2),
    SINEW,
    130,
  );
  r.add(
    muscle(
      u,
      y,
      z,
      [150, 4120, 330],
      [1540, 4080, 180],
      120,
      170,
      250,
      13,
      0.2,
    ),
    SINEW,
    110,
  );
  r.add(cone(u, y, z, [60, 4180, 560], [1560, 4330, 330], 58, 84), BONE, 46);
  r.add(ell(u - 1650, y - 4050, z + 10, 430, 440, 420), SINEW, 150);
  for (let i = 0; i < 5; i++) {
    const o = [u - 1610 - 55 * i, y - 4060 + 150 * i, z - 30],
      [q, w] = turn(o[0], o[1], 0.32);
    r.add(
      smax(
        abs(ell(q, w, o[2], 520 + 26 * i, 430, 520 - 22 * i)) - 30,
        215 + 22 * abs(sin(atan2(o[2], q) * 7)) - w,
        34,
      ) * 0.85,
      BONE,
      40,
    );
  }
  // Towers of its own church, on the bone.
  for (let i = 0; i < 6; i++) {
    const tx = 960 + 185 * i,
      by = 4420 - 34 * i,
      h = 520 + 620 * h1(i * 3 + sx * 2 + 9) - 45 * i,
      w = 74 - 5 * i,
      k = clamp((y - by) / h, 0, 1),
      px = u - tx - 90 * k * k,
      pz = z + 90 + 60 * (i % 2),
      a = atan2(pz, px),
      l = hypot(px, pz);
    r.add(
      max(
        l -
          w * (1.35 - 1.25 * k) * (0.82 + 0.18 * abs(cos(a * 3))) -
          9 * abs(sin(y * 0.028)) * (1 - k),
        max(y - by - h, by - 260 - y),
      ) * 0.6,
      i % 3 === 1 ? CABLE : BONE,
      36,
    );
  }
  // The neck, and what is left of its hair and veil.
  r.add(
    muscle(x, y, z, [0, 4050, -20], [0, 4960, 300], 330, 230, 220, 14, 0.22),
    SINEW,
    160,
  );
  for (let i = 0; i < 7; i++)
    r.add(
      path(
        u,
        y,
        z,
        [
          [60 + 55 * i, 5000 - 60 * i, 500 - 90 * i],
          [130 + 125 * i, 4540 - 20 * i, 640 - 90 * i],
          [150 + 190 * i, 4080 + 60 * sin(i * 2), 650 - 70 * i],
          [150 + 200 * i, 3560 + 260 * h1(i + sx), 760 - 60 * i],
        ],
        42,
        15,
        27,
        0.18,
      ),
      i % 2 ? CABLE : SINEW,
      26,
    );
  // Ruins grown on its lap.
  for (let i = 0; i < 7; i++) {
    const tx = 180 + 175 * i,
      tz = 1330 - 90 * i,
      h = 1300 + 620 * h1(i * 3 + sx + 2);
    r.add(
      max(
        hypot(u - tx - 20 * sin(y * 0.01), z - tz) -
          56 * (1.3 - (y - 900) / 1300),
        y - h,
      ) * 0.6,
      i % 2 ? CABLE : BONE,
      30,
    );
  }
  rough(r, x, y, z, 0.0045, 70, 160);
};
/** The others, far off in the haze: the whole giant in one rough piece, hands folded in prayer. */
const idol: Shape = (x, y, z, r) => {
  body(x, y, z, r);
  const u = abs(x);
  r.add(
    muscle(u, y, z, [1700, 4080, 0], [1500, 2500, 900], 330, 360, 260, 12),
    SINEW,
    160,
  );
  r.add(
    muscle(u, y, z, [1500, 2500, 900], [160, 3500, 1350], 240, 270, 170, 12),
    SINEW,
    90,
  );
  r.add(ell(u - 110, y - 3900, z - 1400, 130, 480, 150), SINEW, 90);
  const [b, c] = turn(y - 5300, z - 560, -0.35);
  r.add(ell(u, b, c, 340, 470, 400), BONE, 160);
  for (let i = 0; i < 4; i++)
    r.add(
      cone(
        u,
        b,
        c,
        [60 + 80 * i, 380 - 50 * i, 0],
        [140 + 190 * i, 1050 - 170 * i, -100],
        60,
        8,
      ),
      BONE,
      40,
    );
};

// ---------- the halo. One straight piece; the shader bends it into a ring
const halo: Shape = (x, y, z, r) => {
  const c = TILE / 2,
    px = x - c,
    u = abs(px);
  r.add(max(max(u - c + 1.2, abs(z) - 40), abs(y + 8) - 5) - 3, BONE);
  r.add(
    (hypot(y + 20, z - 36) -
      9 * (0.85 + 0.15 * abs(sin(((x * PI) / TILE) * 7)))) *
      0.8,
    CABLE,
    6,
  );
  r.add((hypot(y + 24, z + 30) - 14) * 0.8, SINEW, 8);
  r.cut(ell(px, y, z - 2, 13, 7, 21), 4);
  r.add(ell(px, y + 9, z - 2, 14, 4, 21), FIRE);
  for (const q of [-1, 1])
    r.add(
      cone(
        px,
        y,
        z,
        [q * 18, -14, 38],
        [q * 21, -44 - 12 * h1(q + 3), 62],
        7,
        0.8,
      ),
      TOOTH,
      5,
    );
  r.add(cone(px, y, z, [0, -16, 10], [0, -118, 30], 15, 1.5), BONE, 10);
  r.add(cone(px, y, z, [0, -10, -38], [4, 46, -78], 9, 1), BONE, 7);
  r.d = max(r.d, u - c - 6);
  rough(r, x, y, z, 0.09, 2.4, 8);
};

// ---------- its throat. The way down is -z
const gullet: Shape = (x, y, z, r) => {
  // one hoop of cartilage and the wet folds after it, from z=0 to -RIB. Both ends are plain circles, so a piece may be turned against the next.
  const a = atan2(y, x),
    l = hypot(x, y),
    k = max(0, min(1, -z / RIB)),
    mid = sin(k * PI),
    away = -z - RIB * 0.5,
    pleat = abs(sin(a * 7 + 1.2 * sin(a * 2) + 0.8 * sin(k * 6))),
    R =
      THROAT +
      26 -
      mid * (26 * pleat + 14 * sin(a * 3 + 1)) -
      11 * sin(k * PI * 6) ** 2 * mid;
  r.add((R - l) * 0.7, SINEW);
  // The hoop: knuckles of bone set side by side, each with a hook that points down the throat.
  const N = 14,
    n = round(a / ((2 * PI) / N)),
    g = (n * 2 * PI) / N,
    c = cos(g),
    s = sin(g),
    u = x * c + y * s,
    v = y * c - x * s,
    h = h1(((n + N) % N) + 5),
    R0 = THROAT - 4 - 10 * h;
  r.add((hypot(l - THROAT - 2, away) - 26) * 0.8, BONE, 16);
  r.add(ell(u - R0, v, away, 30, 50, 34 + 8 * h) * 0.8, BONE, 7);
  if (h > 0.3) {
    const q = R0 - 14,
      len = 36 + 42 * h;
    r.add(
      path(
        x,
        y,
        z,
        [
          [c * q, s * q, -RIB * 0.5],
          [c * (q - len * 0.7), s * (q - len * 0.7), -RIB * 0.5 - 14],
          [c * (q - len), s * (q - len), -RIB * 0.5 - 52 - 20 * h],
        ],
        19,
        2,
        1,
        0,
      ),
      TOOTH,
      8,
    );
  }
  // Cords climb from hoop to hoop.
  for (let i = 0; i < 5; i++) {
    const e = i * 1.2566 + 0.3 + 0.3 * sin(k * PI);
    r.add(
      (hypot(
        x - cos(e) * (THROAT + 40 - 46 * mid),
        y - sin(e) * (THROAT + 40 - 46 * mid),
      ) -
        (i % 2 ? 11 : 17) * (0.88 + 0.12 * abs(sin(k * PI * 14)))) *
        0.7,
      i % 2 ? CABLE : SINEW,
      12,
    );
  }
  r.d = max(r.d, l - THROAT - 72);
  rough(r, x, y, z, 0.03 * mid, 9, 20);
};
/** A sphincter of teeth with a hole in the middle. */
const iris: Shape = (x, y, z, r) => {
  // a wall of muscle drawn together round a hole of radius 84, pleated like something that swallows
  const l = hypot(x, y),
    a = atan2(y, x),
    k = max(0, min(1, (l - 100) / 170)),
    pull = 1 - k,
    pleat = abs(sin(a * 13 + 0.6 * sin(a * 3))) ** 0.7,
    bulge = 20 + 34 * sin(min(1, k * 1.25) * PI) + 10 * pull;
  r.add(
    max(
      abs(z - 26 * k) -
        bulge +
        13 * (1 - pleat) * (0.35 + pull) +
        4 * sin(l * 0.16 + 2 * sin(a * 5)),
      110 - l,
    ) * 0.62,
    SINEW,
  );
  r.add((hypot(l - 118, z - 6) - 25 - 6 * pleat) * 0.75, SINEW, 18);
  // Three rows of teeth, the inner ones longest, none like its neighbour.
  for (const [N, R, T, Z, w, o] of [
    [17, 112, 90, 12, 11, 0],
    [17, 128, 104, 30, 10, 0.5],
    [23, 158, 146, 62, 9, 0.2],
  ]) {
    const n = round(a / ((2 * PI) / N) - o) + o,
      g = (n * 2 * PI) / N,
      h = h1(((round(n - o) + N) % N) + N),
      t = T + 8 * h;
    r.add(
      cone(
        x,
        y,
        z,
        [cos(g) * R, sin(g) * R, Z - 8],
        [cos(g) * t, sin(g) * t, Z + 16 + 10 * h],
        w,
        1.2,
      ),
      TOOTH,
      5,
    );
  }
  // Cords that hold it to the wall.
  for (let i = 0; i < 7; i++) {
    const g = i * 0.8976 + 0.2;
    r.add(
      path(
        x,
        y,
        z,
        [
          [cos(g) * 268, sin(g) * 268, 78],
          [cos(g + 0.16) * 205, sin(g + 0.16) * 205, 66],
          [cos(g + 0.05) * 150, sin(g + 0.05) * 150, 34],
        ],
        13,
        7,
        8,
        0.12,
      ),
      i % 3 ? SINEW : CABLE,
      14,
    );
  }
  r.d = max(r.d, 86 - l);
  rough(r, x, y, z, 0.03, 5, 12);
};
/** The same, drawn together beside the middle: whoever stays in the middle hits it. */
const gulp: Shape = (x, y, z, r) => {
  const [X, Y] = gulpAt(x, y);
  iris(X, Y, z, r);
  r.d *= 0.62;
};
/** Half the way closed by a slab of tongue. It fills everything under y=-6. */
const flap: Shape = (x, y, z, r) => {
  const lip = -20 - 9 * abs(sin(x * 0.03)) - 5 * sin(x * 0.083 + 1),
    dep = max(0, lip - y),
    strand = abs(sin(x * 0.075 + 0.9 * sin(y * 0.02))),
    thick =
      26 +
      30 * sin(min(1, dep / 150) * PI * 0.5) -
      11 * (1 - strand) * min(1, dep / 40) +
      4 * sin(dep * 0.13);
  r.add(
    smax(
      max(abs(z - 14 * cos(x * 0.012)) - thick, hypot(x, y) - THROAT - 45),
      y - lip,
      26,
    ) * 0.7,
    SINEW,
  );
  // The edge is a swollen lip with a row of teeth standing on it.
  r.add(
    (hypot(y - lip + 12, z - 6 - 14 * cos(x * 0.012)) - 21 - 4 * strand) * 0.75,
    SINEW,
    14,
  );
  const n = round(x / 27),
    h = h1(n + 40);
  if (abs(n) < 9) {
    r.add(
      cone(
        x,
        y,
        z,
        [n * 27, lip - 8, 16],
        [n * 27 + 9 * (h - 0.5), -8 - 5 * h, 30 + 8 * h],
        12.5,
        1.6,
      ),
      TOOTH,
      3,
    );
  }
  for (let i = 0; i < 5; i++)
    r.add(
      path(
        x,
        y,
        z,
        [
          [-210 + 105 * i, -250, 60],
          [-150 + 74 * i, -150, 66],
          [-170 + 84 * i, -56, 44],
        ],
        15,
        7,
        9,
        0.12,
      ),
      i % 2 ? SINEW : CABLE,
      14,
    );
  rough(r, x, y, z, 0.03, 6, 14);
};

// ---------- things in the throat that have to be shot open
/** A skin grown across the whole way, pulled to its middle in folds. torn: what hangs there once it has burst. */
const skin =
  (torn: boolean): Shape =>
  (x, y, z, r) => {
    const l = hypot(x, y),
      a = atan2(y, x),
      k = clamp(l / 260, 0, 1),
      fold = abs(sin(a * 9 + 1.4 * sin(a * 2) + l * 0.012)),
      sag = -46 * (1 - k * k),
      c = z - sag;
    r.add((abs(c + 7 * fold * k) - 6 - 5 * (1 - fold)) * 0.6, SINEW);
    for (let i = 0; i < 9; i++) {
      const g = i * 0.698 + 0.2 * sin(i * 5),
        w = g + 0.22 * sin(l * 0.02 + i),
        px = cos(w) * l,
        py = sin(w) * l;
      r.add(
        (hypot(x - px, y - py, c - 7) - 5 - 9 * k) * 0.6,
        i % 3 ? SINEW : CABLE,
        10,
      );
    }
    r.add((hypot(l - 262, z - 6) - 26 - 6 * abs(sin(a * 12))) * 0.7, SINEW, 24);
    if (torn) {
      const rag =
          172 + 34 * sin(a * 5 + 1) + 22 * sin(a * 11 + 2) + 12 * sin(a * 23),
        d = rag - l;
      r.d = max(r.d, d * 0.55);
      r.add((hypot(d, c + 2) - 7) * 0.6, SINEW, 8);
    } else {
      r.add((hypot(l - 34, c - 6) - 6 - 4 * abs(sin(a * 7))) * 0.7, CABLE, 10);
    }
    rough(r, x, y, z, 0.04, 3, 10);
  };
/** The knot that holds a skin shut: a blister full of the furnace, tied down with cords. */
const knot: Shape = (x, y, z, r) => {
  const l = hypot(x, y),
    a = atan2(y, x);
  r.add(
    ell(x, y, z - 6, 27, 27, 25) + 1.5 * sin(x * 0.3) * sin(y * 0.3),
    HEART,
  );
  for (let i = 0; i < 7; i++) {
    const g = i * 0.8976,
      p = (q: number, h: number): P => [
        cos(g + q * 0.3) * q * 44,
        sin(g + q * 0.3) * q * 44,
        h,
      ];
    r.add(
      path(x, y, z, [p(0.25, 32), p(0.62, 24), p(1, -4)], 3.2, 6, 5, 0.15),
      SINEW,
      5,
    );
  }
  r.add((hypot(l - 39, z + 4) - 9 - 3 * sin(a * 6)) * 0.8, SINEW, 8);
};
/** One tooth as long as the throat is wide, root at y=0. Six of them, from above and below in turn, clench it shut. */
const fang: Shape = (x, y, z, r) => {
  const k = clamp(y / 300, 0, 1),
    cx = 5 * sin(k * 5),
    cz = 26 * sin(k * PI),
    w = 25.5 * (1 - 0.28 * k * k),
    a = atan2(z - cz, x - cx),
    l = hypot(x - cx, (z - cz) * 0.9),
    tip = max(0, y - 235) / 65;
  r.add(
    max(
      l -
        w * (1 - tip * tip) -
        1.3 * sin(a * 9 + y * 0.02) +
        2 * exp(-(((y - 120 - 20 * sin(a * 2)) / 3) ** 2)),
      y - 300,
      -y - 30,
    ) * 0.7,
    TOOTH,
  );
  r.add(ell(x, y + 8, z, 34, 42 + 9 * sin(a * 4), 36) * 0.8, SINEW, 14);
  for (const q of [-1, 1])
    r.add(
      path(
        x,
        y,
        z,
        [
          [q * 24, -30, 14],
          [q * 26, 20, 22],
          [q * 20, 58 + 14 * q, 26],
        ],
        9,
        3,
        6,
        0.15,
      ),
      SINEW,
      9,
    );
};

// ---------- inside its chest. A wheel of ribs round the heart: he runs on the inside of the rim. Everything stands round 0,0; the rim is at CHEST.R, the picture looks along -z
/** One twelfth of it, the part under the heart. */
const chest: Shape = (x, y, z, r) => {
  const l = hypot(x, y),
    a = atan2(x, -y),
    R = CHEST.R,
    v = (((a / (PI / 12) + 40) % 1) - 0.5) * (PI / 12) * l,
    deep = max(0, -z - 46),
    K = 620,
    q = clamp(deep / K, 0, 0.999),
    wall = (R + 44 * min(1, deep / 70)) * sqrt(1 - q * q),
    pleat = abs(sin(a * 72 + 1.6 * sin(deep * 0.012))),
    hide =
      13 * pleat * min(1, deep / 60) +
      9 * sin(deep * 0.05 + 2 * sin(a * 24)) * min(1, deep / 60);
  // The flesh behind and the cut edge in front.
  r.add(max((wall + hide - l) * 0.72, z - 40, -z - K - 90), SINEW);
  // One great rib, from the rim up over the back to where they all meet.
  {
    const e =
      hypot(l - wall, v * (1 + q)) -
      23 * (1 - 0.5 * q) * (0.88 + 0.12 * abs(sin(deep * 0.045)));
    r.add(max(e * 0.7, z + 30), BONE, 16);
    const s =
      hypot(l - wall + 4, abs(v) - 40 * (1 - q * 0.8)) - 8 * (1 - q * 0.6);
    r.add(max(s * 0.7, z + 40), CABLE, 9);
  }
  // The floor: worn plates of bone, level where he runs.
  const u = ((a / (PI / 24) + 40) % 1) - 0.5,
    id = floor(a / (PI / 24) + 40),
    top = R + 1.2 + 5 * step(0.45, 0.5, abs(u));
  r.add(max(top - l, l - R - 17, abs(z) - 40 + 4 * h1(id)) * 0.85, BONE, 5);
  // Its rim hangs in roots and knuckles, like something torn out of a jaw.
  r.add(ell(l - R - 24, u * 73, z - 36, 19, 25, 14) * 0.8, BONE, 9);
  r.add(
    (hypot(l - R - 50, z - 30) - 12 * (0.8 + 0.2 * abs(sin(a * 60)))) * 0.7,
    CABLE,
    12,
  );
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const g = i * 0.13 + 0.02;
    r.add(
      cone(
        l - R,
        (a - g) * R,
        z,
        [30, 0, 40],
        [78 + 22 * h1(i + 7), 9 * i, 52],
        10,
        1,
      ),
      TOOTH,
      8,
    );
  }
  r.d = max(r.d, (abs(a) - PI / 12 - 0.012) * l * 0.9, l - R - 125);
  rough(r, x, y, z, 0.035 * min(1, deep / 30), 5, 16);
};
/** The same twelfth after the giant has fallen: the wall behind is torn open from side to side of the rib, and the ends of the rib stick into the hole. */
const breach: Shape = (x, y, z, r) => {
  chest(x, y, z, r);
  const a = atan2(x, -y),
    l = hypot(x, y),
    u = a * l,
    v = l - 440,
    torn =
      26 * (vn(x * 0.02, y * 0.02, z * 0.02) - 0.5) +
      15 * abs(sin(atan2(v, u) * 5 + 1.3)),
    hole = hypot(u * 1.24, v * 0.64) - 140 + torn;
  if (z < -120) r.d = max(r.d, -hole * 0.7);
  for (const [q, h, w] of [
    [-1.9, 62, 11],
    [-0.9, 40, 8],
    [0.35, 70, 12],
    [1.5, 46, 9],
    [2.6, 58, 10],
  ]) {
    const g = (k: number): P => {
      const U = cos(q) * k,
        V = sin(q) * k * 1.15,
        L = 440 + V,
        A = U / L,
        d = 620 * sqrt(max(0, 1 - (L / 604) ** 2));
      return [sin(A) * L, -cos(A) * L, -46 - d];
    };
    r.add(cone(x, y, z, g(150), g(150 - h), w, 1.5), BONE, 6);
  }
};
/** What the wheel is grown into, one twelfth: folds of flesh all round it, further than the picture. */
const flank: Shape = (x, y, z, r) => {
  const l = hypot(x, y),
    a = atan2(x, -y),
    k = clamp((l - CHEST.R - 100) / 500, 0, 1),
    f = abs(sin(l * 0.021 + 1.4 * sin(a * 12) + 0.7 * sin(a * 36))),
    g = abs(sin(a * 30 + l * 0.008 + sin(l * 0.02)));
  r.add((z - 26 - 120 * k * k + 34 * (1 - f) + 14 * (1 - g)) * 0.6, SINEW);
  r.d = max(
    r.d,
    -z - 90,
    CHEST.R + 96 - l,
    (abs(a) - PI / 12 - 0.008) * l * 0.9,
  );
  for (const i of [-1, 0, 1]) {
    const q = i * 0.19 + 0.06,
      w = q + 0.06 * sin(l * 0.013 + i * 2);
    r.add(
      max(
        (hypot((a - w) * l, z - 34 - 120 * k * k) -
          13 -
          5 * abs(sin(l * 0.05))) *
          0.7,
        CHEST.R + 96 - l,
      ),
      i ? CABLE : BONE,
      14,
    );
  }
};
/** The heart, awake: two lobes and a chin, a brow like a blade, and a mouth it was never meant to have. Its jaw and its eyes are pieces of their own. */
const fiend: Shape = (x, y, z, r) => {
  const u = abs(x),
    sx = sign(x) || 1,
    a = atan2(y, x),
    fib = abs(sin(a * 11 + z * 0.05 + 1.4 * sin(z * 0.03 + a * 3)));
  let d = ell(u - 36, y - 34, z + 14, 86, 84, 82);
  d = smin(d, ell(x + 5 * sin(y * 0.03), y + 14, z + 4, 92, 104, 88), 34);
  d += 4.5 * fib - 2;
  // Brow, cheekbones, and hollows under them.
  d = smin(d, cone(u, y, z, [6, 6, 104], [92, 64, 66], 15, 11), 12);
  d = smin(d, cone(u, y, z, [84, -8, 70], [58, -78, 70], 13, 8), 12);
  d = smax(d, -ell(u - 74, y + 52, z - 74, 20, 26, 26), 12);
  d = smax(d, -ell(u - 46, y - 16 - 0.38 * (u - 46), z - 96, 31, 18, 34), 7);
  d = smax(d, -ell(u - 9, y + 20, z - 100, 6, 14, 26), 5);
  d = smax(d, -ell(x, y + 82, z - 62, 53, 46, 74), 9);
  r.add(d * 0.8, SINEW);
  // The furnace behind the teeth.
  r.add(ell(x, y + 46, z - 8, 56, 60, 48), HEART);
  for (let i = 0; i < 9; i++) {
    const g = (i - 4) * 0.27,
      q = h1(i * 3 + 5),
      w = i === 2 || i === 6 ? 1.7 : 1;
    r.add(
      cone(
        x,
        y,
        z,
        [sin(g) * 53, -39 - 4 * cos(g), 50 + cos(g) * 44],
        [sin(g) * 47, -56 - 13 * w - 7 * q, 58 + cos(g) * 44],
        6.2,
        0.8,
      ),
      TOOTH,
      3,
    );
  }
  // Cracks where it glows through, vessels that crawl over it.
  if (abs(r.d) < 12 && (z < 40 || y > 40)) {
    const g = abs(vn(x * 0.034 + 2, y * 0.034, z * 0.034) - 0.5);
    r.d += 6 * step(0.05, 0, g);
    if (g < 0.02) r.m = HEART;
  }
  r.add(
    path(
      u,
      y,
      z,
      [
        [20, 96, 62],
        [52, 112, 40],
        [84, 74, 44],
        [112, 34, 20],
        [100, -34, 26],
      ],
      8,
      4,
      9,
      0.16,
    ),
    CABLE,
    7,
  );
  r.add(
    path(
      x,
      y,
      z,
      [
        [-6, 34, 98],
        [8, 62, 84],
        [-10, 90, 62],
        [4, 112, 26],
      ],
      6,
      5,
      7,
      0.16,
    ),
    CABLE,
    6,
  );
  // Torn off where it was rooted: the great vessels stand on it like horns, split at the ends. No two alike.
  for (const [X, Y, Z, K, out] of [
    [62, 168, -20, 21, 34],
    [104, 118, -34, 14, 44],
    [22, 150, -46, 17, -4],
  ] as const) {
    const long = sx > 0 ? 1 : 0.82,
      tip: P = [X + out, (Y + 34) * long, Z + 34];
    r.add(
      path(
        u,
        y,
        z,
        [
          [X * 0.5, 70, Z],
          [X * 1.05, Y * 0.72, Z - 6],
          [X + out * 0.6, Y * long, Z + 8],
          tip,
        ],
        K,
        3,
        9,
        0.2,
      ),
      CABLE,
      16,
    );
    for (const q of [-1, 1])
      r.add(
        cone(
          u,
          y,
          z,
          [X + out * 0.5, Y * 0.93 * long, Z + 4],
          [X + out * 0.6 + q * 20, (Y + 22) * long, Z - 8 + 18 * q],
          K * 0.36,
          0.8,
        ),
        SINEW,
        8,
      );
  }
  void sx;
  rough(r, x, y, z, 0.05, 2.4, 8);
};
/** Its lower jaw. The hinge is at 0,0,0. */
const maw: Shape = (x, y, z, r) => {
  const u = abs(x);
  let d = cone(u, y, z, [72, 6, -6], [60, -42, 30], 15, 14);
  d = smin(d, cone(u, y, z, [60, -42, 30], [14, -64, 78], 14, 14), 14);
  r.add(d * 0.85, BONE);
  r.add(cone(u, y, z, [8, -66, 80], [4, -104, 92], 13, 2), BONE, 12);
  r.add(ell(x, y + 50, z - 26, 48, 9, 44), SINEW, 14);
  r.add(muscle(u, y, z, [80, 34, -14], [62, -34, 26], 11, 17, 10, 7), SINEW, 9);
  for (let i = 0; i < 5; i++) {
    const g = i * 0.3 + 0.13,
      q = h1(i * 7 + 2),
      w = i === 1 ? 1.8 : 1,
      A: P = [sin(g) * 57, -44, 30 + cos(g) * 50];
    r.add(
      cone(u, y, z, A, [A[0] * 0.9, A[1] + 16 * w + 10 * q, A[2] + 3], 6, 0.8),
      TOOTH,
      3,
    );
  }
  for (const i of [-1, 0, 1])
    r.add(
      hose(
        x,
        y,
        z,
        [i * 26, -60, 70 - 14 * abs(i)],
        [i * 34 + 4, -108 - 16 * h1(i + 4), 60],
        5,
        1.5,
        6,
        0.2,
      ),
      SINEW,
      7,
    );
  rough(r, x, y, z, 0.06, 2, 7);
};
/** What lived in it. The flesh has split and stands round a starved skull like a hood. */
const shade: Shape = (x, y, z, r) => {
  const u = abs(x),
    sx = sign(x) || 1;
  let d = ell(u, y - 28, z + 4, 74, 92, 82);
  d = smin(d, ell(u, y + 26, z - 26, 56, 40, 52), 26);
  d = smin(d, cone(u, y, z, [4, 2, 98], [80, 52, 58], 13, 14), 10);
  d = smin(d, cone(u, y, z, [30, -20, 86], [80, -8, 34], 9, 11), 10);
  d = smax(d, -ell(u - 70, y + 44, z - 36, 24, 34, 44), 12);
  d = smax(d, -ell(u - 38, y - 12 - 0.4 * (u - 38), z - 90, 31, 23, 40), 7);
  d = smax(d, -max(cone(u, y, 0, [4, 0, 0], [11, -26, 0], 2, 6), 40 - z), 3);
  d = smax(d, -ell(x, y + 82, z - 56, 48, 44, 70), 8);
  r.add(d * 0.85, BONE);
  r.add(ell(x, y + 34, z - 2, 48, 58, 44), HEART);
  for (let i = 0; i < 11; i++) {
    const g = (i - 5) * 0.24,
      q = h1(i * 5 + 1),
      w = i === 3 || i === 7 ? 1.9 : 1;
    r.add(
      cone(
        x,
        y,
        z,
        [sin(g) * 47, -40 - 3 * cos(g), 46 + cos(g) * 40],
        [sin(g) * 42, -58 - 15 * w - 8 * q, 52 + cos(g) * 42],
        5,
        0.6,
      ),
      TOOTH,
      2,
    );
  }
  if (abs(r.d) < 10 && y > 20) {
    const g = abs(vn(x * 0.03 + 9, y * 0.03, z * 0.03) - 0.5);
    r.d += 5 * step(0.035, 0, g);
    if (g < 0.013) r.m = HEART;
  }
  // Horns grown from the skull, and the hood of torn heart behind.
  r.add(
    path(
      u,
      y,
      z,
      [
        [46, 92, 14],
        [92, 128, 4],
        [126, 178, 26],
        [112, 226, 62],
      ],
      19,
      2.5,
      10,
      0.2,
    ),
    BONE,
    14,
  );
  r.add(
    path(
      u,
      y,
      z,
      [
        [66, 60, 0],
        [120, 72, 6],
        [158, 108, 34],
      ],
      13,
      1.5,
      9,
      0.2,
    ),
    BONE,
    12,
  );
  // The heart it came out of, split down the front: its walls stand open round the skull like torn sleeves.
  for (let i = 0; i < 5; i++) {
    const g = 0.5 - i * 0.5,
      c = cos(g),
      q = sin(g),
      w = 30 - 2 * i,
      L = 1 + 0.3 * h1(i * 7 + sx);
    const A: P = [30 + 30 * c, 6 + 40 * q, -58],
      B: P = [30 + 92 * c, 6 + 96 * q, -52],
      C: P = [30 + 128 * c * L, 6 + 146 * q * L - 10, -4],
      D: P = [30 + 118 * c * L, 0 + 176 * q * L - 30, 52 + ((16 * i) % 40)];
    r.add(path(u, y, z, [A, B, C, D], w, 2.5, 7, 0.26), SINEW, 14);
    r.add(
      path(
        u,
        y,
        z,
        [
          [B[0], B[1] - 14, B[2] + 26],
          [C[0], C[1] - 12, C[2] + 16],
          [D[0] - 6, D[1] - 22, D[2] - 6],
        ],
        6,
        1.5,
        6,
        0.2,
      ),
      CABLE,
      7,
    );
  }
  for (let i = 0; i < 5; i++)
    r.add(
      path(
        u,
        y,
        z,
        [
          [10 + 16 * i, -40 - 10 * i, -44],
          [16 + 22 * i, -130 + 6 * i, -56],
          [8 + 30 * i, -200 - 44 * h1(i + 2 * sx) + 22 * i, -34],
        ],
        12,
        1.5,
        9,
        0.22,
      ),
      i % 2 ? SINEW : CABLE,
      12,
    );
  rough(r, x, y, z, 0.05, 2.2, 8);
};
/** Its last form: the skull has split from the crown to the nose and the halves lean apart, the furnace naked between them. The ribs of the place have grown into it and stand round it like a crown of blades. */
const riven: Shape = (x, y, z, r) => {
  const u0 = abs(x),
    sx = sign(x) || 1,
    open = 17 * step(-18, 60, y) + 0.2 * max(0, y - 20),
    u = u0 - open;
  let d = ell(max(u, -40), y - 30, z + 4, 72, 98, 84);
  d = smin(d, ell(u, y + 26, z - 26, 56, 40, 52), 24);
  d = smin(d, cone(u, y, z, [6, 0, 100], [84, 66, 60], 13, 17), 9);
  d = smin(d, cone(u, y, z, [30, -20, 88], [86, -2, 32], 9, 12), 9);
  d = smax(d, -ell(u - 70, y + 44, z - 36, 25, 36, 46), 10);
  d = smax(d, -ell(u - 34, y - 13 - 0.5 * (u - 34), z - 92, 34, 25, 44), 6);
  d = smax(d, -max(cone(u0, y, 0, [4, 0, 0], [12, -28, 0], 2, 7), 40 - z), 3);
  d = smax(d, -ell(x, y + 82, z - 56, 52, 48, 72), 7);
  // The split, its edges set with teeth that point at each other.
  d = smax(
    d,
    -max(u0 - open - 1.5 - 3 * vn(y * 0.09, z * 0.05, sx), -10 - y),
    4,
  );
  r.add(d * 0.85, BONE);
  r.add(max(ell(x, y - 34, z - 2, 42, 92, 60), -12 - y), HEART);
  r.add(ell(x, y + 34, z - 2, 48, 58, 44), HEART);
  for (let i = 0; i < 6; i++) {
    const h = h1(i * 3 + sx + 4),
      Y = 22 + 19 * i,
      o = 17 * step(-18, 60, Y) + 0.2 * max(0, Y - 20),
      Z = 92 * sqrt(max(0.02, 1 - ((Y - 30) / 106) ** 2)) - 3;
    r.add(
      cone(
        u0,
        y,
        z,
        [o + 7, Y, Z],
        [o * 0.28 + 2 * h, Y + 5 - 9 * h, Z + 9],
        6,
        0.8,
      ),
      TOOTH,
      3,
    );
  }
  for (let i = 0; i < 11; i++) {
    const g = (i - 5) * 0.24,
      q = h1(i * 5 + 1),
      w = i === 3 || i === 7 ? 2.3 : 1.15;
    r.add(
      cone(
        x,
        y,
        z,
        [sin(g) * 47, -40 - 3 * cos(g), 46 + cos(g) * 40],
        [sin(g) * 43, -58 - 15 * w - 8 * q, 54 + cos(g) * 42],
        5.4,
        0.6,
      ),
      TOOTH,
      2,
    );
  }
  // The crown of ribs: each comes from behind, bows outward and turns its point back towards him.
  for (let i = 0; i < 7; i++) {
    const g = 1.46 - i * 0.235,
      h = h1(i * 5 + sx + 21),
      L = 262 - 13 * i - 26 * (i % 2) + 14 * h,
      c = cos(g),
      q = sin(g),
      A: P = [c * 46, 20 + q * 60, -52],
      B: P = [c * 128, 20 + q * 132, -74],
      C: P = [c * L * 0.86 + 10, 20 + q * L * 0.84, -34],
      D: P = [c * L * 0.97, 20 + q * L, 58 + 14 * h];
    r.add(path(u0, y, z, [A, B, C], 17, 9, 7, 0.16), BONE, 10);
    r.add(cone(u0, y, z, C, D, 9, 0.9), BONE, 5);
    r.add(ell(u0 - B[0], y - B[1], z - B[2], 17, 17, 17), BONE, 9);
  }
  // What is left of the heart hangs under it in rags.
  for (let i = 0; i < 6; i++)
    r.add(
      path(
        u0,
        y,
        z,
        [
          [12 + 14 * i, -36 - 8 * i, -44],
          [20 + 22 * i, -126 + 8 * i, -56],
          [10 + 26 * i, -196 - 40 * h1(i + 2 * sx) + 24 * i, -34],
        ],
        11,
        1.5,
        9,
        0.22,
      ),
      i % 2 ? SINEW : CABLE,
      12,
    );
  r.add(ell(u0 - 30, y - 6, z + 52, 60, 70, 30), SINEW, 16);
  rough(r, x, y, z, 0.05, 2, 7);
};
/** Its jaw, torn in two at the chin: two hooks that close from the sides. The hinge is at 0,0,0. */
const hooks: Shape = (x, y, z, r) => {
  const u = abs(x),
    sx = sign(x) || 1;
  let d = cone(u, y, z, [74, 6, -6], [82, -46, 34], 15, 14);
  d = smin(d, cone(u, y, z, [82, -46, 34], [40, -86, 88], 14, 11), 14);
  r.add(d * 0.85, BONE);
  r.add(cone(u, y, z, [40, -86, 88], [14, -62, 116], 12, 1.4), BONE, 9);
  r.add(muscle(u, y, z, [80, 34, -14], [78, -36, 28], 11, 17, 10, 7), SINEW, 9);
  for (let i = 0; i < 4; i++) {
    const k = i / 3,
      h = h1(i * 7 + 2 + sx),
      A: P = [78 - 34 * k, -44 - 34 * k, 42 + 42 * k];
    r.add(
      cone(u, y, z, A, [A[0] - 17, A[1] + 20 + 12 * h, A[2] + 8], 6.5, 0.8),
      TOOTH,
      3,
    );
  }
  for (let i = 0; i < 4; i++)
    r.add(
      hose(
        x,
        y,
        z,
        [-60 + 8 * i, -60 - 8 * i, 44 + 12 * i],
        [60 - 8 * i, -64 - 9 * i, 44 + 12 * i],
        4,
        3,
        6,
        0.2,
      ),
      SINEW,
      6,
    );
  rough(r, x, y, z, 0.06, 2, 7);
};
/** Blood that hangs in the air while nothing weighs anything: a large drop that is still pulling itself together, with small ones joined to it. */
const gout: Shape = (x, y, z, r) => {
  const w =
    1.8 * sin(x * 0.07 + 1) + 1.8 * sin(y * 0.08) + 1.5 * sin(z * 0.08 + 2);
  r.add(ell(x, y, z, 34, 29, 31) + w, SINEW);
  for (const [X, Y, Z, q] of [
    [36, 22, 4, 9],
    [-22, -36, 10, 7],
  ])
    r.add(hypot(x - X, y - Y, z - Z) - q, SINEW, 17);
};
/** A rib that has learnt to stab. Root at y=0, point at y=100. */
/** One rib of the cage that closes over the last thing's face: hinged at 0, up and then inwards along x, to a point. */
const cage: Shape = (x, y, z, r) => {
  let last: P = [0, 0, 0];
  const N = 7;
  for (let i = 1; i <= N; i++) {
    const a = ((i / N) * PI) / 2,
      p: P = [84 * (1 - cos(a)), 150 * sin(a), 5 * sin(a * 3)],
      w = (k: number) => 8.8 * (1 - k) ** 0.7 + 0.8;
    r.add(cone(x, y, z, last, p, w((i - 1) / N), w(i / N)), BONE, 5);
    last = p;
  }
  r.add((hypot(x, y, z) - 14 - 2 * sin(atan2(z, x) * 5)) * 0.8, SINEW, 9);
  for (const [k, l] of [
    [0.34, 17],
    [0.6, 13],
  ]) {
    const a = (k * PI) / 2,
      px = 84 * (1 - cos(a)),
      py = 150 * sin(a);
    r.add(
      cone(
        x,
        y,
        z,
        [px, py, 0],
        [px - l * cos(a) * 0.9 - 4, py + l * 0.7, 0],
        4.6,
        0.5,
      ),
      BONE,
      4,
    );
  }
};
const thorn: Shape = (x, y, z, r) => {
  const k = clamp(y / 100, 0, 1),
    a = atan2(z, x);
  r.add(
    max(
      hypot(x - 3 * sin(k * 3), z) -
        13 * (1 - k) ** 0.7 * (1 - 0.12 * abs(sin(a * 3 + k * 5))) -
        0.8,
      y - 100,
      -y - 14,
    ) * 0.75,
    BONE,
  );
  r.add((hypot(x, y - 3, z) - 15 - 2 * sin(a * 5)) * 0.8, SINEW, 8);
  for (const [h, g] of [
    [34, 0],
    [54, 2.6],
    [72, 4.4],
  ])
    r.add(
      cone(
        x,
        y,
        z,
        [cos(g) * 5, h, sin(g) * 5],
        [cos(g) * 15, h + 14, sin(g) * 15],
        4,
        0.5,
      ),
      BONE,
      3,
    );
};
const teat: Shape = (x, y, z, r) => {
  // the open end of a vein that stands out of the wall: thick at the root, a neck, then a swollen lip round a hole; the wall's sinews climb up it
  const a = atan2(z, y),
    q = hypot(y, z),
    root = 30 * exp(-max(0, x) / 34),
    lip = 11 * exp(-(((x - 104) / 17) ** 2)),
    R = 24 + root + lip + 2.2 * sin(a * 7 + x * 0.05) + 1.6 * sin(x * 0.32);
  r.add(
    max(q - R, -x - 30, x - 118, (x > 40 ? 15 + lip * 0.5 : -1) - q) * 0.6,
    SINEW,
    4,
  );
  for (let i = 0; i < 5; i++) {
    const g = i * 1.2566 + 0.012 * x + 0.3 * sin(i * 9),
      w = 25 + root + lip * 0.7;
    r.add(
      max(
        hypot(y - cos(g) * w, z - sin(g) * w) - 5 + x * 0.03,
        -x - 30,
        x - 96,
      ) * 0.6,
      CABLE,
      6,
    );
  }
};
/** A vessel, from x=0 to 1000, and about 150 long in the game: cords of unequal strength that have grown round each other, with swellings where they cross. */
const vessel: Shape = (x, y, z, r) => {
  const k = x * 0.0115,
    fat = 1 + 0.2 * sin(k * 1.3 + 1) + 0.14 * sin(k * 2.9);
  r.add(
    max(
      hypot(y - 2 * sin(k * 1.7), z) -
        10.5 * fat -
        3 * (vn(x * 0.018, y * 0.11, z * 0.11) - 0.5),
      -x,
      x - 1000,
    ) * 0.6,
    SINEW,
  );
  const C: [number, number, number, number][] = [
    [0, 6.4, 11, 1],
    [2.3, 4.6, 12.5, 1.25],
    [4.1, 7.2, 9.5, 0.8],
    [5.4, 3, 14, -1.1],
  ];
  for (const [q, w, R, t] of C) {
    const g = q + x * 0.0062 * t + 0.5 * sin(k + q);
    r.add(
      max(
        hypot(y - cos(g) * R * fat, z - sin(g) * R * fat) -
          w * (1 + 0.3 * sin(k * 2.1 + q * 3)),
        -x,
        x - 1000,
      ) * 0.6,
      w < 3.5 ? CABLE : SINEW,
      4,
    );
  }
};
/** The soft place on a vessel, along y: the cords come apart, wind round something swollen, and close again. Its middle is 0. */
const tangle: Shape = (x, y, z, r) => {
  const k = clamp(1 - (y / 34) ** 2, 0, 1),
    R = 1 + 14 * k ** 0.75 * (1 + 0.12 * sin(y * 0.19 + 1));
  r.add(
    max(
      hypot(x * 1.05, z) - R + 1.6 * vn(x * 0.2, y * 0.2, z * 0.2),
      abs(y) - 34,
    ) * 0.6,
    SINEW,
  );
  for (const [q, w, t] of [
    [0, 4.4, 1],
    [1.5, 3.2, -1.2],
    [2.9, 4.8, 1.1],
    [4.5, 3.6, -0.9],
  ] as [number, number, number][]) {
    const g = q + y * 0.1 * t,
      E = R * 0.86;
    r.add(
      max(
        hypot(x - cos(g) * E, z - sin(g) * E) - w * 1.15 * k ** 0.6,
        abs(y) - 34,
      ) * 0.5,
      SINEW,
      3.5,
    );
  }
};
/** Where a vessel has bored into the floor: a swollen, torn lip round it, and roots that grip the ground and dive into it. y=0 is the floor. */
const sprout: Shape = (x, y, z, r) => {
  const a = atan2(z, x),
    d = hypot(x, z);
  r.add(
    (hypot(d - 11 - 1.8 * sin(a * 5), (y - 3) * 0.8) -
      3.6 -
      1.3 * sin(a * 3 + 1)) *
      0.65,
    SINEW,
  );
  for (let i = 0; i < 11; i++) {
    const g = i * 0.571 + 0.3 * sin(i * 5),
      L = 24 + 30 * h1(i + 3),
      w = 2.1 + 1.5 * h1(i + 9),
      p = (k: number, h: number): P => [
        cos(g + 0.5 * k * sin(i * 3)) * (9 + L * k),
        h,
        sin(g + 0.5 * k * sin(i * 3)) * (9 + L * k),
      ];
    r.add(cone(x, y, z, p(0, 5), p(0.45, 1.2), w, w * 0.7), SINEW, 5);
    r.add(cone(x, y, z, p(0.45, 1.2), p(1, -4), w * 0.7, 1), SINEW, 4);
    if (i % 2)
      r.add(
        cone(
          x,
          y,
          z,
          p(0.4, 1.4),
          [p(0.8, 0)[0] - sin(g) * 11, -3, p(0.8, 0)[2] + cos(g) * 11],
          w * 0.5,
          0.8,
        ),
        SINEW,
        3,
      );
  }
};
/** Clotted blood with something alight in it. */

export const PARTS: Record<string, Part> = {
  arm: {
    shape: arm,
    lo: [-20, -560, -420],
    hi: [SHOULDER_AT + 120, 320, 420],
    cell: 9,
  },
  palm: {
    shape: palm,
    lo: [-1500, -420, -520],
    hi: [130, 1260, 720],
    cell: 12,
  },
  grip: { shape: grip, lo: [-1500, -420, -520], hi: [130, 640, 720], cell: 12 },
  claw: { shape: claw, lo: [-560, -90, -1060], hi: [320, 460, 190], cell: 10 },
  limb: { shape: limb, lo: [-260, -300, -270], hi: [1220, 380, 270], cell: 17 },
  drag: { shape: drag, lo: [-780, -520, -470], hi: [34, 170, 150], cell: 5.4 },
  fangs: {
    shape: fangs,
    lo: [-160, -460, 150],
    hi: [160, -160, 400],
    cell: 4.6,
  },
  tusks: {
    shape: tusks,
    lo: [-215, -390, 130],
    hi: [215, -60, 530],
    cell: 4.8,
  },
  "skull-torn": {
    shape: face(1),
    lo: [-640, -690, -330],
    hi: [640, 1060, 560],
    cell: 11,
  },
  "skull-bare": {
    shape: face(2),
    lo: [-640, -690, -330],
    hi: [640, 860, 640],
    cell: 11.4,
  },
  skull: {
    shape: skull,
    lo: [-640, -690, -440],
    hi: [640, 1060, 480],
    cell: 12.6,
  },
  jaw: { shape: jaw, lo: [-330, -680, -90], hi: [330, 230, 530], cell: 10 },
  ball: { shape: ball, lo: [-56, -56, -20], hi: [56, 56, 56], cell: 4.6 },
  lid: { shape: lid, lo: [-84, -16, -34], hi: [84, 74, 84], cell: 3 },
  wound: { shape: wound, lo: [-84, -180, -30], hi: [84, 78, 76], cell: 3.4 },
  body: {
    shape: body,
    lo: [-2650, 200, -1300],
    hi: [2650, 5650, 2450],
    cell: 34,
  },
  idol: {
    shape: idol,
    lo: [-2650, 200, -1300],
    hi: [2650, 6700, 2450],
    cell: 88,
  },
  halo: { shape: halo, lo: [-4, -124, -90], hi: [TILE + 4, 54, 72], cell: 3.2 },
  gullet: {
    shape: gullet,
    lo: [-330, -330, -RIB],
    hi: [330, 330, 0],
    cell: 11,
  },
  iris: { shape: iris, lo: [-290, -290, -60], hi: [290, 290, 110], cell: 6.4 },
  gulp: { shape: gulp, lo: [-290, -290, -60], hi: [290, 290, 110], cell: 6.4 },
  flap: { shape: flap, lo: [-300, -300, -80], hi: [300, 10, 90], cell: 6.4 },
  caul: {
    shape: skin(false),
    lo: [-296, -296, -76],
    hi: [296, 296, 50],
    cell: 6.4,
  },
  torn: {
    shape: skin(true),
    lo: [-296, -296, -76],
    hi: [296, 296, 50],
    cell: 6.4,
  },
  knot: { shape: knot, lo: [-56, -56, -28], hi: [56, 56, 44], cell: 3.2 },
  fang: { shape: fang, lo: [-48, -56, -48], hi: [48, 304, 76], cell: 4.6 },
  chest: { shape: chest, lo: [-190, -700, -740], hi: [190, 0, 64], cell: 9 },
  fiend: {
    shape: fiend,
    lo: [-160, -130, -110],
    hi: [160, 216, 130],
    cell: 3.6,
  },
  maw: { shape: maw, lo: [-104, -132, -40], hi: [104, 60, 110], cell: 3 },
  shade: { shape: shade, lo: [-216, -250, -170], hi: [216, 250, 130], cell: 4 },
  riven: {
    shape: riven,
    lo: [-280, -250, -110],
    hi: [280, 300, 130],
    cell: 3.8,
  },
  hooks: { shape: hooks, lo: [-110, -112, -40], hi: [110, 60, 128], cell: 3 },
  flank: {
    shape: flank,
    lo: [-370, -1300, -100],
    hi: [370, -620, 190],
    cell: 19,
  },
  breach: { shape: breach, lo: [-190, -700, -740], hi: [190, 0, 64], cell: 9 },
  gout: { shape: gout, lo: [-58, -58, -58], hi: [58, 58, 58], cell: 3.4 },
  cage: { shape: cage, lo: [-24, -18, -20], hi: [92, 158, 20], cell: 3 },
  thorn: { shape: thorn, lo: [-22, -20, -22], hi: [22, 104, 22], cell: 2.4 },
  teat: { shape: teat, lo: [-34, -74, -74], hi: [124, 74, 74], cell: 3.6 },
  vessel: { shape: vessel, lo: [-8, -30, -30], hi: [1008, 30, 30], cell: 3.6 },
  tangle: { shape: tangle, lo: [-24, -36, -24], hi: [24, 36, 24], cell: 1.5 },
  sprout: { shape: sprout, lo: [-66, -10, -66], hi: [66, 14, 66], cell: 1.7 },
};
// Rougher copies for far away: in the great look back a face is still smaller than a pixel. Deep.ts picks them by itself.
for (const [name, cell] of Object.entries({
  arm: 20,
  palm: 21,
  grip: 21,
  skull: 21,
  jaw: 20,
  lid: 9,
  ball: 14,
  gullet: 17,
  halo: 5.6,
  chest: 18,
  flank: 32,
  fiend: 8,
  maw: 7,
  shade: 8.5,
  riven: 8.5,
  vessel: 11,
  limb: 24,
}))
  PARTS[`${name}-far`] = { ...PARTS[name], cell };
