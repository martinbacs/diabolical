// What every studio intro has in common: a canvas, some sculptures, a length, captions and a soundtrack.
import { createGL, Program, Target, type GL, type Uniforms } from '../../engine/renderer/gl';
import { Carvings } from '../../engine/renderer/Carvings';
import unpackG from '../../engine/shaders/passes/unpack.glsl';

export interface Show {
  /** Seconds from first to last frame. */
  end: number;
  captions: { from: number; to: number; text: string }[];
  /** Schedules the soundtrack so that the intro begins at `t0`. Returns a function that silences it. */
  score(ctx: BaseAudioContext, out: AudioNode, t0: number): () => void;
  open(canvas: HTMLCanvasElement): Picture;
}
/** Draws any moment of one intro. The whole picture follows from the time, so frames can be drawn in any order. */
export abstract class Picture {
  protected gl: GL;
  protected p: Record<string, Program> = {};
  private vao: WebGLVertexArrayObject;
  private files: Carvings;
  private targets: Target[] = [];
  constructor(
    private canvas: HTMLCanvasElement,
    shaders: Record<string, string>,
    private urls: Record<string, string>,
  ) {
    const gl = (this.gl = createGL(canvas));
    this.vao = gl.createVertexArray()!;
    for (const [n, s] of Object.entries({ unpack: unpackG, ...shaders })) this.p[n] = new Program(gl, `intro ${n}`, s);
    this.files = new Carvings(gl, this.p.unpack, urls);
  }
  get lost() {
    return this.gl.isContextLost();
  }
  /** Does a little loading work. True once everything is in place. Throws if something cannot be loaded. */
  prepare(): boolean {
    const ext = this.gl.getExtension('KHR_parallel_shader_compile'),
      all = Object.values(this.p);
    if (!all.every(p => p.ready(ext))) return false;
    if (this.files.want(Object.keys(this.urls), this.vao) < 1) return false;
    all.forEach(p => p.warm());
    return true;
  }
  draw(t: number, calm: boolean) {
    const { gl, canvas } = this,
      k = Math.min(
        devicePixelRatio || 1,
        2,
        Math.sqrt((1920 * 1080) / Math.max(1, canvas.clientWidth * canvas.clientHeight)),
      );
    const w = Math.max(2, Math.round(canvas.clientWidth * k)),
      h = Math.max(2, Math.round(canvas.clientHeight * k));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    // Composed for 16:9, 480 x 270 units. Wider windows see more at the sides, narrower ones more above and below.
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    this.paint(t, w, h, w * 9 >= h * 16 ? [(135 * w) / h, 135] : [240, (240 * h) / w], calm);
  }
  protected abstract paint(t: number, w: number, h: number, view: [number, number], calm: boolean): void;
  protected target() {
    const t = new Target(this.gl, [this.gl.RGBA16F]);
    this.targets.push(t);
    return t;
  }
  protected surfaces(name: string, letter: string): Uniforms {
    return Object.fromEntries(this.files.get(name).tex.map((x, i) => [`u${letter}${i}`, x]));
  }
  protected pass(q: Program, to: Target | null, v: Uniforms) {
    const { gl, canvas } = this;
    if (to) to.bind();
    else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    q.use(v);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Hands every bit of graphics memory back. */
  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas.width = this.canvas.height = 1;
  }
}
/** File name without folder and ending, to address. */
export const named = (files: Record<string, string>) =>
  Object.fromEntries(Object.entries(files).map(([p, u]) => [p.split('/').pop()!.replace('.webp', ''), u]));
