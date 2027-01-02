// The start screen: the cover (game/ui/cover), and a menu on its dark side. Everything sleeps until the first press of a key or button; only then may there be sound, and only then is the graphics card used.
import { BLOW, Cover, H, STILLS, W } from './cover/Cover';
import './front.css';
export interface Place {
  name: string;
  says: string;
  wip?: boolean;
}
export interface FrontOptions<P extends Place> {
  places: P[];
  /** This one will be started. */
  choose: (p: P) => void;
  /** The first press: sound may begin. Again when a start has failed and he is back. */
  wake: () => void;
  /** A sound of the menu. */
  play: (kind: 'select' | 'confirm') => void;
  controls: () => void;
  /** Something lies over the menu and has the keys. */
  covered: () => boolean;
  /** What stands under Options besides light mode, each a finished row. */
  options: HTMLElement[];
  /** No movement. */
  still: boolean;
}
type Page = 'main' | 'levels' | 'wip' | 'options';
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = '') => {
  const e = document.createElement(tag);
  if (name) e.className = name;
  if (text) e.textContent = text;
  return e;
};
export class Front<P extends Place> {
  readonly box = make('div', 'front');
  private frame = make('div', 'front-frame');
  private canvas = make('canvas');
  private menu = make('div', 'front-menu');
  private press = make('button', 'front-press', 'Press any key');
  private pages = {} as Record<Page, HTMLElement>;
  private text = make('p', 'front-text');
  private bar = make('progress');
  private go = make('button', '', 'Start');
  private light = make('button');
  private soft = false;
  private page: Page = 'main';
  private cover: Cover | null = null;
  private start: (light: boolean) => void = () => {};
  private awake = false;
  private busy = false;
  private woke = 0;
  private gone = 0;
  private look: [number, number] = [0, 0];
  private to: [number, number] = [0, 0];
  /** Set when the last visit ended with the graphics card: then only finished pictures are shown. */
  private careful = false;
  constructor(private o: FrontOptions<P>) {
    const { frame, menu, canvas, press, go, light, bar, text } = this;
    canvas.width = W;
    canvas.height = H;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute(
      'aria-label',
      'Diabolical. A black robot with cyan lights stands on a dark hill and fires its rifle. Behind it a huge demon with burning eyes bares its teeth under a red moon.',
    );
    frame.style.backgroundImage = `url("${STILLS.asleep}")`;
    press.type = 'button';
    go.id = 'start';
    light.id = 'start-light';
    text.setAttribute('role', 'status');
    bar.max = 1;
    bar.setAttribute('aria-label', 'Loading');
    const item = (b: HTMLButtonElement, act: () => void, sound: 'select' | 'confirm' = 'confirm') => {
        b.type = 'button';
        b.onclick = () => {
          o.play(sound);
          act();
        };
        return b;
      },
      button = (name: string, act: () => void) => item(make('button', '', name), act),
      back = (to: Page = 'main') => {
        const b = item(make('button', 'back', 'Back'), () => this.show(to), 'select');
        return b;
      },
      page = (name: Page, label: string, ...rows: HTMLElement[]) => {
        const d = (this.pages[name] = make('div', 'front-page'));
        d.setAttribute('role', 'group');
        d.setAttribute('aria-label', label);
        d.append(...rows);
        menu.append(d);
      },
      places = (wip: boolean) =>
        o.places
          .filter(p => !p.wip === !wip)
          .map(p => {
            const b = button(p.name, () => {
              o.choose(p);
              this.begin();
            });
            b.title = p.says;
            return b;
          });
    item(go, () => {
      o.choose(o.places[0]);
      this.begin();
    });
    item(light, () => this.gentle(!this.soft));
    page(
      'main',
      'Menu',
      go,
      button('Levels', () => this.show('levels')),
      button('Options', () => this.show('options')),
      button('Controls', () => o.controls()),
    );
    page(
      'levels',
      'Levels',
      ...places(false),
      button('In progress', () => this.show('wip')),
      back(),
    );
    page('wip', 'In progress', ...places(true), back('levels'));
    page('options', 'Options', ...o.options, light, back());
    // The picture lies under everything; the words stand on its left side.
    frame.append(canvas, press, menu, text, bar);
    this.box.append(frame);
    this.gentle(false);
    canvas.hidden = menu.hidden = bar.hidden = true;
    press.onclick = () => this.wake();
    addEventListener('keydown', this.key);
    this.box.addEventListener('pointerdown', () => {
      if (!this.awake) this.wake();
      else this.skip();
    });
    addEventListener('pointermove', e => {
      this.to = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
    });
    // The pointer and the keys move the same mark.
    menu.addEventListener('pointerover', e => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button,input,a');
      if (b && b !== document.activeElement && e.pointerType === 'mouse') this.focus(b);
    });
    // Files come while he looks at the dark. This doesn't touch the graphics card.
    if (!o.still) Cover.fetch();
  }
  private gentle(on: boolean) {
    this.soft = on;
    this.light.textContent = `Light mode ${on ? 'on' : 'off'}`;
    this.light.setAttribute('aria-pressed', String(on));
    this.light.title = 'Draws a smaller picture, for a graphics card that has trouble';
  }
  private focus(e: HTMLElement | undefined) {
    if (!e || e === document.activeElement) return;
    e.focus({ preventScroll: true });
    if (this.awake) this.o.play('select');
  }
  private rows() {
    return [...this.pages[this.page].querySelectorAll<HTMLElement>('button,input,a')].filter(
      e => !e.hidden && !(e as HTMLButtonElement).disabled,
    );
  }
  private show(p: Page) {
    const from = this.page;
    this.page = p;
    for (const [n, e] of Object.entries(this.pages)) e.hidden = n !== p;
    const rows = this.rows(),
      // Coming back, the mark stands where it left.
      was = { levels: 1, options: 2, wip: rows.length - 2, main: 0 }[from];
    const deeper = (from === 'main' && p !== 'main') || p === 'wip';
    rows[deeper || from === p ? 0 : was]?.focus({ preventScroll: true });
  }
  private key = (e: KeyboardEvent) => {
    if (this.box.hidden || this.busy || e.ctrlKey || e.metaKey || e.altKey || this.o.covered()) return;
    if (!this.awake) {
      // Keys that belong to the browser, or only change other keys, wake nothing.
      if (/^(F\d+|Tab|Shift|Meta|Alt|Control|CapsLock|Escape|Dead|.*Lock|Audio.*)$/.test(e.key) || e.repeat) return;
      e.preventDefault();
      this.wake();
      return;
    }
    if (!/^(F\d+|Tab|Shift|Meta|Alt|Control)$/.test(e.key) && this.skip()) {
      e.preventDefault();
      return;
    }
    const rows = this.rows(),
      at = rows.indexOf(document.activeElement as HTMLElement),
      step = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[e.code];
    if (step) {
      e.preventDefault();
      this.focus(rows[at < 0 ? 0 : (at + step + rows.length) % rows.length]);
    } else if (e.code === 'Escape' && this.page !== 'main') {
      this.o.play('select');
      this.show(this.page === 'wip' ? 'levels' : 'main');
    } else if (at < 0 && (e.code === 'Enter' || e.code === 'Space')) {
      e.preventDefault();
      rows[0]?.focus({ preventScroll: true });
    }
  };
  /** The first press. */
  private wake() {
    if (this.awake) return;
    this.awake = true;
    this.press.hidden = true;
    this.o.wake();
    const finished = () => {
      // The dark one lies under it, so that it never goes black while this one comes.
      this.frame.style.backgroundImage = `url("${STILLS.awake}"), url("${STILLS.asleep}")`;
      this.canvas.hidden = true;
      this.opened();
    };
    if (this.o.still || this.careful) {
      finished();
      return;
    }
    let c: Cover;
    try {
      c = new Cover(this.canvas);
    } catch (e) {
      console.warn('The start screen stands still', e);
      finished();
      return;
    }
    this.cover = c;
    c.ready().then(
      () => {
        if (this.cover !== c) return;
        try {
          this.woke = performance.now();
          this.size();
          this.frameNow(this.woke);
          this.canvas.hidden = false;
        } catch (e) {
          console.error(e);
          this.cover = null;
          finished();
        }
      },
      e => {
        console.warn('The start screen stands still', e);
        if (this.cover === c) this.cover = null;
        finished();
      },
    );
    this.canvas.addEventListener('webglcontextlost', () => {
      if (this.cover !== c) return;
      this.cover = null;
      finished();
    });
  }
  /** The opening is over: here is the menu. */
  private opened() {
    if (!this.menu.hidden || this.busy) return;
    this.menu.hidden = false;
    this.show('main');
  }
  /** While it opens, any key or click goes straight to the first shot. Says whether there was anything to skip. */
  private skip() {
    if (!this.awake || !this.menu.hidden || this.busy) return false;
    if (this.woke) this.woke = Math.min(this.woke, performance.now() - BLOW * 1000);
    return true;
  }
  private size() {
    const r = this.frame.getBoundingClientRect(),
      k = Math.min(2, devicePixelRatio || 1),
      // Never more dots than a full HD picture has: the paint has no more.
      w = Math.min(1920, Math.max(W, Math.round(r.width * k))),
      h = Math.round((w * H) / W);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }
  private frameNow = (now: number) => {
    const c = this.cover;
    if (!c) return;
    if (!document.hidden) {
      this.size();
      if (now - this.woke > BLOW * 1000) this.opened();
      for (const i of [0, 1] as const) this.look[i] += (this.to[i] - this.look[i]) * 0.05;
      c.draw({
        t: (now - this.woke) / 1000,
        woke: (now - this.woke) / 1000,
        look: this.look,
        go: this.gone ? (now - this.gone) / 1000 : 0,
      });
      // The game's own picture needs the graphics card for itself: what is seen last stays as a plain picture.
      if (this.gone && now - this.gone > 520) {
        this.freeze();
        return;
      }
    }
    requestAnimationFrame(this.frameNow);
  };
  private frozen: (() => void) | null = null;
  private freeze() {
    const c = this.cover!,
      old = this.canvas,
      copy = old.cloneNode() as HTMLCanvasElement;
    copy.getContext('2d')!.drawImage(old, 0, 0);
    this.cover = null;
    old.replaceWith(copy);
    this.canvas = copy;
    c.dispose();
    this.frozen?.();
  }
  private begin() {
    if (this.busy) return;
    if (!this.awake) {
      this.awake = true;
      this.press.hidden = true;
      this.o.wake();
    }
    this.start(this.soft);
  }
  // From here on it does what game/ui/gate.ts asks.
  /** He may choose. gentle: the last try stopped the graphics card. */
  idle(message: string, gentle: boolean, start: (light: boolean) => void) {
    this.start = start;
    this.busy = false;
    this.careful ||= gentle;
    if (gentle) this.gentle(true);
    this.box.hidden = false;
    this.box.classList.remove('fade');
    this.bar.hidden = true;
    this.text.textContent = message;
    this.text.hidden = !message;
    this.text.classList.add('says');
    this.menu.hidden = !this.awake;
    if (this.awake) {
      this.o.wake();
      this.show('main');
    }
  }
  /** Chosen: everything leans in, and then the graphics card is free. */
  leave(): Promise<void> {
    this.busy = true;
    this.text.hidden = this.menu.hidden = true;
    (document.activeElement as HTMLElement | null)?.blur();
    if (!this.cover || !this.woke) {
      const c = this.cover;
      this.cover = null;
      c?.dispose();
      return Promise.resolve();
    }
    return new Promise(done => {
      this.frozen = done;
      this.gone = performance.now();
      // A tab in the background draws nothing and must not wait for it.
      setTimeout(() => {
        if (this.cover) this.freeze();
      }, 1500);
    });
  }
  loading(p: number, message: string) {
    this.box.hidden = false;
    this.menu.hidden = true;
    this.bar.hidden = false;
    this.bar.value = p;
    this.text.hidden = false;
    this.text.textContent = message;
    this.text.classList.remove('says');
    this.box.classList.toggle('fade', p === 1);
  }
  get waiting() {
    return !this.box.hidden && !this.busy;
  }
}
