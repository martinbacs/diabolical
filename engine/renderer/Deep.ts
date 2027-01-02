// Real 3D scenery: carved meshes seen by a free camera, drawn into the same surface buffers as every other place, so the same light, air and pixels apply.
import { load } from '../core/load';
import { Program, Target, type GL } from './gl';
import type { Carvings } from './Carvings';
import type { Look } from './settings';
import meshV from '../shaders/passes/mesh.vert.glsl';
import meshF from '../shaders/passes/mesh.frag.glsl';
import pixelF from '../shaders/passes/pixel.glsl';
/** model: where it stands, column by column. bend: see mesh.vert.glsl. heat: how much each of three eyes and the furnace burn; an eye under 0 has burst. tile: size of the skin's pattern. pale: 1 is a thing that is not real yet, ash-coloured and cold; under 0 its fire lies under a black crust. */
export interface Mesh {
  /** A living vessel along x, 0 to 1000. lumps: where two of them are; wide: how long one is; swell: how much it widens; sag and writhe: how far it leaves the straight line, across it; phase; lit: how much its fire shows, 0..1. */
  vein?: {
    lumps: [number, number];
    wide: number;
    swell: number;
    sag: number;
    writhe: number;
    phase: number;
    lit: number;
  };
  mesh: string;
  /** The dead in its skin that move just now, at most six: see dead.glsl. */
  dead?: { at: Float32Array; clench: Float32Array };
  model: ArrayLike<number>;
  bend?: [number, number, number, number];
  heat?: [number, number, number, number];
  tile?: number;
  dim?: number;
  /** 0 nothing decided, 1 real. Under 1 it is a cloud of dots, see psi.glsl. */
  solid?: number;
  /** How far apart it is in several places at once while it isn't settled, in world units. */
  spread?: [number, number, number];
  /** It is coming apart, not settling: no burning edge. */
  /** Only a hint of an unsettled thing, 0..1: slices of it, lit by the crests of its wave. */
  hint?: number;
  fades?: boolean;
  pale?: number;
  /** 1: a small creature with clean colours of its own instead of the giant's. */
  own?: number;
  /** How hot its bones burn, for the part of a small creature that hurts right now. */
  glow?: number;
  /** The giant's claw: a charred shell with embers in its cracks, how hot; over 1 it is the wet sac in it instead, and how full of light; and from where to where along x its nail goes from stained to clean. */
  char?: number[];
  /** 1: it is where he is and can hurt: calm surface, pale nails, a cold edge. */
  keen?: number;
  /** 1: part of the boss, for what happens to him between his phases. */
  boss?: number;
  /** It has burnt away round this point of its own space, so far out; under 0 only what lies inside that is left. */
  cut?: [number, number, number, number];
  /** Only the half on this side of its middle is left: -1 or 1. */
  half?: number;
  /** Part of a boss that can be hurt somewhere: up to three balls in the world where he is raw flesh. Everywhere else he turns cold, by so much, 0..1. cord: how thick the flesh is corded, in the mesh's own units. */
  quick?: {
    at: [number, number, number, number][];
    cold: number;
    cord: number;
    /** 0..1: the light of the place is red and strong, so he is darker and his flesh browner to still look like flesh there. */
    red?: number;
  };
}
/** pv: world to picture. turn: the camera's right, up and back. far: from the eye to what it looks at; unit: stage units per world unit there. lens: tangent of half the view's height. fog: clouds begin and close, as heights. */
export interface Scene {
  meshes: Mesh[];
  /** The shaft he flies through: seen under its own still light. */
  shaft?: boolean;
  /** Shadows on the ground of what comes down, at most four: where, and how dark. reach: how wide. up: away from the ground. light: how much the sky lights the ground beside them. */
  casts?: {
    at: number[];
    reach: number;
    up: number[];
    light: number;
  };
  pv: Float32Array;
  turn: number[];
  eye: number[];
  far: number;
  unit: number;
  lens: number;
  sun: number[];
  sunSize: number;
  /** The black sun as an eye: how far it has opened (over 1 only its pupil grows), and how much it burns. */
  look?: [number, number];
  fog: [number, number];
  eyes: number[];
  /** Inside the black sun instead of under the sky. k: how deep, 0..1; travel: how far he has fallen, in world units; roll: turns everything, in radians. */
  trip?: {
    k: number;
    travel: number;
    roll: number;
    seed: number;
  };
  /** A place where nothing is settled until it is looked at. gaze: the point looked at, in the world; reach: how far the look goes; open: the great eye in the sky, 0 shut, 1 wide. */
  unseen?: {
    gaze: [number, number, number];
    reach: number;
    open: number;
    /** 1: hardly anything of the sky is left. */
    dark?: number;
  };
}
export interface Loaded extends Box {
  vao: WebGLVertexArrayObject;
  big: boolean;
  /** length of a face's side */
  cell: number;
  parts: (Box & { from: number; n: number })[];
}
/** Undoes tools/colossus/mesh.ts: gzip, then differences, then planes. */
async function unpacked(url: string): Promise<Uint8Array> {
  const r = await load(url),
    raw = new Uint8Array(await r.arrayBuffer());
  return raw[0] === 31 && raw[1] === 139
    ? new Uint8Array(
        await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
      )
    : raw;
}
export interface Box {
  lo: number[];
  size: number[];
}
const wind = (z: number) => [
  Math.sin(z * 0.00115) * 330 + Math.sin(z * 0.0031 + 1) * 70,
  Math.cos(z * 0.00093 + 0.6) * 300 + Math.sin(z * 0.0027) * 80,
];
/** Where a point of a mesh ends up in the world. The same sums are in mesh.vert.glsl. */
function placed(m: Mesh, x: number, y: number, z: number): [number, number, number] {
  const M = m.model,
    [bend, A, B, C] = m.bend ?? [0, 0, 0, 0];
  if (bend === 1 && x > A) {
    const l = Math.min(x - A, B),
      a = (C * l) / B,
      o = Math.max(0, x - A - B),
      s = Math.sin(a),
      c = Math.cos(a),
      flat = Math.abs(a) < 1e-3,
      u = flat ? l : (l * s) / a,
      v = flat ? l * a * 0.5 : (l * (1 - c)) / a;
    x = A + u + c * o - s * y;
    y = v + s * o + c * y;
  }
  if (bend === 4) x *= A;
  let X = M[0] * x + M[4] * y + M[8] * z + M[12],
    Y = M[1] * x + M[5] * y + M[9] * z + M[13],
    Z = M[2] * x + M[6] * y + M[10] * z + M[14];
  if (bend === 2) {
    const q = X / A,
      r = A + Z;
    X = Math.sin(q) * r + B;
    Z = Math.cos(q) * r + C;
  }
  if (bend === 3) {
    const a = wind(A),
      b = wind(A + 1),
      w = wind(A - Z),
      d = -Z;
    X += w[0] - a[0] - (b[0] - a[0]) * d;
    Y += w[1] - a[1] - (b[1] - a[1]) * d;
  }
  return [X, Y, Z];
}
/** How near a box of a mesh comes to the eye, or null when it lies wholly beside the picture. A box that bends is asked at more points and with some room around it. */
export function sight(m: Mesh, g: Box, pv: ArrayLike<number>): number | null {
  const bent = (m.bend?.[0] ?? 0) !== 0 || !!m.vein,
    n = bent ? 2 : 1,
    room = m.vein ? 0.5 : bent ? 0.06 : 0;
  let out = 63,
    near = Infinity;
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++)
      for (let k = 0; k <= n; k++) {
        const at = (a: number, q: number) => g.lo[a] + g.size[a] * ((q / n) * (1 + 2 * room) - room),
          [x, y, z] = placed(m, at(0, i), at(1, j), at(2, k));
        const X = pv[0] * x + pv[4] * y + pv[8] * z + pv[12],
          Y = pv[1] * x + pv[5] * y + pv[9] * z + pv[13],
          F = pv[2] * x + pv[6] * y + pv[10] * z + pv[14],
          W = pv[3] * x + pv[7] * y + pv[11] * z + pv[15];
        out &=
          (X < -W ? 1 : 0) |
          (X > W ? 2 : 0) |
          (Y < -W ? 4 : 0) |
          (Y > W ? 8 : 0) |
          (F < -W ? 16 : 0) |
          (F > W ? 32 : 0);
        near = Math.min(near, W);
      }
  return out ? null : Math.max(0, near);
}
/** tools/colossus/mesh.ts writes the faces in neighbourhoods, made by halving again and again; the same halving finds them back. Returns where each begins, and the end. */
export function parcels(count: number, most = 5000): number[] {
  const out: number[] = [],
    cut = (a: number, n: number) => {
      if (n <= most) {
        out.push(a);
        return;
      }
      const h = n >> 1;
      cut(a, h);
      cut(a + h, n - h);
    };
  cut(0, count);
  out.push(count);
  return out;
}
const NONE = new Float32Array(16),
  OFF = [0, 0, 0, 0],
  ASLEEP = { at: new Float32Array(24), clench: new Float32Array(6) },
  WHOLE = new Float32Array(12),
  NO = [0, 1, 0];
/** A copy of a mesh for far away has this after its name. */
const FAR = '-far';
/** How many lines of the picture's grid a face of the far copy may span: stiff, arm, ring, throat. The ring's far side is behind the head, and the haze of the throat hides more. */
const ROUGH = [1.3, 1.3, 2.2, 4, 1.3, 1.3];
export class Deep {
  private mesh: Program;
  private ghost: Program | null = null;
  private pixel: Program;
  /** Kept by file, not by name: two zones may each have an 'arm'. */
  private made = new Map<string, Loaded>();
  /** The files of the place that is shown, by name. */
  private files: Record<string, string> = {};
  private asked = new Map<string, { data?: Uint8Array; error?: Error }>();
  private hide: WebGLTexture[] = [];
  private t: Target;
  constructor(private gl: GL) {
    this.mesh = new Program(gl, 'mesh', meshF, meshV);
    this.pixel = new Program(gl, 'pixel', pixelF);
    this.t = new Target(gl, [gl.RGBA16F, gl.RGBA8, gl.RGBA8], true);
  }
  /** Draws what is not settled yet. Only made for places that have such things. */
  private unsettled() {
    return (this.ghost ??= new Program(this.gl, 'ghost', '#define GHOST\n' + meshF, '#define GHOST\n' + meshV));
  }
  /** Fetches the meshes and puts at most one on the graphics card per call. Needs the carving 'hide'. Returns 0..1. */
  want(files: Record<string, string>, parallel: any, carvings: Carvings, ghosts = false): number {
    if (ghosts) this.unsettled();
    this.files = files;
    const names = Object.values(files);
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
        const slot: { data?: Uint8Array; error?: Error } = {};
        this.asked.set(n, slot);
        unpacked(n).then(
          d => {
            slot.data = d;
          },
          e => {
            slot.error = e;
          },
        );
      } else if (a.data && !worked) {
        this.build(n, a.data);
        this.asked.delete(n);
        worked = true;
        ready++;
      }
    }
    if (ready < names.length) return ready / (names.length + 2);
    if (!this.hide.length) {
      this.skin(carvings.get('hide'));
      return 0.95;
    }
    const p = [this.mesh, this.pixel, ...(this.ghost ? [this.ghost] : [])];
    if (!p.every(q => q.ready(parallel))) return 0.97;
    p.forEach(q => q.warm());
    return 1;
  }
  /** The giant's skin: shape, colour, and what lies under it. It repeats. */
  get skins(): WebGLTexture[] {
    return this.hide;
  }
  /** A mesh of the place that is shown. */
  loaded(name: string): Loaded | undefined {
    return this.made.get(this.files[name]);
  }
  private build(file: string, b: Uint8Array) {
    const { gl } = this,
      dv = new DataView(b.buffer, b.byteOffset),
      N = dv.getUint32(0, true),
      Q = dv.getUint32(4, true),
      f = (i: number) => dv.getFloat32(8 + i * 4, true),
      out = new ArrayBuffer(N * 12),
      p = new Uint16Array(out),
      c = new Uint8Array(out);
    let o = 32;
    for (let k = 0; k < 3; k++) {
      let v = 0;
      for (let i = 0; i < N; i++) {
        v = (v + b[o + i] + (b[o + N + i] << 8)) & 65535;
        p[i * 6 + k] = v;
      }
      o += N * 2;
    }
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < N; i++) c[i * 12 + 8 + k] = b[o + i];
      o += N;
    }
    const q = [0, 1, 2, 3].map(k => {
        const a = new Int32Array(Q);
        for (let i = 0; i < Q; i++) {
          const z = (b[o + i] | (b[o + Q + i] << 8) | (b[o + Q * 2 + i] << 16) | (b[o + Q * 3 + i] << 24)) >>> 0;
          a[i] = z & 1 ? -((z + 1) / 2) : z / 2;
        }
        o += Q * 4;
        void k;
        return a;
      }),
      big = N > 65535,
      idx = big ? new Uint32Array(Q * 6) : new Uint16Array(Q * 6),
      lo = [f(0), f(1), f(2)],
      size = [f(3), f(4), f(5)],
      at = (v: number, k: number) => lo[k] + (p[v * 6 + k] / 65535) * size[k];
    let first = 0,
      side = 0;
    for (let i = 0; i < Q; i++) {
      const a = (first += q[0][i]),
        d = a + q[1][i],
        e = d + q[2][i],
        g = e + q[3][i];
      idx.set([a, d, e, a, e, g], i * 6);
      side += Math.hypot(at(a, 0) - at(d, 0), at(a, 1) - at(d, 1), at(a, 2) - at(d, 2));
    }
    const cuts = parcels(Q),
      parts = cuts.slice(1).map((end, c) => {
        const from = cuts[c] * 6,
          l = [65535, 65535, 65535],
          h = [0, 0, 0];
        for (let i = from; i < end * 6; i++) {
          const v = idx[i] * 6;
          for (let k = 0; k < 3; k++) {
            const w = p[v + k];
            if (w < l[k]) l[k] = w;
            if (w > h[k]) h[k] = w;
          }
        }
        return {
          from,
          n: end * 6 - from,
          lo: l.map((v, k) => lo[k] + (v / 65535) * size[k]),
          size: h.map((v, k) => ((v - l[k]) / 65535) * size[k]),
        };
      });
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, out, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.BYTE, true, 12, 8);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, true, 12, 10);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.made.set(file, { vao, big, lo, size, parts, cell: side / Q });
  }
  /** Copies the skin with smaller and smaller versions of itself, so it stays calm from far away. */
  private skin(from: Target) {
    const { gl } = this,
      levels = Math.floor(Math.log2(Math.max(from.w, from.h))) + 1,
      any = gl.getExtension('EXT_texture_filter_anisotropic');
    from.bind();
    this.hide = [gl.RGBA16F, gl.RGBA8, gl.RGBA8].map((f, i) => {
      const t = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, levels, f, from.w, from.h);
      gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, from.w, from.h);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (any) gl.texParameterf(gl.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      return t;
    });
    gl.readBuffer(gl.COLOR_ATTACHMENT0);
  }
  draw(s: Scene, to: Target, T: number, look: Look, asp: number, half: number, blood?: number[]) {
    const { gl, t } = this;
    void asp;
    void half;
    t.size(to.w, to.h).clear();
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    // What is near goes first: it hides the rest, which then costs nothing.
    const seen: { m: Mesh; g: Loaded; near: number; parts: Loaded['parts'] }[] = [],
      view = (m: Mesh, g: Loaded) => {
        let near = Infinity;
        const parts = g.parts.filter(p => {
          const d = sight(m, p, s.pv);
          if (d !== null && d < near) near = d;
          return d !== null;
        });
        return { m, g, near, parts };
      };
    for (const m of s.meshes) {
      const g = this.loaded(m.mesh);
      if (!g || sight(m, g, s.pv) === null) continue;
      const one = view(m, g),
        far = this.loaded(m.mesh + FAR),
        line = (2 * s.lens * one.near) / 360;
      if (one.parts.length) seen.push(far && far.cell < line * ROUGH[m.bend?.[0] ?? 0] ? view(m, far) : one);
    }
    seen.sort((a, b) => a.near - b.near);
    this.drawn = 0;
    for (const { m, g, parts } of seen) {
      // A mirrored copy, like the other hand, turns its faces inside out.
      const o = m.model,
        mirrored =
          o[0] * (o[5] * o[10] - o[6] * o[9]) -
            o[4] * (o[1] * o[10] - o[2] * o[9]) +
            o[8] * (o[1] * o[6] - o[2] * o[5]) <
          0;
      gl.frontFace(mirrored ? gl.CW : gl.CCW);
      gl.bindVertexArray(g.vao);
      const solid = m.solid ?? 1,
        u = {
          uModel: m.model as Float32Array,
          uPV: s.pv,
          uLo: g.lo,
          uSize: g.size,
          uEye: s.eye,
          uBend: m.bend ?? [0, 0, 0, 0],
          uHA: this.hide[0],
          uHB: this.hide[1],
          uHC: this.hide[2],
          uCamera: s.turn,
          uEyes: s.eyes,
          uHeat: m.heat ?? [0, 0, 0, 1],
          uFog: s.fog,
          uT: T,
          uFar: s.far,
          uUnit: s.unit,
          uTile: m.tile ?? 210,
          uDim: m.dim ?? 1,
          uPale: m.pale ?? 0,
          uOwn: m.own ?? 0,
          uGlow: m.glow ?? 0,
          uKeen: m.keen ?? 0,
          uBoss: m.boss ?? 0,
          uChar: m.char ?? OFF,
          uNeat: look.neat ?? 0,
          uCut: m.cut ?? OFF,
          uVein: m.vein ? [...m.vein.lumps, m.vein.wide, m.vein.swell] : OFF,
          uVeinB: m.vein ? [m.vein.sag, m.vein.writhe, m.vein.phase, m.vein.lit] : OFF,
          uSway: T * 1.7,
          uHalf: m.half ?? 0,
          uDead: (m.dead ?? ASLEEP).at,
          uClench: (m.dead ?? ASLEEP).clench,
          uQuick: m.quick ? [...m.quick.at.flat(), ...Array((3 - m.quick.at.length) * 4).fill(0)] : WHOLE,
          uCold: m.quick ? [m.quick.cold, m.quick.cord, m.quick.red ?? 0] : NO,
          uCast: s.casts?.at ?? NONE,
          uCastUp: [...(s.casts?.up ?? [0, 1, 0]), s.casts?.reach ?? 1],
          uCastLight: s.casts?.light ?? 0,
          uBloody: blood ? 1 : 0,
          uBlood: blood ?? [0, 0, 0],
        };
      const parcelsOf = () => {
        for (let i = 0; i < parts.length;) {
          const from = parts[i].from;
          let n = parts[i++].n;
          while (i < parts.length && parts[i].from === from + n) n += parts[i++].n;
          gl.drawElements(gl.TRIANGLES, n, g.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, from * (g.big ? 4 : 2));
          this.drawn += n / 3;
        }
      };
      if (solid >= 1) {
        this.mesh.use(u);
        parcelsOf();
        continue;
      }
      const [x, y, z] = m.spread ?? [11, 3, 0],
        look2 = s.unseen,
        gaze = look2 ? [...look2.gaze, look2.reach] : [m.model[12], m.model[13], m.model[14], 60];
      for (let i = 0; i < (m.hint ? 1 : 3); i++) {
        const a = i * 2.4 + T * 0.7,
          k = i ? 1 : 0;
        this.unsettled().use({
          ...u,
          uSolid: solid,
          uFades: m.fades ? 1 : 0,
          uHint: m.hint ?? 0,
          uTime: T,
          uCell: t.h / look.worldRes,
          uGaze: gaze,
          uCopy: [
            Math.cos(a) * x * k + (i === 1 ? x : -x) * k * 0.6,
            Math.sin(a * 1.3) * y * k,
            z * Math.sin(a) * k,
            i,
          ],
        });
        parcelsOf();
      }
    }
    gl.frontFace(gl.CCW);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.DEPTH_TEST);
    to.bind();
    gl.bindVertexArray((this.flat ??= gl.createVertexArray()!));
    this.pixel.use({ uA: t.tex[0], uB: t.tex[1], uC: t.tex[2], uRes: t.res, uGrid: look.worldRes, uInner: look.inner });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Triangles in the last picture. */
  drawn = 0;
  private flat: WebGLVertexArrayObject | null = null;
}
