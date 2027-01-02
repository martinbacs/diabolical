// The Levels screen: one row for each act, every place in it a moment from the real game. The one he points at wakes: it lights up, its frame glows, and it moves. Pictures and loops come from tools/cover/levels.sh.
import './levels.css';
export interface Place {
  name: string;
  /** One line about it, under the rows. */
  says: string;
  /** Places of one act share a row, and this stands over it: number, then name. */
  act: [string, string];
  /** A boss stands out, and gets a wider picture if it is the only one in its row. */
  boss?: boolean;
  /** Still being worked on. */
  wip?: boolean;
}
const by = (files: Record<string, unknown>) =>
    Object.fromEntries(Object.entries(files).map(([f, u]) => [/([^/]+)\.\w+$/.exec(f)![1], u as string])),
  STILLS = by(import.meta.glob('../../assets/levels/*.webp', { eager: true, query: '?url', import: 'default' })),
  LOOPS = by(import.meta.glob('../../assets/levels/*.webm', { eager: true, query: '?url', import: 'default' }));
/** The name of a place's files. */
export const file = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, name = '', text = '') => {
  const e = document.createElement(tag);
  if (name) e.className = name;
  if (text) e.textContent = text;
  return e;
};
export class Levels<P extends Place> {
  readonly rows: HTMLElement[] = [];
  readonly says = make('p', 'levels-says');
  private stills: [HTMLImageElement, string][] = [];
  private loop: HTMLVideoElement | null = null;
  private soon = 0;
  /** still: nothing moves. */
  constructor(places: P[], pick: (p: P) => void, still: boolean) {
    const acts = new Map<string, P[]>();
    for (const p of places) acts.set(p.act.join(), [...(acts.get(p.act.join()) ?? []), p]);
    for (const all of acts.values()) {
      const row = make('section', 'levels-row'),
        head = make('h2'),
        line = make('div', 'levels-line'),
        [number, name] = all[0].act;
      row.classList.toggle('wip', !!all[0].wip);
      head.append(make('b', '', number), make('span', '', name));
      row.append(head, line);
      for (const p of all) {
        const b = make('button', 'level'),
          shot = make('span', 'level-shot'),
          f = file(p.name);
        b.type = 'button';
        b.title = p.says;
        b.dataset.place = p.name;
        b.setAttribute('aria-label', `${number}: ${p.name}`);
        b.classList.toggle('boss', !!p.boss);
        if (STILLS[f]) {
          const i = make('img');
          i.alt = '';
          i.draggable = false;
          shot.append(i);
          this.stills.push([i, STILLS[f]]);
        }
        b.append(shot, make('span', 'level-name', p.name));
        b.onclick = () => pick(p);
        b.onfocus = () => {
          this.says.textContent = p.says;
          this.rest();
          if (!still && LOOPS[f]) this.soon = window.setTimeout(() => this.play(shot, LOOPS[f]), 140);
        };
        b.onblur = () => this.rest();
        // The pointer is enough: no second tooltip over the line below.
        b.onpointerenter = () => b.removeAttribute('title');
        line.append(b);
      }
      this.rows.push(row);
    }
  }
  /** The pictures, all together as heavy as one song's first seconds. Called when the menu is there. */
  fetch() {
    for (const [i, u] of this.stills.splice(0)) i.src = u;
  }
  private play(shot: HTMLElement, url: string) {
    const v = make('video');
    v.muted = v.loop = v.playsInline = true;
    v.disablePictureInPicture = true;
    v.onplaying = () => v.classList.add('on');
    v.src = url;
    shot.append(v);
    this.loop = v;
    // Without it the still picture simply stays.
    v.play().catch(() => {});
  }
  /** Nothing plays any more. */
  rest() {
    clearTimeout(this.soon);
    const v = this.loop;
    if (!v) return;
    this.loop = null;
    v.pause();
    v.removeAttribute('src');
    v.load();
    v.remove();
  }
}
/** From one place to the next with the arrows: along its row, or to what lies nearest in the row above or below. */
export function nearest(all: HTMLElement[], from: HTMLElement, dx: number, dy: number): HTMLElement | undefined {
  const box = all.map(e => e.getBoundingClientRect()),
    at = all.indexOf(from),
    a = box[at];
  if (!a) return all[0];
  const same = (b: DOMRect) => Math.abs(b.top + b.height / 2 - a.top - a.height / 2) < a.height / 2,
    mid = a.left + a.width / 2;
  if (dx) {
    const row = all.filter((_, i) => same(box[i]));
    return row[(row.indexOf(from) + dx + row.length) % row.length];
  }
  const beyond = all.map((e, i) => ({ e, b: box[i] })).filter(({ b }) => !same(b)),
    next = beyond.filter(({ b }) => (b.top - a.top) * dy > 0),
    // Past the last row it goes on from the other end.
    pool = next.length ? next : beyond,
    edge = pool.reduce((m, { b }) => Math.min(m, b.top * dy), Infinity),
    away = (b: DOMRect) => Math.max(0, b.left - mid, mid - b.right);
  return pool.filter(({ b }) => b.top * dy < edge + b.height / 2).sort((p, q) => away(p.b) - away(q.b))[0]?.e;
}
