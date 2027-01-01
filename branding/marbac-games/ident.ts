// Plays a MARBAC GAMES studio intro. It needs a host element and nothing from any particular game.
import type { Picture, Show } from './show';
import { SUPPER } from './supper';
import './ident.css';
const WAIT = 12000;
export interface IdentOptions {
  /** Which intro. Supper, if left out. */
  show?: Show;
  /** A context that a click has already unlocked. Without one the intro is silent. */
  audio?: AudioContext;
  /** Where the sound goes. The speakers, if left out. */
  out?: AudioNode;
  calm?: boolean;
  captions?: boolean;
}
export interface Ident {
  /** Settles when the intro is over, skipped, or could not be shown. It never rejects: an intro must not stand between a player and the game. */
  done: Promise<void>;
  skip(): void;
}

/** Plays the intro on top of `host`. Any key, click or gamepad button skips it. */
export function playIdent(host: HTMLElement, o: IdentOptions = {}): Ident {
  const show = o.show ?? SUPPER,
    calm = o.calm ?? matchMedia('(prefers-reduced-motion: reduce)').matches,
    box = document.createElement('div'),
    canvas = document.createElement('canvas'),
    words = document.createElement('p'),
    off = new AbortController();
  box.className = 'ident';
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'MARBAC GAMES');
  words.setAttribute('role', 'status');
  box.append(canvas, words);
  host.append(box);
  let finish!: () => void;
  const done = new Promise<void>(r => {
      finish = r;
    }),
    begun = performance.now(),
    held = new Set<string>();
  let pic: Picture | null = null,
    raf = 0,
    over = false,
    start = -1,
    hush = () => {},
    leaving = 0;
  const end = () => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    off.abort();
    pic?.dispose();
    box.remove();
    finish();
  };
  const skip = () => {
    if (over || leaving) return;
    hush();
    leaving = performance.now();
    box.classList.add('leaving');
    setTimeout(end, 220);
  };
  // Sound decides the time while it runs, so the slam is heard when it is seen.
  const live = o.audio?.state === 'running' ? o.audio : null,
    clock = () => (live && live.state === 'running' ? live.currentTime : performance.now() / 1000);
  const pads = (first: boolean) => {
    let hit = false;
    for (const g of navigator.getGamepads?.() ?? [])
      g?.buttons.forEach((b, i) => {
        const k = `${g.index}:${i}`;
        if (!b.pressed) held.delete(k);
        else if (!held.has(k)) {
          held.add(k);
          hit = !first;
        }
      });
    return hit;
  };
  const tick = () => {
    if (over) return;
    raf = requestAnimationFrame(tick);
    if (pads(false)) skip();
    try {
      if (pic!.lost) return end();
      if (start < 0) {
        if (!pic!.prepare()) {
          if (performance.now() - begun > WAIT) end();
          return;
        }
        start = clock() + 0.06;
        if (live) hush = show.score(live, o.out ?? live.destination, start);
      }
      const t = Math.max(0, clock() - start);
      if (t >= show.end) return end();
      pic!.draw(t, calm);
      const say = o.captions === false ? '' : (show.captions.find(c => t >= c.from && t < c.to)?.text ?? '');
      if (words.textContent !== say) words.textContent = say;
    } catch (e) {
      console.warn('The studio intro was left out:', e);
      hush();
      end();
    }
  };
  const s = { signal: off.signal };
  addEventListener(
    'keydown',
    e => {
      if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        skip();
      }
    },
    s,
  );
  box.addEventListener('pointerdown', skip, s);
  pads(true);
  try {
    pic = show.open(canvas);
    raf = requestAnimationFrame(tick);
  } catch (e) {
    console.warn('The studio intro was left out:', e);
    end();
  }
  return { done, skip };
}
