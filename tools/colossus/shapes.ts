// The giant's body, one shape per mesh. y is up and +z comes towards the camera.
import { BONE, CABLE, EYE, FIRE, HEART, SINEW, STONE, TOOTH, abs, atan2, clamp, cone, cos, ell, exp, fbm, h1, hose, hypot, max, min, mix, muscle, PI, round, sign, sin, smin, smax, spine, step, turn, vn, type Blend, type P, type Shape } from './kit.ts';
import type { Part } from './mesh.ts'; import { ELBOW, EYES, FINGERS, FINGER, RIB, SHOULDER_AT, THROAT, TILE, WOUNDS } from '../../game/colossus/shape.ts';
const rough = (r: Blend, x: number, y: number, z: number, f: number, a: number, near: number) => { if (r.d < near) r.d += (fbm(x * f, y * f, z * f) - .45) * a; };
/** Several joined pieces of tube. */ const path = (x: number, y: number, z: number, pts: P[], ra: number, rb: number, n: number, amp: number) => { let d = 1e9; for (let i = 0; i + 1 < pts.length; i++) d = min(d, hose(x, y, z, pts[i], pts[i + 1], mix(ra, rb, i / (pts.length - 1)), mix(ra, rb, (i + 1) / (pts.length - 1)), n, amp)); return d; };

// ---------- the arm you climb. x runs along the road, its top is y=0
const thick = (s: number) => 118 + 62 * exp(-(((s - 620) / 520) ** 2)) + 40 * exp(-(((s - ELBOW - 130) / 210) ** 2)) + 92 * exp(-(((s - 2800) / 640) ** 2)) + 120 * step(3250, 3700, s) + 30 * exp(-((s / 150) ** 2));
const arm: Shape = (x, y, z, r) => {
  const R = thick(x), cy = y + R * .93, a = atan2(z, cy) + x * .0011, d = hypot(cy, z), wound = WOUNDS.reduce((m, [p, q]) => max(m, min(x - p, q - x)), -1e9);
  r.add((d - R * (1 - .1 * abs(sin(a * 7 + 1.4 * sin(x * .004))) - .035 * abs(sin(a * 19 + x * .01)))) * .75, SINEW);
  // Machine veins wound around the muscle.
  for (let i = 0; i < 5; i++) { const g = i * 1.257 + x * .0016 * (i % 2 ? 1 : -1) + .3 * sin(x * .003 + i), q = hypot(cy - cos(g) * R, z - sin(g) * R); if (cos(g) < .72) r.add((q - (15 + 5 * (i % 3)) * (.86 + .14 * abs(sin(x * .085)))) * .7, CABLE, 16); }
  // The road: backbones laid side by side, spikes behind it, teeth hanging in front.
  const id = round(x / 92), px = x - id * 92, w = 58 + 9 * h1(id + 40); if (wound < 6) { let p = max(max(abs(px) - 42, abs(z) - w), abs(y + 13) - 9) - 4; p = smin(p, ell(px, y + 26, z - w + 4, 30, 22, 20), 14); r.add(p * .9, BONE, 10);
    const l = 34 + 120 * h1(id + 7) ** 2; r.add(cone(x, y, z, [id * 92 + 8, -14, -w - 4], [id * 92 + 8 + 34 * (h1(id + 3) - .3), l, -w - 30 - l * .25], 15, 1.5), BONE, 16); for (let k = -1; k < 2; k++) r.add(cone(px, y, z, [k * 27, -26, w + 2], [k * 27 + 3, -52 - 34 * h1(id * 3 + k + 9), w + 13], 9, 1), TOOTH, 8); }
  // Hoops of rib that the road runs through.
  const hp = round((x - 230) / 460), hx = x - 230 - hp * 460 - 30 * sin(hp * 5); if (hp >= 0 && hp < 8) { const hr = R + 105 + 26 * h1(hp), aa = atan2(z, cy); r.add((hypot(d - hr + 12 * cos(aa * 2), hx + 22 * cos(aa)) - (17 - 6 * max(0, cos(aa))) * (.88 + .12 * abs(sin(aa * 26)))) * .8, BONE, 14); for (const q of [-1, 1]) r.add(cone(hx, cy, z, [0, cos(.9) * hr, q * sin(.9) * hr], [-46, cos(.75) * (hr + 95), q * sin(.75) * (hr + 95)], 13, 1), BONE, 10); }
  // Faces pressing out through the side.
  const fp = round(x / 205), fx = x - fp * 205, fa = .95 + .55 * h1(fp + 60), f = [fx, cy * cos(fa) + z * sin(fa) - R, -cy * sin(fa) + z * cos(fa)]; { const u = abs(f[0]), v = -f[2], q = f[1]; let k = ell(u, v, q, 44, 62, 36); k = smax(k, -ell(u - 17, v - 9, q - 32, 12, 15, 20), 7); k = smax(k, -ell(u, v + 28, q - 30, 11, 22 + 8 * h1(fp), 20), 6); r.add(k * .85, BONE, 26); }
  // Wounds, burning at the bottom.
  if (wound > -70) { r.cut(max(max(abs(z) - 92, -y - 150 - 12 * sin(z * .1)), -(wound + (vn(y * .05, z * .05, x * .01) - .5) * 16)), 9); r.add(max(d - R * .62 - 9 * vn(x * .06, z * .06, y * .06), -wound - 30), FIRE, 0); }
  rough(r, x, y, z, .03, y > -8 && abs(z) < w ? 2 : 9, 20);
};

// ---------- the offering hand, palm up, with the church of the first zone standing in it. The wrist is x=0
const church = (x: number, y: number, z: number, r: Blend) => {
  // Towers of twisted pipe and rib.
  const T: [number, number, number, number][] = [[-250, -150, 700, 62], [-250, 120, 520, 50], [-420, -20, 980, 84], [-560, -190, 640, 56], [-590, 150, 560, 54], [-720, -10, 720, 64], [-140, -200, 380, 40], [-850, -130, 400, 44]];
  for (const [tx, tz, h, w] of T) { const px = x - tx - 10 * sin(y * .012 + tx), pz = z - tz, k = clamp(y / h, 0, 1), R = w * (1.25 - .95 * k ** 1.6) + w * .16 * abs(sin(y * .021 + tx)) * (1 - k), a = atan2(pz, px) + y * .003, n = round(a / .785), q = a - n * .785, l = hypot(px, pz), d = max(hypot(l * cos(q) - R * .68, l * sin(q)) - R * .36, l - R); r.add(max(d, y - h - 40 * h1(n + tx)) * .62, abs(n) % 3 === 0 ? CABLE : BONE, 14); r.add(cone(px, y, pz, [0, h * .9, 0], [0, h * 1.24, 0], w * .22, 1), BONE, 12); for (const s of [-1, 1]) r.add(cone(px * s, y, pz, [R * .5, h * .55, 0], [w * 1.5, h * .8, 10], w * .16, 1), BONE, 8); }
  // Ribs that buttress the nave, a lit wheel in its side.
  for (let i = 0; i < 6; i++) { const cx = -190 - i * 118, l = hypot(y - 20, z), R = 300 - 12 * i; r.add(max(hypot(l - R, x - cx) - 13 - 3 * abs(sin(atan2(z, y) * 20)), -y) * .8, BONE, 12); } r.add(max(ell(x + 480, y - 20, z, 430, 330, 215), -y) * .8, STONE, 20); { const l = hypot(x + 480, y - 190), g = atan2(y - 190, x + 480), q = g - round(g / .52) * .52; if (z > 0) { r.add(max(l - 104, abs(z - 205) - 26), STONE, 10); r.cut(max(l - 86, 190 - z), 4); r.add(max(l - 92, abs(z - 178) - 10), FIRE); r.add(min(hypot(l - 88, z - 214) - 12, max(hypot(l * sin(q), z - 210) - 6, l - 88)), BONE, 5); } }
};
const palm: Shape = (x, y, z, r) => {
  r.add(ell(x + 470, y + 150, z, 500, 135, 390) * .85, SINEW); r.add(muscle(x, y, z, [60, -125, 0], [-330, -150, 0], 128, 170, 230, 18), SINEW, 90);
  // Four fingers and a thumb that curl up around the church like a cage.
  const F: [number, number, number][] = [[-255, 1, 0], [-90, 1.12, .1], [85, 1.08, .2], [255, .92, .3]]; for (const [fz, L, o] of F) { const a: P = [-830, -165, fz], b: P = [-1130 * (.93 + .07 * L), -120 + 40 * o, fz * 1.15], c: P = [-1330 * (.9 + .1 * L), 90 * L, fz * 1.2], e: P = [-1335 * (.9 + .1 * L), 330 * L, fz * 1.18]; for (const [p, q, m, n] of [[a, b, 86, 66], [b, c, 64, 52], [c, e, 50, 34]] as [P, P, number, number][]) { r.add(muscle(x, y, z, p, q, m, m * .92, n, 9), SINEW, 34); r.add(ell(x - q[0], y - q[1], z - q[2], n * 1.25, n * 1.2, n * 1.15), BONE, 26); } r.add(cone(x, y, z, e, [e[0] + 90, e[1] + 170 * L, e[2]], 32, 3), TOOTH, 14); r.add(path(x, y, z, [[-400, -120 - 60 * o, fz], [b[0], b[1] - 62, b[2]], [c[0] - 58, c[1], c[2]]], 17, 12, 34, .16), CABLE, 10); }
  { const a: P = [-250, -170, 300], b: P = [-430, -110, 560], c: P = [-640, 60, 620], e: P = [-760, 260, 560]; for (const [p, q, m, n] of [[a, b, 110, 80], [b, c, 78, 60], [c, e, 56, 38]] as [P, P, number, number][]) { r.add(muscle(x, y, z, p, q, m, m * .95, n, 9), SINEW, 40); r.add(ell(x - q[0], y - q[1], z - q[2], n * 1.2, n * 1.2, n * 1.2), BONE, 26); } r.add(cone(x, y, z, e, [-770, 420, 480], 34, 3), TOOTH, 14); }
  church(x, y, z, r); r.add(max(max(abs(z) - 60, abs(y + 14) - 12), max(x - 70, -x - 220)), BONE, 8); rough(r, x, y, z, .02, 14, 40);
};

// ---------- the slapping hand. Its fingers lie across the road along z; their undersides rest on y=0
const claw: Shape = (x, y, z, r) => {
  r.add(ell(x, y - 175, z + 430, 262, 118, 250) * .85, SINEW); r.add(muscle(x, y, z, [0, 190, -560], [0, 250, -1000], 170, 150, 130, 16), SINEW, 70);
  FINGERS.forEach((f, i) => { const o = sign(f) * (abs(f) > 100 ? 1 : .3), a: P = [f * .93, 190, -270], b: P = [f, 205 - 10 * abs(o), -120], c: P = [f, FINGER + 62, 30], e: P = [f, FINGER - 14, 104]; r.add(muscle(x, y, z, a, b, 66, 60, 48, 9), SINEW, 30); r.add(muscle(x, y, z, b, c, 46, 44, 37, 8), SINEW, 22); r.add(cone(x, y, z, c, e, 37, 31), SINEW, 16); for (const [p, k] of [[a, 72], [b, 55], [c, 42]] as [P, number][]) { r.add(ell(x - p[0], y - p[1] - 8, z - p[2], k, k * .92, k), BONE, 22); r.add(cone(x, y, z, [p[0], p[1] + k * .7, p[2]], [p[0] + o * 14, p[1] + k * 1.75, p[2] - 34], k * .26, 2), BONE, 10); } r.add(cone(x, y, z, e, [f, -62, 148], 27, 2.5), TOOTH, 9); r.add(path(x, y, z, [[f * .5, 296, -420], [a[0], a[1] + 72, a[2]], [b[0], b[1] + 56, b[2]]], 13, 9, 22, .16), CABLE, 8);
    if (i < 3) r.add(ell(x - f - 66, y - 196, z + 300, 62, 22, 90), SINEW, 30); });
  { const a: P = [-250, 170, -480], b: P = [-430, 150, -330], c: P = [-470, 70, -150]; r.add(muscle(x, y, z, a, b, 84, 74, 58, 9), SINEW, 40); r.add(muscle(x, y, z, b, c, 56, 50, 38, 8), SINEW, 24); r.add(ell(x - b[0], y - b[1], z - b[2], 68, 64, 66), BONE, 24); r.add(cone(x, y, z, c, [-440, -40, -70], 34, 3), TOOTH, 10); }
  for (let i = 0; i < 5; i++) r.add(cone(x, y, z, [(i - 2) * 82, 278 - 12 * abs(i - 2), -440], [(i - 2) * 96, 410 - 30 * abs(i - 2), -520], 26, 3), BONE, 18); rough(r, x, y, z, .025, 11, 30);
};
/** A length of arm, 1000 long, stretched between two joints. */
const limb: Shape = (x, y, z, r) => { r.add(muscle(x, y, z, [0, 0, 0], [1000, 0, 0], 185, 225, 150, 17, .16), SINEW); r.add(ell(x, y, z, 225, 215, 215), BONE, 70); r.add(ell(x - 1000, y, z, 190, 175, 175), BONE, 60); for (let i = 0; i < 4; i++) { const g = i * 1.571 + .5; r.add(hose(x, y, z, [60, cos(g) * 205, sin(g) * 205], [940, cos(g + .9) * 172, sin(g + .9) * 172], 38, 27, 24, .16), CABLE, 20); } for (let i = 0; i < 6; i++) r.add(cone(x, y, z, [130 + i * 148, 190, 0], [90 + i * 148, 330 - 18 * i, -20], 34, 4), BONE, 26); rough(r, x, y, z, .016, 22, 50); };

// ---------- the head. Middle of the skull at the origin
const skull: Shape = (x, y, z, r) => {
  const u = abs(x), sx = sign(x) || 1; let d = ell(u, y - 90, z, 318, 400, 370); d = smin(d, ell(u - 150, y + 90, z - 165, 150, 175, 165), 90); d = smin(d, ell(u, y + 175, z - 205, 180, 150, 180), 70);
  // Heavy brows, a split forehead for the third eye, sunken temples.
  d = smin(d, cone(u, y, z, [30, 92, 372], [292, 190, 215], 44, 56), 52); d = smax(d, -ell(u - 330, y - 40, z - 120, 100, 170, 170), 60); for (const [ex, ey, ez] of EYES) { const k = ex ? 1 : .92; d = smax(d, -ell(x - ex, y - ey, z - ez - 55, 88 * k, (ex ? 72 : 100) * k, 150), 26); }
  d = smax(d, -ell(u - 22, y + 92, z - 392, 24, 64, 90), 14); d = smax(d, -ell(u - 235, y + 128, z - 240, 52, 92, 110), 34);
  // Roof of the mouth.
  d = smax(d, -ell(u, y + 330, z - 210, 170, 130, 250), 26); r.add(d * .85, BONE);
  r.add(ell(u, y + 60, z + 120, 250, 330, 260), SINEW, 40); for (const [ex, ey, ez] of EYES) { r.add(hypot(x - ex, y - ey, z - ez + 14) - (ex ? 62 : 70), EYE); for (let i = 0; i < 9; i++) { const g = i * .698 + ex, q = 78 + 6 * sin(i * 3); r.add(cone(x, y, z, [ex + cos(g) * q, ey + sin(g) * q, ez + 26], [ex + cos(g) * (q - 26 - 8 * h1(i + ex)), ey + sin(g) * (q - 26 - 8 * h1(i + ex)), ez + 58], 11, 1.5), TOOTH, 7); } }
  // Upper teeth, long as spears.
  for (let i = 0; i < 9; i++) { const g = i * .172 + .06, a: P = [sin(g) * 176, -250 + 10 * i, 205 + cos(g) * 168]; r.add(cone(u, y, z, a, [a[0] * .97, a[1] - 84 - 74 * h1(i * 3 + 2 * sx + 5), a[2] + 14], 18, 2), TOOTH, 8); }
  // Horns: a crown that sweeps back and up, and cables that fall like braids.
  for (let i = 0; i < 6; i++) { const k = i / 5, a: P = [40 + 250 * k, 455 - 250 * k * k, 60 - 90 * k], L = 1.15 - .35 * k + .25 * h1(i + 3), b: P = [a[0] + (60 + 150 * k) * L, a[1] + 210 * L, a[2] - 90], c: P = [b[0] + (20 + 60 * k) * L, b[1] + 290 * L * (1 - .35 * k), b[2] + 40]; r.add(hose(u, y, z, a, b, 50 - 12 * k, 33 - 8 * k, 9, .13), BONE, 40); r.add(cone(u, y, z, b, c, 33 - 8 * k, 2), BONE, 16); }
  for (let i = 0; i < 4; i++) { const a: P = [285 + 14 * i, 60 - 70 * i, -40 - 50 * i], b: P = [400 + 18 * i, -260 - 40 * i, -20 - 60 * i]; r.add(path(u, y, z, [a, b, [330 + 30 * i, -620, -120 - 40 * i]], 32 - 3 * i, 20, 19, .17), CABLE, 22); }
  // Seams in the bone.
  { const s = abs(vn(x * .012 + 9, y * .012, z * .012) - .5) * 260; if (r.d < 14 && r.d > -14 && r.m === BONE && y > 120) r.d += 9 * step(9, 0, s); } rough(r, x, y, z, .014, 18, 40);
};
const jaw: Shape = (x, y, z, r) => { // hinge at the origin
  const u = abs(x); let d = cone(u, y, z, [255, 0, 0], [215, -235, 120], 66, 62); d = smin(d, cone(u, y, z, [215, -235, 120], [70, -290, 370], 62, 66), 40); d = smin(d, ell(u, y + 300, z - 385, 110, 82, 72), 50); r.add(d * .9, BONE); r.add(muscle(u, y, z, [250, 130, 40], [218, -190, 110], 50, 74, 44, 9), SINEW, 34); r.add(ell(u, y + 262, z - 190, 165, 34, 190), SINEW, 40);
  for (let i = 0; i < 9; i++) { const g = i * .165 + .05, a: P = [sin(g) * 190, -232 + 9 * i, 170 + cos(g) * 232]; r.add(cone(u, y, z, a, [a[0] * .96, a[1] + 92 + 70 * h1(i * 5 + 3 * (sign(x) || 1) + 7), a[2] + 10], 18, 2), TOOTH, 8); } for (let i = 0; i < 5; i++) r.add(path(u, y, z, [[30 + 42 * i, -340, 380 - 46 * i], [40 + 44 * i, -520 - 90 * h1(i + 2), 340 - 50 * i]], 15, 5, 12, .2), i % 2 ? SINEW : CABLE, 16); rough(r, x, y, z, .016, 14, 34);
};

// ---------- the body, kneeling. The ground is y=0, far under the clouds
const body: Shape = (x, y, z, r) => {
  const u = abs(x), sx = sign(x) || 1;
  r.add(muscle(u, y, z, [420, 1050, -100], [1050, 760, 1250], 430, 520, 330, 22), SINEW); r.add(muscle(u, y, z, [1050, 700, 1200], [820, 330, -700], 310, 380, 200, 18), SINEW, 160); r.add(ell(u - 1080, y - 780, z - 1330, 340, 330, 250), BONE, 130);
  // Hip bones like cathedral wings.
  { let g = ell(u - 520, y - 1420, z - 60, 520, 430, 330); g = smax(g, -ell(u - 470, y - 1560, z - 330, 400, 380, 330), 90); r.add(g * .9, BONE, 130); }
  r.add(muscle(x, y, z, [0, 1150, -60], [0, 2700, -120], 440, 350, 560, 24, .16), SINEW, 160); for (let i = 0; i < 5; i++) r.add(path(u, y, z, [[120 + 95 * i, 1450, 330 - 40 * i], [150 + 80 * i, 2050, 300 - 20 * i], [260 + 150 * i, 2700, 330 - 60 * i]], 62, 44, 17, .15), i % 2 ? SINEW : CABLE, 50);
  // The open chest: ribs around a furnace.
  r.add(ell(x, y - 3150, z - 60, 360, 480, 300) + 40 * sin(y * .02 + 3 * vn(x * .004, y * .004, z * .004)), HEART); for (let i = 0; i < 9; i++) { const k = i / 8, cy = 2520 + 1300 * k, A = 760 + 430 * sin(.5 + 2.1 * k), B = 540 + 220 * sin(.4 + 2.2 * k), a = atan2(z + 60, u), l = hypot(u / A, (z + 60) / B), dy = y - cy + 95 * a + 60, rib = hypot((l - 1) * min(A, B), dy) - 74 * (1.15 - .32 * clamp(a, 0, 1.6)) * (.92 + .08 * abs(sin(a * 22))); r.add(smax(rib, (a - 1.22 - .1 * sin(i * 2.3 + sx)) * 420, 40) * .72, BONE, 46); }
  r.add(spine(x, y, -(z + 560), 300) + max(0, y - 4350) + max(0, 1300 - y), BONE, 70); r.add(muscle(u, y, z, [300, 2600, -420], [980, 3900, -330], 260, 360, 320, 18), SINEW, 120);
  // Shoulders heaped with plates and spikes; a collar of hanging cables.
  r.add(muscle(u, y, z, [120, 4080, 140], [1500, 4120, 60], 210, 270, 300, 16), SINEW, 130); r.add(ell(u - 1700, y - 4080, z + 10, 480, 430, 440), SINEW, 160); for (let i = 0; i < 4; i++) { const g = i * .42 - .3; r.add(ell(u - 1700 - 250 * sin(g), y - 4180 - 250 * cos(g) + 30 * i, z - 20, 330 - 30 * i, 120, 400 - 40 * i), BONE, 60); } for (let i = 0; i < 6; i++) r.add(cone(u, y, z, [950 + i * 205, 4330 + 60 * sin(i), -80], [1040 + i * 265, 4900 + 330 * h1(i + sx * 2 + 4) - 60 * i, -260], 92, 6), BONE, 70);
  r.add(muscle(x, y, z, [0, 4050, 20], [0, 4900, 300], 330, 270, 250, 18, .18), SINEW, 160); for (let i = 0; i < 7; i++) r.add(path(u, y, z, [[60 + 60 * i, 4960 - 60 * i, 520 - 90 * i], [150 + 150 * i, 4350 + 40 * i, 640 - 90 * i], [180 + 210 * i, 3700 + 120 * sin(i * 2), 640 - 80 * i]], 46, 30, 21, .18), i % 2 ? CABLE : SINEW, 26);
  // Whole towns of ruin grown on its thighs.
  for (let i = 0; i < 7; i++) { const tx = 640 + 90 * i, tz = 500 + 120 * i, h = 1150 + 420 * h1(i * 3 + sx + 2); r.add(max(hypot(u - tx - 20 * sin(y * .01), z - tz) - 46 * (1.3 - (y - 900) / 900), y - h) * .6, CABLE, 30); }
  rough(r, x, y, z, .0045, 80, 160);
};
/** The others, far off in the haze: the whole giant in one rough piece, hands folded in prayer. */
const idol: Shape = (x, y, z, r) => { body(x, y, z, r); const u = abs(x); r.add(muscle(u, y, z, [1700, 4080, 0], [1500, 2500, 900], 330, 360, 260, 12), SINEW, 160); r.add(muscle(u, y, z, [1500, 2500, 900], [160, 3500, 1350], 240, 270, 170, 12), SINEW, 90); r.add(ell(u - 110, y - 3900, z - 1400, 130, 480, 150), SINEW, 90); const [b, c] = turn(y - 5300, z - 560, -.35); r.add(ell(u, b, c, 340, 470, 400), BONE, 160); for (let i = 0; i < 4; i++) r.add(cone(u, b, c, [60 + 80 * i, 380 - 50 * i, 0], [140 + 190 * i, 1050 - 170 * i, -100], 60, 8), BONE, 40); };

// ---------- the halo. One straight piece; the shader bends it into a ring
const halo: Shape = (x, y, z, r) => {
  const c = TILE / 2, px = x - c, u = abs(px); r.add(max(max(u - c + 1.2, abs(z) - 40), abs(y + 8) - 5) - 3, BONE); r.add((hypot(y + 20, z - 36) - 9 * (.85 + .15 * abs(sin(x * PI / TILE * 7)))) * .8, CABLE, 6); r.add((hypot(y + 24, z + 30) - 14) * .8, SINEW, 8); r.cut(ell(px, y, z - 2, 13, 7, 21), 4); r.add(ell(px, y + 9, z - 2, 14, 4, 21), FIRE);
  for (const q of [-1, 1]) r.add(cone(px, y, z, [q * 18, -14, 38], [q * 21, -44 - 12 * h1(q + 3), 62], 7, .8), TOOTH, 5); r.add(cone(px, y, z, [0, -16, 10], [0, -118, 30], 15, 1.5), BONE, 10); r.add(cone(px, y, z, [0, -10, -38], [4, 46, -78], 9, 1), BONE, 7); r.d = max(r.d, u - c - 6); rough(r, x, y, z, .09, 2.4, 8);
};

// ---------- its throat. The way down is -z
const gullet: Shape = (x, y, z, r) => { // one ring of cartilage and the wet folds after it, from z=0 to -RIB
  const a = atan2(y, x), l = hypot(x, y), k = ((-z / RIB) % 1 + 1) % 1, ring = exp(-(((k - .5) / .13) ** 2)), fold = .5 + .5 * sin(k * 2 * PI * 4), R = THROAT + 34 - 46 * ring - 13 * fold - 16 * sin(a * 3 + 1) - 9 * abs(sin(a * 12 + 2 * sin(k * 2 * PI))); r.add((R - l) * .7, ring > .4 ? BONE : SINEW);
  for (let i = 0; i < 3; i++) { const g = i * 2.1 + .4 + .35 * sin(k * 2 * PI); r.add((hypot(x - cos(g) * (THROAT + 6), y - sin(g) * (THROAT + 6)) - 21 * (.85 + .15 * abs(sin(k * PI * 14)))) * .7, CABLE, 14); } for (let i = 0; i < 12; i++) { const g = i * .5236 + .2, q = THROAT - 26, len = 34 + 40 * h1(i + 5); r.add(cone(x, y, z, [cos(g) * q, sin(g) * q, -RIB * .5], [cos(g) * (q - len), sin(g) * (q - len), -RIB * .5 - 30], 12, 1.5), TOOTH, 9); } r.d = max(r.d, l - THROAT - 72); rough(r, x, y, z, .03, 9, 20);
};
/** A sphincter of teeth with a hole in the middle. */
const iris: Shape = (x, y, z, r) => { const l = hypot(x, y), a = atan2(y, x), n = round(a / (PI / 7)), g = n * PI / 7; r.add((hypot(max(0, 178 - l), z) - 40 - 8 * abs(sin(a * 14))) * .8, SINEW); r.add(cone(x, y, z, [cos(g) * 172, sin(g) * 172, 0], [cos(g) * (92 + 10 * (abs(n) % 2)), sin(g) * (92 + 10 * (abs(n) % 2)), -34], 30, 4), TOOTH, 12); r.add(cone(x, y, z, [cos(g) * 188, sin(g) * 188, 20], [cos(g) * 128, sin(g) * 128, 40], 16, 2), TOOTH, 9); rough(r, x, y, z, .04, 6, 14); };
/** Half the way closed by a slab of tongue. It fills everything under y=-6. */
const flap: Shape = (x, y, z, r) => { const edge = y + 34 + 12 * sin(x * .045) + 6 * sin(x * .11); r.add(smax(max(abs(z + 20 * cos(x * .012)) - 34 - 8 * abs(sin(x * .05)) + 5 * sin(y * .12), hypot(x, y) - THROAT - 25), edge, 34) * .8, SINEW); const n = round(x / 38); if (abs(n) < 6) { r.add(cone(x, y, z, [n * 38, -44, 14], [n * 38 + 4 * sin(n * 3), -8 - 12 * h1(n + 9), 22], 13, 2), TOOTH, 9); r.add(ell(x - n * 38, y + 88 + 16 * (abs(n) % 2), z - 38, 13, 18, 12), BONE, 10); } for (let i = 0; i < 4; i++) r.add(path(x, y, z, [[-180 + 120 * i, -230, 34], [-120 + 80 * i, -140, 46], [-150 + 100 * i, -52, 36]], 13, 6, 9, .16), CABLE, 9); rough(r, x, y, z, .035, 8, 18); };

export const PARTS: Record<string, Part> = {
  arm: { shape: arm, lo: [-20, -560, -420], hi: [SHOULDER_AT + 120, 320, 420], cell: 9 }, palm: { shape: palm, lo: [-1500, -420, -520], hi: [130, 1260, 720], cell: 12 },
  claw: { shape: claw, lo: [-560, -90, -1060], hi: [320, 460, 190], cell: 10 }, limb: { shape: limb, lo: [-260, -300, -270], hi: [1220, 380, 270], cell: 17 },
  skull: { shape: skull, lo: [-640, -680, -420], hi: [640, 1060, 480], cell: 11.5 }, jaw: { shape: jaw, lo: [-350, -660, -90], hi: [350, 230, 480], cell: 10 },
  body: { shape: body, lo: [-2650, 200, -1150], hi: [2650, 5450, 1750], cell: 33 }, idol: { shape: idol, lo: [-2650, 200, -1150], hi: [2650, 6700, 2000], cell: 88 },
  halo: { shape: halo, lo: [-4, -124, -90], hi: [TILE + 4, 54, 72], cell: 3.2 }, gullet: { shape: gullet, lo: [-330, -330, -RIB], hi: [330, 330, 0], cell: 9 }, iris: { shape: iris, lo: [-260, -260, -60], hi: [260, 260, 70], cell: 7 }, flap: { shape: flap, lo: [-300, -300, -80], hi: [300, 30, 80], cell: 7 },
};
