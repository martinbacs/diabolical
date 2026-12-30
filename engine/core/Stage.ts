// Runs the world on a canvas: fixed 60 Hz simulation, free-running drawing, keys, pointer, and automatic quality.
import { Renderer } from '../renderer/Renderer';
import type { Look } from '../renderer/settings';
import { HERO } from '../../game/player/sheet';
import { CARVINGS, FILES } from '../../game/carvings';
import { Encounter } from '../../game/Encounter';
import type { Keys } from '../../game/player/Hero';

const STEP = 1 / 60;
const BINDS: Record<string, keyof Keys> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', Space: 'jump', KeyK: 'jump', KeyZ: 'jump', KeyJ: 'strike', KeyX: 'strike', KeyC: 'dash', KeyL: 'dash', ShiftLeft: 'hold', ShiftRight: 'hold' };

export class Stage {
  renderer: Renderer; world = new Encounter(); keys: Keys = {}; paused = false;
  /** Runs just before each frame is drawn. */ beforeDraw: () => void = () => {};
  /** Smoothed milliseconds between drawn frames. */ ms = 16.7;
  /** Share of the chosen detail resolution in use. Starts low, climbs while the machine is comfortable, and drops for good when it is not. */ quality = .5;
  autoQuality = true;
  /** Called with 0..1 while a place is being sculpted, then once with 1. */ onProgress: (p: number) => void = () => {};
  /** The graphics card gave up, or loading failed. The stage has stopped. */ onStop: (why: string) => void = () => {};
  private last = 0; private debt = 0; private shown = -1; private settle = 0; private raf = 0; private ceiling = 1; private off = new AbortController();

  constructor(private canvas: HTMLCanvasElement, public look: Look, readonly light = false) {
    if (light) { this.quality = .3; this.ceiling = .5; }
    this.renderer = new Renderer(canvas, CARVINGS, FILES, ['body', 'skull', 'jaw', 'upper', 'fore', 'ledge', 'frame'], HERO);
    this.world.onHit = (x, y) => this.renderer.splash(x, y, 26, this.world.time);
    const o = { signal: this.off.signal };
    addEventListener('keydown', this.key, o); addEventListener('keyup', this.key, o);
    addEventListener('blur', () => { this.keys = {}; }, o);
    canvas.addEventListener('pointermove', e => { this.world.pointer = this.toWorld(e); }, o);
    canvas.addEventListener('pointerleave', () => { this.world.pointer = null; }, o);
    canvas.addEventListener('pointerdown', e => { if (e.button || e.shiftKey) return; this.keys.strike = true; }, o);
    addEventListener('pointerup', () => { this.keys.strike = false; }, o);
  }
  start() { this.raf = requestAnimationFrame(this.tick); }
  stop() { cancelAnimationFrame(this.raf); this.off.abort(); }
  /** Stops and hands all graphics memory back. */
  dispose() { this.stop(); this.renderer.dispose(); }

  private key = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null, k = BINDS[e.code];
    if (!k || e.ctrlKey || e.metaKey || e.altKey) return;
    // Leave keys alone while a control has the focus, but always let go of a held one.
    if (e.type === 'keydown' && (t?.closest?.('input:not([type=range]),select,textarea,dialog') || t?.closest?.('input,button,summary') && /^(Arrow|Space)/.test(e.code))) return;
    this.keys[k] = e.type === 'keydown'; if (e.type === 'keydown') e.preventDefault();
  };
  private toWorld(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect(), v = this.renderer.view;
    return [v[0] + ((e.clientX - r.left) / r.width * 2 - 1) * v[2], v[1] - ((e.clientY - r.top) / r.height * 2 - 1) * v[3]];
  }
  private tick = (now: number) => {
    const { renderer: r, look } = this;
    if (r.lost) { this.stop(); this.onStop('The graphics card stopped drawing.'); return; }
    this.raf = requestAnimationFrame(this.tick); if (r.busy) return;
    const gap = this.last ? now - this.last : 16.7; this.last = now;
    // Never draw more pixels than a 1080p screen has, however large or dense the display is.
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    r.resize(w, h, Math.min(Math.min(devicePixelRatio || 1, 2) * look.dispRes, Math.sqrt((this.light ? 854 * 480 : 1920 * 1080) / (w * h))));
    let done: number; try { done = r.prepare(look.theme); } catch (e) { console.error(e); if (r.lost) return; this.stop(); this.onStop((e as Error).message); return; }
    if (done < 1) { this.shown = done; this.onProgress(done); this.settle = 0; return; }
    if (this.shown !== 1) { this.shown = 1; this.ms = 16.7; this.onProgress(1); }
    this.ms += (Math.min(gap, 200) - this.ms) * .05; this.adapt(Math.min(gap, 200));
    if (!this.paused) { this.debt = Math.min(this.debt + gap / 1000 * look.speed, STEP * 6); while (this.debt >= STEP) { this.world.step(STEP, this.keys, r.base[2]); this.debt -= STEP; } }
    this.beforeDraw(); r.render(this.world.frame(look, r.base[2]), look, this.quality);
  };
  /** Allows the full chosen resolution again and climbs towards it. */
  restoreQuality() { this.ceiling = this.light ? .5 : 1; this.ms = 16.7; this.settle = 0; }
  // After a drop the old size is never tried again by itself, so a borderline machine does not flicker between two sizes.
  private adapt(gap: number) {
    if (!this.autoQuality || (this.settle += gap) < 1500) return;
    if (this.ms > 21 && this.quality > .3) { this.quality = Math.max(.3, this.quality - .125); this.ceiling = this.quality; this.settle = 0; }
    else if (this.ms < 18.5 && this.quality < this.ceiling) { this.quality = Math.min(this.ceiling, this.quality + .125); this.settle = 0; }
  }
}
