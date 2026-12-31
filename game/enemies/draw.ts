// How the Saint's children move. Reads their rules, never changes them. x is already shifted to the stage.
import type { Piece } from '../../engine/renderer/Renderer';
import type { Limbs } from '../player/Limbs'; import type { Foe } from './Brood'; import { drawPest } from '../colossus/vermin/draw'; import { isPest } from '../colossus/vermin/Vermin'; import { ease } from '../combat'; import { LEVELS, type Level } from '../combat';
const { sin, cos, PI, hypot, atan2, max, min, abs } = Math;
type Put = (piece: string, x: number, y: number, angle: number, z: number, mirror?: number, scale?: number, flail?: number) => void;
export const putter = (out: Piece[]): Put => (piece, x, y, angle, z, mirror = 1, scale = 15, flail = 0) => { out.push({ piece, x, y, angle, z, mirror, scale, flail }); };
/** Two bones from a joint to a palm. bend picks which way the elbow goes. */
export function arm(put: Put, x: number, y: number, tx: number, ty: number, S: number, bend: number, z: number, names = ['thigh', 'claw']) {
  const L1 = 1.6 * S, L2 = 1.5 * S, D = min(hypot(tx - x, ty - y), L1 + L2 - .2), a = Math.acos(max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D || 1)))), u = atan2(ty - y, tx - x) + a * bend, ex = x + cos(u) * L1, ey = y + sin(u) * L1;
  put(names[0], x, y, u + PI / 2, z, -bend, S); put(names[1], ex, ey, atan2(ty - ey, tx - ex) + PI / 2, z + 3, -bend, S);
}
export function drawFoe(f: Foe, ox: number, G: number, t: number, level: Level, put: Put, limbs: Limbs) {
  if (isPest(f.kind)) return drawPest(f, ox, G, t, level, put, limbs);
  const x = f.x + ox, y = G + f.y, d = f.dir, W = LEVELS[level].warn, hurt = f.pain * sin(t * 70) * 1.6;
  if (f.kind === 'husk') {
    const air = !f.ground, coil = f.mode === 'coil' ? ease(f.t / (.34 * W)) : 0, ph = f.x * d / 9.5, bob = air ? 0 : abs(sin(ph)) * 2.2, bx = x + hurt - d * coil * 5, by = y + 20 + bob - coil * 7, tilt = air ? max(-.5, min(.6, f.vy / 420)) : coil * .22 + sin(ph) * .07;
    // Four arms where legs should be. The far pair is a little behind.
    for (const [k, off, z] of [[0, 9, 30], [1, -8, 30], [2, 11, 47], [3, -6, 47]]) { const q = ph + [0, PI * .9, PI, PI * 1.9][k], hx = bx + d * (off * cos(tilt)), hy = by - 3 + off * sin(tilt), fx = air ? hx + d * (off > 0 ? 9 : -10) : x + d * (off + sin(q) * 9), fy = air ? y + (off > 0 ? 8 : 3) + 2 : y + 3.5 + max(0, cos(q)) * 6; arm(put, hx, hy, fx, fy, 4.9, (off > 0 ? 1 : -1) * d, z); }
    put('husk', bx, by, tilt * d, 38, d, 15);
  } else if (f.kind === 'moth') {
    const near = 1 - .72 * f.depth, S = 14 * near, z = 44 - f.depth * 330, dive = f.mode === 'dive', lock = f.mode === 'lock' ? ease(f.t / .3) : 0, flap = dive ? -.75 : sin(t * (f.mode === 'lock' ? 26 : 13) + f.id) * .62 + .15 + lock * .4, tilt = dive ? atan2(f.vy, abs(f.vx)) : lock * -.3 + sin(t * 3 + f.id) * .12, X = x + hurt;
    put('wing', X - d * 2, y + 3 * near, flap, z - 6, 1, S * 1.35); put('wing', X - d * 2, y + 3 * near, -flap, z - 6, -1, S * 1.35); put('moth', X, y, tilt * d, z + 2, d, S * 1.1);
  } else if (f.kind === 'throat') {
    const open = f.mode === 'shut' ? 1 - ease(f.t / .25) : f.mode === 'open' ? ease(f.t / .3) : 1, gulp = f.mode === 'open' ? sin(t * 30) * .04 : sin(t * 2.1 + f.id) * .03, S = 25 * (1 + gulp), X = x + hurt, kick = f.mode === 'spit' ? 2.5 : 0, swing = sin(t * 1.3 + f.id) * .06 * (1 - open);
    put('stalk', X, y - 1 - kick, 0, 34, d, S, 0); for (const s of [1, -1]) put('petal', X + s * (5 + open * 3), y + 26 * (1 + gulp) - kick, swing - s * (open * 1.05 - .16), s > 0 ? 40 : 38, s, 21);
    if (open > .3) { limbs.part([X, y + 27, 52], 4.2 * open, [X, y + 31, 52], 3 * open, 4, 0, 1); for (const s of [-1, 0, 1]) limbs.part([X + s * 4, y + 26, 50], 1.1, [X + s * 5 + sin(t * 9 + s * 2) * 3, y + 30 + 13 * open, 50], .2, 4, 3, .2); }
  } else if (f.mode === 'caul') {
    // A sleeping child whose cords have grown to the floor and the roof. They tighten when it is hurt.
    const pull = f.pain * 3, S = 20 * (1 + sin(t * 1.7 + f.id) * .03), cy = y - 21, X = x + hurt, sway = sin(t * .9 + f.id) * 2.5; put('cocoon', X, y, sin(t * .8) * .05, 34, 1, S);
    for (let i = 0; i < 7; i++) { const u = i - 3, z = 26 + i % 3 * 7, bx = x + u * 6.5 + sin(i * 4.1) * 3, kx = x + u * 3.4 + sway + pull * sin(i * 2.3), low = G - 3, high = 232;
      limbs.part([bx, low, z], 2.4 - abs(u) * .25, [kx, (low + cy) / 2, z], 1.1, i % 2 ? 4 : 1, 9); limbs.part([kx, (low + cy) / 2, z], 1.1, [X + u * 2.2, cy - 9, z], 1.7, i % 2 ? 4 : 1, 9);
      limbs.part([X + u * 2, cy + 12, z], 1.8, [kx + u * 1.5, (high + cy) / 2, z], 1, i % 2 ? 4 : 1, 9); limbs.part([kx + u * 1.5, (high + cy) / 2, z], 1, [bx + u * 5, high, z], 2.6, i % 2 ? 4 : 1, 9); }
    for (const [q, w] of [[.25, 11], [.55, 8], [1.35, 9], [1.7, 14], [2.2, 20]]) { const yy = G + (cy - G) * q; if (yy < 226) limbs.part([x - w + sway, yy, 40], .9, [x + w + sway, yy + 5 * sin(q * 9), 40], .7, 4, 6); }
  } else {
    const tear = f.mode === 'tear' ? f.t / (.6 * W) : 0, a = sin(t * 1.1 + f.id) * .07 + sin(t * 47) * .09 * tear, S = 20 * (1 + tear * .16 + sin(t * 2.6 + f.id) * .02), top = 226;
    const X = x + hurt; limbs.part([X - sin(a) * (top - y), top, 24], 1.5, [X, y + 5, 26], 1.2, 1, 9); put('cocoon', X, y, a, 34, 1, S);
  }
}
