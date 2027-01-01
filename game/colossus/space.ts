// Where things are. The game is played flat, on (s, y): s along the road, y above it. The road itself bends through a real 3D world:
// along the giant's arm, then round its head. A camera looks at that world and says where each point lands on the stage. Pure sums, no drawing.
import { BEND, ELBOW, EYES, HALO_Y, RING, SHOULDER_AT } from './shape';
export type V3 = [number, number, number];
const { sin, cos, tan, abs, PI } = Math;
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a: V3): V3 => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  blend = (a: V3, b: V3, k: number): V3 => [
    a[0] + (b[0] - a[0]) * k,
    a[1] + (b[1] - a[1]) * k,
    a[2] + (b[2] - a[2]) * k,
  ];
/** A place on the road: the point, the way forward, up, and towards the camera. */
export interface Spot {
  p: V3;
  t: V3;
  u: V3;
  n: V3;
}
/** The giant, kneeling. Its ground is y=0, deep under the clouds. */
export const SHOULDER: V3 = [-1700, 4080, 330],
  HEAD: V3 = [0, 5420, 420];
/** How the arm is held: the turn of the forearm, and how much more the upper arm turns, in radians. */
export interface Pose {
  fore: number;
  elbow: number;
}
/** Along the bent arm from the wrist, before the forearm is turned. The same sum is in mesh.vert.glsl. */
export function bent(s: number, elbow: number): [number, number, number] {
  if (s <= ELBOW) return [s, 0, 0];
  const q = Math.min(1, (s - ELBOW) / BEND),
    a = elbow * q,
    l = Math.min(s - ELBOW, BEND),
    flat = abs(a) < 1e-3,
    x = ELBOW + (flat ? l : (l * sin(a)) / a),
    y = flat ? (l * a) / 2 : (l * (1 - cos(a))) / a,
    over = Math.max(0, s - ELBOW - BEND);
  return [x + cos(a) * over, y + sin(a) * over, a];
}
/** Where the wrist is, so that the shoulder stays in its socket. */
export const wrist = (o: Pose): V3 => {
  const [x, y] = bent(SHOULDER_AT, o.elbow),
    c = cos(o.fore),
    n = sin(o.fore),
    D = 250,
    a = o.fore + o.elbow;
  return [SHOULDER[0] - (x * c - y * n) - sin(a) * D, SHOULDER[1] - (x * n + y * c) + cos(a) * D, SHOULDER[2]];
};
export function onArm(s: number, o: Pose): Spot {
  const w = wrist(o),
    [x, y, a] = bent(s, o.elbow),
    c = cos(o.fore),
    n = sin(o.fore),
    g = o.fore + a;
  return {
    p: [w[0] + x * c - y * n, w[1] + x * n + y * c, w[2]],
    t: [cos(g), sin(g), 0],
    u: [-sin(g), cos(g), 0],
    n: [0, 0, 1],
  };
}
/** On the halo. s=0 is in front of the face at rest, and s grows to the right. */
export function onHalo(s: number): Spot {
  const a = s / RING,
    x = sin(a),
    z = cos(a);
  return { p: [HEAD[0] + x * RING, HEAD[1] + HALO_Y, HEAD[2] + z * RING], t: [z, 0, -x], u: [0, 1, 0], n: [x, 0, z] };
}
export const between = (a: Spot, b: Spot, k: number): Spot => {
  const n = unit(blend(a.n, b.n, k)),
    u0 = blend(a.u, b.u, k),
    u = unit(add(u0, n, -dot(u0, n)));
  return { p: blend(a.p, b.p, k), t: cross(u, n), u, n };
};
/** A point beside the road: s is already in the spot, y above it, z towards the camera. */
export const lift = (q: Spot, y: number, z = 0): V3 => add(add(q.p, q.u, y), q.n, z);

/** What the camera should do. half: how much of the world it sees, as half the picture's height; 108 is the first zone's view. x, y: moves the middle of the picture. yaw, pitch, roll in radians. */
export interface Shot {
  half: number;
  x: number;
  y: number;
  yaw: number;
  pitch: number;
  roll: number;
}
export const FOV = (46 * PI) / 180,
  T = tan(FOV / 2);
export const mixShot = (a: Shot, b: Shot, k: number): Shot => ({
  half: a.half * (b.half / a.half) ** k,
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  yaw: a.yaw + (b.yaw - a.yaw) * k,
  pitch: a.pitch + (b.pitch - a.pitch) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
export class Camera {
  eye: V3 = [0, 0, 0];
  right: V3 = [1, 0, 0];
  up: V3 = [0, 1, 0];
  back: V3 = [0, 0, 1];
  /** Distance to the point it looks at. */
  far = 1;
  pv = new Float32Array(16);
  private asp = 16 / 9;
  /** Looks at a spot on the road. */
  aim(q: Spot, o: Shot, asp: number) {
    const cy = cos(o.yaw),
      sy = sin(o.yaw),
      cp = cos(o.pitch),
      sp = sin(o.pitch),
      cr = cos(o.roll),
      sr = sin(o.roll);
    this.asp = asp;
    const mid = add(add(q.p, q.t, o.x), q.u, o.y);
    let r = add([q.t[0] * cy, q.t[1] * cy, q.t[2] * cy], q.n, -sy),
      b = add([q.n[0] * cy, q.n[1] * cy, q.n[2] * cy], q.t, sy),
      u = q.u;
    const b1 = add([b[0] * cp, b[1] * cp, b[2] * cp], u, sp);
    u = add([u[0] * cp, u[1] * cp, u[2] * cp], b, -sp);
    b = b1;
    this.right = add([r[0] * cr, r[1] * cr, r[2] * cr], u, sr);
    this.up = add([u[0] * cr, u[1] * cr, u[2] * cr], r, -sr);
    this.back = b;
    this.far = o.half / T;
    this.eye = add(mid, b, this.far);
    this.matrix();
  }
  private matrix() {
    const { right: r, up: u, back: b, eye: e, pv } = this,
      near = Math.max(4, this.far * 0.06),
      far = 60000,
      X = 1 / (T * this.asp),
      Y = 1 / T,
      A = -(far + near) / (far - near),
      B = (-2 * far * near) / (far - near);
    for (let i = 0; i < 3; i++) {
      pv[i * 4] = r[i] * X;
      pv[i * 4 + 1] = u[i] * Y;
      pv[i * 4 + 2] = b[i] * A;
      pv[i * 4 + 3] = -b[i];
    }
    pv[12] = -dot(r, e) * X;
    pv[13] = -dot(u, e) * Y;
    pv[14] = -dot(b, e) * A + B;
    pv[15] = dot(b, e);
  }
  /** World to stage: x, y in stage units, k: stage units per world unit there, z: depth in stage units behind (negative) the point it looks at. k is 0 behind the camera. */
  see(p: V3): { x: number; y: number; k: number; z: number } {
    const d = sub(p, this.eye),
      w = -dot(d, this.back);
    if (w < 2) return { x: 0, y: -9999, k: 0, z: 0 };
    const k = 108 / (w * T);
    return { x: dot(d, this.right) * k, y: 108 + dot(d, this.up) * k, k, z: ((this.far - w) * 108) / (this.far * T) };
  }
  /** How far something standing on the road leans on the stage. */
  lean(q: Spot) {
    return Math.atan2(-dot(q.u, this.right), dot(q.u, this.up));
  }
  /** From the stage back to the flat plane of a spot: how far along and above it the pointer is. */
  pick([x, y]: [number, number], q: Spot): [number, number] {
    const d = add(
        add([-this.back[0], -this.back[1], -this.back[2]], this.right, (x * T) / 108),
        this.up,
        ((y - 108) * T) / 108,
      ),
      n = dot(d, q.n);
    if (abs(n) < 0.05) return [0, 0];
    const h = sub(add(this.eye, d, dot(sub(q.p, this.eye), q.n) / n), q.p);
    return [dot(h, q.t), dot(h, q.u)];
  }
}
/** The rule for every fight: the camera stays close to him. Act 1 shows 108, and there he is 100 % large; no fight in act 2 shows more than NEAR.most, and 124 is what to aim for. Going far out is for moments when nobody fights. */
export const NEAR = { half: 124, most: 132 };
/** A window narrower than 16 to 9 shows as much to the sides as a wide one. half: of the stage's width. */
export const fit = (half: number) => Math.max(1, 192 / half);
/** How the camera sees the fight on the halo: how much, and how high above the halo it looks. */
export const CROWN_SHOT = { half: NEAR.half, y: 84 };
/** Where an eye seems to be from the road, as a point (s, y) that shots must pass. face: where on the halo the head looks. cam: where on the halo the camera is. Null when it is turned away. */
export function eyeOnPlane(i: number, face: number, cam: number): [number, number] | null {
  const a = (face - cam) / RING,
    [ex, ey, ez0] = EYES[i],
    ez = ez0 + 30,
    x = ex * cos(a) + ez * sin(a),
    z = ez * cos(a) - ex * sin(a);
  if (z < 60) return null;
  const D = CROWN_SHOT.half / T,
    k = D / (D + RING - z);
  return [cam + x * k, CROWN_SHOT.y + (ey - HALO_Y - CROWN_SHOT.y) * k];
}
