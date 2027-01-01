// Draws the level he was picked for: tiles and things as little squares that each work out their own relief, the eye the picture is seen through, and the place outside it.
import { Program, Target, type GL } from './gl';
import thingV from '../shaders/passes/thing.vert.glsl';
import thingF from '../shaders/passes/thing.frag.glsl';
import overF from '../shaders/passes/pickedover.glsl';
import outsideF from '../shaders/passes/outside.glsl';
const STRIDE = 12,
  MOST = 260;
export interface Thing {
  /** Depth, as for pieces. */
  z: number;
  seed?: number;
  /** What it is doing: each kind has its own meaning for it, see thing.frag.glsl. */
  state?: number;
  angle?: number;
  glow?: number;
  extra?: number;
  spin?: number;
}
export class Things {
  data: Float32Array;
  n = 0;
  constructor(private cap: number) {
    this.data = new Float32Array(cap * STRIDE);
  }
  /** Middle and half size on the stage. */
  add(
    kind: number,
    x: number,
    y: number,
    hw: number,
    hh: number,
    { z, seed = 0, state = 0, angle = 0, glow = 0, extra = 0, spin = 0 }: Thing,
  ) {
    if (this.n < this.cap)
      this.data.set([x, y, hw, hh, kind, seed, state, z, angle, glow, extra, spin], this.n++ * STRIDE);
  }
}
/** back: behind him, far to near. front: what is solid, and what matters. rot: 0 fresh, 1 gone bad. stare, gaze: how much of the one outside can be seen in the sky, where it looks (-1..1, 0..1), and how far its eyes are open. lid: the middle of what is still seen, and how far it has closed. crack: where the picture is broken, how far, and for how long. outside: seconds since he climbed out. */
export interface Picked {
  back: Things;
  front: Things;
  rot: number;
  stare: number;
  gaze: number[];
  lid: [number, number, number];
  crack: [number, number, number, number];
  outside?: number;
}
export class PickedPass {
  private thing: Program;
  private over: Program;
  private outside: Program;
  private room: Target;
  private vao: WebGLVertexArrayObject;
  private buf: WebGLBuffer;
  constructor(private gl: GL) {
    this.thing = new Program(gl, 'thing', thingF, thingV);
    this.over = new Program(gl, 'picked over', overF);
    this.outside = new Program(gl, 'outside', outsideF);
    this.room = new Target(gl, [gl.RGBA16F]);
    this.vao = gl.createVertexArray()!;
    this.buf = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, MOST * STRIDE * 4, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }
  get programs() {
    return [this.thing, this.over, this.outside];
  }
  /** Into the surfaces that are bound. The caller binds its own squares again. */
  things(t: Things, view: number[], res: number[], grid: number, rot: number, time: number) {
    if (!t.n) return;
    const { gl } = this,
      n = Math.min(t.n, MOST);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, t.data, 0, n * STRIDE);
    this.thing.use({ uView: view, uRes: res, uGrid: grid, uRot: rot, uT: time });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  /** True when there is nothing between the picture and the eye. */
  clear(p: Picked) {
    return p.lid[2] <= 0 && p.crack[2] <= 0 && p.outside === undefined;
  }
  /** The whole picture, from `img` into `to`. */
  cover(
    p: Picked,
    img: WebGLTexture,
    to: Target,
    view: number[],
    time: number,
    grid: number,
    quad: WebGLVertexArrayObject,
  ) {
    const { gl } = this,
      asp = view[2] / view[3];
    gl.bindVertexArray(quad);
    let room: WebGLTexture = img;
    const over = (out: number) => {
      to.bind();
      this.over.use({
        uC: img,
        uRoom: room,
        uView: view,
        uLid: p.lid,
        uCrack: p.crack,
        uOut: out,
        uT: time,
        uGrid: [Math.round(grid * asp), grid],
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (p.outside !== undefined) {
      over(-1);
      /* the broken level, as it stands on the glass */ this.room.size(Math.round(grid * asp), grid).bind();
      this.outside.use({ uC: to.tex[0], uAsp: asp, uT: p.outside, uRes: this.room.res });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      room = this.room.tex[0];
    } else if (this.room.w > 2) this.room.size(2, 2);
    over(p.outside ?? -1);
  }
}
