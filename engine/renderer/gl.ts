// Small WebGL 2 helpers. No game knowledge lives here.
export type GL = WebGL2RenderingContext;
export type Uniforms = Record<string, WebGLTexture | Float32Array | number[] | number | null | undefined>;

/** Browsers do this after the graphics card has stopped a few times. It lasts until they are restarted. */
export const BLOCKED = 'The browser has switched off the graphics card for this page.';
export function createGL(canvas: HTMLCanvasElement): GL {
  let why = '';
  const heard = (e: Event) => {
    why = (e as WebGLContextEvent).statusMessage || why;
  };
  canvas.addEventListener('webglcontextcreationerror', heard);
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
  canvas.removeEventListener('webglcontextcreationerror', heard);
  if (!gl) {
    console.error('No WebGL 2 context.', why);
    throw new Error(
      typeof WebGL2RenderingContext === 'undefined'
        ? 'This browser has no WebGL 2, which the game needs.'
        : `${BLOCKED} Close every window of the browser and open it again.${why ? ` It says: ${why.slice(0, 160)}` : ''}`,
    );
  }
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float'))
    throw new Error('This graphics card cannot draw to floating-point textures, which the renderer needs.');
  return gl;
}

export const QUAD_VS = `out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';

export class Program {
  private p: WebGLProgram;
  private v: WebGLShader;
  private f: WebGLShader;
  private info: { key: string; loc: WebGLUniformLocation | null; type: number }[] | null = null;
  constructor(
    private gl: GL,
    private name: string,
    fs: string,
    vs = QUAD_VS,
  ) {
    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, HEAD + src);
      gl.compileShader(s);
      return s;
    };
    this.p = gl.createProgram()!;
    this.v = make(gl.VERTEX_SHADER, vs);
    this.f = make(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(this.p, this.v);
    gl.attachShader(this.p, this.f);
    gl.linkProgram(this.p);
  }
  /** False while the browser is still compiling in the background. Asking never makes the page wait. */
  ready(ext: { COMPLETION_STATUS_KHR: number } | null) {
    return !!this.info || !ext || !!this.gl.getProgramParameter(this.p, ext.COMPLETION_STATUS_KHR);
  }
  /** True once it has drawn. */
  get warmed() {
    return !!this.info;
  }
  /** Finishes the link now and draws with it once, out of sight. Many drivers only build the real thing at the first drawing call, which would otherwise be a stutter in the middle of a fight. */
  warm() {
    if (this.info) return;
    this.finish();
    rehearse(this.gl, this.p, this.f);
  }
  // Checked on first use, so the browser can compile every program in parallel.
  private finish() {
    const { gl, p } = this;
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(
        `${this.name}: ${gl.getShaderInfoLog(this.v) || ''} ${gl.getShaderInfoLog(this.f) || ''} ${gl.getProgramInfoLog(p) || ''}`,
      );
    this.info = Array.from({ length: gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number }, (_, i) => {
      const a = gl.getActiveUniform(p, i)!;
      return { key: a.name.replace('[0]', ''), loc: gl.getUniformLocation(p, a.name), type: a.type };
    });
  }
  use(values: Uniforms) {
    const { gl } = this;
    if (!this.info) this.finish();
    gl.useProgram(this.p);
    let unit = 0;
    for (const { key, loc, type } of this.info!) {
      const x = values[key] as any;
      if (type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, x ?? null);
        gl.uniform1i(loc, unit++);
      } else if (x === undefined) throw new Error(`${this.name}: missing uniform ${key}`);
      else if (type === gl.FLOAT) typeof x === 'number' ? gl.uniform1f(loc, x) : gl.uniform1fv(loc, x);
      else if (type === gl.INT) gl.uniform1i(loc, x);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(loc, x);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(loc, x);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(loc, x);
      else if (type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(loc, false, x);
      else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(loc, false, x);
    }
  }
}

/** Tiny pictures to rehearse on, with one, two and three layers: a shader has to fill every one of them. */
const stages = new WeakMap<GL, Target[]>();
function rehearse(gl: GL, p: WebGLProgram, f: WebGLShader) {
  let s = stages.get(gl);
  if (!s) stages.set(gl, (s = [1, 2, 3].map(n => new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8].slice(0, n)))));
  const vao = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null,
    layers = [...String(gl.getShaderSource(f) ?? '').matchAll(/layout\s*\(\s*location\s*=\s*(\d)\s*\)\s*out/g)].reduce(
      (n, m) => Math.max(n, +m[1] + 1),
      1,
    );
  s[layers - 1].size(2, 2).bind();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, null);
  gl.bindVertexArray(null);
  gl.useProgram(p);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(vao);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

// A render target that reallocates only when its size changes.
export class Target {
  w = 0;
  h = 0;
  tex: WebGLTexture[] = [];
  private fb: WebGLFramebuffer;
  private rb: WebGLRenderbuffer | null = null;
  /** How far away everything is, for a target whose depth is kept to be read. */
  depth: WebGLTexture | null = null;
  constructor(
    private gl: GL,
    private formats: number[],
    private deep: boolean | 'kept' = false,
  ) {
    this.fb = gl.createFramebuffer()!;
  }
  size(w: number, h: number): this {
    w = Math.max(2, Math.round(w));
    h = Math.max(2, Math.round(h));
    if (w === this.w && h === this.h) return this;
    const { gl } = this;
    this.dispose(false);
    this.w = w;
    this.h = h;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    this.tex = this.formats.map((f, i) => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, f, w, h);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0);
      return t;
    });
    if (this.deep === 'kept') {
      this.depth = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, this.depth);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depth, 0);
    } else if (this.deep) {
      this.rb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.rb);
    }
    gl.drawBuffers(this.formats.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    this.clear();
    return this;
  }
  bind(): this {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.fb);
    this.gl.viewport(0, 0, this.w, this.h);
    return this;
  }
  /** To copy out of. */
  read() {
    this.gl.bindFramebuffer(this.gl.READ_FRAMEBUFFER, this.fb);
    this.gl.readBuffer(this.gl.COLOR_ATTACHMENT0);
  }
  clear(): this {
    const { gl } = this;
    this.bind();
    this.formats.forEach((_, i) => gl.clearBufferfv(gl.COLOR, i, [0, 0, 0, 0]));
    if (this.deep) gl.clearBufferfv(gl.DEPTH, 0, [1]);
    return this;
  }
  dispose(all = true) {
    this.tex.forEach(t => this.gl.deleteTexture(t));
    this.tex = [];
    if (this.rb) this.gl.deleteRenderbuffer(this.rb);
    this.rb = null;
    if (this.depth) this.gl.deleteTexture(this.depth);
    this.depth = null;
    if (all) this.gl.deleteFramebuffer(this.fb);
  }
  get res(): [number, number] {
    return [this.w, this.h];
  }
}
