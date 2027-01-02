// The start screen's picture, alive. It is small work for a graphics card, and still it touches none before wake(): until then, and wherever it can't run, two finished pictures stand in for it.
import { createGL, Program, Target, type GL } from '../../../engine/renderer/gl';
import { load } from '../../../engine/core/load';
import coverF from './cover.glsl';
import flameF from './flame.glsl';
import glowF from './glow.glsl';
import finishF from './finish.glsl';
const files = import.meta.glob<string>('../../../assets/cover/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});
const LAYERS = ['plate', 'map', 'hero', 'flash', 'title', 'burn', 'bat'];
const file = (n: string) => files[`../../../assets/cover/${n}.webp`];
/** What stands in for it where it can't run. */
export const STILL = file('awake');
/** The smallest picture it draws. It follows the screen up to twice that, which is all the paint there is. */
export const W = 960,
  H = 540;
/** Seconds after the first press: his first shot lights everything. */
export const BLOW = 5.2 / 1.18;
/** Between these seconds the name burns, and after the last it is cold. */
const BURNS = [1.45, 5.6];
export interface Moment {
  /** seconds */
  t: number;
  /** seconds since the first press, under 0 before it */
  woke: number;
  /** seconds since the game was started */
  go?: number;
  /** where the pointer is, -1..1 */
  look?: [number, number];
  /** Works out every step of the flames, however long it takes: for films and tests. */
  exact?: boolean;
}
export class Cover {
  private gl: GL;
  private p: Record<'cover' | 'flame' | 'glow' | 'finish', Program>;
  /** By the names the shader gives them: uHero. */
  private skins: Record<string, WebGLTexture> = {};
  private full: Target;
  private half: Target[];
  private heat: Target[];
  private burned = 0;
  private vao: WebGLVertexArrayObject;
  private parallel: { COMPLETION_STATUS_KHR: number } | null;
  /** Throws where there is no WebGL 2. */
  constructor(readonly canvas: HTMLCanvasElement) {
    const gl = (this.gl = createGL(canvas)),
      half = gl.getExtension('EXT_color_buffer_float') ? gl.RGBA16F : gl.RGBA8;
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.p = {
      cover: new Program(gl, 'cover', coverF),
      flame: new Program(gl, 'cover flame', flameF),
      glow: new Program(gl, 'cover glow', glowF),
      finish: new Program(gl, 'cover finish', finishF),
    };
    this.vao = gl.createVertexArray()!;
    this.full = new Target(gl, [half]);
    this.half = [0, 1].map(() => new Target(gl, [half]).size(W / 4, H / 4));
    this.heat = [0, 1].map(() => new Target(gl, [half]).size(1000, 474));
    this.size();
  }
  /** The flames move on to this moment in steps of a sixtieth of a second. */
  private flames(woke: number, exact = false) {
    const { gl, p, heat } = this,
      step = 1 / 60;
    if (woke < BURNS[0] || woke < this.burned - step) {
      this.burned = BURNS[0];
      for (const h of heat) h.bind().clear();
    }
    // A slow machine lets them burn slower, and after a leap there are none.
    for (let n = 0; this.burned + step <= Math.min(woke, BURNS[1]) && (exact || n < 3); n++) {
      this.burned += step;
      heat[1].bind();
      p.flame.use({
        uHeat: heat[0].tex[0],
        uTitle: this.skins.uTitle,
        uBurn: this.skins.uBurn,
        uW: this.burned * 1.18,
        uT: this.burned,
        uDt: step,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      heat.reverse();
    }
    if (!exact && woke - this.burned > 0.1) this.burned = Math.min(woke, BURNS[1]);
  }
  private was = '';
  /** The picture is drawn at the size of the canvas. */
  private size() {
    const { gl, canvas } = this,
      is = `${canvas.width} ${canvas.height}`;
    if (is === this.was) return;
    this.was = is;
    this.full.size(canvas.width, canvas.height);
    for (const t of [this.full, ...this.half]) {
      gl.bindTexture(gl.TEXTURE_2D, t.tex[0]);
      for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
    }
  }
  /** Fetches the layers early, without the graphics card. */
  static fetch() {
    for (const n of LAYERS) fetch(file(n), { priority: 'low' } as RequestInit).catch(() => {});
  }
  async ready() {
    const { gl } = this;
    await Promise.all(
      LAYERS.map(async n => {
        const img = await createImageBitmap(await (await load(file(n))).blob(), {
          colorSpaceConversion: 'none',
          premultiplyAlpha: 'premultiply',
        });
        const t = (this.skins[`u${n[0].toUpperCase()}${n.slice(1)}`] = gl.createTexture()!);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
        for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE);
        img.close();
      }),
    );
    while (!Object.values(this.p).every(p => p.ready(this.parallel))) await new Promise(r => setTimeout(r, 16));
  }
  draw(m: Moment) {
    const { gl, p } = this,
      all = () => gl.drawArrays(gl.TRIANGLES, 0, 3),
      woke = m.woke,
      // Long bursts with a rest between them, and never a strobe: it swells, flickers softly and dies away.
      b = woke < BLOW ? 9 : (woke - BLOW) % 7.5,
      fire = Math.min(1, b / 0.05) * Math.min(1, Math.max(0, (3.4 - b) / 0.35));
    this.size();
    gl.bindVertexArray(this.vao);
    gl.disable(gl.BLEND);
    this.flames(woke, m.exact);
    this.full.bind();
    p.cover.use({
      ...this.skins,
      uLook: m.look ?? [0, 0],
      uHeat: this.heat[0].tex[0],
      uT: m.t,
      uWoke: woke,
      uGo: m.go ?? 0,
      uFire: m.go ? 1 : fire,
    });
    all();
    const px = 4 / W,
      py = 4 / H;
    for (let i = 0; i < 4; i++) {
      this.half[i & 1].bind();
      const far = i < 2 ? 1 : 2.6;
      p.glow.use({
        uA: i ? this.half[(i + 1) & 1].tex[0] : this.full.tex[0],
        uStep: i & 1 ? [0, py * far] : [px * far, 0],
        uFirst: i ? 0 : 1,
      });
      all();
    }
    const { canvas } = this,
      out: [number, number] = [canvas.width, canvas.height];
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, ...out);
    p.finish.use({ uA: this.full.tex[0], uB: this.half[1].tex[0], uOut: out });
    all();
  }
  /** Gives everything back to the graphics card. The last picture is lost with it. */
  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
