// Draws the cloth and what stands on it. A net of points and a few hundred squares: nothing is worked out per pixel but small bodies.
import { Program, type GL, type Target } from './gl'; import clothV from '../shaders/passes/cloth.vert.glsl'; import clothF from '../shaders/passes/cloth.frag.glsl'; import impV from '../shaders/passes/imp.vert.glsl'; import impF from '../shaders/passes/imp.frag.glsl'; import overF from '../shaders/passes/over.glsl';
/** data: per point its height, light, danger and how torn it is. at: the first cell and how wide a cell is. imps: twelve numbers each, the farthest first; the first `behind` of them stand behind him. */
export interface Fabric { data: Float32Array; nx: number; nz: number; at: [number, number, number]; pv: Float32Array; back: number[]; hero: [number, number]; storm: number; /** How far hell shines through the net, 0..1. */ hell: number; rose: number[]; imps: Float32Array; n: number; behind: number }
export const MOST_IMPS = 1100;
export class Weaver {
  private cloth: Program; private imp: Program; private over: Program; private map: WebGLTexture; private size = ''; private count = 0; private netV: WebGLVertexArrayObject; private netI: WebGLBuffer; private impV: WebGLVertexArrayObject; private impB: WebGLBuffer;
  constructor(private gl: GL, private quad: WebGLVertexArrayObject) {
    this.cloth = new Program(gl, 'cloth', clothF, clothV); this.imp = new Program(gl, 'imp', impF, impV); this.over = new Program(gl, 'over', overF); this.map = gl.createTexture()!; this.netV = gl.createVertexArray()!; this.netI = gl.createBuffer()!; this.impV = gl.createVertexArray()!; this.impB = gl.createBuffer()!;
    gl.bindVertexArray(this.impV); gl.bindBuffer(gl.ARRAY_BUFFER, this.impB); gl.bufferData(gl.ARRAY_BUFFER, MOST_IMPS * 48, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(quad);
  }
  get programs() { return [this.cloth, this.imp, this.over]; }
  private net(f: Fabric) {
    const { gl } = this, key = `${f.nx} ${f.nz}`; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.map); if (key === this.size) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, f.nx, f.nz, gl.RGBA, gl.FLOAT, f.data); return; }
    this.size = key; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, f.nx, f.nz, 0, gl.RGBA, gl.FLOAT, f.data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const d = new Uint16Array((f.nx - 1) * (f.nz - 1) * 6); let n = 0; for (let j = 0; j < f.nz - 1; j++) for (let i = 0; i < f.nx - 1; i++) { const c = j * f.nx + i; d[n++] = c; d[n++] = c + 1; d[n++] = c + f.nx; d[n++] = c + 1; d[n++] = c + f.nx + 1; d[n++] = c + f.nx; } this.count = n; gl.bindVertexArray(this.netV); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.netI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.bindVertexArray(this.quad);
  }
  /** Into a target with depth. lit: the finished picture without the cloth; hero: where he is in it. */
  draw(f: Fabric, to: Target, view: number[], T: number, lit: WebGLTexture, hero: WebGLTexture, grid: number, /** How far it steps back where nothing stands on it, and how much colour it gives up for what can hurt. */ rest: [number, number] = [0, 0]) {
    const { gl } = this; this.net(f); to.clear(); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(this.netV); const u = { uMap: this.map, uPV: f.pv, uAt: [f.at[0], f.at[1], f.at[2], 0], uHero: [...f.hero, 0, 0], uSize: [f.nx, f.nz], uPx: to.h * .5 * f.pv[5] / Math.max(.2, f.pv[5]) * 2.2, uRose: f.rose, uBack: f.back, uT: T, uStorm: f.storm, uHell: f.hell, uFar: 0, uRest: rest };
    this.cloth.use({ ...u, uDots: 0 }); gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); this.cloth.use({ ...u, uDots: 1 }); gl.drawArrays(gl.POINTS, 0, f.nx * f.nz); gl.depthMask(true); gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const n = Math.min(f.n, MOST_IMPS), some = (a: number, b: number) => { if (b <= a) return; gl.bindVertexArray(this.impV); gl.bindBuffer(gl.ARRAY_BUFFER, this.impB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.imps, a * 12, (b - a) * 12); this.imp.use({ uView: view, uRose: f.rose, uT: T, uCell: 216 / grid }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b - a); };
    some(0, Math.min(n, f.behind)); gl.bindVertexArray(this.quad); this.over.use({ uLit: lit, uH0: hero }); gl.drawArrays(gl.TRIANGLES, 0, 3); some(f.behind, n); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
  }
}
