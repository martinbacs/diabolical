// The Vigil's body: a clock on four stilts that does not run while it is watched. Reads a pose, decides nothing.
// What hurts is the weight, and only that: he can run between the stilts. Seen, it stops where it is, even hanging askew, and its lids shut.
import type { Mesh } from '../../engine/renderer/Deep';
export interface Pose { /** x: under the pivot; y: the ground. */ x: number; y: number; dir: number; /** Where the weight hangs, radians from straight down, + is forward. */ swing: number; /** How far it has walked, in strides of STRIDE units; feet stay planted when x moves along with it. */ step: number; /** 0 the lids are shut and nothing gets in, 1 wide open. */ open: number; pain?: number; /** 0..1 through its fall. */ dead?: number; time?: number }
type V = [number, number]; const { sin, cos, atan2, hypot, acos, min, max, PI, abs, floor } = Math, clamp = (v: number, a: number, b: number) => max(a, min(b, v)), ease = (k: number) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
/** Height of the pivot, from there to the middle of the weight, and how far round it hurts. */ export const PIVOT = 74, REACH = 59, SIZE = 9, STRIDE = 40;
const UP = 40, LOW = 44, HIP = 9;
const top = (p: Pose) => PIVOT + 1.6 * cos(p.step * PI * 4) - 58 * ease((p.dead ?? 0) * 1.3);
/** The weight, in the world: where it hurts and where it can be hurt while open. */
export function weight(p: Pose): V { return [p.x + sin(p.swing) * REACH * p.dir, max(p.y + SIZE, p.y + top(p) - cos(p.swing) * REACH)]; }
export function vigil(p: Pose): Mesh[] {
  const out: Mesh[] = [], t = p.time ?? 0, d = p.dir, dead = p.dead ?? 0, open = clamp(p.open, 0, 1), H = top(p), hurt = (p.pain ?? 0) * sin(t * 70) * 1.5, heat: [number, number, number, number] = [0, 0, 0, max(.12, open) * (.85 + .15 * sin(t * 8)) * (1 - dead) + (p.pain ?? 0)];
  const put = (mesh: string, at: V, a: number, z = 0, back = false) => { const c = cos(a), s = sin(a), f = back ? -1 : 1; out.push({ mesh, model: [c * f * d, s * f, 0, 0, -s * d, c, 0, 0, 0, 0, f * d, 0, p.x + (at[0] + hurt) * d, p.y + at[1], z * d, 1], heat, tile: 60, dim: 1, pale: 0 }); };
  const sag = dead * .5; put('v-yoke', [0, H], -sag - p.swing * .06);
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? -1 : 1, z = i < 2 ? 7 : -7, q = p.step + (i === 0 || i === 3 ? 0 : .5), k = q - floor(q), S = STRIDE / 4, gone = k < .5 ? S - k * 4 * S : -S + ease((k - .5) * 2) * 2 * S, lift = k < .5 ? 0 : 13 * sin((k - .5) * 2 * PI);
    const hip: V = [s * HIP, H], foot: V = [s * (24 + dead * 22) + gone, lift], l = clamp(hypot(foot[0] - hip[0], foot[1] - hip[1]), abs(UP - LOW) + .5, UP + LOW - .05), u = atan2(foot[1] - hip[1], foot[0] - hip[0]) + s * acos(clamp((UP * UP + l * l - LOW * LOW) / (2 * UP * l), -1, 1)), knee: V = [hip[0] + cos(u) * UP, hip[1] + sin(u) * UP];
    put('v-upper', hip, u + PI / 2, z); put('v-lower', knee, atan2(foot[1] - knee[1], foot[0] - knee[0]) + PI / 2, z * 1.3);
  }
  const w = weight(p), m: V = [(w[0] - p.x) * d, w[1] - p.y], a = atan2(H - m[1], -m[0]) - PI / 2, hang = a, j: V = [m[0] - sin(hang) * 9, m[1] + cos(hang) * 9];
  put('v-rod', [0, H], hang); put('v-ember', j, hang); const gape = open * (.72 + .06 * sin(t * 6)) + dead * .4; put('v-lid', j, hang + gape); put('v-lid', j, hang - gape, 0, true); return out;
}
