// What the keys do, as a panel over the picture: H, or a button on the start screen, under the picture and while paused. It only shows what works in the place it is opened in.
import './controls.css';
/** How a place is played: along one line, seen from above, or flying. */
export type Way = 'road' | 'above' | 'shaft';
/** Keys that belong together stand in one string, parted by spaces. */
type Row = [keys: string, does: string];
interface Part {
  name: string;
  rows: Row[];
}
const SHOOT: Row[] = [
  ['Mouse', 'Aim'],
  ['Left\u00a0click', 'Fire'],
  ['Right\u00a0click', 'Fire the second weapon'],
  ['Both', 'Stand still and fire both'],
];
const KEYS: Part = {
  name: 'Without a mouse',
  rows: [
    ['← ↑ ↓ →', 'Move and aim'],
    ['X B', 'Fire the first and the second weapon'],
    ['Q', 'Hold to stand still and aim'],
  ],
};
const GAME: Part = {
  name: 'The game',
  rows: [
    ['P', 'Pause'],
    ['F', 'Full screen'],
    ['M', 'Sound on or off'],
    ['H', 'This panel'],
  ],
};
export const PARTS: Record<Way, Part[]> = {
  road: [
    {
      name: 'Move',
      rows: [
        ['A D', 'Run'],
        ['Shift', 'Hold to sprint'],
        ['Space', 'Jump'],
        ['C', 'Slide, or dash in the air'],
        ['S', 'Lie flat and crawl'],
        ['S + C', 'Drop through a platform'],
        ['W', 'Climb a wall that can be held'],
        ['W A S D', 'Climb on the giant, with Shift faster'],
      ],
    },
    { name: 'Fight', rows: [...SHOOT, ['R', 'Swap for the weapon at your feet'], ['G', 'Set off a nuke']] },
    {
      name: 'Hook claw',
      rows: [
        ['E', 'Throw it at an iron ring'],
        ['A D', 'Swing'],
        ['W S', 'Wind the cable in or out'],
        ['Space', 'Leap off'],
      ],
    },
    KEYS,
    GAME,
  ],
  above: [
    {
      name: 'Move',
      rows: [
        ['W A S D', 'Run in every direction'],
        ['Shift', 'Hold to sprint'],
        ['Space', 'Jump'],
        ['C', 'Dash, also right through a pack'],
      ],
    },
    { name: 'Fight', rows: [...SHOOT, ['G', 'Set off a nuke']] },
    { ...KEYS, rows: KEYS.rows.slice(0, 2) },
    GAME,
  ],
  shaft: [
    {
      name: 'Fly',
      rows: [
        ['W A S D', 'Steer'],
        ['Space', 'Hold to crush yourself tiny and catch shots, let go to throw them'],
      ],
    },
    {
      name: 'Fight',
      rows: [
        ['Mouse', 'Aim'],
        ['Left\u00a0click', 'Fire'],
      ],
    },
    GAME,
  ],
};
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', ...inside: Node[]) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  e.append(...inside);
  return e;
};
export class Controls {
  private box = make('div');
  private list = make('div');
  private shut = make('button', 'Close');
  private from: HTMLElement | null = null;
  /** What to do once it is closed. */
  after: (() => void) | null = null;
  constructor(
    view: HTMLElement,
    private way: () => Way,
  ) {
    this.box.id = 'controls';
    this.box.hidden = true;
    this.box.setAttribute('role', 'dialog');
    this.box.setAttribute('aria-modal', 'true');
    this.box.setAttribute('aria-label', 'Controls');
    this.list.className = 'parts';
    this.shut.type = 'button';
    this.shut.onclick = () => this.close();
    this.box.append(make('h2', 'Controls'), this.list, this.shut);
    view.append(this.box);
    addEventListener('keydown', e => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.('select,textarea'))
        return;
      if (e.code === 'KeyH') this.open ? this.close() : this.show();
      else if (e.code === 'Escape' && this.open) this.close();
    });
    // The one button is all there is to reach in here.
    this.box.addEventListener('keydown', e => {
      if (e.code === 'Tab') {
        e.preventDefault();
        this.shut.focus();
      }
    });
  }
  get open() {
    return !this.box.hidden;
  }
  show() {
    if (this.open) return;
    this.from = document.activeElement as HTMLElement | null;
    this.list.replaceChildren(
      ...PARTS[this.way()].map(p =>
        make(
          'section',
          '',
          make('h3', p.name),
          make(
            'dl',
            '',
            ...p.rows.map(([keys, does]) =>
              make(
                'div',
                '',
                make('dt', '', ...keys.split(' ').map(k => (k === '+' ? make('span', '+') : make('kbd', k)))),
                make('dd', does),
              ),
            ),
          ),
        ),
      ),
    );
    this.box.hidden = false;
    this.box.scrollTop = 0;
    this.shut.focus();
  }
  close() {
    if (!this.open) return;
    this.box.hidden = true;
    const go = this.after;
    this.after = null;
    if (go) go();
    else this.from?.focus();
  }
}
