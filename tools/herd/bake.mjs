// Draws herd.png and lead.png in /tmp from cow.glsl: four by four poses for the herd, and the same for the one that leads it. Then pack them into the game:
//   node tools/herd/bake.mjs && python3 tools/herd/pack.py
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const S = +(process.argv[2] ?? 256),
  only = process.argv[3]?.split(',').map(Number),
  here = new URL('.', import.meta.url).pathname,
  src = readFileSync(here + 'cow.glsl', 'utf8');
/** step, lifted, down. Eight steps; four as the blade goes up; three as it comes down; one as it is pulled out again. */
export const POSES = [
  ...Array.from({ length: 8 }, (_, i) => [i / 8, 0, 0]),
  [0.25, 0.3, 0],
  [0.25, 0.65, 0],
  [0.25, 0.9, 0],
  [0.25, 1, 0],
  [0.25, 0, 0.3],
  [0.25, 0, 0.65],
  [0.25, 0, 1],
  [0.25, 0.12, 0],
];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const one = async half => {
  const p = await b.newPage();
  p.on('console', m => console.log(m.text()));
  const u = await p.evaluate(
    ([src, S, POSES, half, only]) => {
      const c = document.createElement('canvas');
      c.width = S * 4;
      c.height = S * 4;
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
      gl.viewport(0, 0, S * 4, S * 4);
      POSES.forEach((q, i) => {
        if (only && !only.includes(i)) return;
        const x = (i % 4) * S,
          y = (3 - (i >> 2)) * S;
        gl.uniform2f(U('uAt'), x, y);
        gl.uniform4f(U('uPose'), ...q, half);
        for (let t = 0; t < S; t += 32) {
          gl.scissor(x, y + t, S, Math.min(32, S - t));
          gl.drawArrays(gl.TRIANGLES, 0, 3);
          gl.finish();
        }
      });
      return c.toDataURL('image/png');
    },
    [src, S, POSES, half, only],
  );
  await p.close();
  return Buffer.from(u.split(',')[1], 'base64');
};
const [a, k] = await Promise.all([one(0), one(1)]),
  name = process.argv[4] ?? '/tmp/';
writeFileSync(name + 'herd.png', a);
writeFileSync(name + 'lead.png', k);
await b.close();
