// Draws characters from a sheet of finished frames. The sheet holds surfaces, not colours, so every frame is lit live.
import { Program, type GL } from './gl';
import { picture } from './Carvings';
import vert from '../shaders/passes/sprite.vert.glsl';
import frag from '../shaders/passes/sprite.frag.glsl';
/** A frame is [u, v, width, height, left, bottom, hip x, hip y, muzzle x, muzzle y]: first texels, then the character's own units. */
export interface Sheet {
  url: string;
  texel: number;
  size: number[];
  clips: Record<string, number[]>;
  frames: number[][];
}
export interface Sprite {
  frame: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  mirror: number;
  /** brightness of the parts that glow */
  glow: number;
  /** From another sheet than the character's own. Until that has come, `or` is drawn. */
  sheet?: Sheet;
  or?: Sprite[];
  /** Turned to the left, in radians. */
  angle?: number;
}
export class Sprites {
  program: Program;
  private got = new Map<
    Sheet,
    { tex: WebGLTexture | null; img: ImageBitmap | null; error: Error | null; asked: boolean }
  >();
  constructor(
    private gl: GL,
    private sheet: Sheet,
  ) {
    this.program = new Program(gl, 'sprite', frag, vert);
  }
  /** Asks for a sheet once. True when it is ready to draw; throws if it cannot be loaded, and asks again next time. */
  want(sheet = this.sheet): boolean {
    let g = this.got.get(sheet);
    if (!g) this.got.set(sheet, (g = { tex: null, img: null, error: null, asked: false }));
    if (g.tex) return true;
    if (g.error) {
      const e = g.error;
      g.error = null;
      g.asked = false;
      throw e;
    }
    if (!g.asked) {
      g.asked = true;
      picture(sheet.url).then(
        i => {
          g.img = i;
        },
        e => {
          g.error = e;
        },
      );
    }
    if (!g.img) return false;
    const { gl } = this,
      { img } = g;
    g.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, g.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, img.width, img.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    img.close();
    g.img = null;
    return true;
  }
  private given = new Set<Sheet>();
  /** Fetches a sheet that is needed soon. Nothing waits for it, and if it can't be had the game goes on without. */
  soon(sheet: Sheet) {
    if (this.given.has(sheet)) return;
    try {
      this.want(sheet);
    } catch {
      this.given.add(sheet);
    }
  }
  draw(list: Sprite[], view: number[], res: [number, number], grid: number, inner: number) {
    const { gl } = this;
    for (const s of list) {
      const sheet = s.sheet ?? this.sheet,
        tex = this.got.get(sheet)?.tex;
      if (!tex) {
        if (s.or) this.draw(s.or, view, res, grid, inner);
        continue;
      }
      const f = sheet.frames[s.frame];
      this.program.use({
        uS: tex,
        uView: view,
        uRes: res,
        uGrid: grid,
        uInner: inner,
        uRect: f.slice(0, 4),
        uAt: [s.x, s.y, s.z, s.scale],
        uOrigin: [f[4], f[5], s.mirror, sheet.texel],
        uWide: sheet.size[0],
        uGlow: s.glow,
        uAngle: s.angle ?? 0,
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
}
