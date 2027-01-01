// Distance shapes for the giant, in plain TypeScript, so it can be turned into meshes without a graphics card.
export type P = [number, number, number];
export const { sin, cos, abs, min, max, sqrt, hypot, PI, atan2, exp, round, floor, sign, pow } = Math;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v),
  mix = (a: number, b: number, k: number) => a + (b - a) * k,
  step = (a: number, b: number, v: number) => {
    const k = clamp((v - a) / (b - a), 0, 1);
    return k * k * (3 - 2 * k);
  };
/** Materials, read by engine/shaders/passes/mesh.frag.glsl. */
export const BONE = 1,
  SINEW = 2,
  CABLE = 3,
  TOOTH = 4,
  FIRE = 5,
  STONE = 6,
  EYE = 7,
  HEART = 8;
export const smin = (a: number, b: number, k: number) => {
    const h = max(k - abs(a - b), 0) / k;
    return min(a, b) - h * h * k * 0.25;
  },
  smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
const fr = (v: number) => v - floor(v);
export const h1 = (p: number) => {
  p = fr(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fr(p);
};
const h3 = (x: number, y: number, z: number) => {
  x = fr(x * 0.1031);
  y = fr(y * 0.1031);
  z = fr(z * 0.1031);
  const d = x * (z + 31.32) + y * (y + 31.32) + z * (x + 31.32);
  return fr((x + y + 2 * d) * (z + d));
};
export function vn(x: number, y: number, z: number) {
  const X = floor(x),
    Y = floor(y),
    Z = floor(z);
  let u = x - X,
    v = y - Y,
    w = z - Z;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  w *= w * (3 - 2 * w);
  return mix(
    mix(mix(h3(X, Y, Z), h3(X + 1, Y, Z), u), mix(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
    mix(mix(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), mix(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v),
    w,
  );
}
export const fbm = (x: number, y: number, z: number) => {
  let a = 0.5,
    s = 0;
  for (let i = 0; i < 3; i++) {
    s += a * vn(x, y, z);
    x = x * 2.07 + 7.1;
    y = y * 2.07 + 3.7;
    z = z * 2.07 + 5.3;
    a *= 0.5;
  }
  return s;
};
export const ell = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const u = x / a,
    v = y / b,
    w = z / c,
    k0 = hypot(u, v, w),
    k1 = hypot(u / a, v / b, w / c);
  return (k0 * (k0 - 1)) / max(k1, 1e-6);
};
/** Along a tapered line: distance, and how far along (0..1). */
export const along = { h: 0, d: 0 };
export function line(x: number, y: number, z: number, a: P, b: P) {
  const bx = b[0] - a[0],
    by = b[1] - a[1],
    bz = b[2] - a[2],
    px = x - a[0],
    py = y - a[1],
    pz = z - a[2],
    h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
  along.h = h;
  return (along.d = hypot(px - bx * h, py - by * h, pz - bz * h));
}
export const cone = (x: number, y: number, z: number, a: P, b: P, ra: number, rb: number) => (
  line(x, y, z, a, b),
  (along.d - mix(ra, rb, along.h)) * 0.95
);
/** A tube of stacked rings. */
export const hose = (x: number, y: number, z: number, a: P, b: P, ra: number, rb: number, n: number, amp: number) => {
  line(x, y, z, a, b);
  return (along.d - mix(ra, rb, along.h) * (1 - amp + amp * sqrt(abs(sin(along.h * n * PI))))) * 0.85;
};
/** A bundle of twisted fibres, thickest in the middle. */
export function muscle(
  x: number,
  y: number,
  z: number,
  a: P,
  b: P,
  ra: number,
  rm: number,
  rb: number,
  n: number,
  deep = 0.13,
) {
  const bx = b[0] - a[0],
    by = b[1] - a[1],
    bz = b[2] - a[2],
    L = hypot(bx, by, bz),
    wx = bx / L,
    wy = by / L,
    wz = bz / L;
  line(x, y, z, a, b);
  const { h, d } = along,
    cx = x - a[0] - bx * h,
    cy = y - a[1] - by * h,
    cz = z - a[2] - bz * h;
  let ux = abs(wz) > 0.8 ? wz : wy,
    uy = abs(wz) > 0.8 ? 0 : -wx,
    uz = abs(wz) > 0.8 ? -wx : 0;
  const l = hypot(ux, uy, uz) || 1;
  ux /= l;
  uy /= l;
  uz /= l;
  const vx = wy * uz - wz * uy,
    vy = wz * ux - wx * uz,
    vz = wx * uy - wy * ux,
    an = atan2(cx * vx + cy * vy + cz * vz, cx * ux + cy * uy + cz * uz);
  return (
    (d - mix(mix(ra, rb, h), rm, 4 * h * (1 - h)) * (1 - deep * abs(sin(an * n * 0.5 + h * 5 + 2 * sin(h * 3))))) * 0.85
  );
}
/** One backbone along y, spikes towards +z. s: height of one bone. */
export function spine(x: number, y: number, z: number, s: number) {
  const id = round(y / s),
    a = abs(x) / s,
    b = (y - id * s) / s,
    c = z / s;
  let d = ell(a, b, c, 0.62, 0.36, 0.55);
  d = smin(d, cone(a, b, c, [0.3, 0, 0], [1.25, 0.25, -0.1], 0.24, 0.08), 0.2);
  d = smin(d, cone(a, b, c, [0, 0, 0.3], [0, -0.4, 1.35], 0.22, 0.06), 0.2);
  d = smin(d, hypot(a, c) - 0.3, 0.15);
  return d * s * 0.85;
}
export const turn = (x: number, y: number, a: number): [number, number] => {
  const c = cos(a),
    s = sin(a);
  return [x * c - y * s, x * s + y * c];
};
/** Collects shapes; the nearest one gives the material. */
export class Blend {
  d = 1e9;
  m = STONE;
  reset() {
    this.d = 1e9;
    this.m = STONE;
    return this;
  }
  add(d: number, m: number, k = 0) {
    if (d < this.d) this.m = m;
    this.d = k ? smin(this.d, d, k) : min(this.d, d);
    return this;
  }
  cut(d: number, k = 0) {
    this.d = k ? smax(this.d, -d, k) : max(this.d, -d);
    return this;
  }
}
export type Shape = (x: number, y: number, z: number, r: Blend) => void;
