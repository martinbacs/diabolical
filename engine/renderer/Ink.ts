// THE ONE SIZE OF PIXEL. Everything in play is drawn on the hero's grid: Look.playerRes cells from top to bottom, one point per cell. Flat figures ask for it with uGrid or uCell.
// A creature made in 3D has no grid of its own, and would be drawn as finely as the picture allows. So it goes through here: begin(), draw it, end(), then put() as often as needed.
// What it must hand over: layout 0 its colour and how far it is from the eye, layout 1 (material, leave alone, may hide him, 0). How fine a figure may be next to him is held by tools/look/hand.mjs, which measures the picture.
import { Program, Target, type GL } from './gl';
import inkF from '../shaders/passes/ink.glsl';
import putF from '../shaders/passes/inked.glsl';
/** tones: how many steps from black to white; strict: how much it keeps to them; part: how dark it gets behind a nearer part of it; rim: how far its edges follow the light. No outline: on the spider it "just doesnt match the design and feel" (the user). */
export interface Hand {
  tones: number;
  strict: number;
  part: number;
  rim: number;
  /** 0..1: fine grain given up for a few big clear planes. */
  bold: number;
  /** 0..1: each material keeps to a handful of colours of its own. */
  ramps: number;
}
export class Ink {
  private raw: Target;
  private done: Target;
  private ink: Program;
  private over: Program;
  constructor(private gl: GL) {
    this.raw = new Target(gl, [gl.RGBA16F, gl.RGBA8], true);
    this.done = new Target(gl, [gl.RGBA16F]);
    this.ink = new Program(gl, 'ink', inkF);
    this.over = new Program(gl, 'inked', putF);
  }
  get programs() {
    return [this.ink, this.over];
  }
  /** grid: how many cells of the hero's stand on top of each other in the whole picture. */
  begin(grid: number, to: Target) {
    const { gl } = this;
    this.raw.size((grid * to.w) / to.h, grid).clear();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  /** quad: an empty vertex array. */
  end(h: Hand, quad: WebGLVertexArrayObject) {
    const { gl } = this;
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(quad);
    this.done.size(...this.raw.res).bind();
    this.ink.use({
      uC: this.raw.tex[0],
      uI: this.raw.tex[1],
      uInk: [h.tones, h.strict, h.part, h.rim],
      uRamps: h.ramps,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Into the picture, behind what is nearer there already. near: only what is nearer than this, over the hero at `him` (x, y, height). */
  put(to: Target, e: { pv: Float32Array; eye: number[]; back: number[] }, near = 0, him: number[] = [0, 0, 0]) {
    const { gl } = this,
      m = e.pv,
      clip = (r: number, v: number[], k: number) => m[r] * v[0] + m[4 + r] * v[1] + m[8 + r] * v[2] + m[12 + r] * k,
      h = [0, 1, 3].map(r => clip(r, him, 1));
    to.bind();
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.over.use({
      uC: this.done.tex[0],
      uI: this.raw.tex[1],
      uRes: to.res,
      uAway: [m[0], m[5]],
      uZ: [clip(2, e.eye, 1), -clip(2, e.back, 0), clip(3, e.eye, 1), -clip(3, e.back, 0)],
      uHim: [h[0] / h[2], h[1] / h[2], h[2]],
      uNear: near,
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.DEPTH_TEST);
  }
}
