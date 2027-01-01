// The eight who live on the giant, in pieces that each turn round their own joint. Stage units: he stands 40 tall. All face +x, y is up.
// Each is hung with the same few bones in its own way: skull or snout, horns, jaw, ribs, torn skin. Pale and pointed on nearly black flesh, so that it is told apart by its outline alone. The eyes are meshes of their own: small, deep, and they shut.
import {
  BONE,
  CABLE,
  FIRE,
  HEART,
  PI,
  SINEW,
  TOOTH,
  abs,
  atan2,
  clamp,
  cone,
  cos,
  ell,
  fbm,
  hose,
  hypot,
  max,
  muscle,
  sin,
  type Blend,
  type P,
  type Shape,
} from './kit.ts';
import type { Part } from './mesh.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number) => {
  if (r.d < a * 2 + 0.5) r.d += (fbm(x * f, y * f, z * f) - 0.45) * a;
};
const box = (shape: Shape, lo: P, hi: P, cell: number): Part => ({ shape, lo, hi, cell });
/** What burns deep in a socket: a slit. */
const eye: Shape = (x, y, z, r) => {
  r.add(ell(x, y, z, 1.1, 1.1, 2.1), HEART);
};
/** A limb bone, from its joint down to -10: a long shank with a little flayed muscle at the top. */
const bone: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0.3, 0], [0, -10, 0], 0.95, 0.75), TOOTH);
  r.add(cone(x, y, z, [-0.2, 0.3, 0], [0, -4.6, 0], 1.6, 0.9), SINEW, 0.3);
};
/** A claw, from the wrist down to about -11; the palm looks to +x. */
const hand: Shape = (x, y, z, r) => {
  r.add(ell(x, y + 1.8, z, 1.1, 2.2, 2), SINEW);
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 1.8,
      k: P = [-1.3, -5.4, u * 1.2],
      t: P = [2.6, -11 + abs(i - 1) * 0.9, u * 1.5];
    r.add(cone(x, y, z, [0, -2, u * 0.6], k, 1.1, 1), SINEW, 0.4);
    r.add(cone(x, y, z, k, t, 1.25, 0.08), TOOTH, 0.25);
  }
  r.add(cone(x, y, z, [0.3, -1.5, 1.8], [3, -5.4, 3.2], 0.85, 0.08), TOOTH, 0.4);
};
/** A row of points, thinner and thinner. */
const chain = (x: number, y: number, z: number, p: P[], a: number, b: number, rings = 0) => {
  let d = 1e9;
  for (let i = 0; i < p.length - 1; i++) {
    const u = a + ((b - a) * i) / (p.length - 1),
      v = a + ((b - a) * (i + 1)) / (p.length - 1);
    d = Math.min(d, rings ? hose(x, y, z, p[i], p[i + 1], u, v, rings, 0.16) : cone(x, y, z, p[i], p[i + 1], u, v));
  }
  return d;
};

/** A skull that was nearly a man's: sunken cheeks, a heavy brow, long fangs. Neck at the origin. */
const skull: Shape = (x, y, z, r) => {
  const s = abs(z);
  r.add(ell(x + 0.8, y - 7, z, 5.2, 4.5, 4.3), TOOTH);
  r.add(ell(x - 3, y - 4.6, z, 3.5, 3.6, 3.2), TOOTH, 1.4);
  r.add(cone(x, y, z, [3, 3.2, 0], [6.8, 2.4, 0], 2.3, 1.7), TOOTH, 1);
  r.add(cone(x, y, s, [1, 3.4, 2.8], [4.8, 4.5, 3.3], 0.8, 0.9), TOOTH, 0.6);
  r.cut(ell(x - 5.4, y - 5.7, s - 2.1, 2.2, 1.35, 1.7), 0.3);
  r.cut(ell(x - 7.4, y - 4.1, z, 1.5, 1.2, 0.7), 0.3);
  r.cut(ell(x - 1.8, y - 1.8, s - 3.6, 2.2, 1.3, 1.1), 0.5);
  r.add(cone(x, y, s, [6.6, 6.5, 0.5], [3, 9, 4], 1.05, 0.8), TOOTH, 0.4);
  for (let i = 0; i < 4; i++)
    r.add(
      cone(
        x,
        y,
        s,
        [7.6 - i * 1.4, 1.6, 0.5 + i * 0.72],
        [7.9 - i * 1.4, i === 1 ? -3 : -0.9, 0.6 + i * 0.76],
        0.7,
        0.08,
      ),
      TOOTH,
      0.2,
    );
  r.add(cone(x, y, z, [-1, -3, 0], [-0.6, 4, 0], 1.5, 2.1), CABLE, 0.8);
  rough(r, x, y, z, 0.6, 0.3);
};
/** The skull of a beast, long as a goat's, with a wolf's teeth. Neck at the origin, nose at 17. */
const snout: Shape = (x, y, z, r) => {
  const s = abs(z),
    k = clamp((x - 2) / 14, 0, 1);
  r.add(ell(x + 0.6, y - 4.4, z, 4.8, 3.9, 3.9), TOOTH);
  r.add(cone(x, y, z * (1 + 0.25 * k), [2, 4, 0], [15.4, -0.4, 0], 3, 1.35), TOOTH, 1.6);
  r.add(cone(x, y, s, [-1, 2, 2.8], [6, 2.8, 2.7], 0.8, 0.8), TOOTH, 0.5);
  r.cut(ell(x - 4, y - 5.1, s - 2.9, 2.3, 1.3, 1.6), 0.3);
  r.cut(ell(x - 14.6, y - 1.1, z, 2.8, 1, 0.8), 0.3);
  r.add(cone(x, y, s, [7, 5.3, 0.6], [1, 7.4, 3.7], 0.85, 0.9), TOOTH, 0.5);
  for (let i = 0; i < 6; i++) {
    const u = 15.6 - i * 1.7,
      w = 1 + i * 0.24;
    r.add(
      cone(x, y, s, [u, -0.6 + i * 0.28, w], [u + 0.2, -(i === 1 ? 4.6 : 2.8) + i * 0.3, w], 0.7, 0.07),
      TOOTH,
      0.2,
    );
  }
  r.add(cone(x, y, z, [-3.4, 0, 0], [0, 3.6, 0], 2, 2.4), CABLE, 0.9);
  rough(r, x, y, z, 0.6, 0.3);
};
/** A lower jaw, hinged at the origin, 8 long. Teeth up. */
const jaw: Shape = (x, y, z, r) => {
  const s = abs(z);
  r.add(cone(x, y, s, [0, 0.4, 2.7], [7, -1.3, 0.7], 0.95, 1), TOOTH);
  r.add(cone(x, y, s, [0, 0, 2.8], [-0.4, 2.4, 2.9], 0.8, 0.5), TOOTH, 0.4);
  for (let i = 0; i < 4; i++)
    r.add(
      cone(
        x,
        y,
        s,
        [7 - i * 1.4, -0.6 + i * 0.3, 0.7 + i * 0.42],
        [7.6 - i * 1.4, (i === 0 ? 2.9 : 1.9) + i * 0.2, 0.8 + i * 0.44],
        0.6,
        0.07,
      ),
      TOOTH,
      0.2,
    );
};
/** A horn: root at the origin, up, then back; its tip at (-8, 17). */
const horn: Shape = (x, y, z, r) => {
  r.add(
    chain(
      x,
      y,
      z,
      [
        [0, -1, 0],
        [1, 4.6, 0],
        [0.4, 9.6, 0],
        [-3, 14, 0],
        [-8, 17, 0],
      ],
      2,
      0.1,
      4,
    ),
    TOOTH,
  );
};
/** A ram's horn: root at the origin, back, down and round, and out to +z. */
const CURL: P[] = Array.from({ length: 10 }, (_, i) => {
  const u = i / 9,
    a = PI * (0.42 + 1.75 * u),
    q = 6.6 - 3.6 * u;
  return [-1.6 + q * cos(a) * 1.05, -4.6 + q * sin(a), 0.6 + 6.5 * u ** 1.3];
});
const curl: Shape = (x, y, z, r) => {
  r.add(chain(x, y, z, CURL, 2.6, 0.15, 2), TOOTH);
};
/** A starved chest: hips at the origin, neck at (0, 16.5), shoulders at (0, 14.5, +-5). The belly is only a spine and two cords. Few ribs and thick ones: a thing smaller than two units is lost at the size it is played. */
const ribs: Shape = (x, y, z, r) => {
  const s = abs(z),
    c = -2.6 * sin(clamp(y / 16, 0, 1) * PI),
    X = x - c;
  r.add(hose(X, y, z, [0, -0.5, 0], [0, 16.5, 0], 1.5, 1.4, 5, 0.25), CABLE);
  r.add(muscle(x, y, s, [0.8, -1, 1.7], [1.4, 7.6, 2.6], 1, 1.3, 0.9, 4), SINEW, 0.5);
  r.add(ell(X - 1.8, y - 11.2, z, 3.4, 5, 3.6), CABLE, 0.6);
  r.add(cone(x, y, s, [0, 0.4, 0], [0.6, -0.6, 3.6], 2, 1.9), TOOTH, 0.5);
  for (let i = 0; i < 3; i++) {
    const v = 7 + i * 3.4,
      R = 4.3 + 0.8 * (i === 1 ? 1 : 0.4);
    r.add(
      max(
        abs(hypot((X - 1.8) * 0.98, z * 0.9) - R) - 0.8,
        abs(y - v + 0.34 * (X - 1)) - 0.95,
        X - 5.6 + (i === 0 ? 2.4 : 0),
      ) * 0.78,
      TOOTH,
      0.3,
    );
  }
  r.add(cone(x, y, s, [0, 15.6, 0], [0.4, 14.4, 5.2], 1.8, 2.3), SINEW, 0.8);
  for (let i = 0; i < 4; i++)
    r.add(cone(X, y, z, [-0.8, 2.4 + i * 4, 0], [-6.6 - 2 * sin((i / 3) * PI), 6 + i * 4.4, 0], 1.6, 0.1), TOOTH, 0.5);
};
/** Skin torn off and hanging: from the origin down to -18, thin towards the camera. */
const rag: Shape = (x, y, z, r) => {
  const k = clamp(-y / 18, 0, 1),
    e = 17.5 - 7 * abs(sin(x * 0.95 + 0.6)) - 3 * abs(sin(x * 2.3));
  r.add(
    max(abs(z - 0.7 * sin(x * 1.1 + y * 0.16)) - 0.5 + 0.2 * k, abs(x + 2 * k * k) - 2.3 - 2 * k, y - 0.6, -y - e) *
      0.7,
    SINEW,
  );
  for (const u of [-1.6, 1.2]) r.add(cone(x, y, z, [u, 0, 0.5], [u * 1.7 - 1.6, -12, 0.5], 0.5, 0.1), BONE, 0.3);
};
/** A wing: four long fingers, and what is left of the skin between them. Root at the origin, reaching up to 28. */
const wing: Shape = (x, y, z, r) => {
  const tips: P[] = [
      [5, 28, 0],
      [-9, 26, 0],
      [-19, 17, 0],
      [-21, 5, 0],
    ],
    l = hypot(x, y),
    a = atan2(y, x),
    edge = 25 - 9.5 * abs(sin((a - 1.39) * 2.27)) - 2.4 * abs(sin(a * 13));
  let web = max(abs(z + 0.6) - 0.5, l - edge, 1.39 - a, a - 2.9);
  for (const [u, v, q] of [
    [-8.5, 13, 2.6],
    [-3.4, 17.5, 1.9],
    [-12.4, 7.4, 2.1],
  ])
    web = max(web, q - hypot((x - u) * 0.8, y - v));
  r.add(web * 0.7, SINEW);
  for (const t of tips) {
    const m: P = [t[0] * 0.45 + 1.8, t[1] * 0.55 + 1, 0.3];
    r.add(cone(x, y, z, [0, 0, 0], m, 1.35, 1), TOOTH, 0.4);
    r.add(cone(x, y, z, m, t, 1, 0.07), TOOTH, 0.3);
  }
  r.add(cone(x, y, z, [4, 15.6, 0], [8.4, 20, 0], 1.1, 0.07), TOOTH, 0.4);
};
/** A thorn of bone, driven up out of the ground: root at the origin, 62 high. */
const spike: Shape = (x, y, z, r) => {
  const k = clamp(y / 62, 0, 1),
    X = x + 3.4 * k * k * 2 - 1.4 * sin(y * 0.11),
    w = 4.6 * (1 - k) ** 0.75 + 0.1;
  r.add(max((hypot(X / w, z / (w * 0.55 + 0.1)) - 1) * w * 0.5, -y - 6, y - 62), TOOTH);
  for (let i = 0; i < 6; i++) {
    const v = 8 + i * 8;
    const kk = v / 62;
    r.add(cone(X, y, z, [-3.4 * (1 - kk) - 0.4, v, 0], [-7.8 * (1 - kk * 0.6), v - 4.6, 0], 1.1, 0.08), BONE, 0.5);
  }
  r.add(muscle(x, y, z, [0, -7, 0], [0.4, 12, 0], 6, 5, 1, 9), SINEW, 1.4);
  rough(r, x, y, z, 0.4, 0.4);
};

/** What the kneeling one lifts over its head: a monstrance of thorns, and in the middle, where the bread should be, an eye. It looks along +x. */
const monstrance: Shape = (x, y, z, r) => {
  const q = hypot(y, z),
    a = atan2(z, y);
  r.add(ell(x, y, z, 4.4, 5.6, 5.6), CABLE);
  r.add(ell(x - 3.7, y, z, 1.6, 4.5, 1.5), HEART);
  r.add((hypot(q - 8, x) - 1) * 0.9, TOOTH);
  for (let i = 0; i < 12; i++) {
    const u = (i / 12) * PI * 2,
      l = i % 3 === 0 ? 15 : 11.4;
    r.add(cone(x, y, z, [0, 7.6 * cos(u), 7.6 * sin(u)], [-0.6, l * cos(u), l * sin(u)], 1.05, 0.07), TOOTH, 0.3);
    if (i % 3 === 0)
      r.add(cone(x, y, z, [0, 5 * cos(u), 5 * sin(u)], [0, 8 * cos(u), 8 * sin(u)], 0.8, 0.8), TOOTH, 0.3);
  }
  r.add(cone(x, y, z, [0, -8, 0], [-1, -17, 0], 1.1, 0.8), TOOTH, 0.4);
  void a;
};
/** One bone of the whip, from the origin to y=1, drawn 10 to 1. */
const vert: Shape = (x, y, z, r) => {
  r.add(cone(x, y, z, [0, 0, 0], [0, 10, 0], 1.7, 1.4), CABLE);
  r.add(ell(x, y - 2, z, 3.3, 2.1, 2.9), TOOTH, 0.6);
  r.add(ell(x, y - 7.4, z, 2.8, 1.9, 2.5), TOOTH, 0.6);
  r.add(cone(x, y, z, [1.6, 5, 0], [6.4, 1.6, 0], 1.5, 0.1), TOOTH, 0.6);
  r.add(cone(x, y, z, [-1.4, 3, 0], [-5, 0, 0], 1.2, 0.1), BONE, 0.5);
};

/** What the bearer carries: the skull of something far larger, worn as a shell. Middle of its rim at the origin, 27 high, nose at 21. Its horns are set on beside. */
const shell: Shape = (x, y, z, r) => {
  const s = abs(z);
  r.add(ell(x + 5, y - 14, z, 11.4, 11, 9.8), TOOTH);
  r.add(cone(x, y, z, [2, 12, 0], [17, 5, 0], 7.4, 3.6), TOOTH, 2);
  r.add(cone(x, y, s, [-7, 5.4, 8], [9, 7.4, 7.4], 2, 2), TOOTH, 1);
  r.add(cone(x, y, s, [12.4, 15.4, 1.6], [0, 22.6, 9.4], 2.5, 2.2), TOOTH, 1);
  r.cut(ell(x - 8.6, y - 13.4, s - 6.4, 5.2, 3.5, 5), 0.5);
  r.cut(ell(x - 19, y - 7.4, z, 5, 2.8, 2.2), 0.5);
  r.cut(ell(x - 0.4, y + 1, z, 16, 6.6, 7.6), 0.8);
  r.cut(ell(x + 3, y - 9, s - 10, 5, 3, 3.4), 0.6);
  for (let i = 0; i < 4; i++) {
    const u = 18 - i * 4,
      w = 1.8 + i * 1.8;
    r.add(cone(x, y, s, [u, 3.4, w], [u + 0.8, i === 1 ? -7.4 : -3, w], 1.8, 0.1), TOOTH, 0.4);
  }
  for (let i = 0; i < 4; i++)
    r.add(cone(x, y, z, [2 - i * 4.4, 24.4 - i * 1.9, 0], [-4.6 - i * 5.4, 32.4 - i * 4.6, 0], 2.4, 0.1), TOOTH, 1);
  rough(r, x, y, z, 0.3, 0.4);
};
/** The glutton is a pair of jaws with a body hung on them. This is the upper half, from the hinge at the origin: ribs over the top, fangs along the rim. */
const gulpUp: Shape = (x, y, z, r) => {
  const s = abs(z);
  r.add(ell(x - 4, y - 5, z, 12.4, 9.6, 9.4), SINEW);
  r.cut(y + 0.2, 0.6);
  r.cut(ell(x - 8, y + 0.6, z, 10.4, 8, 7.4), 0.8);
  r.add(max(ell(x - 1, y - 1, z, 5, 5, 5.6), -y - 0.1), FIRE);
  for (let i = 0; i < 3; i++) {
    const u = -3 + i * 6,
      R = 10.2 - 0.5 * (i - 0.8) ** 2;
    r.add(max(abs(hypot((y - 4.4) * 1, z) - R) - 1, abs(x - u - 0.3 * y) - 1.4, -y + 0.4) * 0.75, TOOTH, 0.4);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 0.42,
      u = 5 + 11.4 * cos(a),
      w = 8.6 * sin(a);
    r.add(cone(x, y, s, [u, 1.4, w], [u + 0.8, i % 2 ? -4.4 : -8, w * 0.92], 2, 0.1), TOOTH, 0.4);
  }
  for (let i = 0; i < 3; i++)
    r.add(cone(x, y, z, [1 - i * 5, 13.6 - i * i * 1.4, 0], [-6 - i * 6, 21 - i * 4, 0], 2.3, 0.1), TOOTH, 0.8);
  rough(r, x, y, z, 0.4, 0.4);
};
/** And the lower half, down to the hips. */
const gulpLow: Shape = (x, y, z, r) => {
  const s = abs(z);
  r.add(ell(x - 4, y + 3, z, 11.8, 7.6, 8.6), SINEW);
  r.cut(-y - 0.2, 0.6);
  r.cut(ell(x - 8, y - 0.6, z, 10, 6.4, 6.6), 0.8);
  for (let i = 0; i < 2; i++) {
    const u = 1 + i * 6.4;
    r.add(
      max(abs(hypot((y + 2.6) * 1.05, z) - 8.6 + 0.5 * i) - 0.9, abs(x - u + 0.3 * y) - 1.3, y + 0.3) * 0.75,
      TOOTH,
      0.4,
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 0.42 + 0.2,
      u = 5 + 10.6 * cos(a),
      w = 7.8 * sin(a);
    r.add(cone(x, y, s, [u, -1.2, w], [u + 0.6, i % 2 ? 4 : 6.8, w * 0.92], 1.8, 0.1), TOOTH, 0.4);
  }
  r.add(cone(x, y, z, [-3, -6, 0], [-2, -11, 0], 3.4, 2.4), CABLE, 1.4);
  rough(r, x, y, z, 0.4, 0.4);
};
/** What it feeds: a gullet that lies between the jaws and sags out under them as a belly. Hinge at the origin. Nothing of it is bone, so this is where it can be hurt. */
const gut: Shape = (x, y, z, r) => {
  r.add(ell(x - 4, y + 0.6, z, 9.6, 5, 7), SINEW);
  r.add(ell(x - 4.5, y + 7.5, z, 10.6, 8.6, 11.6), SINEW, 3);
  rough(r, x, y, z, 0.35, 0.9);
};

export const VERMIN: Record<string, Part> = {
  'p-eye': box(eye, [-2, -2, -3], [2, 2, 3], 0.45),
  'p-bone': box(bone, [-3, -12, -3], [3, 2, 3], 0.55),
  'p-hand': box(hand, [-3, -12, -4.4], [4.4, 1.6, 5], 0.5),
  'p-skull': box(skull, [-7, -5, -6], [10, 13, 6], 0.5),
  'p-snout': box(snout, [-7, -5.4, -6], [18.4, 10, 6], 0.55),
  'p-jaw': box(jaw, [-2.4, -3.4, -4.6], [9, 4.2, 4.6], 0.5),
  'p-horn': box(horn, [-9.4, -3.6, -2.6], [3.8, 18.4, 2.6], 0.5),
  'p-curl': box(curl, [-12, -14.6, -3], [8.6, 5.4, 9], 0.6),
  'p-ribs': box(ribs, [-10.6, -3.6, -7.6], [6.6, 21.6, 7.6], 0.58),
  'p-rag': box(rag, [-7.4, -19, -2.4], [5.4, 1.6, 2.4], 0.5),
  'p-wing': box(wing, [-23, -3, -2.6], [9.6, 30, 2.6], 0.6),
  'p-spike': box(spike, [-16, -10, -7], [8, 64, 7], 0.85),
  'p-monstrance': box(monstrance, [-6, -19, -16.4], [6.4, 16.4, 16.4], 0.7),
  'p-vert': box(vert, [-6.4, -2, -4], [7.6, 12, 4], 0.62),
  'p-shell': box(shell, [-23, -7, -14], [23, 34, 14], 0.9),
  'p-gulp-up': box(gulpUp, [-22, -9, -12], [20, 22, 12], 0.8),
  'p-gulp-low': box(gulpLow, [-11, -14.6, -11.4], [18.6, 7.4, 11.4], 0.75),
  'p-gut': box(gut, [-9, -18, -13], [17, 8, 13], 0.8),
};
