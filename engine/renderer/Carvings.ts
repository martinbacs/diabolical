// Loads finished sculptures. Each file holds four pictures (see tools/bake/bake.ts); one cheap pass sorts them into the
// three surface buffers the renderer reads. Files arrive one at a time, so no frame has to do much.
import { load } from '../core/load';
import { Program, Target, type GL, type Uniforms } from './gl';
export interface Sculpture {
  program: string;
  piece: number;
  box: [number, number, number, number];
  range: [number, number];
  persp?: number;
  zScale: number;
  lines: number;
  params?: Uniforms;
}

// Files download together but are decoded one after another: several large pictures at once can exhaust memory.
let turn: Promise<unknown> = Promise.resolve();
export async function picture(url: string | undefined): Promise<ImageBitmap> {
  if (!url) throw new Error('A sculpture has not been carved yet. Open tools/bake/ on the dev server.');
  const r = await load(url);
  const blob = await r.blob(),
    decode = () => createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const mine = turn.then(decode).catch(decode);
  turn = mine.catch(() => {});
  return mine;
}
export class Carvings {
  private made = new Map<string, Target>();
  private asked = new Map<string, { img?: ImageBitmap; error?: Error }>();
  constructor(
    private gl: GL,
    private unpack: Program,
    private urls: Record<string, string>,
  ) {}
  get(name: string) {
    return this.made.get(name)!;
  }
  /** Asks for these sculptures and unpacks at most one per call. Returns 0..1. Throws if a file cannot be loaded. */
  want(names: string[], vao: WebGLVertexArrayObject): number {
    let ready = 0,
      worked = false;
    for (const n of names) {
      if (this.made.has(n)) {
        ready++;
        continue;
      }
      const a = this.asked.get(n);
      if (a?.error) {
        this.asked.delete(n);
        throw a.error;
      }
      if (!a) {
        const slot: { img?: ImageBitmap; error?: Error } = {};
        this.asked.set(n, slot);
        picture(this.urls[n]).then(
          i => {
            slot.img = i;
          },
          e => {
            slot.error = e;
          },
        );
      } else if (a.img && !worked) {
        this.make(n, a.img, vao);
        this.asked.delete(n);
        worked = true;
        ready++;
      }
    }
    return ready / names.length;
  }
  /** Frees every sculpture not in the list. */
  keep(names: string[]) {
    for (const [n, t] of this.made)
      if (!names.includes(n)) {
        t.dispose();
        this.made.delete(n);
      }
  }
  private make(name: string, img: ImageBitmap, vao: WebGLVertexArrayObject) {
    const { gl } = this,
      tex = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, img.width, img.height);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    const t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8]).size(img.width / 2, img.height / 2).bind();
    img.close();
    gl.disable(gl.BLEND);
    gl.bindVertexArray(vao);
    this.unpack.use({ uP: tex, uSize: t.res });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.deleteTexture(tex);
    this.made.set(name, t);
  }
}
