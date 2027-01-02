// Development only: paints the fight on the cover. ?scene=1..3, &h= lines drawn, &only= figures by number, &clay= no paint.
import { createGL, Program, Target } from '../../../engine/renderer/gl';
import heroF from '../../../engine/shaders/sculpt/hero.glsl';
import beastF from './beast.glsl';
import wormF from './worm.glsl';
import marchF from './march.glsl';
import lightF from './light.glsl';
import fireF from './fire.glsl';
import paintF from './paint.glsl';
import { solve } from '../../hero/poses';
import { SCENES, type Figure } from './scenes';

const ask = new URLSearchParams(location.search),
  H = +(ask.get('h') ?? 540),
  W = Math.round((H * 16) / 9),
  cv = document.getElementById('c') as HTMLCanvasElement;
cv.width = W;
cv.height = H;
const gl = createGL(cv);
gl.getExtension('EXT_color_buffer_float');
// His body is the game's; only the way he is looked at is new. His surface is taken from there too.
const cut = heroF.indexOf('// What he is made of'),
  body = heroF
    .slice(0, cut)
    .replace(/in vec2 uv;\nlayout[^\n]+\nlayout[^\n]+\nlayout[^\n]+\n/, '')
    .replace(/vec3 nrm\([\s\S]*?\n}\n/, '');
const main = heroF.slice(cut),
  from = main.indexOf('  vec3 a;\n'),
  to = main.indexOf('  a *= mix(0.55');
const heroPart =
  body +
  `vec3 colour(vec3 p, vec3 n, float m, float cav, out float gg, out float ee) {
  float edge = smoothstep(0.05, 0.4, -cav),
    f = fbm3(p * 0.45),
    f2 = fbm3(p * vec3(1.6, 0.6, 1.6));
${main.slice(from, to)}
  gg = m > 3.5 && m < 4.5 ? 1.0 : g;
  ee = e > 0.3 ? 1.0 : 0.0;
  if (m < 4.5 && m > 3.5) ee = 1.0;
  return a;
}
`;
const P = {
  hero: new Program(gl, 'hero', heroPart + marchF),
  beast: new Program(gl, 'beast', beastF),
  worm: new Program(gl, 'worm', wormF),
  light: new Program(gl, 'light', lightF),
  fire: new Program(gl, 'fire', fireF),
  paint: new Program(gl, 'paint', paintF),
};
const vao = gl.createVertexArray()!,
  tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
type M3 = number[];
const mul = (a: M3, b: M3): M3 =>
  [0, 1, 2].flatMap(c => [0, 1, 2].map(r => a[r] * b[c * 3] + a[r + 3] * b[c * 3 + 1] + a[r + 6] * b[c * 3 + 2]));
/** Columns: where x, y and z go. yaw about y, pitch about x, roll about the eye's way. */
export const turn = (yaw: number, pitch: number, roll: number): M3 => {
  const [a, b] = [Math.cos(yaw), Math.sin(yaw)],
    [c, d] = [Math.cos(pitch), Math.sin(pitch)],
    [e, f] = [Math.cos(roll), Math.sin(roll)];
  return mul([e, f, 0, -f, e, 0, 0, 0, 1], mul([1, 0, 0, 0, c, d, 0, -d, c], [a, 0, -b, 0, 1, 0, b, 0, a]));
};
const inv = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const scene = SCENES[+(ask.get('scene') ?? 1) - 1],
  k = +(ask.get('ss') ?? 2),
  G = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8]).size(W * k, H * k);
const hexc = (h: number) => [16, 8, 0].map(s => (((h >> s) & 255) / 255) ** 2);
async function figure(f: Figure) {
  const R = turn(...f.turn),
    all: Record<string, unknown> = {
      uTurn: R,
      uMid: f.mid,
      uPut: [f.at[0], f.at[1], f.high, f.lens],
      uOff: [f.ball, f.layer],
      uAspect: 16 / 9,
      uEps: 0.0009,
      uScale: 1,
      uSeed: f.seed ?? 0,
    };
  let prog = P.beast;
  if (f.kind === 'hero') {
    prog = P.hero;
    const s = solve(f.pose!);
    Object.assign(all, {
      J: s.J,
      M: s.M,
      uRight: [1, 0, 0],
      uUp: [0, 1, 0],
      uAway: [0, 0, 1],
      uLegs: 1,
      uTorso: 1,
      // He is 39 units high and the beasts about 8: he is looked at in theirs.
      uScale: 5,
    });
  } else {
    const b = f.body!;
    if (f.kind === 'worm') prog = P.worm;
    Object.assign(all, {
      B: new Float32Array(b.B.flat()),
      uHeadM: inv(turn(...b.head)),
      uJaw: b.jaw,
      uSkinA: hexc(b.skin[0]),
      uSkinB: hexc(b.skin[1]),
      uHornC: hexc(b.horn),
      uEyeC: hexc(b.eye),
    });
    if (f.kind === 'beast')
      Object.assign(all, {
        W: new Float32Array((b.W ?? Array(14).fill([0, 0, 0, 0])).flat()),
        uChestM: inv(turn(...b.chest)),
        uHead: b.size,
        uBulk: b.bulk,
        uSnout: b.snout,
        uHorn: b.horns,
        uWing: b.W ? 1 : 0,
        uTail: b.tail ? 1 : 0,
        uGaunt: b.gaunt ?? 0,
        uWingC: hexc(b.skin[2] ?? b.skin[0]),
      });
  }
  G.bind();
  gl.enable(gl.SCISSOR_TEST);
  const S = 160,
    px = (v: number) => ((v * 9) / 16 + 0.5) * W * k,
    reach = (f.ball / f.high) * (f.lens / Math.max(0.2, f.lens - f.ball * 0.8)) * 1.02,
    x0 = Math.max(0, px(f.at[0] - reach)),
    x1 = Math.min(W * k, px(f.at[0] + reach)),
    y0 = Math.max(0, (f.at[1] - reach + 0.5) * H * k),
    y1 = Math.min(H * k, (f.at[1] + reach + 0.5) * H * k);
  prog.use(all as never);
  for (let y = Math.floor(y0); y < y1; y += S)
    for (let x = Math.floor(x0); x < x1; x += S) {
      gl.scissor(x, y, S, S);
      tri();
      gl.finish();
    }
  gl.disable(gl.SCISSOR_TEST);
  await new Promise(r => setTimeout(r));
}
gl.bindVertexArray(vao);
G.bind();
gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 1e3]);
gl.clearBufferfv(gl.COLOR, 1, [0, 0, 0, 0]);
gl.clearBufferfv(gl.COLOR, 2, [0, 0, 0, 0]);
const only = ask.get('only')?.split(',').map(Number);
for (const [i, f] of scene.figures.entries())
  if (!only || only.includes(i)) {
    const t = performance.now();
    await figure(f);
    document.getElementById('log')!.textContent += `${i} ${f.kind} ${Math.round(performance.now() - t)} ms\n`;
  }
const lit = new Target(gl, [gl.RGBA16F]).size(W * k, H * k),
  half = [0, 1].map(() => new Target(gl, [gl.RGBA16F]).size(W, H));
// Where his rifle ends in the picture, and which way it points there.
const his = scene.figures.find(f => f.kind === 'hero')!,
  sk = solve(his.pose!),
  end = (far: number) => {
    const o = [0, 1, 2].map(i => (sk.J[12 + i] + sk.M[36 + i] * far + sk.M[40 + i] * 1.9) / 5 - his.mid[i]),
      R = turn(...his.turn),
      v = [0, 1, 2].map(r => R[r] * o[0] + R[r + 3] * o[1] + R[r + 6] * o[2]),
      z = his.lens / (his.lens + v[2]) / his.high;
    return [his.at[0] + v[0] * z, his.at[1] + v[1] * z, v[2] / his.high];
  },
  tip = end(11.2),
  back = end(8);
document.getElementById('log')!.textContent += `muzzle ${tip.map(v => v.toFixed(3)).join(' ')}\n`;
const fl = scene.flashes.map(f => ({
    ...f,
    at: f.at ?? [tip[0], tip[1]],
    z: f.at ? f.z : tip[2],
    way: f.way ?? Math.atan2(tip[1] - back[1], tip[0] - back[0]),
  })),
  pad = <T,>(a: T[], n: number, z: T) => [...a, ...Array<T>(n).fill(z)].slice(0, n).flat() as unknown as number[];
// His shots fly on from there, and grow when they come this way.
const flash = fl[0],
  bolts = [
    ...scene.bolts,
    ...(scene.shots ?? []).map(([from, to, w]) => {
      const at = (d: number) => {
        const q = end(11.2 + d);
        return [q[0], q[1]];
      };
      return { line: [...at(from), ...at(to)], w, c: flash.c };
    }),
  ];
const unit = (v: number[]) => v.map(x => x / Math.hypot(...v)) as [number, number, number];
lit.bind();
P.light.use({
  uA: G.tex[0],
  uB: G.tex[1],
  uC: G.tex[2],
  uRes: [W * k, H * k],
  uScene: scene.sky,
  uHotDir: unit(scene.hotDir),
  uHot: scene.hot,
  uColdDir: unit(scene.coldDir),
  uCold: scene.cold,
  uAmb: scene.amb,
  uMist: scene.mist,
  uFlash: new Float32Array(
    pad(
      fl.map(f => [f.at[0], f.at[1], f.z, f.light]),
      3,
      [0, 0, 0, 0],
    ),
  ),
  uFlashC: new Float32Array(
    pad(
      fl.map(f => f.c),
      3,
      [0, 0, 0],
    ),
  ),
} as never);
tri();
for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) {
  gl.bindTexture(gl.TEXTURE_2D, lit.tex[0]);
  gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
  for (const h of half) {
    gl.bindTexture(gl.TEXTURE_2D, h.tex[0]);
    gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR);
  }
}
half[0].bind();
P.fire.use({
  uA: lit.tex[0],
  uRes: [W, H],
  uMuzzle: new Float32Array(
    pad(
      fl.map(f => [f.at[0], f.at[1], f.way, f.size]),
      3,
      [0, 0, 0, 0],
    ),
  ),
  uMuzzleC: new Float32Array(
    pad(
      fl.map(f => f.c),
      3,
      [0, 0, 0],
    ),
  ),
  uBolt: new Float32Array(
    pad(
      bolts.map(b => b.line),
      6,
      [0, 0, 0, 0],
    ),
  ),
  uBoltC: new Float32Array(
    pad(
      bolts.map(b => b.c),
      6,
      [0, 0, 0],
    ),
  ),
  uBoltW: new Float32Array(
    pad(
      bolts.map(b => b.w),
      6,
      0,
    ),
  ),
  uSpark: scene.spark,
} as never);
tri();
let a = 0;
if (!ask.has('clay'))
  for (const r of [H / 110, H / 190]) {
    half[1 - a].bind();
    P.paint.use({ uA: half[a].tex[0], uRes: [W, H], uR: r, uWhat: 0 } as never);
    tri();
    a = 1 - a;
  }
gl.bindFramebuffer(gl.FRAMEBUFFER, null);
gl.viewport(0, 0, W, H);
P.paint.use({ uA: half[a].tex[0], uRes: [W, H], uR: 1, uWhat: 1 } as never);
tri();
gl.finish();
document.body.dataset.ok = '1';
