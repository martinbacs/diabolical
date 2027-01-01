// Runs the world on a canvas: fixed 60 Hz simulation, free-running drawing, keys, pointer, and automatic quality.
import { Renderer, type Frame, type Sky } from '../renderer/Renderer';
import type { Shred } from '../renderer/Bits';
import type { Look } from '../renderer/settings';
import { HERO } from '../../game/player/sheet';
import { CARVINGS, FILES } from '../../game/carvings';
import { SAINT } from '../../game/bosses/PelvicSaint';
import { Encounter } from '../../game/Encounter';
import type { Keys } from '../../game/player/Hero';
import { Pace, STEP } from './Pace';

const BINDS: Record<string, Exclude<keyof Keys, 'aim'>> = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyK: 'jump',
  KeyZ: 'jump',
  KeyJ: 'strike',
  KeyX: 'strike',
  KeyB: 'strike2',
  KeyI: 'strike2',
  KeyC: 'dash',
  KeyL: 'dash',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyV: 'hold',
  KeyQ: 'hold',
  KeyE: 'claw',
  KeyU: 'claw',
  KeyR: 'swap',
  KeyG: 'nuke',
};

/** Anything a stage can run: the first encounter, a scrolling zone, a boss room. */
export interface World {
  time: number;
  /** Where the pointer is on the stage. */
  pointer: [number, number] | null;
  onHit: (
    x: number,
    y: number,
    /** the hero's own shot: sparks in his colour, so that they never look like fire. 2 for one that goes deep, 3 the giant's blood, 4 dust */
    cold?: 1 | 2 | 3 | 4,
  ) => void;
  /** Something breaks, and loses pieces of its own picture: see Bits.ts. */
  onShred?: (s: Shred) => void;
  step(dt: number, keys: Keys, half: number): void;
  frame(look: Look, half: number): Frame;
  /** Every place this world visits. Without it, the one the look names. */
  places?: string[];
  /** Files of the 3D scenery it needs. */
  meshes?: Record<string, string>;
  /** The skies it is seen under. */
  skies?: Sky[];
  /** Direction from the hero to a point on the stage, for the mouse. */
  aim(point: [number, number]): [number, number];
}
export class Stage {
  renderer: Renderer;
  keys: Keys = {};
  paused = false;
  /** Stands still, but nudge steps still run one by one. Separate from paused, which belongs to the page's menus. */
  frozen = false;
  nudge = 0;
  /** Runs just before each frame is drawn. */
  beforeDraw: () => void = () => {};
  /** Smoothed milliseconds between drawn frames. */
  ms = 16.7;
  /** Share of the chosen detail resolution in use. Starts low, climbs while the machine is comfortable, and drops for good when it is not. */
  quality = 0.5;
  autoQuality = true;
  /** The machine could not keep up with the living air, or can't draw it, so it was switched off. */
  onTired: (why: string) => void = () => {};
  /** Shift and drag moves the picture (the Laboratory), so it doesn't fire. */
  shiftMoves = false;
  /** Called with 0..1 while a place is being sculpted, then once with 1. */
  onProgress: (p: number) => void = () => {};
  /** The graphics card gave up, or loading failed. The stage has stopped. */
  onStop: (why: string) => void = () => {};
  // Where the pointer is on the page, and whether it was used more recently than the arrow or fire keys.
  private spot: [number, number] | null = null;
  private mouse = false;
  /** Mouse buttons now down that began on the stage. */
  private buttons = 0;
  private fired = false;
  /** Keys pressed since the last step, so even the quickest tap counts. */
  private taps: Keys = {};
  private last = 0;
  private pace = new Pace();
  /** When the last picture was drawn. */
  private drawn = 0;
  private shown = -1;
  private settle = 0;
  private raf = 0;
  private aired = false;
  private ceiling = 1;
  private off = new AbortController();

  constructor(
    private canvas: HTMLCanvasElement,
    public look: Look,
    readonly light = false,
    public world: World = new Encounter(),
  ) {
    if (light) {
      this.quality = 0.3;
      this.ceiling = 0.5;
      look.living = 0;
    }
    this.renderer = new Renderer(canvas, CARVINGS, FILES, ['ledge', 'frame'], HERO);
    this.run(this.world);
    const o = { signal: this.off.signal };
    addEventListener('keydown', this.key, o);
    addEventListener('keyup', this.key, o);
    addEventListener(
      'blur',
      () => {
        this.keys = {};
        this.buttons = 0;
      },
      o,
    );
    canvas.addEventListener(
      'pointermove',
      e => {
        this.spot = [e.clientX, e.clientY];
        this.mouse = e.pointerType !== 'touch' || e.buttons > 0;
      },
      o,
    );
    canvas.addEventListener(
      'pointerleave',
      () => {
        this.spot = null;
      },
      o,
    );
    // Left button is the first weapon, right button the second. While one is down, pressing the other only shows up as a move, so the buttons are read every time.
    const buttons = (e: PointerEvent) => {
      const now = e.type === 'pointercancel' ? 0 : e.buttons,
        was = this.buttons;
      if (now === was || (!was && (e.type !== 'pointerdown' || e.target !== canvas || (e.shiftKey && this.shiftMoves))))
        return;
      this.buttons = now;
      for (const [bit, k] of [
        [1, 'strike'],
        [2, 'strike2'],
      ] as const)
        if ((now ^ was) & bit) {
          this.keys[k] = !!(now & bit);
          if (now & bit && !this.paused) this.taps[k] = true;
        }
      if (now) {
        this.spot = [e.clientX, e.clientY];
        this.mouse = true;
      }
    };
    for (const n of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const)
      addEventListener(n, buttons, o);
    // The browser's own menu would open over the game, also when the button is let go beside the picture.
    addEventListener(
      'contextmenu',
      e => {
        if (e.target === canvas || this.fired) e.preventDefault();
        this.fired = false;
      },
      o,
    );
    canvas.addEventListener(
      'pointerdown',
      () => {
        this.fired = true;
      },
      o,
    );
    addEventListener(
      'pointerdown',
      e => {
        if (e.target !== canvas) this.fired = false;
      },
      o,
    );
  }
  /** Puts another world on the stage. The graphics card keeps what it has loaded. */
  run(world: World) {
    if (world !== this.world) this.renderer.settle();
    this.world = world;
    this.drawn = 0;
    this.keys = {};
    this.buttons = 0;
    this.taps = {};
    world.onShred = s => this.renderer.shred(s, world.time);
    world.onHit = (x, y, cold) =>
      this.renderer.splash(
        x,
        y,
        cold === 1 ? 9 : cold === 3 ? 14 : cold ? 20 : 26,
        world.time,
        cold === 2 ? 120 : 70,
        cold === 4 ? 3 : cold === 3 ? 2 : !!cold,
      );
  }
  start() {
    this.raf = requestAnimationFrame(this.tick);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.off.abort();
  }
  /** Stops and hands all graphics memory back. */
  dispose() {
    this.stop();
    this.renderer.dispose();
  }

  private key = (e: KeyboardEvent) => {
    const t = e.target as HTMLElement | null,
      k = BINDS[e.code];
    if (!k || (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey))) return;
    // Leave keys alone while a control has the focus, but always let go of a held one.
    if (
      e.type === 'keydown' &&
      (t?.closest?.('input:not([type=range]),select,textarea,dialog') ||
        (t?.closest?.('input,button,summary') && /^(Arrow|Space)/.test(e.code)))
    )
      return;
    this.keys[k] = e.type === 'keydown';
    if (e.type === 'keydown') {
      if (!e.repeat && !this.paused /* what is pressed in a menu is not for the game */) this.taps[k] = true;
      e.preventDefault();
      if (/^(Arrow|KeyJ|KeyX|KeyB|KeyI)/.test(e.code)) this.mouse = false;
    }
  };
  private toWorld([x, y]: [number, number]): [number, number] {
    const r = this.canvas.getBoundingClientRect(),
      v = this.renderer.view;
    return [v[0] + (((x - r.left) / r.width) * 2 - 1) * v[2], v[1] - (((y - r.top) / r.height) * 2 - 1) * v[3]];
  }
  private tick = (now: number) => {
    const { renderer: r, look } = this;
    if (r.lost) {
      this.stop();
      this.onStop('The graphics card stopped drawing.');
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
    if (r.busy) return;
    const gap = this.last ? now - this.last : 16.7;
    this.last = now;
    // Never draw more pixels than a 1080p screen has, however large or dense the display is.
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    const { width, height } = this.canvas;
    r.resize(
      w,
      h,
      Math.min(
        Math.min(devicePixelRatio || 1, 2) * look.dispRes,
        Math.sqrt((this.light ? 854 * 480 : 1920 * 1080) / (w * h)),
      ),
    );
    let done: number;
    try {
      done = r.prepare(this.world.places ?? [look.theme, ...Object.keys(SAINT)], this.world.meshes, this.world.skies);
    } catch (e) {
      console.error(e);
      if (r.lost) return;
      this.stop();
      this.onStop((e as Error).message);
      return;
    }
    if (done < 1) {
      this.shown = done;
      this.onProgress(done);
      this.settle = 0;
      return;
    }
    if (this.shown !== 1) {
      this.shown = 1;
      this.ms = 16.7;
      this.onProgress(1);
    }
    // One long frame (a scene change, another program) must not cost a fast machine its detail, so it counts as 40 ms at most; a machine that is slow all the time still shows.
    this.ms += (Math.min(gap, 40) - this.ms) * 0.05;
    this.adapt(Math.min(gap, 200));
    const w0 = this.world,
      at = (w0.pointer = this.spot && this.toWorld(this.spot));
    this.keys.aim = at && this.mouse ? w0.aim(at) : null;
    let steps = 0;
    if (!this.paused && this.frozen) {
      this.pace.clear();
      for (; this.nudge > 0; this.nudge--) {
        this.world.step(STEP, { ...this.keys, ...this.taps }, r.base[2]);
        this.taps = {};
      }
    } else if (!this.paused)
      for (let n = (steps = this.pace.steps(gap, look.speed)); n > 0; n--) {
        this.world.step(STEP, { ...this.keys, ...this.taps }, r.base[2]);
        this.taps = {};
      }
    this.beforeDraw();
    // A screen faster than 60 Hz asks again before the world has moved. The picture would be the same, so the one already there stays. In a menu, or frozen, what is set may have changed.
    if (
      !steps &&
      !this.paused &&
      !this.frozen &&
      now - this.drawn < 30 &&
      width === this.canvas.width &&
      height === this.canvas.height
    )
      return;
    this.drawn = now;
    r.render(this.world.frame(look, r.base[2]), look, this.quality);
    if (r.alive !== this.aired) {
      this.aired = r.alive;
      if (r.alive) {
        this.settle = 0;
        this.ms = 16.7; /* its first pictures are always slow */
      }
    }
    if (look.living > 0 && r.airless) {
      look.living = 0;
      this.onTired('not possible');
    }
  };
  /** Allows the full chosen resolution again and climbs towards it. */
  restoreQuality() {
    this.ceiling = this.light ? 0.5 : 1;
    this.ms = 16.7;
    this.settle = 0;
  }
  // After a drop the old size is never tried again by itself, so a borderline machine does not flicker between two sizes.
  private adapt(gap: number) {
    if (!this.autoQuality || (this.settle += gap) < 1500) return;
    // The living air is the first thing to go, before any detail does.
    if (this.ms > 21 && this.look.living > 0 && this.renderer.alive) {
      this.look.living = 0;
      this.settle = 0;
      this.ms = 16.7;
      this.onTired('too slow');
      return;
    }
    if (this.ms > 21 && this.quality > 0.3) {
      this.quality = Math.max(0.3, this.quality - 0.125);
      this.ceiling = this.quality;
      this.settle = 0;
    } else if (this.ms < 18.5 && this.quality < this.ceiling) {
      this.quality = Math.min(this.ceiling, this.quality + 0.125);
      this.settle = 0;
    }
  }
}
