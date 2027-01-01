// Softer pictures of the same game, to compare while playing: O steps through them, and the pause screen lists them. The last choice is remembered; whoever never chose sees the picture as it is.
// Asked for because the picture can be hard on the eyes. What strained most: grain that changes in every drawn frame, fine detail far away as sharp as what matters, and neon beside black.
import { SETTINGS, type Look } from '../../engine/renderer/settings';
/** Nothing in the picture trembles any more, and one pixel is one colour. */
const STEADY: Look = {
  grain: 0,
  dither: 0,
  quant: 0,
  palLock: 0.05,
  distort: 0,
  aberr: 0,
  pixelAmt: 1,
  settle: 0.5,
  settleNear: 0.5,
  dust: 160,
  sparks: 0.5,
};
export const LOOKS: { name: string; says: string; look: Look }[] = [
  { name: 'As it is', says: 'The picture as it is today', look: {} },
  { name: 'Steady', says: 'No flicker, clean pixels', look: STEADY },
  {
    name: 'Quiet depths',
    says: 'Everything far away steps back',
    look: { ...STEADY, settle: 1, settleNear: 0.4, back: 0.9 },
  },
  { name: 'Dried blood', says: 'Strong colour only where it matters', look: { ...STEADY, hold: 1, glow: 0.48 } },
  {
    name: 'All together',
    says: 'Steady, quiet and dark',
    look: { ...STEADY, settle: 1, settleNear: 0.4, back: 0.8, hold: 0.85, glow: 0.5 },
  },
];
const KEY = 'diabolical-picture';
/** now: the look in use, which is changed in place. */
export class Looks {
  at = 0;
  readonly box = document.createElement('div');
  private house: Look | null = null;
  constructor(
    private now: () => Look | undefined,
    private told: (text: string) => void,
  ) {
    this.box.className = 'levels';
    this.box.setAttribute('role', 'group');
    this.box.setAttribute('aria-label', 'Picture, a test');
    LOOKS.forEach((l, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = l.name;
      b.title = l.says;
      b.setAttribute('aria-pressed', String(!i));
      b.onclick = () => this.pick(i);
      this.box.append(b);
    });
  }
  /** The choice from an earlier visit, once there is a picture to change. */
  recall() {
    let name: string | null = null;
    try {
      name = localStorage.getItem(KEY);
    } catch {
      /* optional */
    }
    this.set(
      Math.max(
        0,
        LOOKS.findIndex(l => l.name === name),
      ),
    );
  }
  next() {
    this.pick((this.at + 1) % LOOKS.length);
    this.told(`${this.at + 1} of ${LOOKS.length}: ${LOOKS[this.at].name}`);
  }
  private pick(i: number) {
    this.set(i);
    try {
      localStorage.setItem(KEY, LOOKS[i].name);
    } catch {
      /* optional */
    }
  }
  private set(i: number) {
    this.at = i;
    this.apply();
    [...this.box.children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  }
  private apply() {
    const l = this.now();
    if (!l) return;
    const keys = new Set(LOOKS.flatMap(q => Object.keys(q.look)));
    this.house ??= Object.fromEntries(SETTINGS.filter(s => keys.has(s.key)).map(s => [s.key, l[s.key]]));
    Object.assign(l, this.house, LOOKS[this.at].look);
  }
}
