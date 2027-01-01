// Draws the ghosts' sixteen poses each from ghosts.glsl into a PNG: red how bright a dot there is, green which part (1 body, 2 hollow, 3 hurts, 4 can be hurt), blue how much it faces us. Then into the game:
//   node tools/ghosts/bake.mjs /tmp/ghosts.png && python3 -c "from PIL import Image;Image.open('/tmp/ghosts.png').save('assets/ghosts/ghosts.webp',lossless=True,method=6)"
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = 128,
  src = readFileSync(new URL('ghosts.glsl', import.meta.url), 'utf8');
/** time, how far it strikes: eight of drifting, five as it strikes, three while it holds. */
const POSES = [
  ...Array.from({ length: 8 }, (_, i) => [i / 8, 0]),
  [0.25, 0.2],
  [0.25, 0.42],
  [0.25, 0.64],
  [0.25, 0.84],
  [0.25, 1],
  [0.35, 1],
  [0.5, 0.96],
  [0.65, 1],
];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }),
  p = await b.newPage();
p.on('console', m => /Driver/.test(m.text()) || console.log(m.text()));
const u = await p.evaluate(
  ([src, S, POSES]) => {
    const W = S * 8,
      c = document.createElement('canvas');
    c.width = W;
    c.height = S * 12;
    const gl = c.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
        antialias: false,
      }),
      sh = (t, s) => {
        const x = gl.createShader(t);
        gl.shaderSource(x, s);
        gl.compileShader(x);
        if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(x));
        return x;
      },
      pr = gl.createProgram();
    gl.attachShader(
      pr,
      sh(
        gl.VERTEX_SHADER,
        '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}',
      ),
    );
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, src));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const U = n => gl.getUniformLocation(pr, n);
    gl.uniform2f(U('uCell'), S, S);
    gl.enable(gl.SCISSOR_TEST);
    gl.viewport(0, 0, W, S * 12);
    for (let who = 0; who < 6; who++)
      POSES.forEach(([t, a], i) => {
        const x = ((who & 1) * 4 + (i % 4)) * S,
          y = S * 12 - ((who >> 1) * 4 + (i >> 2) + 1) * S;
        gl.uniform2f(U('uAt'), x, y);
        gl.uniform1i(U('uWho'), who);
        gl.uniform4f(U('uPose'), t, a, 1, 0);
        for (let k = 0; k < S; k += 32) {
          gl.scissor(x, y + k, S, 32);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.finish();
        }
      });
    return c.toDataURL('image/png');
  },
  [src, S, POSES],
);
writeFileSync(process.argv[2], Buffer.from(u.split(',')[1], 'base64'));
await b.close();
