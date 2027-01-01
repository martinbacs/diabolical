// What burns lights the place it burns in: up to four strong lamps that fall on the finished surfaces and throw hard shadows. Nothing burns, nothing is drawn.
import { Program, Target, type GL } from './gl';
import castF from '../shaders/passes/blazecast.glsl';
import blazeF from '../shaders/passes/blaze.glsl';
/** Something that burns strongly enough to light its place and throw shadows. z: how far in front of the creature; reach: how far its light goes; wide: how large it is itself; k: how strong; thin: it shines out between bones, which stop only a part of it. */
export interface Blaze {
  x: number;
  y: number;
  z: number;
  reach: number;
  wide: number;
  color: number[];
  k: number;
  thin?: boolean;
}
export interface Burning {
  time: number;
  /** How much of the other light gives way, 0..1. */
  dim: number;
  /** How much of this light falls on him. */
  him: number;
  /** The creature is a part of the place (act 2). */
  big: boolean;
  view: number[];
  lines: number;
  /** The middle of him. */
  focus: [number, number];
  world: WebGLTexture[];
  foe: WebGLTexture[];
  hero: WebGLTexture[];
  picture: WebGLTexture;
  /** The air of a hall, when it is alive. */
  air?: { uGlow: WebGLTexture; uAirBox: number[] };
}
export class Blazes {
  readonly programs: Program[];
  private cast: Target;
  private at = new Float32Array(16);
  private hue = new Float32Array(16);
  private thin = new Float32Array(4);
  private idle = 0;
  constructor(private gl: GL) {
    this.programs = [new Program(gl, 'blazecast', castF), new Program(gl, 'blaze', blazeF)];
    this.cast = new Target(gl, [gl.RGBA16F, gl.RGBA16F]);
  }
  /** Call with no blending and the full-screen triangle bound. to has to be as large as the picture. */
  draw(all: Blaze[], f: Burning, to: Target) {
    const { gl } = this,
      [cast, blaze] = this.programs,
      four = all
        .filter(b => b.k > 0.01)
        .sort((a, b) => b.k - a.k)
        .slice(0, 4);
    this.idle = 0;
    this.hue.fill(0);
    this.thin.fill(0);
    four.forEach((b, i) => {
      this.at.set([b.x, b.y, b.z, b.reach], i * 4);
      this.hue.set([...b.color.map(v => v * b.k), b.wide], i * 4);
      this.thin[i] = b.thin ? 1 : 0;
    });
    const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3),
      shape = { uW0: f.world[0], uS0: f.foe[0], uS2: f.foe[2], uH0: f.hero[0] };
    this.cast.size(Math.round((f.lines * f.view[2]) / f.view[3]), f.lines).bind();
    cast.use({
      ...shape,
      uGlow: f.air?.uGlow,
      uAirBox: f.air?.uAirBox ?? [0, 0, 0, 0],
      uView: f.view,
      uAt: this.at,
      uHue: this.hue,
      uThin: this.thin,
      uHero: f.focus,
      uT: f.time,
      uBig: f.big ? 1 : 0,
    });
    tri();
    to.bind();
    blaze.use({
      ...shape,
      uC: f.picture,
      uW1: f.world[1],
      uW2: f.world[2],
      uS1: f.foe[1],
      uLit: this.cast.tex[0],
      uAir: this.cast.tex[1],
      uDim: f.dim,
      uHim: f.him,
      uBig: f.big ? 1 : 0,
    });
    tri();
  }
  /** Gives the memory back after a while without fire. */
  rest() {
    if (this.cast.w > 2 && ++this.idle > 120) this.cast.size(2, 2);
  }
}
