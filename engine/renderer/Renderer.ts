// Draws one frame from a world state and a look. Knows nothing about the laboratory.
import { createGL, Program, Target, type GL } from './gl';
import { Carvings, type Sculpture } from './Carvings';
import { Sprites, type Sheet, type Sprite } from './Sprites';
import type { Look } from './settings';
import { Timer } from './Timer';
import unpackF from '../shaders/passes/unpack.glsl';
import pieceV from '../shaders/passes/piece.vert.glsl'; import pieceF from '../shaders/passes/piece.frag.glsl'; import partV from '../shaders/passes/part.vert.glsl'; import partF from '../shaders/passes/part.frag.glsl';
import worldF from '../shaders/passes/world.glsl'; import shadowF from '../shaders/passes/shadow.glsl'; import compF from '../shaders/passes/comp.glsl'; import moshF from '../shaders/passes/mosh.glsl'; import dustV from '../shaders/passes/dust.vert.glsl'; import dustF from '../shaders/passes/dust.frag.glsl';
import downF from '../shaders/passes/down.glsl'; import upF from '../shaders/passes/up.glsl'; import styleF from '../shaders/passes/style.glsl'; import postF from '../shaders/passes/post.glsl'; import markV from '../shaders/passes/mark.vert.glsl'; import markF from '../shaders/passes/mark.frag.glsl'; import layerF from '../shaders/passes/layer.glsl';

export interface Light { at: [number, number, number]; range: number; color: number[]; k: number; air: number }
export interface Piece { piece: string; x: number; y: number; angle: number; scale: number; mirror: number; z: number; flail: number }
export interface Colours { hazeIn: number[]; hazeOut: number[]; amb: number[]; smoke: number[]; fire: number[]; veinA: number[]; veinB: number[]; vignette: number[]; dust: Float32Array; palette: Float32Array; sky: number; win: [number, number]; mats: Float32Array }
export interface Frame { time: number; cam: number; ground: number; pieces: Piece[]; limbs: { data: Float32Array; n: number }; sprites: Sprite[]; marks: { data: Float32Array; n: number; cap: number }; lights: Light[]; colours: Colours; hurt: number; beat: number; focus: [number, number] }
export const LAYERS = { final: 'Final picture', material: 'Material', normal: 'Normals', depth: 'Depth', shade: 'Hollows', wetness: 'Wetness', emit: 'Emission', light: 'Light in the air', raw: 'Before pixels', glow: 'Glow' } as const;
export type Layer = keyof typeof LAYERS;
const FX = ['none', '-', '--', 'halftone', 'contour', 'mirror'];

// Pulls a colour towards a chosen one while keeping its brightness.
const tint = (c: number[], hex: string, k: number): number[] => { if (!k) return c; const t = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), y = (v: number[]) => v[0] * .3 + v[1] * .5 + v[2] * .2 + 1e-4, g = Math.min(6, y(c) / y(t)); return c.map((v, i) => v + (t[i] * g - v) * k); };
export class Renderer {
  gl: GL; view: number[] = [0, 108, 192, 108]; base: number[] = this.view; layer: Layer = 'final'; lost = false;
  timer = null as Timer | null; private p!: Record<string, Program>; private t!: Record<string, Target>; private down!: Target[]; private up!: Target[]; private quad!: WebGLVertexArrayObject; private limbV!: WebGLVertexArrayObject; private limbB!: WebGLBuffer; private bV!: WebGLVertexArrayObject; private bB!: WebGLBuffer;
  private markV!: WebGLVertexArrayObject; private markB!: WebGLBuffer; private burst = new Float32Array(400 * 8).fill(-99); private burstAt = 0; private carvings!: Carvings; private sprites!: Sprites; private parallel: any = null; private fence: WebGLSync | null = null; private place = ''; private flip = false;
  private lose = (e: Event) => { e.preventDefault(); this.lost = true; };
  /** shared: pieces every place needs. A place is one more sculpture, loaded when it is first shown. */
  constructor(public canvas: HTMLCanvasElement, private sculptures: Record<string, Sculpture>, private files: Record<string, string>, private shared: string[], private sheet: Sheet) {
    this.gl = createGL(canvas); this.init(); canvas.addEventListener('webglcontextlost', this.lose);
  }
  private init() {
    const gl = this.gl; gl.getExtension('EXT_color_buffer_float'); const P = (n: string, f: string, v?: string) => new Program(gl, n, f, v), T = (f: number[], d = false) => new Target(gl, f, d), F = gl.RGBA16F, B = gl.RGBA8, S = [F, B, B];
    this.p = { unpack: P('unpack', unpackF), piece: P('piece', pieceF, pieceV), part: P('part', partF, partV), world: P('world', worldF), shadow: P('shadow', shadowF), comp: P('comp', compF), mosh: P('mosh', moshF), dust: P('dust', dustF, dustV), down: P('down', downF), up: P('up', upF), style: P('style', styleF), post: P('post', postF), mark: P('mark', markF, markV), layer: P('layer', layerF) };
    this.t = { world: T(S), foe: T(S, true), hero: T(S, true), light: T([B, B, F]), comp: T([F]), moshA: T([F]), moshB: T([F]), dust: T([F]), style: T([B]) }; this.down = Array.from({ length: 6 }, () => T([F])); this.up = Array.from({ length: 5 }, () => T([F]));
    this.quad = gl.createVertexArray()!; const buf = (bytes: number, n: number, stride: number, div: number) => { const v = gl.createVertexArray()!, b = gl.createBuffer()!; gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW); for (let i = 0; i < n; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, stride, i * 16); gl.vertexAttribDivisor(i, div); } return [v, b] as const; };
    [this.limbV, this.limbB] = buf(400 * 48, 3, 48, 1);[this.markV, this.markB] = buf(256 * 32, 2, 32, 1);[this.bV, this.bB] = buf(this.burst.byteLength, 2, 32, 0); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.burst); gl.disable(gl.DITHER);
    this.timer = new Timer(gl); this.parallel = gl.getExtension('KHR_parallel_shader_compile'); this.carvings = new Carvings(gl, this.p.unpack, this.files); this.sprites = new Sprites(gl, this.sheet);
  }
  /** Loads what a place needs, a little per call. Returns 0..1; call once per frame until it reaches 1. */
  prepare(place: string): number {
    if (place === this.place) return 1; const all = Object.values(this.p), done = all.filter(p => p.ready(this.parallel)).length;
    if (done < all.length) return done / all.length * .3; for (const p of [...all, this.sprites.program]) p.warm(); if (!this.sprites.want()) return .3;
    const got = this.carvings.want([...this.shared, place], this.quad); if (got < 1) return .3 + got * .69;
    this.carvings.keep([...this.shared, place]); this.place = place; return 1;
  }
  /** True while the graphics card is still drawing an earlier frame. Waiting for it keeps work from piling up. */
  get busy() { const { gl } = this; if (!this.fence) return false; const r = gl.clientWaitSync(this.fence, 0, 0); if (r === gl.TIMEOUT_EXPIRED) return true; gl.deleteSync(this.fence); this.fence = null; return false; }
  /** Gives the graphics memory back. The canvas cannot be used again. */
  dispose() { this.canvas.removeEventListener('webglcontextlost', this.lose); this.lost = true; this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  splash(x: number, y: number, n: number, time: number, power = 70) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = power * (.2 + Math.random()); this.burst.set([x, y, Math.cos(a) * v, Math.sin(a) * v + 24, time, .8 + Math.random() * 1.8, 2 + Math.floor(Math.random() * 2), 0], this.burstAt++ % 400 * 8); } this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.bB); this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.burst); }
  resize(cssW: number, cssH: number, scale: number) { const w = Math.max(2, Math.round(cssW * scale)), h = Math.max(2, Math.round(cssH * scale)); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; } const a = w / h, H = Math.max(108, 118 / a); this.base = [0, H, H * a, H]; this.view = this.base; }
  // The camera never leaves the stage, so panning needs some zoom to have room.
  private aim(f: Frame, s: Look) { const [bx, by, bw, bh] = this.base, z = Math.max(1, s.zoom), rx = bw - bw / z, ry = bh - bh / z, lim = (v: number, r: number) => Math.max(-r, Math.min(r, v)); this.view = [bx + lim(s.panX * rx + f.focus[0] * s.follow, rx), by + lim(s.panY * ry + (f.focus[1] - by) * s.follow, ry), bw / z, bh / z]; }
  render(f: Frame, s: Look, q = 1) {
    if (this.lost || !this.place) return; this.aim(f, s); const { gl, p, t, view } = this, clock = this.timer!, T = f.time, C = f.colours, asp = view[2] / view[3], L = (n: number) => [n * asp, n] as [number, number], cam = [f.cam, 0], full: [number, number] = [this.canvas.width, this.canvas.height], tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3), carved = (n: string) => this.carvings.get(n), nave = carved(this.place), ledge = carved('ledge'), front = carved('frame'), box = (n: string) => this.sculptures[n].box;
    const D = Math.min(s.detailRes, 1080) * q; gl.disable(gl.BLEND); gl.bindVertexArray(this.quad);
    const skin = { uSurf: s.surf, uOrg: s.organic, uCx: s.complex, uTexRes: s.texRes, uLT: T };
    clock.begin('Surfaces'); t.world.size(...L(D)).bind(); p.world.use({ uNA: nave.tex[0], uNB: nave.tex[1], uNC: nave.tex[2], uLA: ledge.tex[0], uLB: ledge.tex[1], uLC: ledge.tex[2], uView: view, uNBox: box(this.place), uLBox: box('ledge'), uCam: cam, uRes: t.world.res, uT: T, uGrid: s.worldRes, uInner: s.inner, uGround: f.ground, uNScale: 33, uLScale: 34, uBreath: s.breath, ...skin }); tri();
    t.foe.size(...L(D)).clear(); gl.enable(gl.DEPTH_TEST);
    for (const k of f.pieces) { const b = carved(k.piece); p.piece.use({ uA: b.tex[0], uB: b.tex[1], uC: b.tex[2], uView: view, uBox: box(k.piece), uPose: [k.x, k.y, k.angle, k.scale], uRes: t.foe.res, uMirror: k.mirror, uT: T, uZ: k.z, uGrid: s.spriteRes, uInner: s.inner, uWarp: s.warp, uDisp: s.displace, uFlail: k.flail, uCount: 1, ...skin }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    t.hero.size(...L(D)).clear(); gl.bindVertexArray(this.limbV); gl.bindBuffer(gl.ARRAY_BUFFER, this.limbB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.limbs.data, 0, f.limbs.n * 12); p.part.use({ uView: view, uRes: t.hero.res, uGrid: s.playerRes, uMat: C.mats }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, f.limbs.n); gl.bindVertexArray(this.quad); this.sprites.draw(f.sprites, view, t.hero.res, s.playerRes, s.inner); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.quad);
    const lp = new Float32Array(32), lc = new Float32Array(32); f.lights.slice(0, 8).forEach((l, i) => { lp.set([...l.at, l.range], i * 4); lc.set([...tint(l.color, s.lightCol, s.lightTint).map(v => v * l.k * s.light), Math.max(l.air, 1e-4)], i * 4); });
    const win = [C.win[0] - f.cam * .22, C.win[1]];
    const hazeIn = tint(C.hazeIn, s.fogCol, s.fogTint), hazeOut = tint(C.hazeOut, s.fogCol, s.fogTint), smokeC = tint(C.smoke, s.fogCol, s.fogTint);
    clock.begin('Shadows and air'); t.light.size(...L(s.lightRes)).bind(); p.shadow.use({ uW: t.world.tex[0], uS: t.foe.tex[0], uView: view, uLP: lp, uLC: lc, uWin: win, uT: T, uShadow: s.shadow, uGround: f.ground, uFogAmt: 1 }); tri();
    clock.begin('Lighting'); t.comp.size(...L(D)).bind(); p.comp.use({ uW0: t.world.tex[0], uW1: t.world.tex[1], uW2: t.world.tex[2], uS0: t.foe.tex[0], uS1: t.foe.tex[1], uS2: t.foe.tex[2], uH0: t.hero.tex[0], uH1: t.hero.tex[1], uH2: t.hero.tex[2], uL0: t.light.tex[0], uL1: t.light.tex[1], uL2: t.light.tex[2], uF0: front.tex[0], uF1: front.tex[1], uF2: front.tex[2], uView: view, uLP: lp, uLC: lc, uFBox: box('frame'), uHazeIn: hazeIn, uHazeOut: hazeOut, uFire: C.fire, uVeinA: C.veinA, uVeinB: C.veinB, uAmbC: C.amb, uSmokeC: smokeC, uCam: cam, uWin: win, uRes: t.comp.res, uT: T, uAmb: s.ambient, uHaze: s.haze, uShafts: s.shafts, uScat: s.scatter, uSmoke: s.smoke, uFlow: s.flow, uFlowSpeed: s.flowSpeed, uIrid: s.irid, uWet: s.wet, uRelief: s.relief, uCel: s.cel, uGrid: s.spriteRes, uGround: f.ground, uSky: C.sky, uHurt: f.hurt, uRim: s.rim, uHeroLight: s.heroLight, uFrame: s.frame, uBeat: f.beat, uCalm: s.calm }); tri();
    clock.begin('Corruption and particles'); if (f.marks.n) { t.comp.bind(); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindVertexArray(this.markV); gl.bindBuffer(gl.ARRAY_BUFFER, this.markB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.marks.data, 0, Math.min(f.marks.n, 256) * 8); p.mark.use({ uView: view, uRes: t.comp.res, uFire: C.fire, uT: T, uGrid: s.playerRes }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.min(f.marks.n, 256)); gl.disable(gl.BLEND); gl.bindVertexArray(this.quad); }
    let img = t.comp; if (s.corrupt + s.trails + s.tear + s.rot + s.noise > 0) { const [a, b] = this.flip ? [t.moshA, t.moshB] : [t.moshB, t.moshA]; this.flip = !this.flip; a.size(...L(D)); b.size(...L(D)); a.bind(); p.mosh.use({ uC: t.comp.tex[0], uPrev: b.tex[0], uT: T, uH: t.hero.tex[0], uCor: s.corrupt, uTrail: s.trails, uTear: s.tear, uRot: s.rot, uNoise: s.noise, uGuard: s.guard, uRes: a.res }); tri(); img = a; }
    t.dust.size(...L(s.dustRes)).clear(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const du = { uView: view, uT: T, uSize: s.dustSize, uLines: t.dust.h, uCols: C.dust, uCam: cam }; p.dust.use({ ...du, uMode: 0 }); if (s.dust) gl.drawArrays(gl.POINTS, 0, s.dust); gl.bindVertexArray(this.bV); p.dust.use({ ...du, uMode: 1 }); gl.drawArrays(gl.POINTS, 0, 400); gl.bindVertexArray(this.quad); gl.disable(gl.BLEND);
    clock.begin('Glow'); let src = img, h = 540; for (let i = 0; i < 6; i++) { h /= 2; const d = this.down[i].size(...L(h)); d.bind(); p.down.use({ uC: src.tex[0], uP: t.dust.tex[0], uPx: [1 / d.w, 1 / d.h], uFirst: i ? 0 : 1, uKnee: .32 }); tri(); src = d; } for (let i = 4; i >= 0; i--) { const d = this.up[i].size(...this.down[i].res); d.bind(); p.up.use({ uC: src.tex[0], uP: this.down[i].tex[0], uPx: [1 / src.w, 1 / src.h], uR: s.glowSize }); tri(); src = d; }
    clock.begin('Pixels and finish'); t.style.size(...full).bind(); p.style.use({ uC: img.tex[0], uRes: full, uPx: Math.max(1, s.pixelSize * full[1] / 1080), uPxAmt: s.pixelAmt, uQuant: s.quant, uBits: s.bits, uPal: s.palLock, uDither: s.dither, uExpo: s.expo, uCon: s.contrast, uFxAmt: s.fxAmt, uT: T, uSat: s.sat, uPalC: C.palette, uFx: Math.max(0, FX.indexOf(s.fx)) }); tri();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, ...full); p.post.use({ uC: t.style.tex[0], uB: src.tex[0], uP: t.dust.tex[0], uRes: full, uT: T, uGlow: s.glow, uCA: s.aberr, uGrain: s.grain, uVig: s.vignette, uDist: s.distort, uDSpeed: s.distSpeed, uDNoise: s.distNoise, uPOn: 1, uCrt: s.crt, uTint: C.vignette }); tri();
    if (this.layer !== 'final') { const m = Object.keys(LAYERS).indexOf(this.layer), pick = (i: number) => [t.world.tex[i], t.foe.tex[i], t.hero.tex[i]], [w, b, h] = pick(m === 1 || m === 5 ? 1 : m === 4 || m === 6 ? 2 : 0); p.layer.use({ uW: w, uS: b, uH: h, uSA: t.foe.tex[0], uHA: t.hero.tex[0], uWA: t.world.tex[0], uL: t.light.tex[2], uRaw: img.tex[0], uG: src.tex[0], uMode: m }); tri(); }
    clock.end(); if (!this.fence) this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  }
}
