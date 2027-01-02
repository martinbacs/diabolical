// Stands between the page and the graphics card. Nothing touches the card until Start is pressed, a failure is
// explained with a way back in, and if the whole browser goes down the next visit knows and starts gently.
import { outdated } from '../../engine/core/load';
import { Stage, type World } from '../../engine/core/Stage';
import { BLOCKED } from '../../engine/renderer/gl';
import type { Look } from '../../engine/renderer/settings';
import poster from '../../assets/poster.jpg';
import type { Front } from './front';
const KEY = 'diabolical-running';
const note = (v: string | null) => {
  try {
    v === null ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v);
  } catch {
    /* storage is optional */
  }
};
const recall = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/** world: what to run. before: something to show after the click and before the graphics card is used. extra: more choices above Start. */
export interface GateOptions {
  world?: () => World;
  before?: () => Promise<void>;
  extra?: HTMLElement;
  intro?: string;
  /** One more button, after the two that start. */
  also?: HTMLElement;
  /** The game's own start screen, in place of the plain one. */
  front?: Front<any>;
}
export function gate(view: HTMLElement, look: Look, onStage: (s: Stage) => void, o: GateOptions = {}) {
  const { front } = o,
    make = <K extends 'div' | 'p' | 'button' | 'progress'>(t: K, c = '') => {
      const e = document.createElement(t);
      e.className = c;
      return e;
    };
  const box = front?.box ?? make('div', 'gate'),
    text = make('p'),
    bar = make('progress'),
    row = make('div', 'gate-row'),
    go = make('button'),
    soft = make('button');
  go.type = soft.type = 'button';
  go.id = 'start';
  soft.id = 'start-light';
  text.setAttribute('role', 'status');
  bar.max = 1;
  bar.setAttribute('aria-label', 'Loading');
  if (!front) {
    box.style.backgroundImage = `url("${poster}")`;
    row.append(go, soft);
    if (o.also) row.append(o.also);
    box.append(text, bar);
    if (o.extra) box.append(o.extra);
    box.append(row);
  }
  view.append(box);
  let stage: Stage | null = null,
    calm = 0;
  const idle = (message: string, gentle: boolean) => {
    row.hidden = false;
    if (front) {
      front.idle(message, gentle, start);
      return;
    }
    box.hidden = false;
    box.classList.remove('fade');
    bar.hidden = true;
    if (o.extra) o.extra.hidden = false;
    text.textContent = message;
    go.textContent = gentle ? 'Start in light mode' : 'Start';
    soft.textContent = gentle ? 'Start normally' : 'Start in light mode';
    go.onclick = () => start(gentle);
    soft.onclick = () => start(!gentle);
  };
  // A tab that was open while a new version came out runs the old one, whose files are gone. It fetches the new one by itself, but never during a game.
  const renew = async () => {
    if (!row.hidden && !box.hidden && (await outdated()) && !row.hidden) {
      text.textContent = 'There is a newer version. Loading it.';
      location.reload();
    }
  };
  addEventListener('focus', () => void renew());
  void Promise.resolve().then(renew);
  // Light mode only helps against too much work, not against missing files or a card that is switched off.
  const fail = (why: string) => {
    clearTimeout(calm);
    note(null);
    const files = why.includes('did not load'),
      off = why.startsWith(BLOCKED) || why.includes('no WebGL 2');
    idle(files || off ? why : `${why} Light mode draws a smaller picture and may work.`, !files && !off);
    if (files) void renew();
  };
  async function start(light: boolean) {
    if (o.extra) o.extra.hidden = true;
    row.hidden = true;
    if (o.before) {
      text.textContent = '';
      await o.before();
    }
    await front?.leave();
    front?.loading(0, 'Preparing the shaders');
    bar.hidden = false;
    bar.value = 0;
    text.textContent = 'Preparing the shaders';
    note('preparing the shaders');
    // A canvas that lost its graphics context is spent, so every start gets a new one.
    stage?.dispose();
    const old = view.querySelector('canvas')!,
      canvas = old.cloneNode() as HTMLCanvasElement;
    old.replaceWith(canvas);
    requestAnimationFrame(() =>
      setTimeout(() => {
        try {
          stage = new Stage(canvas, look, light, o.world?.());
        } catch (e) {
          console.error(e);
          fail((e as Error).message);
          return;
        }
        const s = stage;
        s.onStop = fail;
        let step = 0;
        s.onProgress = p => {
          const n = p < 0.3 ? 0 : p < 1 ? 1 : 2;
          if (n !== step) {
            step = n;
            note(['preparing the shaders', 'loading the sculptures', 'drawing the first seconds'][n]);
          }
          bar.value = p;
          text.textContent = n ? 'Bringing in the bones' : 'Preparing the shaders';
          box.hidden = false;
          row.hidden = true;
          bar.hidden = false;
          box.classList.toggle('fade', p === 1);
          front?.loading(p, text.textContent);
          if (p === 1) {
            document.body.dataset.ok = '1';
            clearTimeout(calm);
            calm = window.setTimeout(() => note(null), 6000);
          }
        };
        onStage(s);
        s.start();
      }),
    );
  }
  // A page closed normally is not a crash.
  addEventListener('pagehide', () => note(null));
  const last = recall();
  idle(
    last
      ? `Last time this stopped while ${last}. Light mode is the safer choice.`
      : (o.intro ?? (front ? '' : 'Nothing runs on your graphics card until you start.')),
    !!last,
  );
}
