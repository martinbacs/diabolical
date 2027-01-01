// The picture as slabs of stone: a Voronoi pattern, finest round the point (0, 0), with a front, a back and sides for each cell. Pure sums.
type P = [number, number];
/** The part of a cell nearer to a than to b. */
function half(cell: P[], a: P, b: P): P[] {
  const mx = (a[0] + b[0]) / 2,
    my = (a[1] + b[1]) / 2,
    nx = b[0] - a[0],
    ny = b[1] - a[1],
    side = (p: P) => (p[0] - mx) * nx + (p[1] - my) * ny,
    out: P[] = [];
  cell.forEach((p, i) => {
    const q = cell[(i + 1) % cell.length],
      u = side(p),
      v = side(q);
    if (u <= 0) out.push(p);
    if ((u < 0 && v > 0) || (u > 0 && v < 0)) {
      const k = u / (u - v);
      out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]);
    }
  });
  return out;
}
const rnd = (i: number) => {
  const v = Math.sin(i * 127.1 + 41.7) * 43758.5453;
  return v - Math.floor(v);
};
/** Stone doesn't break straight: the same crooked line from either side. */
function crooked(p: P, q: P, deep: number): P[] {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  if (!deep || l < 5) return [p];
  const key = Math.round((p[0] + q[0]) * 20) * 7 + Math.round((p[1] + q[1]) * 20) * 13,
    turned = p[0] + p[1] * 1.7 > q[0] + q[1] * 1.7 ? -1 : 1,
    out = (rnd(key) - 0.5) * 0.3 * turned,
    k = 0.5 + (rnd(key + 5) - 0.5) * 0.24 * turned;
  const m: P = [p[0] + (q[0] - p[0]) * k - (q[1] - p[1]) * out, p[1] + (q[1] - p[1]) * k + (q[0] - p[0]) * out];
  return [...crooked(p, m, deep - 1), ...crooked(m, q, deep - 1)];
}
/** Every number of floats a corner has: see shard.vert.glsl. */
export const STRIDE = 12;
/** half: how far it reaches to the sides and up and down from its middle. */
export function shatter(count = 150, wide = 330, high = 190, first = 9, deep = 3): Float32Array {
  const seeds: P[] = Array.from({ length: count }, (_, i) => {
      const a = i * 2.39996 + rnd(i) * 0.7,
        r = first + 340 * ((i + 0.4) / count) ** 1.15;
      return [Math.cos(a) * r, Math.sin(a) * r * 0.72];
    }),
    out: number[] = [];
  seeds.forEach((s, i) => {
    let cell: P[] = [
      [-wide, -high],
      [wide, -high],
      [wide, high],
      [-wide, high],
    ];
    seeds.forEach((q, j) => {
      if (j !== i && cell.length) cell = half(cell, s, q);
    });
    if (cell.length < 3) return;
    const border = (p: P, q: P) =>
      (Math.abs(p[0]) > wide - 0.01 && Math.abs(q[0] - p[0]) < 0.01) ||
      (Math.abs(p[1]) > high - 0.01 && Math.abs(q[1] - p[1]) < 0.01);
    cell = cell.flatMap((p, k) => {
      const q = cell[(k + 1) % cell.length];
      return border(p, q) ? [p] : crooked(p, q, deep);
    });
    const c = cell.reduce((m, p) => [m[0] + p[0] / cell.length, m[1] + p[1] / cell.length], [0, 0]),
      R = Math.max(...cell.map(p => Math.hypot(p[0] - c[0], p[1] - c[1]))),
      seed = (i * 0.618) % 1;
    const add = (p: P, z: number, edge: number, n: number[], kind: number) =>
      out.push(p[0] - c[0], p[1] - c[1], z, edge, c[0], c[1], seed, R, ...n, kind);
    cell.forEach((p, k) => {
      const q = cell[(k + 1) % cell.length],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(dx, dy) || 1,
        n = [dy / l, -dx / l, 0],
        far = Math.abs((c[0] - p[0]) * n[0] + (c[1] - p[1]) * n[1]),
        m = c as P;
      add(m, 0, far, [0, 0, 1], 0);
      add(p, 0, 0, [0, 0, 1], 0);
      add(q, 0, 0, [0, 0, 1], 0);
      add(m, -1, far, [0, 0, -1], 2);
      add(q, -1, 0, [0, 0, -1], 2);
      add(p, -1, 0, [0, 0, -1], 2);
      add(p, 0, 0, n, 1);
      add(p, -1, 0, n, 1);
      add(q, 0, 0, n, 1);
      add(q, 0, 0, n, 1);
      add(p, -1, 0, n, 1);
      add(q, -1, 0, n, 1);
    });
  });
  return new Float32Array(out);
}
