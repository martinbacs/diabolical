// Development only: carves the figures on the start screen's picture, one layer each.
import { createGL, Program, Target } from '../../engine/renderer/gl';
import { Carvings } from '../../engine/renderer/Carvings';
import { Deep, type Mesh } from '../../engine/renderer/Deep';
import { DEFAULTS } from '../../engine/renderer/settings';
import unpackF from '../../engine/shaders/passes/unpack.glsl';
import spiderV from '../../engine/shaders/passes/spider.vert.glsl';
import heroF from '../../engine/shaders/sculpt/hero.glsl';
import spiderF from './spider.glsl';
import { FILES as SHAPES } from '../../game/carvings';
import * as G from '../../game/colossus/giant';
import { Camera, add, cross, dot, sub, unit, type V3 } from '../../game/colossus/space';
import { FILES as SPIDER } from '../../game/swarm/boss/body';
import { REST, solve, type Pose } from '../hero/poses';
import { Cover } from '../../game/ui/cover/Cover';
import { letters } from './title';

const gl = createGL(document.createElement('canvas'));
gl.getExtension('EXT_color_buffer_float');
const vao = gl.createVertexArray()!,
  deep = new Deep(gl),
  carvings = new Carvings(gl, new Program(gl, 'unpack', unpackF), SHAPES),
  spider = new Program(gl, 'spider', spiderF, spiderV),
  hero = new Program(gl, 'hero', heroF);
const ready = async () => {
  while (carvings.want(['hide'], vao) < 1) await new Promise(r => setTimeout(r, 10));
  while (deep.want({ ...G.FILES, ...SPIDER }, null, carvings) < 1) await new Promise(r => setTimeout(r, 2));
};
export interface Layer {
  w: number;
  h: number;
  a: Float32Array;
  b: Uint8Array;
  c: Uint8Array;
}
const read = (t: Target): Layer => {
  const { w, h } = t,
    a = new Float32Array(w * h * 4),
    b = new Uint8Array(w * h * 4),
    d = new Uint8Array(w * h * 4);
  t.bind();
  gl.readBuffer(gl.COLOR_ATTACHMENT0);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a);
  gl.readBuffer(gl.COLOR_ATTACHMENT1);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b);
  gl.readBuffer(gl.COLOR_ATTACHMENT2);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, d);
  return { w, h, a, b, c: d };
};
interface View {
  at: V3;
  half: number;
  yaw?: number;
  pitch?: number;
  roll?: number;
  w: number;
  h: number;
}
const camera = (v: View) => {
  const cam = new Camera();
  cam.aim(
    { p: v.at, t: [1, 0, 0], u: [0, 1, 0], n: [0, 0, 1] },
    { half: v.half, x: 0, y: 0, yaw: v.yaw ?? 0, pitch: v.pitch ?? 0, roll: v.roll ?? 0 },
    v.w / v.h,
  );
  return cam;
};
export function giant(meshes: Mesh[], v: View): Layer {
  const cam = camera(v),
    t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8], true).size(v.w, v.h);
  t.clear();
  const s = { ...G.scene(cam, meshes, 0.15), fog: [-1e6, -2e6] as [number, number] };
  deep.draw(s, t, 3, { ...DEFAULTS, worldRes: v.h, inner: 1, neat: 0 }, v.w / v.h, 108);
  const l = read(t);
  return l;
}
export interface Part {
  mesh: string;
  model: ArrayLike<number>;
  seed?: number;
}
export function beast(parts: Part[], v: View): Layer {
  const cam = camera(v),
    t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8], true).size(v.w, v.h);
  t.clear();
  gl.enable(gl.DEPTH_TEST);
  for (const p of parts) {
    const m = deep.loaded(p.mesh)!;
    spider.use({
      uModel: p.model as Float32Array,
      uPV: cam.pv,
      uLo: m.lo,
      uSize: m.size,
      uEye: cam.eye,
      uBack: cam.back,
      uRight: cam.right,
      uUp: cam.up,
      uSeed: p.seed ?? 0,
    });
    gl.bindVertexArray(m.vao);
    gl.drawElements(
      gl.TRIANGLES,
      m.parts.reduce((n, q) => n + q.n, 0),
      m.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT,
      0,
    );
  }
  gl.disable(gl.DEPTH_TEST);
  return read(t);
}
export function man(p: Pose, box: [number, number, number, number], w: number, h: number): Layer {
  const t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8]).size(w, h).bind(),
    s = solve(p);
  gl.bindVertexArray(vao);
  gl.enable(gl.SCISSOR_TEST);
  for (let y = 0; y < h; y += 128)
    for (let x = 0; x < w; x += 128) {
      gl.scissor(x, y, 128, 128);
      hero.use({
        J: s.J,
        M: s.M,
        uBox: box,
        uRight: p.view?.[0] ?? [1, 0, 0],
        uUp: p.view?.[1] ?? [0, 1, 0],
        uAway: p.view?.[2] ?? [0, 0, 1],
        uDeep: 1,
        uLegs: 1,
        uTorso: 1,
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
    }
  gl.disable(gl.SCISSOR_TEST);
  return read(t);
}

/** The picture, in the cover's own pixels: 960 by 540 and some room around it for what moves. */
const W = 1040,
  H = 585,
  /** Samples across one of its pixels. */
  SS = 2;
const big = { w: W * SS, h: H * SS };
/** What the camera must look at, so that this point of the world is found px, py from the middle of the picture. */
const from = (half: number, px: number, py: number, [x, y, z]: V3): V3 => [
  x - (px * half) / (H / 2),
  y - (py * half) / (H / 2),
  z,
];
type Bytes = Uint8ClampedArray;
/** Three opaque pictures side by side: which way it faces and its hollows; its colour; its fire, its gloss and how much of the pixel it fills. An eye has a gloss of 1, nothing else has. The third is saved apart and without loss, because its edges must stay clean. */
function pack(l: Layer): ImageData {
  const d = new ImageData(W * 3, H),
    put = (x: number, y: number, k: number, r: number, g: number, b: number) =>
      (d.data as Bytes).set([r, g, b, 255], ((H - 1 - y) * W * 3 + k * W + x) * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const q = Array<number>(9).fill(0);
      let n = 0,
        eye = 0;
      for (let j = 0; j < SS; j++)
        for (let i = 0; i < SS; i++) {
          const o = ((y * SS + j) * l.w + x * SS + i) * 4;
          if (l.a[o + 3] < 0.5) continue;
          n++;
          q[0] += l.a[o];
          q[1] += l.a[o + 1];
          q[2] += l.c[o + 1];
          for (let c = 0; c < 4; c++) q[3 + c] += l.b[o + c];
          q[7] += l.c[o];
          if (l.c[o + 2] === 223) eye++;
        }
      const k = Math.max(1, n);
      put(x, y, 0, 128 + (q[0] / k) * 127, 128 + (q[1] / k) * 127, q[2] / k);
      put(x, y, 1, q[3] / k, q[4] / k, q[5] / k);
      put(
        x,
        y,
        2,
        Math.round(q[7] / k / 8) * 8,
        eye * 2 > n ? 255 : Math.round(Math.min(200, q[6] / k) / 16) * 16,
        (n / (SS * SS)) * 255,
      );
    }
  // Bare pixels beside a figure take its look over, or its edge would be mixed with nothing.
  for (let turn = 0; turn < 6; turn++) {
    const was = new Uint8ClampedArray(d.data),
      full = (x: number, y: number) => was[(y * W * 3 + 2 * W + x) * 4 + 2] > 0 || was[(y * W * 3 + x) * 4 + 3] === 254;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        if (full(x, y)) continue;
        const near = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].find(([i, j]) => full(x + i, y + j));
        if (!near) continue;
        const a = (y * W * 3 + x) * 4,
          b = ((y + near[1]) * W * 3 + x + near[0]) * 4;
        for (let k = 0; k < 2; k++) for (let c = 0; c < 3; c++) d.data[a + k * W * 4 + c] = was[b + k * W * 4 + c];
        d.data[a + 3] = 254;
      }
  }
  for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255;
  return d;
}
async function save(name: string, d: ImageData) {
  const w = d.width / 3;
  for (const [end, from, wide, quality] of [
    ['', 0, 2, 0.9],
    ['-mask', 2, 1, 1],
  ] as const) {
    const cv = new OffscreenCanvas(w * wide, d.height);
    cv.getContext('2d')!.putImageData(d, -from * w, 0);
    const blob = await cv.convertToBlob({ type: 'image/webp', quality }),
      r = await fetch(`/__cover/${name}${end}`, { method: 'POST', body: blob });
    if (!r.ok) throw new Error(await r.text());
    document.getElementById('log')!.textContent += `${name}${end}: ${Math.round(blob.size / 1000)} KB\n`;
  }
}
const LONG = { upper: 67, lower: 61, blade: 45 };
/** One bone of the spider from a to b, its outside towards out. */
function bone(mesh: keyof typeof LONG, a: V3, b: V3, out: V3, seed: number): Part {
  const y = unit(sub(b, a)),
    z = unit(add(out, y, -dot(out, y))),
    x = cross(y, z),
    l = Math.hypot(...sub(b, a)) / LONG[mesh];
  return { mesh: `spider-${mesh}`, model: G.place(a, x, y, z, [1, l, 1]), seed };
}
/** The spider, half risen. legs: knee, ankle and point, the right side first, from the front to the back. */
function rearing(tilt: number, up: number, legs: [V3, V3, V3][]): Part[] {
  const c = Math.cos(tilt),
    s = Math.sin(tilt),
    spot = (x: number, y: number, z: number): V3 => [x, up + c * y + s * z, c * z - s * y],
    ring = 1.02 + tilt,
    turned = (a: number): [V3, V3, V3] => [
      [1, 0, 0],
      [0, Math.cos(a), -Math.sin(a)],
      [0, Math.sin(a), Math.cos(a)],
    ];
  const o: Part[] = [
    { mesh: 'spider-body', model: G.place([0, up, 0], ...turned(tilt)) },
    { mesh: 'spider-ring', model: G.place(spot(0, 40, -26), ...turned(ring)) },
  ];
  legs.forEach(([knee, ankle, foot], i) => {
    const k = i % 4,
      hip = spot((i < 4 ? 1 : -1) * [19, 25, 25, 18][k], 2, [20, 7, -10, -24][k]),
      out = unit(add(unit(sub(knee, hip)), unit(sub(knee, ankle))));
    o.push(
      bone('upper', hip, knee, out, i + 1),
      bone('lower', knee, ankle, out, i + 9),
      bone('blade', ankle, foot, out, i + 17),
    );
  });
  return o;
}
const HEAD: G.Head = { yaw: -0.38, pitch: -0.02, roll: -0.05, jaw: 1.05, eyes: [1, 1, 1] };
/** The hill he stands on: the skulls of what he was sent to clear away. */
function hill(): Mesh[] {
  let q = 7;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647,
    o: Mesh[] = [];
  for (let row = 0; row < 7; row++)
    for (let i = 0; i < 15; i++) {
      const x = (i - 7) * 19 + (row % 2) * 9.5 + (r() - 0.5) * 8,
        // The top row is the one he stands on; each one before it lies lower and nearer.
        z = -6 + row * 9,
        y = 46 * Math.exp(-((x / 92) ** 2)) - row * 11 - 12 + (r() - 0.5) * 4,
        /* The snout is its x. They look out of the picture, each a little elsewhere. */
        a = -Math.PI / 2 + (r() - 0.5) * 1.7,
        b = (r() - 0.5) * 0.8,
        c = (r() - 0.2) * 0.7,
        k = 1.55 + r() * 0.7,
        m = ([X, Y, Z]: V3): V3 => {
          [Y, Z] = [Y * Math.cos(b) - Z * Math.sin(b), Y * Math.sin(b) + Z * Math.cos(b)];
          [X, Y] = [X * Math.cos(c) - Y * Math.sin(c), X * Math.sin(c) + Y * Math.cos(c)];
          return [X * Math.cos(a) + Z * Math.sin(a), Y, Z * Math.cos(a) - X * Math.sin(a)];
        },
        put = (mesh: string, at: V3, X: V3, Y: V3, Z: V3, size: number) =>
          o.push({
            mesh,
            model: G.place(add([x, y, z], m(at), k), m(X), m(Y), m(Z), [size, size, size]),
            tile: 40,
          });
      put(r() < 0.75 ? 'p-skull' : 'p-snout', [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], k);
      if (row && r() < 0.5) {
        const long = (k * (5 + 5 * r())) / deep.loaded('p-horn')!.size[1];
        for (const e of [-1, 1]) put('p-horn', [-1, 5, 4 * e], [0, 0, e], unit([-0.2, 1, 0.75 * e]), [1, 0, 0], long);
      }
    }
  return o;
}
const LAYERS: Record<string, () => Layer> = {
  /** Its lower jaw alone, so that it can move. */
  jaw: () => face(['jaw', 'tusks']),
  giant: () => face(['skull', 'fangs', 'ball', 'lid']),
  /** Its eyes without the lids: they turn after the pointer. */
  eyes: () => face(['ball']),
  spider: () => {
    const half = 185,
      side = (e: number): [V3, V3, V3][] => [
        [
          [e * 60, 125, 32],
          [e * 94, 169, 64],
          [e > 0 ? 58 : -74, e > 0 ? 168 : 128, 102],
        ],
        [
          [e * 84, 92, 24],
          [e * 124, 62, 42],
          [e * 125, 18, 53],
        ],
        [
          [e * 92, 84, -14],
          [e * 136, 44, -10],
          [e * 146, 0, -6],
        ],
        [
          [e * 66, 88, -50],
          [e * 100, 44, -74],
          [e * 108, 0, -80],
        ],
      ];
    return beast(rearing(0.16, 70, [...side(1), ...side(-1)]), {
      at: from(half, 335, -92, [0, 80, 0]),
      half,
      yaw: 0.6,
      pitch: 0.02,
      ...big,
    });
  },
  hill: () => giant(hill(), { at: from(100, -70, -198, [0, 40, 0]), half: 100, pitch: 0.18, ...big }),
  hero: () => {
    const a = -0.6,
      b = 0.1,
      u = 0.158,
      [s, c] = [Math.sin(a), Math.cos(a)],
      pose: Pose = {
        ...REST,
        aim: 0.5,
        footN: [-10.5, 2.75, 0],
        footF: [10.5, 4.6, 0.12],
        hip: [-0.5, 17],
        spread: 3.6,
        lean: -0.02,
        open: 1,
        view: [
          [c, 0, -s],
          [s * Math.sin(b), Math.cos(b), c * Math.sin(b)],
          [s * Math.cos(b), -Math.sin(b), c * Math.cos(b)],
        ],
      };
    return man(pose, [70 * u, 20 + 75 * u, (W / 2) * u, (H / 2) * u], big.w, big.h);
  },
};
function face(meshes: string[]): Layer {
  const half = 635;
  return giant(
    G.head(HEAD).filter(m => meshes.includes(m.mesh)),
    { at: from(half, 205, 8, [0, 5290, 420]), half, pitch: -0.12, ...big },
  );
}
const only = new URLSearchParams(location.search).get('run');
if (only !== null) {
  await ready();
  for (const [name, make] of Object.entries(LAYERS))
    if (!only || only.split(',').includes(name)) await save(name, pack(make()));
  if (!only || only.split(',').includes('title')) await save('title', letters());
  // The two pictures that stand in for it, taken from the real thing.
  if (!only || only.split(',').includes('stills')) {
    const cv = document.createElement('canvas');
    cv.width = 1280;
    cv.height = 720;
    const c = new Cover(cv);
    await c.ready();
    for (const [name, m] of [
      ['asleep', { t: 0, woke: -1 }],
      ['awake', { t: 5, woke: 9 }],
    ] as const) {
      c.draw(m);
      const blob = await new Promise<Blob>(r => cv.toBlob(b => r(b!), 'image/webp', 0.9)),
        r = await fetch(`/__cover/${name}`, { method: 'POST', body: blob });
      if (!r.ok) throw new Error(await r.text());
    }
  }
  document.body.dataset.ok = '1';
}

/** For looking at shapes while changing the picture. */
if (only === null) {
  await ready();
  document.body.dataset.ok = '1';
}
