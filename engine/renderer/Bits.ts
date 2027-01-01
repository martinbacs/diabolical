// What is hit loses pieces of itself: pixels of the picture, in their own colours, that fly, fall and lie on the floor. A test, off unless the look asks for it.
import { Program, Target, type GL } from './gl';
import bitV from '../shaders/passes/bit.vert.glsl';
import bitF from '../shaders/passes/bit.frag.glsl';
/** Something breaks here. r: how wide; n: how many pieces at most; dx, dy: where the blow drives them, per second; power: how fast they fly apart; stone: 1 when the place itself may chip, not only creatures; -1 when all of it breaks at once; size: in drawn pixels. */
export interface Shred {
  x: number;
  y: number;
  r: number;
  n: number;
  dx?: number;
  dy?: number;
  power: number;
  stone?: number;
  size?: number;
}
export const MOST = 1024;
export class Bits {
  readonly program: Program;
  private row: Target;
  private all = new Float32Array(MOST * 8).fill(-99);
  private vao: WebGLVertexArrayObject;
  private buf: WebGLBuffer;
  private next = 0;
  private born = 0;
  private last = -99;
  constructor(private gl: GL) {
    this.program = new Program(gl, 'bit', bitF, bitV);
    this.row = new Target(gl, [gl.RGBA16F]);
    this.vao = gl.createVertexArray()!;
    this.buf = gl.createBuffer()!;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.all, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
    }
  }
  add(s: Shred, time: number) {
    for (let i = 0; i < s.n; i++) {
      const a = Math.random() * 6.283,
        q = Math.sqrt(Math.random()),
        v = s.power * (0.35 + 0.9 * Math.random()),
        big = Math.random();
      this.all.set(
        [
          s.x + Math.cos(a) * q * s.r,
          s.y + Math.sin(a) * q * s.r,
          Math.cos(a) * q * v + (s.dx ?? 0) * (0.5 + Math.random()),
          Math.sin(a) * q * v + (s.dy ?? 30) * (0.4 + Math.random()),
          time,
          (s.size ?? 1) * (big > 0.88 ? 3 : big > 0.5 ? 2 : 1),
          s.stone ?? 0,
          Math.random(),
        ],
        this.next * 8,
      );
      this.next = (this.next + 1) % MOST;
    }
    this.born = Math.min(MOST, this.born + s.n);
    this.last = time;
  }
  /** Call before anything new is drawn: the new pieces take their colours from the picture that is still there. */
  take(pic: WebGLTexture, foe: WebGLTexture, view: number[], from: number) {
    if (!this.born) return;
    const { gl } = this;
    if (this.row.w < MOST) this.row.size(MOST, 1).clear();
    this.row.bind();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.all);
    this.program.use({
      uPic: pic,
      uFoe: foe,
      uRow: null,
      uView: view,
      uGrid: [1, 1],
      uT: 0,
      uGround: 0,
      uFrom: from,
      uPx: 1,
      uMode: 0,
    });
    const first = (this.next - this.born + MOST) % MOST,
      n = Math.min(this.born, MOST - first);
    gl.drawArrays(gl.POINTS, first, n);
    if (n < this.born) gl.drawArrays(gl.POINTS, 0, this.born - n);
    this.born = 0;
  }
  draw(view: number[], lines: number, height: number, time: number, ground: number, from: number) {
    if (time - this.last > 2.1 || time < this.last || this.row.w < MOST) return;
    const { gl } = this,
      asp = view[2] / view[3],
      px = height / lines;
    gl.bindVertexArray(this.vao);
    this.program.use({
      uPic: null,
      uFoe: null,
      uRow: this.row.tex[0],
      uView: view,
      uGrid: [lines * asp, lines],
      uT: time,
      uGround: ground,
      uFrom: from,
      uPx: px,
      uMode: 1,
    });
    gl.drawArrays(gl.POINTS, 0, MOST);
  }
  /** Another world has a clock of its own. */
  settle() {
    this.all.fill(-99);
    this.born = MOST;
    this.next = 0;
    this.last = -99;
  }
}
