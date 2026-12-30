// The MARBAC GAMES intro as a scene of its own. It needs a host element and nothing from any particular game.
import { createGL, Program, Target, type GL } from '../../engine/renderer/gl';
import { Carvings } from '../../engine/renderer/Carvings';
import unpackG from '../../engine/shaders/passes/unpack.glsl';
import sceneG from './shaders/scene.glsl'; import blurG from './shaders/blur.glsl'; import screenG from './shaders/screen.glsl';
import { MARK, MARK_FILES } from './mark';
import { CAPTIONS, CUES, frame, type Cues } from './timeline';
import { score } from './sound';
import './ident.css';

const NAMES = ['crown', 'jaw', 'name', 'games'], LINES = 270, WAIT = 12000;
/** Draws any moment of the intro on a canvas. */
export class IdentPicture {
  private gl: GL; private vao: WebGLVertexArrayObject; private p: Record<'unpack' | 'scene' | 'blur' | 'screen', Program>; private files: Carvings; private low: Target; private a: Target; private b: Target;
  constructor(private canvas: HTMLCanvasElement) {
    const gl = this.gl = createGL(canvas); this.vao = gl.createVertexArray()!;
    this.p = { unpack: new Program(gl, 'unpack', unpackG), scene: new Program(gl, 'ident scene', sceneG), blur: new Program(gl, 'ident blur', blurG), screen: new Program(gl, 'ident screen', screenG) };
    this.files = new Carvings(gl, this.p.unpack, MARK_FILES); this.low = new Target(gl, [gl.RGBA16F]); this.a = new Target(gl, [gl.RGBA16F]); this.b = new Target(gl, [gl.RGBA16F]);
  }
  get lost() { return this.gl.isContextLost(); }
  /** Does a little loading work. True once everything is in place. Throws if something cannot be loaded. */
  prepare(): boolean {
    const ext = this.gl.getExtension('KHR_parallel_shader_compile'); if (!Object.values(this.p).every(p => p.ready(ext))) return false;
    if (this.files.want(NAMES, this.vao) < 1) return false; Object.values(this.p).forEach(p => p.warm()); return true;
  }
  draw(t: number, cues: Cues, calm: boolean) {
    const { gl, canvas, p, low, a, b } = this, k = Math.min(devicePixelRatio || 1, 2), scale = Math.min(k, Math.sqrt(1920 * 1080 / Math.max(1, canvas.clientWidth * canvas.clientHeight)));
    const w = Math.max(2, Math.round(canvas.clientWidth * scale)), h = Math.max(2, Math.round(canvas.clientHeight * scale)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    // The picture is composed for 16:9. Wider screens see more at the sides, narrower ones more above and below.
    const view = w * 9 >= h * 16 ? [135 * w / h, 135] : [240, 240 * h / w], u = LINES / 270, f = frame(t, cues, calm), tex: Record<string, WebGLTexture> = {};
    NAMES.forEach(n => this.files.get(n).tex.forEach((x, i) => { tex[`u${n[0].toUpperCase()}${i}`] = x; }));
    const pass = (q: Program, to: Target | null, v: Parameters<Program['use']>[0]) => { if (to) to.bind(); else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); } q.use(v); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); low.size(view[0] * 2 * u, view[1] * 2 * u); a.size(low.w / 2, low.h / 2); b.size(low.w / 2, low.h / 2);
    pass(p.scene, low, { ...tex, uCB: MARK.crown.box, uJB: MARK.jaw.box, uNB: MARK.name.box, uGB: MARK.games.box, uHead: f.head, uJaw: f.jaw, uName: f.name, uGames: f.games, uView: view, uLook: f.look, uPuff: f.puff, uT: t, uLit: f.lit, uEyes: f.eyes, uLid: f.lid, uSuck: f.suck, uGlow: f.glow, uBoom: f.boom, uNameOn: f.nameOn, uGamesOn: f.gamesOn, uDim: f.dim });
    pass(p.blur, a, { uP: low.tex[0], uDir: [1 / a.w, 0], uCut: .35 }); pass(p.blur, b, { uP: a.tex[0], uDir: [0, 1 / a.h], uCut: 0 });
    pass(p.screen, null, { uP: low.tex[0], uB: b.tex[0], uRes: [w, h], uLow: low.res, uShake: f.shake, uT: t, uCA: f.ca });
  }
  /** Hands every bit of graphics memory back. */
  dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); this.canvas.width = this.canvas.height = 1; }
}

export interface IdentOptions { /** A context that a click has already unlocked. Without one the intro is silent. */ audio?: AudioContext; /** Where the sound goes. The speakers, if left out. */ out?: AudioNode; cues?: Cues; calm?: boolean; captions?: boolean }
export interface Ident { /** Settles when the intro is over, skipped, or could not be shown. It never rejects: an intro must not stand between a player and the game. */ done: Promise<void>; skip(): void }

/** Plays the intro on top of `host`. Any key, click or gamepad button skips it. */
export function playIdent(host: HTMLElement, o: IdentOptions = {}): Ident {
  const cues = o.cues ?? CUES, calm = o.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches, box = document.createElement('div'), canvas = document.createElement('canvas'), words = document.createElement('p'), off = new AbortController();
  box.className = 'ident'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'MARBAC GAMES'); words.setAttribute('role', 'status'); box.append(canvas, words); host.append(box);
  let finish!: () => void; const done = new Promise<void>(r => { finish = r; }), begun = performance.now(), held = new Set<string>();
  let pic: IdentPicture | null = null, raf = 0, over = false, start = -1, hush = () => {}, leaving = 0;
  const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); off.abort(); pic?.dispose(); box.remove(); finish(); };
  const skip = () => { if (over || leaving) return; hush(); leaving = performance.now(); box.classList.add('leaving'); setTimeout(end, 220); };
  // Sound decides the time while it runs, so the slam is heard when it is seen.
  const live = o.audio?.state === 'running' ? o.audio : null, clock = () => live && live.state === 'running' ? live.currentTime : performance.now() / 1000;
  const pads = (first: boolean) => { let hit = false; for (const g of navigator.getGamepads?.() ?? []) g?.buttons.forEach((b, i) => { const k = `${g.index}:${i}`; if (!b.pressed) held.delete(k); else if (!held.has(k)) { held.add(k); hit = !first; } }); return hit; };
  const tick = () => {
    if (over) return; raf = requestAnimationFrame(tick); if (pads(false)) skip();
    try {
      if (pic!.lost) return end();
      if (start < 0) { if (!pic!.prepare()) { if (performance.now() - begun > WAIT) end(); return; } start = clock() + .06; if (live) hush = score(live, o.out ?? live.destination, start, cues); }
      const t = Math.max(0, clock() - start); if (t >= cues.end) return end();
      pic!.draw(t, cues, calm); const say = o.captions === false ? '' : CAPTIONS.find(c => t >= cues[c.from] && t < cues[c.to])?.text ?? ''; if (words.textContent !== say) words.textContent = say;
    } catch (e) { console.warn('The studio intro was left out:', e); hush(); end(); }
  };
  const s = { signal: off.signal }; addEventListener('keydown', e => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); skip(); } }, s); box.addEventListener('pointerdown', skip, s);
  pads(true); try { pic = new IdentPicture(canvas); raf = requestAnimationFrame(tick); } catch (e) { console.warn('The studio intro was left out:', e); end(); }
  return { done, skip };
}
