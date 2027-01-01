// Development only. Draws the life icons with heart.glsl and saves them as one row of small pictures, for game/ui/play.css.
// Eight frames of one heartbeat, then five of it breaking; the last one stays when a life is gone.
import frag from './heart.glsl';
const W = 44,
  H = 40,
  BEAT = 8,
  BREAK = 5,
  N = BEAT + BREAK,
  out = document.querySelector('canvas')!,
  src = document.createElement('canvas'),
  gl = src.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false })!;
src.width = W * N;
src.height = H;
out.width = W * N;
out.height = H;
out.style.width = `${W * N * 3}px`;
const p = gl.createProgram()!;
for (const [t, s] of [
  [gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.,0,1);}'],
  [gl.FRAGMENT_SHADER, frag],
] as const) {
  const h = gl.createShader(t)!;
  gl.shaderSource(h, s);
  gl.compileShader(h);
  if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)!);
  gl.attachShader(p, h);
}
gl.linkProgram(p);
gl.useProgram(p);
gl.bindVertexArray(gl.createVertexArray());
gl.enable(gl.SCISSOR_TEST);
const u = (n: string) => gl.getUniformLocation(p, n),
  bump = (f: number, c: number) => Math.exp(-(((f - c) / 0.09) ** 2));
for (let i = 0; i < N; i++) {
  const f = i / BEAT;
  gl.viewport(i * W, 0, W, H);
  gl.scissor(i * W, 0, W, H);
  gl.uniform2f(u('uCell'), W, H);
  gl.uniform2f(u('uAt'), i * W, 0);
  gl.uniform1f(u('uBeat'), i < BEAT ? bump(f, 0.125) + 0.7 * bump(f, 0.375) : 0);
  gl.uniform1f(u('uBreak'), i < BEAT ? 0 : [0.18, 0.45, 0.7, 0.9, 1][i - BEAT]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
// A dark edge, one pixel wide, so it reads on any background. Then few steps of each colour, dithered, like everything else in the game.
const c = out.getContext('2d')!;
c.drawImage(src, 0, 0);
const img = c.getImageData(0, 0, W * N, H),
  d = img.data,
  was = d.slice(),
  on = (x: number, y: number, cell: number) =>
    x >= cell * W && x < cell * W + W && y >= 0 && y < H && was[(y * W * N + x) * 4 + 3] > 0,
  M = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
for (let y = 0; y < H; y++)
  for (let x = 0; x < W * N; x++) {
    const i = (y * W * N + x) * 4,
      k = Math.floor(x / W);
    if (on(x, y, k)) {
      const q = (M[(y % 4) * 4 + (x % 4)] / 16 - 0.5) * 14;
      for (let j = 0; j < 3; j++) d[i + j] = Math.max(0, Math.min(255, Math.round((was[i + j] + q) / 15) * 15));
    } else if (on(x - 1, y, k) || on(x + 1, y, k) || on(x, y - 1, k) || on(x, y + 1, k)) {
      d[i] = 6;
      d[i + 1] = 4;
      d[i + 2] = 9;
      d[i + 3] = 255;
    }
  }
c.putImageData(img, 0, 0);
const log = document.getElementById('log')!;
out.toBlob(
  async b => {
    const r = await fetch('/__carving/hearts', { method: 'POST', body: b });
    log.textContent = `${await r.text()}, ${b!.size} bytes. Done.`;
    document.body.dataset.ok = '1';
  },
  'image/webp',
  1,
);
