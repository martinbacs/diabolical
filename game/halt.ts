// Great blows make everything stand still for a few steps, so that they are felt. Whatever he presses in that moment still counts afterwards.
import type { Keys } from './player/Hero';
/** Presses that must not get lost. */
const BRIEF = ['jump', 'dash', 'claw', 'swap', 'nuke'] as const;
export class Halt {
  private left = 0;
  private pressed: Keys = {};
  /** steps of 1/60 s */
  hold(steps: number) {
    this.left = Math.max(this.left, steps);
  }
  /** Goes on at once. */
  free() {
    this.left = 0;
  }
  /** Call first in every step. Null: stand still, do nothing at all. Otherwise the keys to go on with. */
  pass(keys: Keys): Keys | null {
    if (this.left > 0) {
      this.left--;
      for (const k of BRIEF) if (keys[k]) this.pressed[k] = true;
      return null;
    }
    const p = this.pressed;
    if (!BRIEF.some(k => p[k])) return keys;
    this.pressed = {};
    return { ...keys, ...p };
  }
}
