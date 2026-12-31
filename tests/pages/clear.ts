// How clearly a thing stands out from what is behind it, in the finished picture at game size. The standard is in game/clear.ts.
// f: the picture. g: the same picture without the thing. Its shape is where the two differ; then it is compared with its surroundings, place by place along its edge.
import type { Frame, Renderer } from '../../engine/renderer/Renderer'; import type { Look } from '../../engine/renderer/settings';
export interface Clarity { /** How much stronger it is than the clutter around it, the middle one of all places along its edge. Under 1.5 the eye has to search, over 2 it is found at once. */ clear: number; /** the share of its edge where it drowns: under 1.5 */ lost: number; /** its difference in colour and light from what is around it. CIE Lab: 2 can just be seen, 10 at a glance */ apart: number; /** pixels */ size: number }
const lab = (r: number, g: number, b: number) => { const l = [r, g, b].map(v => (v /= 255) > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92), f = (t: number) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * l[0] + .3576 * l[1] + .1805 * l[2]) / .9505), y = f(.2126 * l[0] + .7152 * l[1] + .0722 * l[2]), z = f((.0193 * l[0] + .1192 * l[1] + .9505 * l[2]) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
export function clarity(r: Renderer, look: Look, f: Frame, g: Frame): Clarity {
  const gl = r.gl, W = r.canvas.width, H = r.canvas.height, still = { ...look, grain: 0, dust: 0, distort: 0, aberr: 0 }, shot = (q: Frame, s: Look) => { r.render(q, s); const p = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
  const a = shot(f, { ...still, glow: 0, scatter: 0 }), b = shot(g, { ...still, glow: 0, scatter: 0 }), c = shot(f, still), mask = new Uint8Array(W * H), L = new Float32Array(W * H * 3); let size = 0;
  for (let i = 0; i < W * H; i++) { const o = i * 4, d = Math.abs(a[o] - b[o]) + Math.abs(a[o + 1] - b[o + 1]) + Math.abs(a[o + 2] - b[o + 2]); if (d > 18) { mask[i] = 1; size++; } L.set(lab(c[o], c[o + 1], c[o + 2]), i * 3); }
  // Window by window along its edge: the strongest quarter of the thing against the strongest quarter of what is around it, both measured from the middle colour of the surroundings.
  const B = 48, clear: number[] = [], apart: number[] = [], top = (v: number[]) => { v.sort((p, q) => q - p); const n = Math.max(1, v.length >> 2); let t = 0; for (let i = 0; i < n; i++) t += v[i]; return t / n; };
  for (let y = 0; y + B <= H; y += B / 2) for (let x = 0; x + B <= W; x += B / 2) {
    const own: number[] = [], out: number[] = [], m = [0, 0, 0]; for (let j = 0; j < B; j += 2) for (let i = 0; i < B; i += 2) { const q = (y + j) * W + x + i; if (mask[q]) own.push(q); else { out.push(q); for (let e = 0; e < 3; e++) m[e] += L[q * 3 + e]; } }
    if (own.length < 45 || out.length < 120) continue; const far = (q: number) => Math.hypot(...[0, 1, 2].map(e => L[q * 3 + e] - m[e] / out.length)), s = top(own.map(far)), n = top(out.map(far)); apart.push(s); clear.push(s / Math.max(n, 4));
  }
  const mid = (v: number[]) => v.sort((p, q) => p - q)[v.length >> 1] ?? 0; return { clear: +mid(clear).toFixed(2), lost: +(clear.filter(v => v < 1.5).length / Math.max(1, clear.length)).toFixed(2), apart: +mid(apart).toFixed(1), size };
}
/** The picture without some of its pieces, meshes and fires. */
export const without = (f: Frame, piece: (p: Frame['pieces'][number]) => boolean, marks: boolean): Frame => ({ ...f, pieces: f.pieces.filter(p => !piece(p)), marks: marks ? { ...f.marks, n: 0 } : f.marks });
