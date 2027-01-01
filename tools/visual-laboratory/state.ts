// The laboratory's memory: current values, undo, locks, mutation, and looks as text. No page code here, so it can be tested.
import { DEFAULTS, SETTINGS, type Look, type Setting } from '../../engine/renderer/settings';

const BY_KEY = new Map(SETTINGS.map(s => [s.key, s]));
const FORMAT = 'diabolical-look';

/** Returns a legal value for the control, or undefined when the input makes no sense. */
export function clean(s: Setting, v: unknown): number | string | undefined {
  if ('options' in s) return typeof v === 'string' && Object.hasOwn(s.options, v) ? v : undefined;
  if ('colour' in s) return typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : undefined;
  if (typeof v !== 'number' || !Number.isFinite(v)) return undefined;
  const n = Math.min(s.max, Math.max(s.min, s.min + Math.round((v - s.min) / s.step) * s.step));
  return +n.toFixed(4);
}
export function cleanLook(raw: Record<string, unknown>): Look {
  const out: Look = {};
  for (const [k, v] of Object.entries(raw)) {
    const s = BY_KEY.get(k),
      c = s && clean(s, v);
    if (c !== undefined) out[k] = c;
  }
  return out;
}
/** Only what differs from the defaults, so a shared look stays short and survives new controls. */
export const difference = (l: Look): Look =>
  Object.fromEntries(SETTINGS.filter(s => l[s.key] !== s.def).map(s => [s.key, l[s.key]]));
export const toText = (l: Look, name = 'Untitled') =>
  JSON.stringify({ format: FORMAT, name, look: difference(l) }, null, 1);
export function fromText(text: string): { name: string; look: Look } {
  let j: any;
  try {
    j = JSON.parse(text);
  } catch {
    throw new Error('That text is not a saved look.');
  }
  if (j?.format !== FORMAT || !j.look || typeof j.look !== 'object') throw new Error('That text is not a saved look.');
  return {
    name: typeof j.name === 'string' ? j.name.slice(0, 40) : 'Pasted look',
    look: { ...DEFAULTS, ...cleanLook(j.look) },
  };
}

export class LabState {
  /** The renderer reads this very object, so it is changed in place and never replaced. */
  readonly look: Look;
  locks = new Set<string>();
  onChange: () => void = () => {};
  private past: Look[] = [];
  private future: Look[] = [];
  private lastKey = '';
  private lastAt = -1e9;
  constructor(
    start: Look = {},
    private now: () => number = () => performance.now(),
  ) {
    this.look = { ...DEFAULTS, ...cleanLook(start) };
  }
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }

  set(key: string, value: unknown) {
    const s = BY_KEY.get(key),
      v = s && clean(s, value);
    if (v === undefined || v === this.look[key]) return;
    // One drag is one undo step.
    const t = this.now();
    if (key !== this.lastKey || t - this.lastAt > 700) this.remember();
    this.lastKey = key;
    this.lastAt = t;
    this.look[key] = v;
    this.onChange();
  }
  /** Replaces the whole look as one undo step. Values not given return to their defaults. */
  apply(look: Look) {
    this.write({ ...DEFAULTS, ...cleanLook(look) });
  }
  resetTab(tab: string) {
    this.write({ ...this.look, ...Object.fromEntries(SETTINGS.filter(s => s.tab === tab).map(s => [s.key, s.def])) });
  }
  /** Pushes every unlocked, visual control in a random direction. Place and camera stay put. */
  mutate(amount: number, random: () => number = Math.random) {
    const next = { ...this.look };
    for (const s of SETTINGS) {
      if (
        s.tab === 'scene' ||
        this.locks.has(s.tab) ||
        s.key === 'guard' ||
        s.key === 'dispRes' ||
        s.key === 'detailRes'
      )
        continue;
      if (random() > 0.3 + amount * 0.4) continue;
      if ('options' in s) {
        if (random() < amount * 0.35) {
          const o = Object.keys(s.options);
          next[s.key] = o[Math.floor(random() * o.length)];
        }
      } else if ('colour' in s)
        next[s.key] =
          '#' +
          [0, 1, 2]
            .map(() =>
              Math.floor(random() * 256)
                .toString(16)
                .padStart(2, '0'),
            )
            .join('');
      else {
        // Exposure, light and contrast move less, or most results are simply black or white.
        const care = ['expo', 'light', 'contrast', 'sat', 'pixelAmt', 'haze'].includes(s.key) ? 0.35 : 1;
        next[s.key] = clean(s, this.look[s.key] + (random() + random() - 1) * (s.max - s.min) * amount * 0.6 * care)!;
      }
    }
    this.write(next);
  }
  undo() {
    this.travel(this.past, this.future);
  }
  redo() {
    this.travel(this.future, this.past);
  }

  private write(next: Look) {
    if (SETTINGS.every(s => next[s.key] === this.look[s.key])) return;
    this.remember();
    this.lastKey = '';
    Object.assign(this.look, next);
    this.onChange();
  }
  private remember() {
    this.past.push({ ...this.look });
    if (this.past.length > 100) this.past.shift();
    this.future = [];
  }
  private travel(from: Look[], to: Look[]) {
    const l = from.pop();
    if (!l) return;
    to.push({ ...this.look });
    this.lastKey = '';
    Object.assign(this.look, l);
    this.onChange();
  }
}
