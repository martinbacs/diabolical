// A sun that really shines into a 3D place: whatever stands in its way throws a shadow, on the surfaces and through the air, so light falls in where something opens. Only a scene that has one pays for it.
// The place is drawn once more, seen from the sun (how far its light gets); daycast.glsl then asks that picture for every cell, and for a walk through the air in front of it; day.glsl lays both on the finished picture.
import { Program, Target, type GL, type Uniforms } from './gl';
import type { Deep, Scene } from './Deep';
import meshV from '../shaders/passes/mesh.vert.glsl';
import castF from '../shaders/passes/daycast.glsl';
import dayF from '../shaders/passes/day.glsl';
/** at, reach: the ball of the world that light and shadow are worked out for. color: of the light. air: how much dust hangs in it, and how high it reaches. dim: how much of the place's other light gives way, 0..1. him: where he stands, so that his shadow falls too. */
export interface Sunlight {
  at: number[];
  reach: number;
  color: number[];
  air: [number, number];
  dim: number;
  him: number[];
  /** What the lit ground throws back into the place: from where, and how much. */
  back: [number, number, number, number];
}
const SIDE = 2048;
export class Day {
  readonly programs: Program[];
  private seen: Target;
  private cast: Target;
  constructor(private gl: GL) {
    this.programs = [
      new Program(gl, 'sunward', 'out vec4 o;void main(){o=vec4(1);}', meshV),
      new Program(gl, 'daycast', castF),
      new Program(gl, 'day', dayF),
    ];
    this.seen = new Target(gl, [gl.R8], 'kept');
    this.cast = new Target(gl, [gl.RGBA16F, gl.RGBA16F]);
  }
  /** The world as the sun sees it, without perspective. */
  private matrix(sun: number[], d: Sunlight) {
    const [x, y, z] = sun,
      l = Math.hypot(x, z),
      r = [-z / l, 0, x / l],
      u = [r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x].map(v => -v),
      m = new Float32Array(16),
      dot = (a: number[]) => a[0] * d.at[0] + a[1] * d.at[1] + a[2] * d.at[2];
    for (let i = 0; i < 3; i++) {
      m[i * 4] = r[i] / d.reach;
      m[i * 4 + 1] = u[i] / d.reach;
      m[i * 4 + 2] = -sun[i] / (d.reach * 2);
    }
    m[12] = -dot(r) / d.reach;
    m[13] = -dot(u) / d.reach;
    m[14] = dot(sun) / (d.reach * 2);
    m[15] = 1;
    return m;
  }
  /** Call with the full-screen triangle given as quad and no blending. */
  draw(
    s: Scene,
    d: Sunlight,
    deep: Deep,
    quad: WebGLVertexArrayObject,
    f: {
      time: number;
      view: number[];
      lines: number;
      grid: number;
      world: WebGLTexture[];
      hero: WebGLTexture[];
      picture: WebGLTexture;
    },
    to: Target,
  ) {
    const { gl } = this,
      [out, cast, day] = this.programs,
      sunPV = this.matrix(s.sun, d),
      tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.seen.size(SIDE, SIDE).clear();
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2, 4);
    for (const m of s.meshes) {
      const g = deep.loaded(m.mesh);
      if (!g) continue;
      out.use({
        uModel: m.model as Float32Array,
        uPV: sunPV,
        uLo: g.lo,
        uSize: g.size,
        uBend: m.bend ?? [0, 0, 0, 0],
        uVein: [0, 0, 0, 0],
        uVeinB: [0, 0, 0, 0],
        uSway: 0,
      });
      gl.bindVertexArray(g.vao);
      const end = g.parts[g.parts.length - 1];
      gl.drawElements(gl.TRIANGLES, end.from + end.n, g.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(quad);
    const pv = s.pv,
      b = s.turn.slice(6),
      A = pv[2] * b[0] + pv[6] * b[1] + pv[10] * b[2],
      all: Uniforms = {
        uW0: f.world[0],
        uW2: f.world[2],
        uH0: f.hero[0],
        uZ: deep.depth,
        uSeen: this.seen.depth,
        uSunPV: sunPV,
        uPV: pv,
        uTurn: s.turn,
        uEye: s.eye,
        uLens: [(s.lens * f.view[2]) / f.view[3], s.lens, A, pv[14] + pv[15] * A],
        uSun: s.sun,
        uAir: d.air,
        uBall: [...d.at, d.reach],
        uHim: d.him,
        uBack: d.back,
        uDisc: s.sunSize,
        uView: f.view,
        uGrid: [(f.grid * f.view[2]) / f.view[3], f.grid],
        uT: f.time,
      };
    this.cast.size((f.lines * f.view[2]) / f.view[3], f.lines).bind();
    cast.use(all);
    tri();
    to.bind();
    day.use({
      ...all,
      uC: f.picture,
      uW1: f.world[1],
      uLit: this.cast.tex[0],
      uFar: this.cast.tex[1],
      uColor: d.color,
      uDim: d.dim,
    });
    tri();
  }
  rest() {
    if (this.seen.w > 2) {
      this.seen.size(2, 2);
      this.cast.size(2, 2);
    }
  }
}
