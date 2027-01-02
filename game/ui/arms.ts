// What he carries, in the corner of the picture: two weapons, the one he would let go of marked, and his nukes. And one line when he stands at something he could swap for.
import { NUKE, WEAPONS, type Gun } from '../weapons';
import type { Arsenal } from '../Arsenal';
import type { Hero } from '../player/Hero';
const INK: Record<string, string> = {
  '#': '#1d2530',
  '+': '#5a7482',
  o: '#d8cdb0',
  c: '#5ff2ff',
  r: '#c41a2e',
  w: '#e9fdff',
};
/** The weapons as small drawings, 24 by 10. */
const ART: Record<Gun | 'nuke', string[]> = {
  rifle: [
    '........................',
    '....++++++..............',
    '...+######++++++++++....',
    '.++##cccccc########+++++',
    '+###################+...',
    '+####+###+++++++++++....',
    '+###+.+##+..............',
    '.+++..+##+..............',
    '.......++...............',
    '........................',
  ],
  fan: [
    '..................cc....',
    '................oo....cc',
    '..++++........oo........',
    '.+####+++++++o....cc....',
    '+##cc########ooooo....cc',
    '+###+########ooooo....cc',
    '+##+.+#++++++o....cc....',
    '.++...++......oo........',
    '................oo....cc',
    '..................cc....',
  ],
  flame: [
    '..................c.....',
    '...++++........c.cwc..c.',
    '..+####+++++..c.cwwwcc..',
    '.+##cc##+###+oocwwwwwwc.',
    '+###cc##+####oocwwwwwwwc',
    '+########+###oocwwwwwwc.',
    '+##+++##+++++..c.cwwcc..',
    '.++..+##+......c..cwc...',
    '......++..........c.....',
    '........................',
  ],
  missile: [
    '.++.....................',
    '+##+++++++++++++........',
    '.+##############+oo.....',
    '..+##ccc#########oooo...',
    'cwc##cwc#########ooooooo',
    'cwc##ccc#########oooo...',
    '.+##############+oo.....',
    '+##+++++++++++++........',
    '.++.....................',
    '........................',
  ],
  seeker: [
    '.................cccc...',
    '.++..............c....c.',
    '++r+rrrrrroo...c...cc..c',
    'cwrrrrccrrrooo.c..cwwc.c',
    '++r+rrrrrroo...c...cc..c',
    '.++..............c....c.',
    '.......++........cccc...',
    '......+r+rrrrrroo.......',
    '.....cwrrrrccrrrooo.....',
    '......+r+rrrrrroo.......',
  ],
  nuke: [
    '....o....',
    '.o.+++.o.',
    '..+###+..',
    '.+##c##+.',
    'o+#cwc#+o',
    '.+##c##+.',
    '..+###+..',
    '.o.+++.o.',
    '....o....',
  ],
};
/** How many nukes he has, beside the one that is drawn: an x and a figure, 4 by 7. */
const FIGURES: Record<number, string[]> = {
    2: ['ooo.', '...o', '...o', '.oo.', 'o...', 'o...', 'oooo'],
    3: ['ooo.', '...o', '...o', '.oo.', '...o', '...o', 'ooo.'],
    4: ['o..o', 'o..o', 'o..o', 'oooo', '...o', '...o', '...o'],
    5: ['oooo', 'o...', 'o...', 'ooo.', '...o', '...o', 'ooo.'],
  },
  TIMES = ['.....', '.....', 'o...o', '.o.o.', '..o..', '.o.o.', 'o...o'];
const count = (n: number) => TIMES.map((row, y) => `${row}..${FIGURES[n][y]}`);
const draw = (c: HTMLCanvasElement, a: string[]) => {
  const p = c.getContext('2d')!;
  c.width = a[0].length + 2;
  c.height = a.length + 2;
  const on = (x: number, y: number) => (a[y]?.[x] ?? '.') !== '.';
  for (let y = -1; y <= a.length; y++)
    for (let x = -1; x <= a[0].length; x++) {
      const k = a[y]?.[x] ?? '.';
      if (k !== '.') p.fillStyle = INK[k];
      else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) p.fillStyle = '#060409';
      else continue;
      p.fillRect(x + 1, y + 1, 1, 1);
    }
};
export class Arms {
  private box = document.createElement('div');
  private hint = document.createElement('p');
  private hands = [0, 1].map(() => document.createElement('span'));
  private nukes = document.createElement('div');
  private shown = '';
  private told = '';
  constructor(hud: HTMLElement) {
    this.box.id = 'arms';
    this.box.setAttribute('role', 'img');
    this.hint.id = 'swap';
    this.nukes.className = 'nukes';
    this.hint.setAttribute('role', 'status');
    this.box.append(...this.hands, this.nukes);
    hud.append(this.box, this.hint);
  }
  /** Once per drawn frame. */
  show(k: Arsenal, h: Hero) {
    const two = !!h.weapons[1],
      key = `${h.weapons.map(w => w?.id)}/${k.nukes}/${two && k.hand}`;
    if (key !== this.shown) {
      const names = h.weapons.map(w => w?.id);
      this.hands.forEach((s, i) => {
        const id = names[i];
        s.className = id ? (two && k.hand === i ? 'last' : '') : 'none';
        if (s.dataset.id !== (id ?? '')) {
          s.dataset.id = id ?? '';
          s.replaceChildren();
          if (id) {
            const c = document.createElement('canvas');
            draw(c, ART[id]);
            s.append(c);
            if (this.shown) c.className = 'new';
          }
        }
      });
      const n = Math.min(k.nukes, NUKE.most);
      this.nukes.replaceChildren(
        ...(n > 1 ? [ART.nuke, count(n)] : n ? [ART.nuke] : []).map(a => {
          const c = document.createElement('canvas');
          draw(c, a);
          // Both in pixels of the same size.
          c.style.width = `${(2.5 / 11) * c.width}cqw`;
          return c;
        }),
      );
      this.box.setAttribute(
        'aria-label',
        `${h.weapons.map(w => w?.name ?? 'empty hand').join(', ')}, ${k.nukes} ${k.nukes === 1 ? 'nuke' : 'nukes'}`,
      );
      this.shown = key;
    }
    const q = k.near,
      old = h.weapons[k.hand],
      tell =
        q && old ? `R: take the ${WEAPONS[q.what as Gun].name.toLowerCase()}, leave the ${old.name.toLowerCase()}` : '';
    if (tell !== this.told) {
      this.told = tell;
      if (tell) this.hint.textContent = tell;
      this.hint.classList.toggle('on', !!tell);
    }
  }
}
