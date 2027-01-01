// Renders one pose and shrinks it to sprite texels.
import { createGL, Program, Target } from '../../engine/renderer/gl';
import src from '../../engine/shaders/sculpt/hero.glsl';
import { solve, type Pose } from './poses';
import type { Part } from './clips';
/** Hero units per texel, and how many samples across each texel. */
export const TEXELS = { hero: 0.34, round: 0.28 },
  SS = 3;
export interface Cut {
  w: number;
  h: number;
  /** left and bottom edge in hero units */
  x: number;
  y: number;
  n: Float32Array;
  z: Float32Array;
  col: Float32Array;
  mis: Float32Array;
  on: Uint8Array;
  muzzle: [number, number];
  /** of the far rifle, if he holds two */
  other: [number, number] | null;
  hip: [number, number];
}
const gl = createGL(document.createElement('canvas')),
  prog = new Program(gl, 'hero', src),
  vao = gl.createVertexArray()!,
  T = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8]);
export function carve(p: Pose, part: Part, box: [number, number, number, number], TEXEL = TEXELS.hero): Cut {
  const w = Math.round((box[2] - box[0]) / TEXEL),
    h = Math.round((box[3] - box[1]) / TEXEL),
    W = w * SS,
    H = h * SS,
    s = solve(p);
  T.size(W, H).bind();
  gl.bindVertexArray(vao);
  gl.enable(gl.SCISSOR_TEST);
  const hw = (w * TEXEL) / 2,
    hh = (h * TEXEL) / 2;
  for (let y = 0; y < H; y += 128)
    for (let x = 0; x < W; x += 128) {
      gl.scissor(x, y, 128, 128);
      prog.use({
        J: s.J,
        M: s.M,
        uBox: [box[0] + hw, box[1] + hh, hw, hh],
        uRight: p.view?.[0] ?? [1, 0, 0],
        uUp: p.view?.[1] ?? [0, 1, 0],
        uAway: p.view?.[2] ?? [0, 0, 1],
        uDeep: p.view ? 0.45 : 1,
        uLegs: part === 'torso' || part === 'arm' ? 0 : 1,
        uTorso: { legs: 0, torso: 1, all: 1, ball: 2, arm: 3 }[part],
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  gl.disable(gl.SCISSOR_TEST);
  const a = new Float32Array(W * H * 4),
    b = new Uint8Array(W * H * 4),
    c = new Uint8Array(W * H * 4);
  gl.readBuffer(gl.COLOR_ATTACHMENT0);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, a);
  gl.readBuffer(gl.COLOR_ATTACHMENT1);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b);
  gl.readBuffer(gl.COLOR_ATTACHMENT2);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, c);
  const N = w * h,
    o: Cut = {
      w,
      h,
      x: box[0],
      y: box[1],
      n: new Float32Array(N * 2),
      z: new Float32Array(N),
      col: new Float32Array(N * 4),
      mis: new Float32Array(N * 2),
      on: new Uint8Array(N),
      muzzle: s.muzzle,
      other: s.other,
      hip: p.hip,
    };
  for (let i = 0; i < N; i++) {
    let k = 0,
      nx = 0,
      ny = 0,
      z = -99,
      m = 0;
    const q = [0, 0, 0, 0, 0, 0];
    // Average only the nearest surface in the texel, so edges stay crisp.
    const at: number[] = [];
    for (let y = 0; y < SS; y++)
      for (let x = 0; x < SS; x++) {
        const j = ((Math.floor(i / w) * SS + y) * W + (i % w) * SS + x) * 4;
        if (a[j + 3] > 0.5) {
          at.push(j);
          z = Math.max(z, a[j + 2]);
        }
      }
    for (const j of at)
      if (a[j + 2] > z - 2.2) {
        k++;
        nx += a[j];
        ny += a[j + 1];
        m += a[j + 2];
        for (let c0 = 0; c0 < 4; c0++) q[c0] += b[j + c0] / 255;
        q[4] += c[j] / 255;
        q[5] += c[j + 1] / 255;
      }
    if (at.length * 2 <= SS * SS) continue;
    o.on[i] = 1;
    o.n[i * 2] = nx / k;
    o.n[i * 2 + 1] = ny / k;
    o.z[i] = m / k;
    for (let c0 = 0; c0 < 4; c0++) o.col[i * 4 + c0] = q[c0] / k;
    o.mis[i * 2] = q[4] / k;
    o.mis[i * 2 + 1] = q[5] / k;
  }
  return o;
}
