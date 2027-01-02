// Draws the cloth and what stands on it. A net of points and a few hundred squares: nothing is worked out per pixel but small bodies.
import { Program, Target, type GL } from './gl';
import { picture } from './Carvings';
import herdUrl from '../../assets/herd/herd.webp?url';
import ghostUrl from '../../assets/ghosts/ghosts.webp?url';
import stillF from '../shaders/passes/still.glsl';
import lensF from '../shaders/passes/lens.glsl';
import flowF from '../shaders/passes/flow.glsl';
import fieldV from '../shaders/passes/lattice.vert.glsl';
import crossV from '../shaders/passes/cross.vert.glsl';
import greatV from '../shaders/passes/great.vert.glsl';
import fallV from '../shaders/passes/fall.vert.glsl';
import pointF from '../shaders/passes/point.frag.glsl';
import clothV from '../shaders/passes/cloth.vert.glsl';
import clothF from '../shaders/passes/cloth.frag.glsl';
import impV from '../shaders/passes/imp.vert.glsl';
import impF from '../shaders/passes/imp.frag.glsl';
import overF from '../shaders/passes/over.glsl';
import { BeastPass, type Beast } from './Beast';
import type { Loaded } from './Deep';
/** data: per point its height, light, danger and how torn it is. at: the first cell and how wide a cell is. imps: twelve numbers each, the farthest first; the first `behind` of them stand behind him. */
const NOWRING = [0, 0, 0],
  NOFIG = new Array(16).fill(0),
  NOLIST = new Array(32).fill(0);
const NONE = [0, 0, 0, 0],
  KEYS = new Array(12).fill(0),
  DARK = new Array(16).fill(1e5),
  four = (a: number[] = []) => [...a, ...new Array(16).fill(0)].slice(0, 16);
export interface Fabric {
  data: Float32Array;
  nx: number;
  nz: number;
  at: [number, number, number];
  pv: Float32Array;
  back: number[];
  hero: [number, number];
  storm: number;
  /** The waves in it: see shaders/passes/field.glsl. */
  field: Field;
  /** How far hell shines through the net, 0..1. */
  /** A light under the boss: x, z, how far it has run, how bright. */
  burst?: number[];
  /** What stands in its way, eight times x and z. */
  feet?: number[];
  /** It is still and dark, 0..1. */
  hush?: number;
  /** Up to four strands of a web, four numbers each: from x, z to x, z. */
  strands?: number[];
  /** For each: how bright, how hot, how far it trembles, nothing. */
  taut?: number[];
  /** Her harp: see harp() in cloth.frag.glsl. lane: x, z, way, how much of it. keys: six times two. */
  harp?: {
    lane: number[];
    keys: number[];
  };
  /** Where her web is torn open from below, up to eight: x, z, how wide 0..1, a number of its own. */
  rifts?: number[];
  /** Her whirlpool, see pool.glsl. */
  pool?: { fig: number[]; list: number[] };
  /** Her web before it is the whirlpool: how far it has run round her, how much of it has gone over, how it glows; 0..1. */
  wring?: [number, number, number];
  /** What gets out between them before it breaks. */
  leak?: number;
  /** 0 it is cold, 1 it burns. */
  ember?: number;
  hell: number;
  rose: number[];
  /** What goes through it: where, which way it pushes, how wide, how hard outwards. The first 32 count. */
  stirs?: Stir[];
  /** What pulls it in: where, how far, how wide. The first 8 count. */
  holes?: [number, number, number, number][];
  imps: Float32Array;
  n: number;
  behind: number;
  /** The boss, made of carved pieces. */
  beast?: Beast | null;
  /** So many of the first imps are shadows that lie under it. */
  under?: number;
}
export interface Stir {
  x: number;
  z: number;
  vx: number;
  vz: number;
  r: number;
  push: number;
}
/** web: where her web has its middle, seconds since her blow (0: not yet), how bright it is. mood: tide, something beneath, storm, flood. mid: where they turn, and how far they have come. ring: one that runs out from here, for so many seconds, so strong. */
export interface Field {
  web: number[];
  /** How far the bass makes her web swell, -1..1. */
  bass?: number;
  mood: number[];
  mid: number[];
  ring: number[];
  eye: number[];
  /** Where he goes, 18 times x, z, seconds since, how hard. */
  steps: number[];
  /** How still it holds, 0..1. */
  lull: number;
  /** What the field has become, and what it was before: see themes.glsl. Each: which, from where x, z, seconds since. */
  themes?: [number[], number[]];
  /** Who pulls the points to itself: 12 times x, z, how far, how hard. */
  ghosts?: number[];
  /** How much of a theme's figure is seen, 0..1. */
  trace?: number;
  /** What has been trodden down, one byte for each point. */
  worn?: Uint8Array;
  /** The figure that the music makes: which one, which was before it, seconds since it changed, how hard it was struck just now. */
  tune?: number[];
  /** How hard the ground jumps. */
  beat?: number;
  /** The last four kicks of the music: x, z, seconds since, how hard. */
  kicks?: number[];
  /** How far the bass draws the long waves in or out, about 1. */
  breath?: number;
  /** How far it has torn loose, and 2 once the place is hers. */
  leave?: number;
  /** What flies between the two worlds, see cross.vert.glsl. */
  storm?: number[];
  /** 0..1: time stands still in that storm. */
  hang?: number;
  /** The great eye: see shaders/passes/great.vert.glsl. at: x, z, how big, how much of it is seen. lid: how far open, what looks out of it, for how long, how furious. look: x, z, how wide the pupil is, how far it is torn. */
  gaze?: {
    at: number[];
    lid: number[];
    look: number[];
    /** Seconds since it burst. */
    away?: number;
    /** The feet that hold its rim: x, z, 0..1. */
    grips?: number[];
  };
}
export const MOST_IMPS = 1100;
const NOBODY = new Array(48).fill(0);
export class Weaver {
  private stillP: Program;
  private lensP: Program;
  private flowP: Program;
  private field: Program;
  private fall: Program;
  private great: Program;
  private cross: Program;
  private flow: Target[];
  private last = { t: 0, x: 0, z: 0 };
  private stir = new Float32Array(128);
  private push = new Float32Array(64);
  private hole = new Float32Array(32);
  private still: Target;
  private lens: Target;
  private beast: BeastPass;
  private cloth: Program;
  private imp: Program;
  private over: Program;
  private map: WebGLTexture;
  private worn: WebGLTexture;
  private wornAt = '';
  private size = '';
  private count = 0;
  private bare: WebGLVertexArrayObject;
  private netV: WebGLVertexArrayObject;
  private netI: WebGLBuffer;
  private impV: WebGLVertexArrayObject;
  private impB: WebGLBuffer;
  constructor(
    private gl: GL,
    private quad: WebGLVertexArrayObject,
  ) {
    this.stillP = new Program(gl, 'still', stillF);
    this.lensP = new Program(gl, 'lens', lensF);
    const T = () => new Target(gl, [gl.RGBA16F]);
    this.still = T();
    this.lens = T();
    this.flow = [T(), T()];
    this.flowP = new Program(gl, 'flow', flowF);
    this.field = new Program(gl, 'field', pointF, fieldV);
    this.fall = new Program(gl, 'fall', pointF, fallV);
    this.cross = new Program(gl, 'cross', pointF, crossV);
    this.great = new Program(gl, 'great', pointF, greatV);
    this.cloth = new Program(gl, 'cloth', clothF, clothV);
    this.imp = new Program(gl, 'imp', impF, impV);
    this.over = new Program(gl, 'over', overF);
    this.beast = new BeastPass(gl);
    this.map = gl.createTexture()!;
    this.worn = gl.createTexture()!;
    this.bare = gl.createVertexArray()!;
    this.netV = gl.createVertexArray()!;
    this.netI = gl.createBuffer()!;
    this.impV = gl.createVertexArray()!;
    this.impB = gl.createBuffer()!;
    gl.bindVertexArray(this.impV);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.impB);
    gl.bufferData(gl.ARRAY_BUFFER, MOST_IMPS * 48, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(quad);
  }
  /** The herd and the ghosts are drawn from finished poses, made by tools/herd and tools/ghosts. True when they are here; throws if they cannot be loaded, and asks again next time. */
  private sheets: {
    url: string;
    colour: boolean;
    tex?: WebGLTexture;
    img?: ImageBitmap;
    asked?: boolean;
    error?: Error;
  }[] = [
    { url: herdUrl, colour: true },
    { url: ghostUrl, colour: false },
  ];
  want(): boolean {
    const { gl } = this;
    for (const s of this.sheets) {
      if (s.tex) continue;
      if (s.error) {
        const e = s.error;
        s.error = undefined;
        s.asked = false;
        throw e;
      }
      if (!s.asked) {
        s.asked = true;
        picture(s.url).then(
          i => {
            s.img = i;
          },
          e => {
            s.error = e;
          },
        );
      }
      if (!s.img) continue;
      s.tex = gl.createTexture()!;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, s.tex);
      gl.texStorage2D(
        gl.TEXTURE_2D,
        s.colour ? 3 : 1,
        s.colour ? gl.SRGB8_ALPHA8 : gl.RGBA8,
        s.img.width,
        s.img.height,
      );
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, s.img);
      if (s.colour) gl.generateMipmap(gl.TEXTURE_2D);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, s.colour ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST],
        [gl.TEXTURE_MAG_FILTER, s.colour ? gl.LINEAR : gl.NEAREST],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      s.img.close();
      s.img = undefined;
    }
    return this.sheets.every(s => s.tex);
  }
  get programs() {
    return [
      this.stillP,
      this.lensP,
      this.flowP,
      this.field,
      this.fall,
      this.great,
      this.cross,
      this.cloth,
      this.imp,
      this.over,
      ...this.beast.programs,
    ];
  }
  private net(f: Fabric) {
    const { gl } = this,
      key = `${f.nx} ${f.nz}`;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.map);
    if (key === this.size) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, f.nx, f.nz, gl.RGBA, gl.FLOAT, f.data);
      return;
    }
    this.size = key;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, f.nx, f.nz, 0, gl.RGBA, gl.FLOAT, f.data);
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    const d = new Uint16Array((f.nx - 1) * (f.nz - 1) * 6);
    let n = 0;
    for (let j = 0; j < f.nz - 1; j++)
      for (let i = 0; i < f.nx - 1; i++) {
        const c = j * f.nx + i;
        d[n++] = c;
        d[n++] = c + 1;
        d[n++] = c + f.nx;
        d[n++] = c + 1;
        d[n++] = c + f.nx + 1;
        d[n++] = c + f.nx;
      }
    this.count = n;
    gl.bindVertexArray(this.netV);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.netI);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d, gl.STATIC_DRAW);
    gl.bindVertexArray(this.quad);
  }
  /** Into a target with depth. lit: the finished picture without the cloth; hero: where he is in it. */
  draw(
    f: Fabric,
    to: Target,
    view: number[],
    T: number,
    lit: WebGLTexture,
    hero: WebGLTexture,
    grid: number,
    find: (name: string) => Loaded | undefined,
    /** How far it steps back where nothing stands on it, and how much colour it gives up for what can hurt. */
    rest: [number, number] = [0, 0],
  ) {
    const { gl } = this;
    this.net(f);
    if (f.field.worn) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.worn);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      const key = `${f.nx} ${f.nz}`;
      if (key !== this.wornAt) {
        this.wornAt = key;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, f.nx, f.nz, 0, gl.RED, gl.UNSIGNED_BYTE, f.field.worn);
        for (const [k, v] of [
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ])
          gl.texParameteri(gl.TEXTURE_2D, k, v);
      } else gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, f.nx, f.nz, gl.RED, gl.UNSIGNED_BYTE, f.field.worn);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.quad);
    const tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3),
      size = [f.nx, f.nz],
      at = [...f.at, 0],
      W = f.nx * 2,
      Z = f.nz * 2;
    this.still.size(W, Z).bind();
    this.stillP.use({ uMap: this.map, uSize: size });
    tri();
    this.lens.size(W, Z).bind();
    this.lensP.use({ uStill: this.still.tex[0], uSize: size, uCell: f.at[2] });
    tri();
    const l = this.last,
      dt = Math.max(0, Math.min(0.05, T - l.t)),
      [now, was] = this.flow;
    now.size(f.nx, f.nz);
    was.size(f.nx, f.nz);
    if (T < l.t || T - l.t > 1) {
      was.clear();
      l.t = T;
      l.x = f.at[0];
      l.z = f.at[1];
    }
    if (dt > 0) {
      const { stir, push, hole } = this;
      push.fill(0);
      hole.fill(0);
      (f.stirs ?? []).slice(0, 32).forEach((s, i) => {
        stir.set([s.x, s.z, s.vx, s.vz], i * 4);
        push.set([s.r, s.push], i * 2);
      });
      (f.holes ?? []).slice(0, 8).forEach((h, i) => hole.set(h, i * 4));
      now.bind();
      this.flowP.use({
        uWas: was.tex[0],
        uStill: this.still.tex[0],
        uShift: [(f.at[0] - l.x) / f.nx, (f.at[1] - l.z) / f.nz],
        uSize: size,
        uAt: at,
        uT: T,
        uDt: dt,
        uStir: stir,
        uPush: push,
        uHole: hole,
      });
      tri();
      this.flow = [was, now];
      this.last = { t: T, x: f.at[0], z: f.at[1] };
    }
    const flow = this.flow[1].tex[0];
    const calm = 1 - 0.78 * (f.hush ?? 0),
      web = f.field.web;
    to.clear();
    gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.netV);
    this.cloth.use({
      uStill: this.still.tex[0],
      uLens: this.lens.tex[0],
      uFlow: flow,
      uT: T,
      uPV: f.pv,
      uAt: at,
      uHero: [...f.hero, 0, 0],
      uSize: size,
      uRose: f.rose,
      uBack: f.back,
      uRest: rest,
      uBurst: f.burst ?? [0, 0, 1, 0],
      uFeet: f.feet?.length === 16 ? f.feet : DARK,
      uLeak: f.leak ?? 0,
      uHush: f.hush ?? 0,
      uStrand: four(f.strands),
      uTaut: four(f.taut),
      uRift: Array.from({ length: 32 }, (_, i) => f.rifts?.[i] ?? 0),
      uLane: f.harp?.lane ?? NONE,
      uKey: f.harp?.keys ?? KEYS,
      uFig: f.pool?.fig ?? NOFIG,
      uWring: f.wring ?? NOWRING,
      uList: f.pool?.list ?? NOLIST,
      uEmber: f.ember ?? 0,
      uWeb: web,
      uBass: f.field.bass ?? 0,
      uEye: f.field.eye,
    });
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.depthMask(false);
    gl.bindVertexArray(this.bare);
    const points = {
        uStill: this.still.tex[0],
        uLens: this.lens.tex[0],
        uFlow: flow,
        uPV: f.pv,
        uAt: at,
        uHero: [...f.hero, 0, 0],
        uSize: size,
        uRes: to.res,
        uT: T,
        uHole: this.hole,
        uWeb: web,
        uMood: f.field.mood,
        uMid: f.field.mid,
        uRing: f.field.ring,
        uStep: f.field.steps,
        uLull: f.field.lull,
        uOld: f.field.themes?.[1] ?? NONE,
        uNew: f.field.themes?.[0] ?? NONE,
        uWorn: this.worn,
        uTune: f.field.tune ?? NONE,
        uBeat: f.field.beat ?? 0,
        uKick: four(f.field.kicks),
        uBreath: f.field.breath ?? 1,
        uGhosts: f.field.ghosts ?? NOBODY,
        uTrace: f.field.trace ?? 1,
        uLeave: f.field.leave ?? 0,
        uGaze: f.field.gaze?.at ?? NONE,
        uFine: 0,
        uCalm: calm * (1 - rest[0] * 0.35),
      },
      S = 14;
    /* Her web has settled everywhere one can see: no points are left to draw. */
    const gone = web[2] - (Math.hypot(f.hero[0] - web[0], f.hero[1] - web[1]) + 500) / 250 > 2.6;
    this.field.use(points);
    if (!gone)
      gl.drawArraysInstanced(
        gl.TRIANGLE_STRIP,
        0,
        4,
        Math.ceil((f.nx * f.at[2]) / S) * (Math.ceil((f.nz * f.at[2]) / S) + 1),
      );
    if (!gone && f.field.themes?.some(t => t[0] > 0)) {
      this.field.use({ ...points, uFine: 1 });
      gl.drawArraysInstanced(
        gl.TRIANGLE_STRIP,
        0,
        4,
        Math.ceil(((f.nx * f.at[2]) / S) * 2) * (Math.ceil(((f.nz * f.at[2]) / S) * 2) + 1),
      );
    }
    if (f.field.gaze && f.field.gaze.at[3] > 0.01) {
      this.great.use({
        ...points,
        uLid: f.field.gaze.lid,
        uGlance: f.field.gaze.look,
        uAway: f.field.gaze.away ?? 0,
        uGrip: [...(f.field.gaze.grips ?? []), ...new Array(24).fill(0)].slice(0, 24),
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 238 * 150);
    }
    if (f.field.storm && f.field.storm[1] > 0.01) {
      gl.disable(gl.DEPTH_TEST);
      this.cross.use({ ...points, uFall: f.field.storm, uHang: f.field.hang ?? 0 });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 40000);
      gl.enable(gl.DEPTH_TEST);
    }
    this.fall.use(points);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 12 * 22 * Math.min(8, f.holes?.length ?? 0));
    gl.depthMask(true);
    const w = { pv: f.pv, back: f.back, rose: f.rose, hero: f.hero, t: T };
    if (f.beast) this.beast.draw(f.beast, to, grid, this.quad, w, find);
    const under = f.beast ? (f.under ?? 0) : 0,
      n = Math.min(f.n, MOST_IMPS),
      some = (a: number, b: number) => {
        if (b <= a) return;
        gl.bindVertexArray(this.impV);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.impB);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.imps, a * 12, (b - a) * 12);
        this.imp.use({
          uHerd: this.sheets[0].tex ?? this.map,
          uDots: this.sheets[1].tex ?? this.map,
          uView: view,
          uRose: f.rose,
          uT: T,
          uCell: 216 / grid,
          uGrid: [(grid * to.w) / to.h, grid],
          uRes: to.res,
        });
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b - a);
      };
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    some(0, under);
    if (f.beast) {
      gl.bindVertexArray(this.quad);
      this.beast.put(f.beast, to, false, w);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.disable(gl.DEPTH_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    some(under, Math.min(n, f.behind));
    gl.bindVertexArray(this.quad);
    this.over.use({ uLit: lit, uH0: hero, uMuch: 1 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (f.beast) {
      this.beast.put(f.beast, to, true, w);
      // Where he has to keep his footing he shows through her.
      if (f.pool?.fig[1]) {
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(this.quad);
        this.over.use({ uLit: lit, uH0: hero, uMuch: 0.75 });
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    some(f.behind, n);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.quad);
  }
}
