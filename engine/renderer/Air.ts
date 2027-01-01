// The living air of a hall: smoke that flows and light that travels through it. A test, off unless the look asks for it.
// Nothing here is worked out per pixel of the screen: the grids are 448 x 256 and 224 x 128 whatever the screen is.
import { Program, Target, type GL } from './gl';
import moveF from '../shaders/passes/airmove.glsl'; import swellF from '../shaders/passes/airswell.glsl'; import pressF from '../shaders/passes/airpress.glsl'; import freeF from '../shaders/passes/airfree.glsl'; import smokeF from '../shaders/passes/airsmoke.glsl'; import litF from '../shaders/passes/airlit.glsl'; import cascadeF from '../shaders/passes/cascade.glsl'; import castF from '../shaders/passes/blazecast.glsl'; import blazeF from '../shaders/passes/blaze.glsl';
/** Something that goes through the air. vx, vy: how fast; r: how wide; grab: how firmly it takes the air along, 0..1; push: how hard it blows outwards; clear: how much smoke it wipes away in one picture, 0..1; under 0 it brings that much along. */
export interface Stir { x: number; y: number; vx: number; vy: number; r: number; grab: number; push?: number; clear?: number }
/** Something that burns strongly enough to light the hall and throw shadows. z: how far in front of him; reach: how far its light goes; wide: how large it is itself; k: how strong. */
export interface Blaze { x: number; y: number; z: number; reach: number; wide: number; color: number[]; k: number }
const MOST = 24, W = 448, H = 256, RINGS = 5, PRESS = 14, /** How much of the hall's old light gives way. */ DIM = .48;
export interface AirFrame { stirs: Stir[]; time: number; ground: number; beat: number; fire: number[]; /** x, y, z, reach and colour, haze of eight lamps. */ lamps: [Float32Array, Float32Array]; view: number[]; /** The creature, and him: surfaces as Renderer draws them. */ foe: WebGLTexture[]; hero: WebGLTexture[]; nuke?: { x: number; y: number; draw: number; radius: number; after: number }; /** Draws the fire into the grid. */ flare: (view: number[], res: [number, number]) => void }
export class Air {
  /** Its middle and half its size on the stage: one cell of the light is one stage unit. */ readonly box = [0, 108, W / 2, H / 2];
  private p: Record<string, Program>; private v: Target[]; private smoke: Target[]; private press: Target[]; private swell: Target; private flare: Target; private field: Target[]; private ring: Target[]; private glow: Target; /** The light, and the smoke beside it. */ private both: Target; /** Who stands in whose light. */ private cast: Target; private lampAt = new Float32Array(16); private lampHue = new Float32Array(16); private at = -1; /** Pictures drawn without it. */ private idle = 0; private stir = new Float32Array(MOST * 4); private how = new Float32Array(MOST * 4);
  constructor(private gl: GL) {
    const P = (n: string, f: string) => new Program(gl, n, f), T = (f: number) => new Target(gl, [f]), F = gl.RGBA16F;
    this.p = { move: P('airmove', moveF), swell: P('airswell', swellF), press: P('airpress', pressF), free: P('airfree', freeF), smoke: P('airsmoke', smokeF), lit: P('airlit', litF), cascade: P('cascade', cascadeF), cast: P('blazecast', castF), blaze: P('blaze', blazeF) };
    this.v = [T(gl.RG16F), T(gl.RG16F)]; this.press = [T(gl.R16F), T(gl.R16F)]; this.swell = T(gl.R16F); this.smoke = [T(F), T(F)]; this.flare = T(F); this.field = Array.from({ length: RINGS }, () => T(F)); this.ring = [T(F), T(F)]; this.glow = T(F); this.both = T(F); this.cast = T(gl.RGBA8);
  }
  get programs() { return Object.values(this.p); }
  get tex() { return { uGlow: this.both.tex[0], uAirBox: this.box }; }
  /** Call with no blending and the full-screen triangle bound. flare may change both; it has to put them back. */
  step(f: AirFrame) {
    const { gl, p, box } = this, tri = () => gl.drawArrays(gl.TRIANGLES, 0, 3), gone = f.time - this.at, fresh = this.at < 0 || gone < 0 || gone > .5, dt = fresh ? 1 / 60 : Math.min(gone, 1 / 30);
    for (const t of [...this.smoke, this.flare, this.glow, ...this.ring]) t.size(W, H); for (const t of [...this.v, ...this.press, this.swell]) t.size(W / 2, H / 2); this.field.forEach((t, i) => t.size(W >> i, H >> i)); if (fresh) for (const t of [...this.v, ...this.press, this.glow]) t.clear();
    this.idle = 0; this.flare.clear(); f.flare(box, [W, H]);
    // While time stands still so does the smoke, but the light is still worked out.
    if (gone !== 0) {
      this.at = f.time; const n = Math.min(f.stirs.length, MOST); this.how.fill(0); f.stirs.slice(0, MOST).forEach((s, i) => { this.stir.set([s.x, s.y, s.vx, s.vy], i * 4); this.how.set([Math.max(1, s.r), s.grab, s.push ?? 0, s.clear ?? 0], i * 4); });
      const k = f.nuke, same = { uBox: box, uStir: this.stir, uHow: this.how, uStirs: n, uT: f.time, uDt: dt, uGround: f.ground };
      const turn = (a: Target[], go: () => void) => { a[1].bind(); go(); tri(); a.reverse(); };
      turn(this.v, () => p.move.use({ ...same, uV: this.v[0].tex[0], uAir: this.smoke[0].tex[0], uNuke: k ? [k.x, k.y, k.draw, k.radius] : [0, 0, 0, -1], uAfter: k?.after ?? 0 }));
      this.swell.bind(); p.swell.use({ uV: this.v[0].tex[0] }); tri(); for (let i = 0; i < PRESS; i++) turn(this.press, () => p.press.use({ uP: this.press[0].tex[0], uSwell: this.swell.tex[0] }));
      turn(this.v, () => p.free.use({ uV: this.v[0].tex[0], uP: this.press[0].tex[0] }));
      turn(this.smoke, () => p.smoke.use({ ...same, uV: this.v[0].tex[0], uAir: this.smoke[0].tex[0], uLit: this.flare.tex[0], uNew: fresh ? 1 : 0 }));
    }
    this.field[0].bind(); p.lit.use({ uS0: f.foe[0], uS1: f.foe[1], uS2: f.foe[2], uH0: f.hero[0], uH2: f.hero[2], uFlare: this.flare.tex[0], uAir: this.smoke[0].tex[0], uGlow: this.glow.tex[0], uAirBox: box, uView: f.view, uFire: f.fire, uGround: f.ground, uBeat: f.beat, uLP: f.lamps[0], uLC: f.lamps[1] }); tri();
    for (let i = 1; i < RINGS; i++) { const a = this.field[i - 1], b = this.field[i]; b.bind(); a.read(); gl.blitFramebuffer(0, 0, a.w, a.h, 0, 0, b.w, b.h, gl.COLOR_BUFFER_BIT, gl.LINEAR); }
    let outer: Target | null = null; for (let i = RINGS - 1; i >= 0; i--) { const to: Target = i ? this.ring[i & 1] : this.glow; to.bind(); p.cascade.use({ uField: this.field[i].tex[0], uOuter: outer?.tex[0], uRes: to.res, uSize: [W, H], uRing: i, uLast: outer ? 0 : 1 }); tri(); outer = to; }
    this.both.size(W * 2, H).bind(); for (const [i, t] of [this.glow, this.smoke[0]].entries()) { t.read(); gl.blitFramebuffer(0, 0, W, H, i * W, 0, i * W + W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  }
  /** Lights the finished surfaces of the hall with the four strongest of these. to has to be as large as the picture. */
  blaze(all: Blaze[], f: { time: number; ground: number; view: number[]; lines: number; /** The middle of him. */ focus: [number, number]; world: WebGLTexture[]; foe: WebGLTexture[]; hero: WebGLTexture[]; picture: WebGLTexture }, to: Target) {
    const { gl, p } = this, four = all.filter(b => b.k > .01).sort((a, b) => b.k - a.k).slice(0, 4); this.lampHue.fill(0); four.forEach((b, i) => { this.lampAt.set([b.x, b.y, b.z, b.reach], i * 4); this.lampHue.set([...b.color.map(v => v * b.k), b.wide], i * 4); });
    const same = { uW0: f.world[0], uS0: f.foe[0], uS2: f.foe[2], uH0: f.hero[0], uView: f.view, uAt: this.lampAt, uHue: this.lampHue, uHero: f.focus };
    this.cast.size(Math.round(f.lines * f.view[2] / f.view[3]), f.lines).bind(); p.cast.use(same); gl.drawArrays(gl.TRIANGLES, 0, 3);
    to.bind(); p.blaze.use({ ...same, ...this.tex, uC: f.picture, uW1: f.world[1], uW2: f.world[2], uS1: f.foe[1], uCast: this.cast.tex[0], uT: f.time, uDim: DIM, uGround: f.ground }); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  /** Gives the memory back; the smoke starts anew next time. */
  rest() { if (this.at < 0 && this.flare.w < 3 || ++this.idle < 120) return; this.at = -1; for (const t of [...this.v, ...this.smoke, ...this.press, this.swell, this.flare, ...this.field, ...this.ring, this.glow, this.both, this.cast]) t.size(2, 2); }
}
