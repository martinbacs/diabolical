// Damage painted on a sculpture. The game writes how deep each spot is torn; the graphics card gets it again only when it changed.
import type { GL } from './gl';
/** data: size x size, lowest row first, 0 whole to 255 gone. Raise version after a change. */
export interface Wound {
  data: Uint8Array;
  size: number;
  version: number;
  /** Stripped to pale bone and no deeper. */
  bare?: boolean;
}
/** One ring running through the picture. radius and push (how far it moves things) in stage units. */
export interface Wave {
  x: number;
  y: number;
  radius: number;
  push: number;
}
export class WoundMaps {
  private made = new Map<Wound, { tex: WebGLTexture; version: number; used: number }>();
  private frame = 0;
  constructor(private gl: GL) {}
  get(w: Wound): WebGLTexture {
    const { gl } = this;
    let m = this.made.get(w);
    gl.activeTexture(gl.TEXTURE0);
    if (!m) {
      m = { tex: gl.createTexture()!, version: -1, used: 0 };
      this.made.set(w, m);
      gl.bindTexture(gl.TEXTURE_2D, m.tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, w.size, w.size);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    }
    if (m.version !== w.version) {
      gl.bindTexture(gl.TEXTURE_2D, m.tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w.size, w.size, gl.RED, gl.UNSIGNED_BYTE, w.data);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      m.version = w.version;
    }
    m.used = this.frame;
    return m.tex;
  }
  /** Once per frame. Lets go of maps nothing has drawn for a while. */
  tidy() {
    this.frame++;
    for (const [w, m] of this.made)
      if (this.frame - m.used > 300) {
        this.gl.deleteTexture(m.tex);
        this.made.delete(w);
      }
  }
}
