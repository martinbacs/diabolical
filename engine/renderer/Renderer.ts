// Draws one frame from a world state and a look. Knows nothing about the laboratory.
import { Weaver, type Fabric } from './Fabric';
import { createGL, Program, Target, type GL } from './gl';
import { Carvings, type Sculpture } from './Carvings';
import { Deep, type Scene } from './Deep';
import { Sprites, type Sheet, type Sprite } from './Sprites';
import { type Look } from './settings';
import { Timer } from './Timer';
import { PickedPass, type Picked } from './Picked';
import { Air, type Stir } from './Air';
import { Day } from './Day';
import { Blazes, type Blaze } from './Blazes';
import { Bits, type Shred } from './Bits';
import { WoundMaps, type Wave, type Wound } from './Wounds';
import unpackF from '../shaders/passes/unpack.glsl';
import boneV from '../shaders/passes/bone.vert.glsl';
import boneF from '../shaders/passes/bone.frag.glsl';
import pieceV from '../shaders/passes/piece.vert.glsl';
import pieceF from '../shaders/passes/piece.frag.glsl';
import partV from '../shaders/passes/part.vert.glsl';
import partF from '../shaders/passes/part.frag.glsl';
import roadF from '../shaders/passes/road.glsl';
import worldF from '../shaders/passes/world.glsl';
import shadowF from '../shaders/passes/shadow.glsl';
import compF from '../shaders/passes/comp.glsl';
import moshF from '../shaders/passes/mosh.glsl';
import bendF from '../shaders/passes/bend.glsl';
import nukeF from '../shaders/passes/nuke.glsl';
import blindF from '../shaders/passes/blind.glsl';
import drinkF from '../shaders/passes/drink.glsl';
import lastF from '../shaders/passes/last.glsl';
import kindleF from '../shaders/passes/kindle.glsl';
import calmF from '../shaders/passes/calm.glsl';
import neatF from '../shaders/passes/neat.glsl';
import neatenF from '../shaders/passes/neaten.glsl';
import splitF from '../shaders/passes/split.glsl';
import sweepF from '../shaders/passes/sweep.glsl';
import orbitF from '../shaders/passes/orbit.glsl';
import shadeF from '../shaders/passes/shade.glsl';
import shardV from '../shaders/passes/shard.vert.glsl';
import shardF from '../shaders/passes/shard.frag.glsl';
import stoneV from '../shaders/passes/breach.vert.glsl';
import stoneF from '../shaders/passes/breach.frag.glsl';
import breachF from '../shaders/passes/breach.glsl';
import { STRIDE, shatter } from './shards';
import { Softs } from './Softs';
import dustV from '../shaders/passes/dust.vert.glsl';
import dustF from '../shaders/passes/dust.frag.glsl';
import downF from '../shaders/passes/down.glsl';
import upF from '../shaders/passes/up.glsl';
import styleF from '../shaders/passes/style.glsl';
import seaF from '../shaders/passes/sea.glsl';
import strandV from '../shaders/passes/strand.vert.glsl';
import strandF from '../shaders/passes/strand.frag.glsl';
import postF from '../shaders/passes/post.glsl';
import markV from '../shaders/passes/mark.vert.glsl';
import markF from '../shaders/passes/mark.frag.glsl';
import layerF from '../shaders/passes/layer.glsl';
import wellF from '../shaders/passes/well.glsl';
import emberV from '../shaders/passes/ember.vert.glsl';
import emberF from '../shaders/passes/ember.frag.glsl';
import bloodV from '../shaders/passes/blood.vert.glsl';
import bloodF from '../shaders/passes/blood.frag.glsl';

export interface Light {
  at: [number, number, number];
  range: number;
  color: number[];
  k: number;
  air: number;
}
export interface Piece {
  piece: string;
  x: number;
  y: number;
  angle: number;
  scale: number;
  mirror: number;
  z: number;
  flail: number;
  /** What has been shot off it. */
  wound?: Wound;
  /** 0 as carved, 1 coal, -1 bone burnt clean. */
  char?: number;
  /** The point it turns around once it has come off, in the sculpture's units. */
  pivot?: [number, number];
  /** 0..1: it is beside him and can hurt. Pale and calm, with a hot edge and a black line around it, so that it stands out from any wall. */
  keen?: number;
  /** Keen in its own flesh instead of pale, and heated like iron towards the end that strikes: from none to all of it between these two heights on the sculpture. */
  lip?: [number, number];
  /** Where it can be hurt it is raw flesh: where on the sculpture, how finely corded, how far out. */
  quick?: [number, number, number, number];
  /** 0..1: it is a piece of something slain. Its fire goes out and its colours sink. */
  dead?: number;
  /** Nothing of it is seen below this height on the stage: the floor has taken that. */
  floor?: number;
}
export interface Colours {
  hazeIn: number[];
  hazeOut: number[];
  amb: number[];
  smoke: number[];
  fire: number[];
  /** What hurts here, where that isn't fire. */
  blood?: number[];
  veinA: number[];
  veinB: number[];
  vignette: number[];
  dust: Float32Array;
  palette: Float32Array;
  sky: number;
  win: [number, number];
  mats: Float32Array;
}
/** A stretch of wave: what is not decided yet, seen from outside. In stage units. string: between two points, `high` at one end and `end` at the other; otherwise a single swell. long: its wavelength. focus: 0 left alone, 1 about to break into a body. */
export interface Strand {
  x: number;
  y: number;
  half: number;
  high: number;
  end: number;
  angle: number;
  long: number;
  string: boolean;
  focus: number;
  phase: number;
  bright: number;
  seed: number;
}
/** A sea of single lines on the plane y=0 of the scene. swells: where, how high, how broad, how close to breaking (at most five). from, to: its shores. calm: 1 it moves, 0 flat. */
export interface Sea {
  swells: [number, number, number, number][];
  from: number;
  to: number;
  stir: number;
}
/** A weight that bends the picture around it. r: how large the black of it is; k: how far it is crushed, 0..1; ring: light caught round it, 0..1. */
export interface Well {
  x: number;
  y: number;
  r: number;
  k: number;
  ring: number;
}
export interface Frame {
  /** The level he was picked for, made of tiles: see Picked.ts. */
  picked?: Picked;
  /** What goes through the air of this hall. With it, the air can live: see Air.ts. */
  air?: Stir[];
  /** What burns here and lights the place, for the same look. */
  blaze?: Blaze[];
  /** What has been torn out of this hall, 0..1 for each piece, and the pieces that are in the air (bone.vert.glsl). */
  torn?: {
    gone: number[];
    data: Float32Array;
    n: number;
  };
  /** How much of the place's own light gives way to it, 0..1. */
  dim?: number;
  /** How much of that light falls on him. Left out: 1.5. */
  him?: number;
  /** What his shots can hurt right now, in the picture: x, y, radius. Only this gets the whole dark outline, see neat.glsl. Left out: everything does. */
  soft?: number[][];
  /** He and what he rides, as a scene of its own in front of everything. */
  rider?: Scene;
  well?: Well;
  /** What is thrown at him in the shaft, 8 numbers each: x, y, size, angle, heat, kind, seed, -; see ember.frag.glsl. */
  embers?: {
    data: Float32Array;
    n: number;
  };
  /** A cloth of light points seen from above, over everything but him and what he fires. */
  fabric?: Fabric;
  sea?: Sea;
  /** Waves in front of the place, at most 96. */
  strands?: Strand[];
  time: number;
  cam: number;
  ground: number;
  pieces: Piece[];
  limbs: { data: Float32Array; n: number };
  sprites: Sprite[];
  marks: { data: Float32Array; n: number; cap: number };
  /** The giant's blood, see game/Blood.ts. */
  blood?: { data: Float32Array; n: number };
  lights: Light[];
  colours: Colours;
  hurt: number;
  beat: number;
  focus: [number, number];
  /** Great blows running through the picture; the four newest are drawn. */
  waves?: Wave[];
  /** The hero's nuke: where, how far all light is drawn in, how far its ring has come (under 0: not yet), how much of the cold behind it is left. */
  nuke?: {
    x: number;
    y: number;
    draw: number;
    radius: number;
    after: number;
    still: boolean;
  };
  /** Small creatures built from limbs, drawn with the pieces. */
  foes?: { data: Float32Array; n: number };
  /** Camera position along a scrolling road, and the solid parts of its floor in stage units. Without it the place is one still room. */
  road?: {
    x: number;
    far: string;
    near: string;
    segs: Float32Array;
    n: number;
  };
  /** A real 3D place instead of a room or a road. */
  scene?: Scene;
  /** Which sculpture is the room, when it is not the one prepared last. */
  room?: string;
  /** 0 clear, 1 black, -1 white */
  fade?: number;
  /** Overrides the look's quiet fighting space. */
  calm?: number;
  /** 0..1: a flat place, and whatever stands in it without being keen, steps back while something threatens. */
  quiet?: number;
  /** Light and shadow on the floor of a flat place, four at most, each x, y, half its width and how strong. Over 0 it is the shadow of what falls there, with the light that comes past it; under 0 the glow of something that burns. */
  casts?: number[];
  /** 0..1: embers in the air turn to dim ash, so that every spark that burns is a dangerous one. */
  ash?: number;
  /** Moves the foreground growth out of sight, 0..1. */
  open?: number;
  /** Jolt of the camera, in stage units. */
  shake?: [number, number];
  /** The whole picture changes for a moment, see game/omens.ts. */
  omen?: Omen;
  /** A scene plays and nothing can hurt him: what burns may glow as strongly as it likes. */
  grand?: boolean;
  /** Sees a flat scene from another side. Move lights and marks with swing(). */
  orbit?: Orbit;
  /** Something outside a flat room closes over its window. k: 0 nothing, 1 all of it; tilt in radians; squeeze 0..1. */
  outside?: {
    k: number;
    tilt: number;
    squeeze: number;
  };
  /** The picture breaks. */
  shards?: Shards;
  /** The far wall comes apart round a hole. */
  breach?: Breach;
}
/** A great moment: it lights the real surfaces for a while, see game/omens.ts. at, to: on the stage; hot: what burns here; k, m: what they mean is told in each shader. */
export interface Omen {
  kind: 'kindle' | 'split' | 'blind' | 'drink' | 'last';
  at: [number, number];
  to?: [number, number];
  hot: number[];
  k: [number, number, number, number];
  m?: number[];
}
/** Cracks run through the picture from a hole, and it flies apart. reach: how far the cracks have come, in stage units; heave: how far the slabs have been pushed out of place, 0..1; t: seconds since it burst, 0 not yet; hole: on the stage; glow and power: the light behind it; cam: the viewer moved by x and y, has gone in by, rolled by. kept: the slabs carry the last whole picture, in front of what is drawn now, instead of today's in front of nothing but light. */
export interface Shards {
  reach: number;
  heave: number;
  t: number;
  hole: [number, number];
  glow: number[];
  power: number;
  cam: [number, number, number, number];
  kept: boolean;
}
/** The far wall comes loose stone by stone, from a hole outwards, and flies off into what is behind it. t: now; when: ten pairs, how far from the hole at which second; hole: on the stage; in: how far the viewer has gone in; rays: how strong the light falls in past the stones; glow: its colour. sky: what is behind it, painted. Without it the stones carry the last picture that had one, in front of what is drawn now, as far as kept says, 0..1. */
export interface Breach {
  t: number;
  when: number[];
  hole: [number, number];
  in: number;
  rays: number;
  glow: number[];
  kept: number;
  sky?: { turn: number[]; lens: number; sun: number[]; size: number; east: number; time: number; colours: Colours };
}
/** x, y: how far the camera has moved, in stage units; far: how far away it stands; roll in radians; pivot: what stays where it is; zoom: 2 is twice as near; at: the middle of the picture; relief: deepens the creature. */
export interface Orbit {
  x: number;
  y: number;
  far: number;
  roll: number;
  pivot: [number, number, number];
  zoom: number;
  at: [number, number];
  relief: number;
}
/** Where the orbiting camera sees a point. */
export function swing(o: Orbit, x: number, y: number, z: number): [number, number] {
  const d = z - o.pivot[2],
    q = d / (o.far - d),
    X = x + o.x * q - o.pivot[0],
    Y = y + o.y * q - o.pivot[1],
    c = Math.cos(o.roll),
    s = Math.sin(o.roll);
  return [X * c - Y * s + o.pivot[0], X * s + Y * c + o.pivot[1]];
}
export const LAYERS = {
  final: 'Final picture',
  material: 'Material',
  normal: 'Normals',
  depth: 'Depth',
  shade: 'Hollows',
  wetness: 'Wetness',
  emit: 'Emission',
  light: 'Light in the air',
  raw: 'Before pixels',
  glow: 'Glow',
} as const;
/** What stands behind everything: a carved place, or one of the open skies in abyss.glsl. Each is a lighting shader of its own. */
export type Sky = 'living' | 'cloth' | 'nave' | 'storm' | 'throat' | 'rift' | 'unseen' | 'shaft' | 'chosen';
export type Layer = keyof typeof LAYERS;
/** Which colour a creature is, for neat.glsl, which cleans a giant and a small one differently: 1 ivory, 2 bruise, 4 iron, 5 his slab, 6 his body, 3 a lung he stands on, 7 a plant. */
const HUES: Record<string, number> = {
  husk: 1,
  thigh: 1,
  claw: 1,
  wing: 2,
  moth: 2,
  stalk: 7,
  petal: 7,
  lobe: 3,
  cocoon: 4,
  slab: 5,
  body: 6,
};
const WHOLE = Array<number>(10).fill(0),
  NO_QUICK = [0, 0, 1, 0],
  FLAT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** How strongly things glow in the nuke and the great moments, whatever it is set to while he fights. */
const GRAND = 0.8;
const FX = ['none', '-', '--', 'halftone', 'contour', 'mirror'];

// Pulls a colour towards a chosen one while keeping its brightness.
const tint = (c: number[], hex: string, k: number): number[] => {
  if (!k) return c;
  const t = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2),
    y = (v: number[]) => v[0] * 0.3 + v[1] * 0.5 + v[2] * 0.2 + 1e-4,
    g = Math.min(6, y(c) / y(t));
  return c.map((v, i) => v + (t[i] * g - v) * k);
};
export class Renderer {
  gl: GL;
  view: number[] = [0, 108, 192, 108];
  base: number[] = this.view;
  layer: Layer = 'final';
  lost = false;
  private softs = new Softs();
  timer = null as Timer | null;
  private p!: Record<string, Program>;
  private comps = new Map<Sky, Program>();
  private airs: Air | null = null;
  private fires: Blazes | null = null;
  /** Why the living air is not there although the look asks for it. */
  airless = '';
  private strand: Program | null = null;
  private seaP: Program | null = null;
  private bloodP: Program | null = null;
  private wellP: Program | null = null;
  private emberP: Program | null = null;
  private weave: Weaver | null = null;
  private strandV!: WebGLVertexArrayObject;
  private strandB!: WebGLBuffer;
  private strandD = new Float32Array(96 * 12);
  private t!: Record<string, Target>;
  private down!: Target[];
  private up!: Target[];
  private quad!: WebGLVertexArrayObject;
  private limbV!: WebGLVertexArrayObject;
  private limbB!: WebGLBuffer;
  private bV!: WebGLVertexArrayObject;
  private bB!: WebGLBuffer;
  private markV!: WebGLVertexArrayObject;
  private markB!: WebGLBuffer;
  private burst = new Float32Array(400 * 8).fill(-99);
  private burstAt = 0;
  private slabs!: WebGLVertexArrayObject;
  private corners = 0;
  private stones: { v: WebGLVertexArrayObject; n: number } | null = null;
  private carvings!: Carvings;
  private sprites!: Sprites;
  private parallel: any = null;
  private fence: WebGLSync | null = null;
  private deep: Deep | null = null;
  private day: Day | null = null;
  private place = '';
  private loaded = '';
  private flip = false;
  private torn!: WoundMaps;
  private lose = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };
  /** shared: pieces every place needs. A place is one more sculpture, loaded when it is first shown. */
  constructor(
    public canvas: HTMLCanvasElement,
    private sculptures: Record<string, Sculpture>,
    private files: Record<string, string>,
    private shared: string[],
    private sheet: Sheet,
  ) {
    this.gl = createGL(canvas);
    this.init();
    canvas.addEventListener('webglcontextlost', this.lose);
  }
  private init() {
    const gl = this.gl;
    gl.getExtension('EXT_color_buffer_float');
    const P = (n: string, f: string, v?: string) => new Program(gl, n, f, v),
      T = (f: number[], d = false) => new Target(gl, f, d),
      F = gl.RGBA16F,
      B = gl.RGBA8,
      S = [F, B, B];
    this.p = {
      unpack: P('unpack', unpackF),
      piece: P('piece', pieceF, pieceV),
      part: P('part', partF, partV),
      bone: P('bone', boneF, boneV),
      world: P('world', worldF),
      road: P('road', roadF),
      shadow: P('shadow', shadowF),
      mosh: P('mosh', moshF),
      bend: P('bend', bendF),
      calm: P('calm', calmF),
      neat: P('neat', neatF),
      neaten: P('neaten', neatenF),
      nuke: P('nuke', nukeF),
      kindle: P('kindle', kindleF),
      blind: P('blind', blindF),
      drink: P('drink', drinkF),
      last: P('last', lastF),
      split: P('split', splitF),
      sweep: P('sweep', sweepF),
      orbit: P('orbit', orbitF),
      shade: P('shade', shadeF),
      shard: P('shard', shardF, shardV),
      stone: P('breach stones', stoneF, stoneV),
      breach: P('breach', '#define STORM\n' + breachF),
      dust: P('dust', dustF, dustV),
      down: P('down', downF),
      up: P('up', upF),
      style: P('style', styleF),
      post: P('post', postF),
      mark: P('mark', markF, markV),
      layer: P('layer', layerF),
    };
    this.t = {
      world: T(S),
      foe: T(S, true),
      hero: T(S, true),
      light: T([B, B, F]),
      comp: T([F]),
      calm: T([F]),
      neat: T([F]),
      moshA: T([F]),
      bend: T([F]),
      cloth: T([F], true),
      nuke: T([F]),
      omen: T([F]),
      met: T([F]),
      oWorld: T(S),
      oFoe: T(S),
      oHero: T(S),
      moshB: T([F]),
      shade: T([F]),
      shards: T([F], true),
      whole: T([F]),
      dust: T([F]),
      style: T([B]),
    };
    this.down = Array.from({ length: 6 }, () => T([F]));
    this.up = Array.from({ length: 5 }, () => T([F]));
    this.quad = gl.createVertexArray()!;
    const buf = (bytes: number, n: number, stride: number, div: number) => {
      const v = gl.createVertexArray()!,
        b = gl.createBuffer()!;
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW);
      for (let i = 0; i < n; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride, i * 16);
        gl.vertexAttribDivisor(i, div);
      }
      return [v, b] as const;
    };
    [this.limbV, this.limbB] = buf(400 * 48, 3, 48, 1);
    [this.markV, this.markB] = buf(256 * 32, 2, 32, 1);
    [this.strandV, this.strandB] = buf(96 * 48, 3, 48, 1);
    [this.bV, this.bB] = buf(this.burst.byteLength, 2, 32, 0);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.burst);
    {
      const d = shatter();
      this.corners = d.length / STRIDE;
      this.slabs = gl.createVertexArray()!;
      gl.bindVertexArray(this.slabs);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      }
    }
    gl.disable(gl.DITHER);
    this.timer = new Timer(gl);
    this.torn = new WoundMaps(gl);
    this.parallel = gl.getExtension('KHR_parallel_shader_compile');
    this.carvings = new Carvings(gl, this.p.unpack, this.files);
    this.sprites = new Sprites(gl, this.sheet);
  }
  /** The lighting under one sky. Made the first time it is asked for. */
  private comp(sky: Sky): Program {
    let c = this.comps.get(sky);
    if (!c)
      this.comps.set(
        sky,
        (c = new Program(this.gl, `comp ${sky}`, (sky === 'nave' ? '' : `#define ${sky.toUpperCase()}\n`) + compF)),
      );
    return c;
  }
  /** The living air, once its shaders are ready; until then, and wherever it can't be had, the hall looks as it always did. */
  private breathe(f: Frame, s: Look): Air | null {
    if (!(s.living > 0) || !f.air || f.scene || this.airless) {
      this.airs?.rest();
      return null;
    }
    try {
      const a = (this.airs ??= new Air(this.gl)),
        all = [...a.programs, this.comp('living')];
      if (!all.every(p => p.ready(this.parallel))) return null;
      all.forEach(p => p.warm());
      this.gl.bindVertexArray(this.quad);
      return a;
    } catch (e) {
      return this.smother(e);
    }
  }
  /** The fires that light this place, once their shaders are ready. */
  private burn(f: Frame, s: Look): Blazes | null {
    if (!(s.living > 0) || this.airless || !f.blaze) {
      this.fires?.rest();
      return null;
    }
    try {
      const b = (this.fires ??= new Blazes(this.gl));
      this.early(f);
      if (!b.programs.every(p => p.ready(this.parallel))) return null;
      b.programs.forEach(p => p.warm());
      this.gl.bindVertexArray(this.quad);
      this.alive = true;
      if (f.blaze.some(q => q.k > 0.01)) return b;
      b.rest();
      return null;
    } catch (e) {
      return this.smother(e);
    }
  }
  /** On the road to the hall its shaders are built one by one, out of sight, so that nothing stutters once the fight is on. */
  private early(f: Frame) {
    if (f.air || !f.road) return;
    const a = (this.airs ??= new Air(this.gl)),
      next = [...a.programs, this.comp('living')].find(p => !p.warmed);
    if (next?.ready(this.parallel)) next.warm();
  }
  private smother(e: unknown): null {
    if (!this.gl.isContextLost()) {
      console.warn('No living light:', e);
      this.airless = String((e as Error).message).slice(0, 200);
    }
    return null;
  }
  /** True while the living light is at work here, even if nothing burns just now. */
  alive = false;
  private sea() {
    return (this.seaP ??= new Program(this.gl, 'sea', seaF));
  }
  private weaver() {
    return (this.weave ??= new Weaver(this.gl, this.quad));
  }
  private pickedP: PickedPass | null = null;
  private picks() {
    return (this.pickedP ??= new PickedPass(this.gl));
  }
  private blood() {
    return (this.bloodP ??= new Program(this.gl, 'blood', bloodF, bloodV));
  }
  private wells() {
    return (this.wellP ??= new Program(this.gl, 'well', wellF));
  }
  private ember() {
    return (this.emberP ??= new Program(this.gl, 'ember', emberF, emberV));
  }
  private strands() {
    return (this.strand ??= new Program(this.gl, 'strand', strandF, strandV));
  }
  private skies(want: Sky[]): number {
    const all = want.filter(s => s !== 'cloth').map(s => this.comp(s));
    if (want.includes('cloth')) all.push(...this.weaver().programs);
    if (want.includes('unseen')) all.push(this.strands(), this.sea());
    if (want.includes('chosen')) all.push(...this.picks().programs);
    if (want.includes('shaft')) all.push(this.wells(), this.ember());
    if (want.includes('storm') || want.includes('throat')) all.push(this.blood());
    const done = all.filter(p => p.ready(this.parallel)).length;
    if (done < all.length) return done / all.length;
    all.forEach(p => p.warm());
    return want.includes('cloth') && !this.weaver().want() ? 0.99 : 1;
  }
  /** Loads what a place needs, a little per call. Returns 0..1; call once per frame until it reaches 1. */
  prepare(want: string | string[], meshes?: Record<string, string>, skies: Sky[] = meshes ? [] : ['nave']): number {
    const sky = this.skies(skies);
    if (sky < 1 && !this.place) {
      this.shelves(want);
      return sky * 0.3;
    }
    const flat = Math.min(sky, this.shelves(want)),
      d =
        meshes && flat === 1
          ? (this.deep ??= new Deep(this.gl)).want(meshes, this.parallel, this.carvings, skies.includes('unseen'))
          : 1;
    return flat < 1 ? flat * (meshes ? 0.6 : 1) : d < 1 ? 0.6 + 0.39 * d : 1;
  }
  /** Fetches and unpacks what another place will need while this one is still played. Returns 0..1. */
  ahead(places: string[], meshes: Record<string, string>, skies: Sky[]): number {
    const a = Math.min(this.skies(skies), this.carvings.want(places, this.quad));
    return a < 1
      ? a * 0.5
      : 0.5 +
          0.5 * (this.deep ??= new Deep(this.gl)).want(meshes, this.parallel, this.carvings, skies.includes('unseen'));
  }
  private shelves(want: string | string[]): number {
    const places = typeof want === 'string' ? [want] : want,
      place = places.join();
    if (place === this.loaded) return 1;
    const all = Object.values(this.p),
      done = all.filter(p => p.ready(this.parallel)).length;
    if (done < all.length) return (done / all.length) * 0.3;
    for (const p of [...all, this.sprites.program]) p.warm();
    if (!this.sprites.want()) return 0.3;
    const got = this.carvings.want([...this.shared, ...places], this.quad);
    if (got < 1) return 0.3 + got * 0.69;
    this.carvings.keep([...this.shared, ...places]);
    this.loaded = place;
    this.place = places[0];
    return 1;
  }
  /** True while the graphics card is still drawing an earlier frame. Waiting for it keeps work from piling up. */
  get busy() {
    const { gl } = this;
    if (!this.fence) return false;
    const r = gl.clientWaitSync(this.fence, 0, 0);
    if (r === gl.TIMEOUT_EXPIRED) return true;
    gl.deleteSync(this.fence);
    this.fence = null;
    return false;
  }
  /** Gives the graphics memory back. The canvas cannot be used again. */
  dispose() {
    this.canvas.removeEventListener('webglcontextlost', this.lose);
    this.lost = true;
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  /** Another world has a clock of its own: sparks of the old one must not wake up in it. */
  settle() {
    this.bits?.settle();
    this.burst.fill(-99);
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.bB);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.burst);
  }
  private bits: Bits | null = null;
  /** The look asks for pieces instead of sparks. */
  private shreds = false;
  /** 0..1: a great moment plays, in which nothing can hurt him. */
  private grand = 0;
  private graded = 0;
  private from = 0;
  /** Something breaks: with that look, pieces of its own picture fly. */
  shred(s: Shred, time: number) {
    if (this.shreds && this.bits) this.bits.add(s, time);
  }
  /** Something landed here. 1: one of his shots, a few weak sparks, since it happens twelve times a second. 2: on a weak spot. 3: the giant's blood. 4: dust. Nothing: fire. */
  land(x: number, y: number, time: number, cold?: number) {
    const [n, power] =
      cold === 1 ? [4, 55] : cold === 2 ? [8, 95] : cold === 3 ? [14, 70] : cold === 4 ? [20, 70] : [18, 70];
    this.splash(x, y, n, time, power, cold === 4 ? 3 : cold === 3 ? 2 : !!cold);
  }
  splash(
    x: number,
    y: number,
    n: number,
    time: number,
    power = 70,
    /** 1 or true: his own cold light. 2: the giant's blood. */
    cold: boolean | number = false,
  ) {
    if (cold === true) this.softs.hit(x, y);
    if (this.shreds && this.bits && +cold < 2) n = cold ? 1 : Math.ceil(n * 0.22);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28,
        v = power * (0.2 + Math.random());
      this.burst.set(
        [
          x,
          y,
          Math.cos(a) * v,
          Math.sin(a) * v + 24,
          time,
          0.8 + Math.random() * 1.8,
          2 + Math.floor(Math.random() * 2),
          +cold,
        ],
        (this.burstAt++ % 400) * 8,
      );
    }
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.bB);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.burst);
  }
  /** Copies one picture into another of any size. */
  private wall() {
    if (!this.stones) {
      const { gl } = this,
        d = shatter(300, 330, 190, 4, 2),
        v = gl.createVertexArray()!;
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      for (let i = 0; i < 3; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
      }
      this.stones = { v, n: d.length / STRIDE };
    }
    return this.stones;
  }
  private copy(from: Target, to: Target) {
    const { gl } = this;
    to.bind();
    from.read();
    gl.blitFramebuffer(0, 0, from.w, from.h, 0, 0, to.w, to.h, gl.COLOR_BUFFER_BIT, gl.LINEAR);
    to.bind();
  }
  resize(cssW: number, cssH: number, scale: number) {
    const w = Math.max(2, Math.round(cssW * scale)),
      h = Math.max(2, Math.round(cssH * scale));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const a = w / h,
      H = Math.max(108, 118 / a);
    this.base = [0, H, H * a, H];
    this.view = this.base;
  }
  // The camera never leaves the stage, so panning needs some zoom to have room.
  private aim(f: Frame, s: Look) {
    const [bx, by, bw, bh] = this.base,
      z = Math.max(1, s.zoom),
      rx = bw - bw / z,
      ry = bh - bh / z,
      lim = (v: number, r: number) => Math.max(-r, Math.min(r, v));
    this.view = [
      bx + lim(s.panX * rx + f.focus[0] * s.follow, rx),
      by + lim(s.panY * ry + (f.focus[1] - by) * s.follow, ry),
      bw / z,
      bh / z,
    ];
    if (f.shake) this.view = [this.view[0] + f.shake[0], this.view[1] + f.shake[1], this.view[2], this.view[3]];
  }
  render(f: Frame, s: Look, q = 1) {
    if (this.lost || !this.place) return;
    const seen = this.view;
    this.aim(f, s);
    let view = this.view;
    const { gl, p, t } = this,
      clock = this.timer!,
      T = f.time,
      C = f.colours,
      asp = view[2] / view[3],
      L = (n: number) => [n * asp, n] as [number, number],
      cam = [f.cam, 0],
      road = f.road,
      along = [f.cam + (road?.x ?? 0), 0],
      room = f.room ?? this.place,
      light = 1 - Math.max(0, f.fade ?? 0),
      full: [number, number] = [this.canvas.width, this.canvas.height],
      tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3),
      carved = (n: string) => this.carvings.get(n),
      nave = carved(room),
      ledge = carved('ledge'),
      front = carved('frame'),
      box = (n: string) => this.sculptures[n].box;
    const D = Math.min(s.detailRes, 1080) * q;
    gl.disable(gl.BLEND);
    this.shreds = s.shreds > 0 && !f.scene && !f.fabric;
    this.grand += ((f.omen || f.grand ? 1 : 0) - this.grand) * Math.min(1, Math.max(0, f.time - this.graded) * 5);
    this.graded = f.time;
    const grand = Math.max(this.grand, f.nuke ? Math.min(1, Math.max(f.nuke.draw, f.nuke.after)) : 0);
    if (this.shreds) {
      const b = (this.bits ??= new Bits(gl));
      if (b.program.ready(this.parallel) && t.comp.w > 2) {
        b.program.warm();
        b.take(t.comp.tex[0], t.foe.tex[0], seen, this.from);
      }
    }
    this.from = f.road?.x ?? 0;
    gl.bindVertexArray(this.quad);
    const skin = { uSurf: s.surf, uOrg: s.organic, uCx: s.complex, uTexRes: s.texRes, uLT: T };
    clock.begin('Surfaces');
    t.world.size(...L(D)).bind();
    if (f.picked) {
      t.world.clear();
      this.picks().things(f.picked.back, view, t.world.res, s.worldRes, f.picked.rot, T);
      gl.bindVertexArray(this.quad);
    } else if (f.scene) {
      this.deep!.draw(f.scene, t.world, T, s, asp, view[3], C.blood);
      gl.bindVertexArray(this.quad);
    } else if (road) {
      const a = carved(road.far),
        b = carved(road.near);
      p.road.use({
        uFA: a.tex[0],
        uFB: a.tex[1],
        uFC: a.tex[2],
        uMA: b.tex[0],
        uMB: b.tex[1],
        uMC: b.tex[2],
        uLA: ledge.tex[0],
        uLB: ledge.tex[1],
        uLC: ledge.tex[2],
        uFBox: box(road.far),
        uMBox: box(road.near),
        uLBox: box('ledge'),
        uView: view,
        uRes: t.world.res,
        uSeg: road.segs,
        uSegs: road.n,
        uX: road.x,
        uT: T,
        uGrid: s.worldRes,
        uInner: s.inner,
        uGround: f.ground,
        uBreath: s.breath,
        ...skin,
      });
    } else
      p.world.use({
        uNA: nave.tex[0],
        uNB: nave.tex[1],
        uNC: nave.tex[2],
        uLA: ledge.tex[0],
        uLB: ledge.tex[1],
        uLC: ledge.tex[2],
        uView: view,
        uNBox: box(room),
        uLBox: box('ledge'),
        uCam: cam,
        uRes: t.world.res,
        uT: T,
        uGrid: s.worldRes,
        uInner: s.inner,
        uGround: f.ground,
        uNScale: 33,
        uLScale: 34,
        uBreath: s.breath,
        uTears: f.torn?.gone ?? WHOLE,
        ...skin,
      });
    if (!f.picked) tri();
    t.foe.size(...L(D)).clear();
    gl.enable(gl.DEPTH_TEST);
    this.torn.tidy();
    for (const k of f.pieces) {
      const b = carved(k.piece),
        cos = Math.cos(k.angle),
        sin = Math.sin(k.angle),
        gx = f.focus[0] - k.x,
        gy = f.focus[1] - k.y;
      p.piece.use({
        uA: b.tex[0],
        uB: b.tex[1],
        uC: b.tex[2],
        uView: view,
        uBox: box(k.piece),
        uPose: [k.x, k.y, k.angle, k.scale],
        uRes: t.foe.res,
        uMirror: k.mirror,
        uT: T,
        uZ: k.z,
        uGrid: s.spriteRes,
        uInner: s.inner,
        uWarp: s.warp,
        uDisp: s.displace,
        uFlail: k.flail,
        uChar: k.char ?? 0,
        uKeen: k.keen ?? 0,
        uFell: [k.dead ?? 0, k.floor ?? -1e4],
        uLip: k.lip ?? [0, 0],
        uQuick: k.quick ?? NO_QUICK,
        uHue: s.neat > 0 ? (HUES[k.piece] ?? 0) : 0,
        uCount: 1,
        uTorn: k.wound?.version ? (k.wound.bare ? 2 : 1) : 0,
        uWound: k.wound?.version ? this.torn.get(k.wound) : null,
        uGaze: [((gx * cos + gy * sin) / k.scale) * k.mirror, (gy * cos - gx * sin) / k.scale],
        uDown: [-sin * k.mirror, -cos],
        ...skin,
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (f.picked) {
      this.picks().things(f.picked.front, view, t.foe.res, s.spriteRes, f.picked.rot, T);
      gl.bindVertexArray(this.quad);
    }
    if (f.torn?.n) {
      gl.bindVertexArray(this.limbV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.limbB);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.torn.data, 0, f.torn.n * 12);
      p.bone.use({
        uView: view,
        uRes: t.foe.res,
        uGrid: s.spriteRes,
        uNA: nave.tex[0],
        uNB: nave.tex[1],
        uNC: nave.tex[2],
        uNBox: box(room),
        uNScale: 33,
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.torn.n);
    }
    if (f.foes?.n) {
      gl.bindVertexArray(this.limbV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.limbB);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.foes.data, 0, f.foes.n * 12);
      p.part.use({ uView: view, uRes: t.foe.res, uGrid: s.spriteRes, uMat: C.mats });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.foes.n);
    }
    t.hero.size(...L(D)).clear();
    if (f.rider) {
      gl.disable(gl.DEPTH_TEST);
      this.deep!.draw(f.rider, t.hero, T, { ...s, worldRes: s.playerRes }, asp, view[3]);
      gl.enable(gl.DEPTH_TEST);
    }
    gl.bindVertexArray(this.limbV);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.limbB);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.limbs.data, 0, f.limbs.n * 12);
    p.part.use({ uView: view, uRes: t.hero.res, uGrid: s.playerRes, uMat: C.mats });
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.limbs.n);
    gl.bindVertexArray(this.quad);
    this.sprites.draw(f.sprites, view, t.hero.res, s.playerRes, s.inner);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.quad);
    let W = t.world,
      S = t.foe,
      H = t.hero;
    if (f.orbit) {
      const o = f.orbit,
        wide = view,
        grid = Math.min(s.worldRes, D),
        g = [grid * asp, grid];
      view = this.view = [
        o.at[0] + (f.shake?.[0] ?? 0),
        o.at[1] + (f.shake?.[1] ?? 0),
        this.base[2] / o.zoom,
        this.base[3] / o.zoom,
      ];
      const turn = (from: Target, to: Target, near: number, deep: number, thick: number, relief: number) => {
        const at = {
          uFrom: wide,
          uView: view,
          uOrbit: [o.x, o.y, o.far, o.roll],
          uPivot: o.pivot,
          uGrid: g,
          uRelief2: relief,
        };
        t.met.size(Math.ceil(g[0]), Math.ceil(g[1])).bind();
        p.sweep.use({ ...at, uA: from.tex[0], uDeep: [near * relief - o.pivot[2], deep * relief - o.pivot[2], thick] });
        tri();
        to.size(...from.res).bind();
        p.orbit.use({
          ...at,
          uA: from.tex[0],
          uB: from.tex[1],
          uC: from.tex[2],
          uMet: t.met.tex[0],
          uRes: from.res,
          uInner: s.inner,
        });
        tri();
        return to;
      };
      W = turn(t.world, t.oWorld, 60, -720, 1e4, 1);
      S = turn(t.foe, t.oFoe, 90, -80, 26, o.relief);
      H = turn(t.hero, t.oHero, 90, 10, 20, 1);
    } else if (t.oWorld.w > 2) for (const k of ['met', 'oWorld', 'oFoe', 'oHero']) t[k].size(2, 2); // hands the memory back
    const lp = new Float32Array(32),
      lc = new Float32Array(32);
    f.lights.slice(0, 8).forEach((l, i) => {
      lp.set([...l.at, l.range], i * 4);
      lc.set([...tint(l.color, s.lightCol, s.lightTint).map(v => v * l.k * s.light), Math.max(l.air, 1e-4)], i * 4);
    });
    const win = [C.win[0] - f.cam * 0.22, C.win[1]];
    const hazeIn = tint(C.hazeIn, s.fogCol, s.fogTint),
      hazeOut = tint(C.hazeOut, s.fogCol, s.fogTint),
      smokeC = tint(C.smoke, s.fogCol, s.fogTint);
    clock.begin('Shadows and air');
    t.light.size(...L(s.lightRes)).bind();
    p.shadow.use({
      uW: W.tex[0],
      uS: S.tex[0],
      uView: view,
      uLP: lp,
      uLC: lc,
      uWin: win,
      uT: T,
      uShadow: s.shadow,
      uDisc: f.scene ? (f.scene.sunSize / f.scene.lens) * 108 : 0,
      uGround: f.ground,
      uFogAmt: 1,
    });
    tri();
    const mind = f.scene?.unseen,
      stage = ([x, y, z]: number[]) => {
        const m = f.scene!.pv,
          w = m[3] * x + m[7] * y + m[11] * z + m[15];
        return [
          view[0] + ((m[0] * x + m[4] * y + m[8] * z + m[12]) / w) * view[2],
          view[1] + ((m[1] * x + m[5] * y + m[9] * z + m[13]) / w) * view[3],
        ];
      },
      trip = f.scene?.trip,
      dead = trip ? this.deep!.skins : front.tex;
    clock.begin('Living air');
    const air = this.breathe(f, s);
    air?.step({
      stirs: f.air!,
      time: T,
      ground: f.ground,
      beat: f.beat,
      fire: C.fire,
      lamps: [lp, lc],
      view,
      foe: S.tex,
      hero: H.tex,
      nuke:
        f.nuke ??
        (f.omen?.kind === 'split' && f.omen.k[2] > 0
          ? {
              x: f.omen.at[0],
              y: f.omen.at[1],
              draw: 0,
              radius: f.omen.k[2],
              after: Math.exp(-(f.omen.m?.[1] ?? 0) * 1.6),
            }
          : undefined),
      flare: (v, res) => {
        if (f.marks.n) {
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          gl.bindVertexArray(this.markV);
          gl.bindBuffer(gl.ARRAY_BUFFER, this.markB);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.marks.data, 0, Math.min(f.marks.n, 256) * 8);
          p.mark.use({ uH0: null, uView: v, uRes: res, uFire: C.fire, uT: T, uGrid: res[1] });
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(f.marks.n, 256));
          gl.disable(gl.BLEND);
          gl.bindVertexArray(this.quad);
        }
      },
    });
    clock.begin('Lighting');
    t.comp.size(...L(D)).bind();
    this.comp(
      f.picked
        ? 'chosen'
        : f.scene?.shaft
          ? 'shaft'
          : trip
            ? 'rift'
            : mind
              ? 'unseen'
              : f.scene
                ? f.scene.sunSize > 0
                  ? 'storm'
                  : 'throat'
                : air
                  ? 'living'
                  : 'nave',
    ).use({
      ...air?.tex,
      uW0: W.tex[0],
      uW1: W.tex[1],
      uW2: W.tex[2],
      uS0: S.tex[0],
      uS1: S.tex[1],
      uS2: S.tex[2],
      uH0: H.tex[0],
      uH1: H.tex[1],
      uH2: H.tex[2],
      uL0: t.light.tex[0],
      uL1: t.light.tex[1],
      uL2: t.light.tex[2],
      uF0: dead[0],
      uF1: dead[1],
      uF2: dead[2],
      uMind: mind ? [...stage(mind.gaze), mind.open, 1 - (mind.dark ?? 0)] : [0, 0, 0, 0],
      uReach: mind ? mind.reach * f.scene!.unit : 1,
      uTrip: trip ? [Math.max(0, trip.k), trip.travel, trip.roll, trip.seed] : [-1, 0, 0, 0],
      uView: view,
      uLP: lp,
      uLC: lc,
      uFBox: box('frame'),
      uHazeIn: hazeIn,
      uHazeOut: hazeOut,
      uFire: C.fire,
      uBloodC: C.blood ?? C.fire,
      uVeinA: C.veinA,
      uVeinB: C.veinB,
      uAmbC: C.amb,
      uSmokeC: smokeC,
      uCam: cam,
      uWin: win,
      uRes: t.comp.res,
      uT: T,
      uAmb: s.ambient,
      uHaze: s.haze,
      uShafts: s.shafts,
      uScat: s.scatter,
      uSmoke: s.smoke,
      uFlow: s.flow,
      uFlowSpeed: s.flowSpeed,
      uIrid: s.irid,
      uWet: s.wet,
      uRelief: s.relief,
      uCel: s.cel,
      uGrid: s.spriteRes,
      uGround: f.ground,
      uSky: C.sky,
      uHurt: f.hurt,
      uRim: s.rim,
      uHeroLight: s.heroLight,
      uFrame: f.scene || f.picked ? 0 : s.frame,
      uSkyCam: f.scene?.turn ?? FLAT,
      uSkyLens: f.scene ? [f.scene.lens * asp, f.scene.lens, f.scene.eye[0], f.scene.sunSize] : [0, 0, 0, 0],
      uSun: f.picked?.gaze ?? f.scene?.sun ?? [0, 0, 1],
      uLook: f.picked ? [f.picked.rot, f.picked.stare] : (f.scene?.look ?? [0, 0]),
      uBeat: f.beat,
      uCalm: f.calm ?? s.calm,
      uQuiet: f.quiet ?? 0,
      uCasts: new Float32Array(16).map((_, i) => f.casts?.[i] ?? 0),
      uAlong: along,
      uOpen: f.open ?? 0,
    });
    tri();
    this.alive = !!air;
    const fires = this.burn(f, s);
    if (fires) {
      const o = f.orbit;
      t.calm.size(...L(D));
      fires.draw(
        o
          ? f.blaze!.map(b => {
              const [x, y] = swing(o, b.x, b.y, 0);
              return { ...b, x, y };
            })
          : f.blaze!,
        {
          time: T,
          dim: f.dim ?? 0,
          him: f.him ?? 1.5,
          big: !!f.scene,
          view,
          lines: Math.round(Math.min(s.spriteRes, D)),
          focus: o ? swing(o, ...f.focus, 24) : f.focus,
          world: W.tex,
          foe: S.tex,
          hero: H.tex,
          picture: t.comp.tex[0],
          air: air?.tex,
        },
        t.calm,
      );
      [t.comp, t.calm] = [t.calm, t.comp];
    }
    if (f.scene?.day) {
      const d = (this.day ??= new Day(gl));
      t.calm.size(...L(D));
      d.draw(
        f.scene,
        f.scene.day,
        this.deep!,
        this.quad,
        {
          time: T,
          view,
          lines: Math.round(Math.min(s.worldRes, D)),
          grid: s.worldRes,
          world: W.tex,
          hero: H.tex,
          picture: t.comp.tex[0],
        },
        t.calm,
      );
      [t.comp, t.calm] = [t.calm, t.comp];
    } else this.day?.rest();
    if (f.sea && f.scene) {
      const q = f.sea,
        c = f.scene,
        v = new Float32Array(20),
        g = c.unseen?.gaze ?? [0, -999, 0];
      q.swells.slice(0, 5).forEach((e, i) => v.set(e, i * 4));
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      this.sea().use({
        uW0: t.world.tex[0],
        uH0: t.hero.tex[0],
        uView: view,
        uSwells: v,
        uShore: [q.from, q.to, q.stir, 0],
        uGaze: [g[0], g[1], 0, c.unseen?.reach ?? 50],
        uEye: c.eye,
        uRight: c.turn.slice(0, 3),
        uUp: c.turn.slice(3, 6),
        uBack: c.turn.slice(6, 9),
        uRes: t.comp.res,
        uT: T,
        uGrid: s.playerRes,
        uLens: c.lens,
        uFar: c.far,
        uUnit: c.unit,
      });
      tri();
      gl.disable(gl.BLEND);
    }
    if (s.settle + s.hold + s.back > 0) {
      const lines = Math.min(s.worldRes, D);
      t.calm.size(...L(D)).bind();
      p.calm.use({
        uC: t.comp.tex[0],
        uW0: W.tex[0],
        uW2: W.tex[2],
        uS0: S.tex[0],
        uS2: S.tex[2],
        uH0: H.tex[0],
        uK: [s.settle, s.settleNear, s.hold, s.back],
        uRes: t.calm.res,
        uGrid: [Math.round(lines * asp), lines],
      });
      tri();
      [t.comp, t.calm] = [t.calm, t.comp];
    } else if (t.calm.w > 2) t.calm.size(2, 2);
    if (s.neat > 0 && !f.fabric) {
      const lines = Math.min(s.worldRes, D);
      t.neat.size(Math.round(lines * asp), lines).bind();
      p.neat.use({
        uC: t.comp.tex[0],
        uW0: W.tex[0],
        uW2: W.tex[2],
        uS0: S.tex[0],
        uS2: S.tex[2],
        uH0: H.tex[0],
        uH2: H.tex[2],
        uView: view,
        uRes: t.comp.res,
        uGrid: t.neat.res,
        uK: s.neat,
        uGround: f.ground,
        uScene: f.scene ? 1 : 0,
        uSofts: this.softs.step(f.soft, T).n,
        uSoft: this.softs.data,
        uRest: s.aim,
        uLine: s.ink,
        uT: T,
      });
      tri();
      t.calm.size(...L(D)).bind();
      p.neaten.use({ uC: t.comp.tex[0], uN: t.neat.tex[0], uRes: t.calm.res, uK: s.neat });
      tri();
      [t.comp, t.calm] = [t.calm, t.comp];
    }
    clock.begin('Corruption and particles');
    if (f.blood?.n) {
      const n = Math.min(f.blood.n, 256);
      t.comp.bind();
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.bindVertexArray(this.markV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.markB);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.blood.data, 0, n * 8);
      this.blood().use({
        uH0: H.tex[0],
        uView: view,
        uRes: t.comp.res,
        uBlood: C.blood ?? C.fire,
        uT: T,
        uGrid: s.playerRes,
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.quad);
    }
    if (f.embers?.n) {
      const n = Math.min(f.embers.n, 256);
      t.comp.bind();
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.bindVertexArray(this.markV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.markB);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.embers.data, 0, n * 8);
      this.ember().use({ uView: view, uFire: C.fire, uT: T, uGrid: s.playerRes });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.quad);
    }
    if (f.marks.n) {
      t.comp.bind();
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
      gl.bindVertexArray(this.markV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.markB);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.marks.data, 0, Math.min(f.marks.n, 256) * 8);
      p.mark.use({ uH0: H.tex[0], uView: view, uRes: t.comp.res, uFire: C.fire, uT: T, uGrid: s.playerRes });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(f.marks.n, 256));
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.quad);
    }
    if (this.shreds && this.bits!.program.ready(this.parallel)) {
      t.comp.bind();
      gl.colorMask(true, true, true, false);
      this.bits!.draw(view, Math.min(s.playerRes, D), t.comp.h, T, f.ground, this.from);
      gl.colorMask(true, true, true, true);
      gl.bindVertexArray(this.quad);
    }
    if (f.strands?.length) {
      const n = Math.min(96, f.strands.length),
        at = f.scene?.unseen ? stage(f.scene.unseen.gaze) : [0, 0];
      for (let i = 0; i < n; i++) {
        const q = f.strands[i];
        this.strandD.set(
          [q.x, q.y, q.half, q.high, q.angle, q.long, q.string ? 1 : 0, q.focus, q.phase, q.bright, q.end, q.seed],
          i * 12,
        );
      }
      t.comp.bind();
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE);
      gl.bindVertexArray(this.strandV);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.strandB);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.strandD, 0, n * 12);
      this.strands().use({
        uH0: t.hero.tex[0],
        uView: view,
        uRes: t.comp.res,
        uT: T,
        uGrid: s.playerRes,
        uGaze: [at[0], at[1], 0, f.scene?.unseen ? f.scene.unseen.reach * f.scene.unit : 1],
      });
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.quad);
    }
    let img = t.comp;
    if (f.outside && f.outside.k > 0) {
      const q = f.outside;
      t.shade.size(...L(D)).bind();
      p.shade.use({
        uC: img.tex[0],
        uW0: W.tex[0],
        uS0: S.tex[0],
        uH0: H.tex[0],
        uView: view,
        uWin: f.orbit ? swing(f.orbit, C.win[0], C.win[1], -480) : win,
        uK: [q.k, q.tilt, q.squeeze],
        uEdge: hazeIn,
        uT: T,
      });
      tri();
      img = t.shade;
    }
    if (s.corrupt + s.trails + s.tear + s.rot + s.noise > 0) {
      const [a, b] = this.flip ? [t.moshA, t.moshB] : [t.moshB, t.moshA];
      this.flip = !this.flip;
      a.size(...L(D));
      b.size(...L(D));
      a.bind();
      p.mosh.use({
        uC: img.tex[0],
        uPrev: b.tex[0],
        uT: T,
        uH: H.tex[0],
        uCor: s.corrupt,
        uTrail: s.trails,
        uTear: s.tear,
        uRot: s.rot,
        uNoise: s.noise,
        uGuard: s.guard,
        uRes: a.res,
      });
      tri();
      img = a;
    }
    if (f.fabric) {
      this.weaver().draw(
        f.fabric,
        t.cloth.size(...L(D)),
        view,
        T,
        img.tex[0],
        H.tex[0],
        s.playerRes,
        n => this.deep?.loaded(n),
        [s.back, s.hold],
      );
      img = t.cloth;
    } else if (t.cloth.w > 2) t.cloth.size(2, 2);
    if (f.well && f.well.ring + f.well.k > 0.01) {
      const q = f.well;
      t.omen.size(...L(D)).bind();
      this.wells().use({
        uC: img.tex[0],
        uH0: H.tex[0],
        uView: view,
        uAt: [q.x, q.y, q.r, q.k],
        uRing: q.ring,
        uT: T,
        uGrid: s.playerRes,
      });
      tri();
      img = t.omen;
    }
    if (f.waves?.length) {
      const w = f.waves.slice(-4);
      t.bend.size(...L(D)).bind();
      p.bend.use({
        uC: img.tex[0],
        uView: view,
        uHero: f.focus,
        uWaves: w.length,
        uWave: new Float32Array(16).map((_, i) => {
          const v = w[i >> 2];
          return v ? [v.x, v.y, v.radius, v.push][i & 3] : 0;
        }),
      });
      tri();
      img = t.bend;
    }
    if (f.picked && !this.picks().clear(f.picked)) {
      this.picks().cover(f.picked, img.tex[0], t.omen.size(...L(D)), view, T, s.playerRes, this.quad);
      img = t.omen;
    }
    if (f.omen) {
      const n = f.omen,
        m = n.m ?? [];
      t.omen.size(...L(D)).bind();
      p[n.kind].use({
        uC: img.tex[0],
        uW0: W.tex[0],
        uW1: W.tex[1],
        uW2: W.tex[2],
        uS0: S.tex[0],
        uS1: S.tex[1],
        uS2: S.tex[2],
        uH0: H.tex[0],
        uH1: H.tex[1],
        uView: view,
        uAt: n.at,
        uTo: n.to ?? n.at,
        uK: n.k,
        uM: [m[0] ?? 0, m[1] ?? 0, m[2] ?? 0, m[3] ?? 0],
        uHot: n.hot,
        uT: T,
      });
      tri();
      img = t.omen;
    } else if (t.omen.w > 2 && !f.well && !f.picked) t.omen.size(2, 2); // hands the memory back
    if (f.nuke) {
      const n = f.nuke;
      t.nuke.size(...L(D)).bind();
      p.nuke.use({
        uC: img.tex[0],
        uView: view,
        uAt: [n.x, n.y],
        uK: [n.draw, n.radius, n.after, n.still ? 1 : 0],
        uT: T,
      });
      tri();
      img = t.nuke;
    }
    if (f.breach) {
      const q = f.breach,
        [, , hw, hh] = this.base;
      if (q.sky) {
        t.whole.size(...L(Math.min(D, 720)));
        this.copy(img, t.whole);
      }
      const on = { uHole: q.hole, uHalf: [hw, hh], uGlow: q.glow };
      t.shards.size(...L(D)).clear();
      gl.enable(gl.DEPTH_TEST);
      const g = this.wall();
      gl.bindVertexArray(g.v);
      p.stone.use({
        ...on,
        uPic: t.whole.tex[0],
        uH0: H.tex[0],
        uHim: q.sky ? 1 : 0,
        uWhen: q.when,
        uT: q.t,
        uIn: q.in,
      });
      gl.drawArrays(gl.TRIANGLES, 0, g.n);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(this.quad);
      t.bend.size(...L(D)).bind();
      const k = q.sky,
        K = k?.colours ?? C,
        c = f.scene;
      p.breach.use({
        ...on,
        uC: img.tex[0],
        uPic: t.whole.tex[0],
        uStones: t.shards.tex[0],
        uH0: H.tex[0],
        uView: this.base,
        uSkyCam: k?.turn ?? c?.turn ?? FLAT,
        uSkyLens: k
          ? [k.lens * asp, k.lens, k.east, k.size]
          : c
            ? [c.lens * asp, c.lens, c.eye[0], c.sunSize]
            : [1, 1, 0, 0.1],
        uSun: k?.sun ?? c?.sun ?? [0, 0, -1],
        uLook: [0, 0],
        uHazeIn: K.hazeIn,
        uHazeOut: K.hazeOut,
        uVeinB: K.veinB,
        uT: k?.time ?? T,
        uKept: k ? 0 : Math.max(0.001, q.kept),
        uRays: q.rays,
      });
      tri();
      img = t.bend;
    } else if (f.shards) {
      const q = f.shards,
        wide = this.base;
      if (!q.kept) {
        t.whole.size(...L(Math.min(D, 720)));
        this.copy(img, t.whole);
      }
      const to = t.shards.size(...L(D)).clear();
      if (q.kept) this.copy(img, to);
      else gl.clearBufferfv(gl.COLOR, 0, [q.glow[0] * q.power, q.glow[1] * q.power, q.glow[2] * q.power, 1]);
      to.bind();
      gl.enable(gl.DEPTH_TEST);
      gl.bindVertexArray(this.slabs);
      p.shard.use({
        uPic: t.whole.tex[0],
        uK: [q.reach, q.heave, q.t, 15],
        uHole: q.hole,
        uHalf: [wide[2], wide[3]],
        uCam: q.cam,
        uGlow: q.glow,
        uPower: q.power,
      });
      gl.drawArrays(gl.TRIANGLES, 0, this.corners);
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(this.quad);
      img = to;
    } else if (t.whole.w > 2) for (const k of ['whole', 'shards']) t[k].size(2, 2);
    t.dust.size(...L(s.dustRes)).clear();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const du = {
      uView: view,
      uT: T,
      uSize: s.dustSize,
      uSparks: s.sparks * (f.fabric ? 1 : 1 - 0.55 * s.neat),
      uLines: t.dust.h,
      uCols: C.dust,
      uCam: along,
      uFrom: road?.x ?? 0,
      uBlood: C.blood ?? C.fire,
      uAsh: f.ash ?? 0,
      uAshCol: f.scene ? [0.062, 0.042, 0.036] : [0.16, 0.17, 0.2],
    };
    p.dust.use({ ...du, uMode: 0 });
    if (s.dust && !f.fabric) gl.drawArrays(gl.POINTS, 0, s.dust);
    gl.bindVertexArray(this.bV);
    p.dust.use({ ...du, uMode: 1 });
    if (!f.fabric) gl.drawArrays(gl.POINTS, 0, 400);
    gl.bindVertexArray(this.quad);
    gl.disable(gl.BLEND);
    clock.begin('Glow');
    let src = img,
      h = 540;
    for (let i = 0; i < 6; i++) {
      h /= 2;
      const d = this.down[i].size(...L(h));
      d.bind();
      p.down.use({
        uC: src.tex[0],
        uP: t.dust.tex[0],
        uPx: [1 / d.w, 1 / d.h],
        uFirst: i ? 0 : 1,
        uKnee: 0.32,
        uMost: 2.6 + 3.4 * grand,
      });
      tri();
      src = d;
    }
    for (let i = 4; i >= 0; i--) {
      const d = this.up[i].size(...this.down[i].res);
      d.bind();
      p.up.use({ uC: src.tex[0], uP: this.down[i].tex[0], uPx: [1 / src.w, 1 / src.h], uR: s.glowSize });
      tri();
      src = d;
    }
    clock.begin('Pixels and finish');
    t.style.size(...full).bind();
    p.style.use({
      uC: img.tex[0],
      uRes: full,
      uPx: Math.max(1, (s.pixelSize * full[1]) / 1080),
      uPxAmt: s.pixelAmt,
      uQuant: s.quant,
      uBits: s.bits,
      uPal: s.palLock,
      uDither: s.dither,
      uExpo: s.expo * light,
      uCon: s.contrast,
      uFxAmt: s.fxAmt,
      uT: T,
      uSat: s.sat,
      uPalC: C.palette,
      uFx: Math.max(0, FX.indexOf(s.fx)),
    });
    tri();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, ...full);
    p.post.use({
      uC: t.style.tex[0],
      uB: src.tex[0],
      uP: t.dust.tex[0],
      uRes: full,
      uT: T,
      uGlow: (s.glow + Math.max(0, GRAND - s.glow) * grand) * light * light,
      uCA: s.aberr,
      uGrain: s.grain,
      uVig: s.vignette,
      uDist: s.distort,
      uDSpeed: s.distSpeed,
      uDNoise: s.distNoise,
      uPOn: 1,
      uWhite: Math.max(0, -(f.fade ?? 0)),
      uCrt: s.crt,
      uTint: C.vignette,
    });
    tri();
    if (this.layer !== 'final') {
      const m = Object.keys(LAYERS).indexOf(this.layer),
        pick = (i: number) => [W.tex[i], S.tex[i], H.tex[i]],
        [w, b, h] = pick(m === 1 || m === 5 ? 1 : m === 4 || m === 6 ? 2 : 0);
      p.layer.use({
        uW: w,
        uS: b,
        uH: h,
        uSA: S.tex[0],
        uHA: H.tex[0],
        uWA: W.tex[0],
        uL: t.light.tex[2],
        uRaw: img.tex[0],
        uG: src.tex[0],
        uMode: m,
      });
      tri();
    }
    clock.end();
    if (!this.fence) this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }
}
