// Real 3D scenery: carved meshes seen by a free camera, drawn into the same surface buffers as every other place, so the same light, air and pixels apply.
import { Program, Target, type GL } from './gl'; import type { Carvings } from './Carvings'; import type { Look } from './settings';
import meshV from '../shaders/passes/mesh.vert.glsl'; import meshF from '../shaders/passes/mesh.frag.glsl'; import pixelF from '../shaders/passes/pixel.glsl';
/** model: where it stands, column by column. bend: see mesh.vert.glsl. heat: how much each of three eyes and the furnace burn; an eye under 0 has burst. tile: size of the skin's pattern. */
export interface Mesh { mesh: string; model: ArrayLike<number>; bend?: [number, number, number, number]; heat?: [number, number, number, number]; tile?: number; dim?: number }
/** pv: world to picture. turn: the camera's right, up and back. far: from the eye to what it looks at; unit: stage units per world unit there. lens: tangent of half the view's height. fog: clouds begin and close, as heights. */
export interface Scene { meshes: Mesh[]; pv: Float32Array; turn: number[]; eye: number[]; far: number; unit: number; lens: number; sun: number[]; sunSize: number; fog: [number, number]; eyes: number[]; /** Inside the black sun instead of under the sky. k: how deep, 0..1; travel: how far he has fallen, in world units; roll: turns everything, in radians. */ trip?: { k: number; travel: number; roll: number; seed: number } }
interface Loaded { vao: WebGLVertexArrayObject; n: number; lo: number[]; size: number[]; big: boolean }
/** Undoes tools/colossus/mesh.ts: gzip, then differences, then planes. */
async function load(url: string): Promise<Uint8Array> { const r = await fetch(url).catch(() => null); if (!r?.ok || !r.body) throw new Error('A sculpture file did not load. Check the connection and start again.'); const raw = new Uint8Array(await r.arrayBuffer()); return raw[0] === 31 && raw[1] === 139 ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : raw; }
/** True when a stiff mesh or a piece of the ring lies wholly beside the picture. The arm and the throat are always drawn. */
export function unseen(m: Mesh, g: { lo: number[]; size: number[] }, pv: ArrayLike<number>): boolean {
  const bend = m.bend?.[0] ?? 0; if (bend === 1 || bend === 3) return false; let out = 63; const M = m.model;
  for (let i = 0; i < 8 && out; i++) {
    const a = g.lo[0] + (i & 1 ? g.size[0] : 0), b = g.lo[1] + (i & 2 ? g.size[1] : 0), c = g.lo[2] + (i & 4 ? g.size[2] : 0); let x = M[0] * a + M[4] * b + M[8] * c + M[12], z = M[2] * a + M[6] * b + M[10] * c + M[14]; const y = M[1] * a + M[5] * b + M[9] * c + M[13];
    if (bend === 2) { const [, R, X, Z] = m.bend!, q = x / R, r = R + z; x = Math.sin(q) * r + X; z = Math.cos(q) * r + Z; }
    const X = pv[0] * x + pv[4] * y + pv[8] * z + pv[12], Y = pv[1] * x + pv[5] * y + pv[9] * z + pv[13], F = pv[2] * x + pv[6] * y + pv[10] * z + pv[14], W = pv[3] * x + pv[7] * y + pv[11] * z + pv[15];
    out &= (X < -W ? 1 : 0) | (X > W ? 2 : 0) | (Y < -W ? 4 : 0) | (Y > W ? 8 : 0) | (F < -W ? 16 : 0) | (F > W ? 32 : 0);
  } return out !== 0;
}
export class Deep {
  private mesh: Program; private pixel: Program; private made = new Map<string, Loaded>(); private asked = new Map<string, { data?: Uint8Array; error?: Error }>(); private hide: WebGLTexture[] = []; private t: Target;
  constructor(private gl: GL) { this.mesh = new Program(gl, 'mesh', meshF, meshV); this.pixel = new Program(gl, 'pixel', pixelF); this.t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8], true); }
  /** Fetches the meshes and puts at most one on the graphics card per call. Needs the carving 'hide'. Returns 0..1. */
  want(files: Record<string, string>, parallel: any, carvings: Carvings): number {
    const names = Object.keys(files); let ready = 0, worked = false; for (const n of names) { if (this.made.has(n)) { ready++; continue; } const a = this.asked.get(n); if (a?.error) { this.asked.delete(n); throw a.error; } if (!a) { const slot: { data?: Uint8Array; error?: Error } = {}; this.asked.set(n, slot); load(files[n]).then(d => { slot.data = d; }, e => { slot.error = e; }); } else if (a.data && !worked) { this.build(n, a.data); this.asked.delete(n); worked = true; ready++; } }
    if (ready < names.length) return ready / (names.length + 2); if (!this.hide.length) { this.skin(carvings.get('hide')); return .95; } const p = [this.mesh, this.pixel]; if (!p.every(q => q.ready(parallel))) return .97; p.forEach(q => q.warm()); return 1;
  }
  /** The giant's skin: shape, colour, and what lies under it. It repeats. */ get skins(): WebGLTexture[] { return this.hide; }
  private build(name: string, b: Uint8Array) {
    const { gl } = this, dv = new DataView(b.buffer, b.byteOffset), N = dv.getUint32(0, true), Q = dv.getUint32(4, true), f = (i: number) => dv.getFloat32(8 + i * 4, true), out = new ArrayBuffer(N * 12), p = new Uint16Array(out), c = new Uint8Array(out); let o = 32;
    for (let k = 0; k < 3; k++) { let v = 0; for (let i = 0; i < N; i++) { v = v + b[o + i] + (b[o + N + i] << 8) & 65535; p[i * 6 + k] = v; } o += N * 2; } for (let k = 0; k < 4; k++) { for (let i = 0; i < N; i++) c[i * 12 + 8 + k] = b[o + i]; o += N; }
    const q = [0, 1, 2, 3].map(k => { const a = new Int32Array(Q); for (let i = 0; i < Q; i++) { const z = (b[o + i] | b[o + Q + i] << 8 | b[o + Q * 2 + i] << 16 | b[o + Q * 3 + i] << 24) >>> 0; a[i] = z & 1 ? -((z + 1) / 2) : z / 2; } o += Q * 4; void k; return a; }), big = N > 65535, idx = big ? new Uint32Array(Q * 6) : new Uint16Array(Q * 6); let first = 0;
    for (let i = 0; i < Q; i++) { const a = first += q[0][i], d = a + q[1][i], e = d + q[2][i], g = e + q[3][i]; idx.set([a, d, e, a, e, g], i * 6); }
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.BYTE, true, 12, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, 12, 10); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.made.set(name, { vao, n: idx.length, lo: [f(0), f(1), f(2)], size: [f(3), f(4), f(5)], big });
  }
  /** Copies the skin with smaller and smaller versions of itself, so it stays calm from far away. */
  private skin(from: Target) {
    const { gl } = this, levels = Math.floor(Math.log2(Math.max(from.w, from.h))) + 1, any = gl.getExtension('EXT_texture_filter_anisotropic'); from.bind();
    this.hide = [gl.RGBA16F, gl.RGBA8, gl.RGBA8].map((f, i) => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, levels, f, from.w, from.h); gl.readBuffer(gl.COLOR_ATTACHMENT0 + i); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, from.w, from.h); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }); gl.readBuffer(gl.COLOR_ATTACHMENT0);
  }
  draw(s: Scene, to: Target, T: number, look: Look, asp: number, half: number) {
    const { gl, t } = this; void asp; void half; t.size(to.w, to.h).clear(); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    for (const m of s.meshes) { const g = this.made.get(m.mesh); if (!g || unseen(m, g, s.pv)) continue; gl.bindVertexArray(g.vao); this.mesh.use({ uModel: m.model as Float32Array, uPV: s.pv, uLo: g.lo, uSize: g.size, uEye: s.eye, uBend: m.bend ?? [0, 0, 0, 0], uHA: this.hide[0], uHB: this.hide[1], uHC: this.hide[2], uCamera: s.turn, uEyes: s.eyes, uHeat: m.heat ?? [0, 0, 0, 1], uFog: s.fog, uT: T, uFar: s.far, uUnit: s.unit, uTile: m.tile ?? 210, uDim: m.dim ?? 1 }); gl.drawElements(gl.TRIANGLES, g.n, g.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); }
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); to.bind(); gl.bindVertexArray(this.flat ??= gl.createVertexArray()!); this.pixel.use({ uA: t.tex[0], uB: t.tex[1], uC: t.tex[2], uRes: t.res, uGrid: look.worldRes, uInner: look.inner }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  private flat: WebGLVertexArrayObject | null = null;
}
