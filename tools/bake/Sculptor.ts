import type { Sculpture } from '../../engine/renderer/Carvings';
import { Program, Target, type GL } from '../../engine/renderer/gl';
// A sculpture is a 3D shape described in a shader. It is baked once into surface buffers, a tile at a time so the
// browser never freezes, and from then on it is drawn like a sprite: posed in 2D, lit live.
export class Sculptor {
  private jobs: { t: Target; s: Sculpture; p: Program; i: number }[] = [];
  private total = 0;
  constructor(
    private gl: GL,
    private programs: Record<string, Program>,
  ) {}
  bake(s: Sculpture): Target {
    const { gl } = this,
      t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8]).size((s.lines * s.box[2]) / s.box[3], s.lines);
    this.jobs.push({ t, s, p: this.programs[s.program], i: 0 });
    this.total++;
    return t;
  }
  get progress() {
    return this.total ? 1 - this.jobs.reduce((n, j) => n + 1 - j.i / this.tiles(j.t), 0) / this.total : 1;
  }
  private tiles(t: Target) {
    return Math.ceil(t.w / 128) * Math.ceil(t.h / 128);
  }
  // Draws up to n tiles; returns true once everything is baked.
  work(n: number, vao: WebGLVertexArrayObject): boolean {
    const { gl } = this;
    gl.bindVertexArray(vao);
    while (n-- > 0 && this.jobs.length) {
      const j = this.jobs[0],
        cols = Math.ceil(j.t.w / 128);
      j.t.bind();
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor((j.i % cols) * 128, Math.floor(j.i / cols) * 128, 128, 128);
      j.p.use({
        uBox: j.s.box,
        uRange: j.s.range,
        uPersp: j.s.persp ?? 0,
        uZScale: j.s.zScale,
        uPiece: j.s.piece,
        uRuin: 0,
        uFlesh: 0,
        ...j.s.params,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      if (++j.i >= this.tiles(j.t)) this.jobs.shift();
    }
    if (!this.jobs.length) this.total = 0;
    return !this.jobs.length;
  }
}
