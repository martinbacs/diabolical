// Draws a creature made of carved pieces into the picture of the cloth: with depth among the points, then once more over him where it is nearer than he is. It is drawn on his grid: see Ink.ts.
import { Program, type GL, type Target } from './gl';
import { Ink, type Hand } from './Ink';
import type { Loaded } from './Deep';
import spiderF from '../shaders/passes/spider.frag.glsl';
import spiderV from '../shaders/passes/spider.vert.glsl';
export interface Bone {
  mesh: string;
  model: Float32Array;
  /** it can hurt right now */
  hot?: boolean;
  seed?: number;
  /** its own, where it isn't the creature's */
  form?: number;
  flash?: number;
  shut?: number;
  black?: number;
  /** Its back, where it can be hurt; 2: it hangs in its ribs. */
  raw?: 1 | 2;
}
/** near: how far from the eye he stands. form: 0 only a pattern, 1 a body. look: where its eye turns. ghosts: where it was a moment ago, and how much of that is seen; pale: where it will be. wild: how much of it burns, 0..1. shut: nothing gets through. black: only its outline against the light. */
export interface Beast {
  bones: Bone[];
  ghosts: { bones: Bone[]; k: number; pale?: boolean }[];
  wild: number;
  /** 0..1: how much of its flesh lies open. */
  raw: number;
  shut: number;
  black: number;
  at: number[];
  eye: number[];
  near: number;
  form: number;
  gape: number;
  flash: number;
  look: [number, number];
  /** The slit it comes out of: x, z, half as wide, half as long. Under the floor it is only seen in there. */
  hole?: number[];
}
const NONE = [0, 0, 0, 0];
export class BeastPass {
  readonly program: Program;
  private ink: Ink;
  constructor(private gl: GL) {
    this.program = new Program(gl, 'spider', spiderF, spiderV);
    this.ink = new Ink(gl);
  }
  get programs() {
    return [this.program, ...this.ink.programs];
  }
  /** Once a frame, before both put(). */
  draw(
    b: Beast,
    to: Target,
    grid: number,
    quad: WebGLVertexArrayObject,
    u: { pv: Float32Array; back: number[]; rose: number[]; hero: number[]; t: number },
    find: (name: string) => Loaded | undefined,
  ) {
    const { gl } = this,
      hand = HAND,
      one = (q: Bone, ghost: number, pale = false) => {
        const m = find(q.mesh);
        if (!m) return;
        this.program.use({
          uModel: q.model,
          uPV: u.pv,
          uLo: m.lo,
          uSize: m.size,
          uEye: b.eye,
          uBack: u.back,
          uSeed: q.seed ?? 0,
          uRose: u.rose,
          uAt: b.at,
          uLook: [...b.look, 0],
          uHero: u.hero,
          uT: u.t,
          uForm: q.form ?? b.form,
          uWild: b.wild,
          uRaw: q.raw && b.raw > 0.02 && q.shut === undefined ? b.raw + (q.raw - 1) * 2 : 0,
          uShut: q.shut ?? (q.flash === undefined ? b.shut : 0),
          uBlack: q.black ?? b.black,
          uPale: pale ? 1 : 0,
          uHot: q.hot ? 1 : 0,
          uGhost: ghost,
          uFlash: q.flash ?? b.flash,
          uGape: b.gape,
          uHole: b.hole ?? NONE,
          uFrom: b.eye,
          uBold: hand.bold,
        });
        gl.bindVertexArray(m.vao);
        gl.drawElements(
          gl.TRIANGLES,
          m.parts.reduce((n, p) => n + p.n, 0),
          m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
          0,
        );
      };
    if (b.form <= 0.02) return;
    this.ink.begin(grid, to);
    if (b.ghosts.length) {
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);
      gl.depthMask(false);
      for (const g of b.ghosts) for (const q of g.bones) one(q, g.k, g.pale);
      gl.depthMask(true);
      gl.blendEquation(gl.FUNC_ADD);
      gl.disable(gl.BLEND);
    }
    for (const q of b.bones) one(q, 0);
    this.ink.end(hand, quad);
    to.bind();
    gl.enable(gl.BLEND);
  }
  put(b: Beast, to: Target, near: boolean, u: { pv: Float32Array; back: number[]; hero: number[] }) {
    if (b.form > 0.02)
      this.ink.put(to, { pv: u.pv, eye: b.eye, back: u.back }, near ? b.near : 0, [u.hero[0], 16, u.hero[1]]);
  }
}
/** How she is drawn beside him: still richer than he is, but by the same hand. The user chose these numbers from four pictures of the same moment, with the hero as he is now beside her. */
const HAND: Hand = { tones: 8, strict: 1, part: 0.45, rim: 0.15, bold: 0.7, ramps: 0.5 };
