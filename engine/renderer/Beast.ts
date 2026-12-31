// Draws a creature made of carved pieces into the picture of the cloth: with depth among the points, then once more over him where it is nearer than he is.
import { Program, type GL } from './gl'; import type { Loaded } from './Deep'; import spiderF from '../shaders/passes/spider.frag.glsl'; import spiderV from '../shaders/passes/spider.vert.glsl';
export interface Bone { mesh: string; model: Float32Array; /** it can hurt right now */ hot?: boolean; seed?: number }
/** near: how far from the eye he stands. form: 0 only a pattern, 1 a body. look: where its eye turns. ghosts: where it was a moment ago, and how much of that is seen. */ export interface Beast { bones: Bone[]; ghosts: { bones: Bone[]; k: number }[]; at: number[]; eye: number[]; near: number; form: number; gape: number; flash: number; look: [number, number] }
export class BeastPass {
  readonly program: Program; constructor(private gl: GL) { this.program = new Program(gl, 'spider', spiderF, spiderV); }
  draw(b: Beast, near: boolean, u: { pv: Float32Array; back: number[]; rose: number[]; hero: number[]; t: number; cell: number }, find: (name: string) => Loaded | undefined) {
    const { gl } = this, one = (q: Bone, ghost: number) => { const m = find(q.mesh); if (!m) return; this.program.use({ uModel: q.model, uPV: u.pv, uLo: m.lo, uSize: m.size, uEye: b.eye, uBack: u.back, uSeed: q.seed ?? 0, uRose: u.rose, uAt: b.at, uLook: [...b.look, 0], uHero: u.hero, uT: u.t, uForm: b.form, uHot: q.hot ? 1 : 0, uGhost: ghost, uNear: near ? b.near : 0, uFlash: b.flash, uGape: b.gape, uCell: u.cell }); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.parts.reduce((n, p) => n + p.n, 0), m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); };
    if (b.form <= .02) return; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); if (!near && b.ghosts.length) { gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.depthMask(false); for (const g of b.ghosts) for (const q of g.bones) one(q, g.k); gl.depthMask(true); gl.blendEquation(gl.FUNC_ADD); }
    gl.disable(gl.BLEND); for (const q of b.bones) one(q, 0); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND);
  }
}
