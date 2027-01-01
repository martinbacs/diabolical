// The giant on its feet, for game/colossus/Stands.ts.
//   trunk  the giant without the robe over its legs    robe  that robe, hollow, so that it can tear in two    thigh, shin  legs to stand on, hanging down from their joint
import type { Part } from './mesh.ts';
import { PARTS } from './shapes.ts';
import { BONE, CABLE, SINEW, abs, cone, ell, h1, hose, max, min, muscle, sin, smax, step, type Shape } from './kit.ts';
const body = PARTS.body.shape;
const trunk: Shape = (x, y, z, r) => {
  body(x, y, z, r);
  const u = abs(x);
  r.d = smax(r.d, 2020 - y, 90);
  // Hips, and what is left of the robe: torn strips that hang from them.
  r.add(ell(u - 470, y - 2030, z - 20, 420, 380, 360), SINEW, 160);
  r.add(ell(x, y - 1900, z - 20, 420, 420, 330), SINEW, 160);
  for (let i = 0; i < 4; i++)
    r.add(
      hose(
        u,
        y,
        z,
        [120 + 170 * i, 2200 - 30 * i, 330 - 60 * i],
        [620 + 60 * i, 1880 - 60 * i, 210 - 90 * i],
        60,
        40,
        9,
        0.2,
      ),
      i % 2 ? CABLE : BONE,
      50,
    );
};
const robe: Shape = (x, y, z, r) => {
  body(x, y, z, r);
  r.d = smax(abs(r.d + 75) - 75, y - 2190, 40);
};
const LONG = 2700;
const thigh: Shape = (x, y, z, r) => {
  r.add(ell(x, y, z, 400, 430, 400), SINEW);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + 0.3,
      c = Math.cos(a),
      s = Math.sin(a);
    r.add(muscle(x, y, z, [c * 230, 60, s * 230], [c * 70, -LONG + 130, s * 80], 135, 190, 62, 9, 0.2), SINEW, 90);
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26,
      b = a + 1.5;
    r.add(
      hose(
        x,
        y,
        z,
        [Math.cos(a) * 400, -150, Math.sin(a) * 400],
        [Math.cos(b) * 140, -LONG + 200, Math.sin(b) * 140],
        46,
        34,
        22,
        0.18,
      ),
      i % 2 ? BONE : CABLE,
      46,
    );
  }
  // Plates of bone down the front, like the tiles of a roof.
  for (let i = 0; i < 6; i++) {
    const q = y + 420 + 330 * i,
      w = 330 - 36 * i;
    r.add(smax(abs(ell(x, q, z - 90, w, 330, 380 - 40 * i)) - 26, max(q - 60 + 0.25 * abs(x), 120 - z), 30), BONE, 30);
  }
};
const shin: Shape = (x, y, z, r) => {
  // The kneecap, crowned with thorns as when it knelt.
  r.add(ell(x, y, z, 270, 320, 280), SINEW);
  for (let i = 0; i < 3; i++)
    r.add(
      smax(abs(ell(x, y - 60 + 120 * i, z - 110 - 20 * i, 330 - 40 * i, 380 - 40 * i, 330)) - 28, 60 - z, 40),
      BONE,
      40,
    );
  for (let i = 0; i < 5; i++)
    r.add(
      cone(
        x,
        y,
        z,
        [(i - 2) * 110, 240 - 40 * abs(i - 2), 260],
        [(i - 2) * 190, 760 + 160 * h1(i + 5) - 90 * abs(i - 2), 420],
        46,
        5,
      ),
      BONE,
      40,
    );
  r.add(muscle(x, y, z, [-60, -80, -120], [0, -LONG + 700, -60], 120, 300, 60, 12, 0.2), SINEW, 90);
  r.add(muscle(x, y, z, [60, -80, 40], [0, -LONG, 0], 150, 150, 100, 10, 0.2), SINEW, 90);
  r.add(hose(x, y, z, [0, -200, 230], [0, -LONG + 60, 150], 90, 70, 16, 0.12), BONE, 60);
  for (let i = 0; i < 6; i++)
    r.add(
      cone(x, y, z, [0, -500 - 300 * i, 260 - 10 * i], [(i % 2 ? 1 : -1) * 50, -330 - 300 * i, 470 - 30 * i], 50, 6),
      BONE,
      40,
    );
  for (let i = 0; i < 4; i++) {
    const a = 2.2 + i * 0.9;
    r.add(
      hose(
        x,
        y,
        z,
        [Math.cos(a) * 250, -200, Math.sin(a) * 250],
        [Math.cos(a + 0.8) * 130, -LONG + 100, Math.sin(a + 0.8) * 130],
        36,
        26,
        24,
        0.2,
      ),
      CABLE,
      36,
    );
  }
  r.add(ell(x, y + LONG, z - 60, 260, 210, 330), BONE, 120);
};
/** What is left of its robe: torn sheets of flesh that hang from its hips, long behind and short in front. */
const veil: Shape = (x, y, z, r) => {
  for (let i = 0; i < 15; i++) {
    const g = 0.25 + (i * 2 * Math.PI) / 15 + 0.12 * sin(i * 5),
      back = 0.5 - 0.5 * Math.sin(g),
      len = 2300 + 1300 * back + 900 * h1(i * 7 + 3),
      c = Math.cos(g),
      s = Math.sin(g),
      h = max(0, min(1, (2120 - y) / len)),
      R = 1 + 0.5 * h ** 0.7,
      px = x - c * 800 * R - 50 * sin(h * 5 + i),
      pz = z - s * 560 * R - 120 * h - 60 * sin(h * 4 + i * 2),
      u = px * -s + pz * c,
      v = px * c + pz * s,
      w = (250 - 170 * h ** 1.5) * (1 - 0.25 * abs(sin(y * 0.011 + i * 2))) * step(1.02, 0.9, h);
    r.add(
      max(max(abs(u) - w, abs(v + 34 * sin(u * 0.045 + i)) - 26 * (1.2 - h)), max(y - 2120, 2120 - len - y)) * 0.5,
      i % 5 === 2 ? CABLE : SINEW,
      40,
    );
  }
};
export const STANDS: Record<string, Part> = {
  trunk: { shape: trunk, lo: [-2650, 200, -1300], hi: [2650, 5650, 1500], cell: 40 },
  veil: { shape: veil, lo: [-1600, -2500, -1300], hi: [1600, 2250, 1350], cell: 38 },
  robe: { shape: robe, lo: [-2450, 100, -1900], hi: [2450, 2300, 2700], cell: 50 },
  thigh: { shape: thigh, lo: [-560, -2900, -560], hi: [560, 500, 640], cell: 30 },
  shin: { shape: shin, lo: [-560, -3000, -560], hi: [560, 1050, 640], cell: 30 },
};
