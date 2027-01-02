import type { Keys } from './player/Hero';
/** Seconds jump has to be held down to end a scene. Longer than anybody holds it for a jump. */
export const HOLD = 1.3;
/** A scene is ended by holding jump down, never by pressing it: after a fight the thumb is still jumping. What was held from before doesn't count until it has been let go. */
export class Skip {
  private t = -1;
  /** One step. True once the player has had enough. */
  step(dt: number, keys: Keys): boolean {
    if (!keys.jump) this.t = 0;
    else if (this.t >= 0) this.t += dt;
    return this.t >= HOLD;
  }
}
