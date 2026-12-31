// Great blows make everything stand still for a few steps, so that they are felt. Whatever he presses in that moment still counts afterwards.
import type { Keys } from './player/Hero';
export class Halt {
  private left = 0; private pressed: Keys = {};
  /** steps of 1/60 s */ hold(steps: number) { this.left = Math.max(this.left, steps); }
  /** Call first in every step. Null: stand still, do nothing at all. Otherwise the keys to go on with. */
  pass(keys: Keys): Keys | null {
    if (this.left > 0) { this.left--; for (const k of ['jump', 'dash', 'claw'] as const) if (keys[k]) this.pressed[k] = true; return null; }
    const p = this.pressed; if (!p.jump && !p.dash && !p.claw) return keys; this.pressed = {}; return { ...keys, ...p };
  }
}
