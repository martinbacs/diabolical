// Something large lies under the cloth, and now and then it presses its face up against it, far out where he hardly looks. Only while the crawlers hunt: later the ground itself warns of things, and nothing may be taken for that.
// Only what is drawn: nothing in here may touch the game.
import { clamp } from '../combat';
/** first: seconds before it may come at all, the plane is meant to be empty then. rests: how long there is nothing, at least and at most. stays: how long it takes to come and go. far: how far from him. shy: closer than this and it sinks away. size: half its height. */
export const SUNKEN = { first: 18, rests: [13, 26], stays: 7, far: [190, 225], shy: [120, 170], size: 92 };
export class Sunken {
  private last = -1;
  private next = -1;
  private since = 0;
  private x = 0;
  private z = 0;
  private k = 0;
  constructor(private random: () => number = Math.random) {}
  /** quiet: nothing else is going on in the ground. Returns x, z, half its height, how much of it is there. */
  at(t: number, hx: number, hz: number, quiet: boolean): number[] {
    const dt = this.last < 0 ? 0 : clamp(t - this.last, 0, 0.1),
      some = (a: number[]) => a[0] + (a[1] - a[0]) * this.random();
    this.last = t;
    if (this.next < 0) this.next = SUNKEN.first + 8 * this.random();
    if (t > this.next + SUNKEN.stays) this.next = t + some(SUNKEN.rests);
    if (t < this.next || t < SUNKEN.first) this.k = 0;
    else {
      if (this.since < this.next) {
        // To the left or the right and rather up, where the picture reaches furthest from him.
        const side = this.random() < 0.5 ? -1 : 1,
          a = 0.15 + 0.5 * this.random(),
          d = some(SUNKEN.far);
        this.since = t;
        this.x = hx + side * Math.cos(a) * d;
        this.z = hz - Math.sin(a) * d;
        this.k = 0;
      }
      const u = (t - this.next) / SUNKEN.stays,
        near = Math.hypot(this.x - hx, this.z - hz),
        want = quiet
          ? Math.sin(Math.PI * clamp(u, 0, 1)) ** 0.8 *
            clamp((near - SUNKEN.shy[0]) / (SUNKEN.shy[1] - SUNKEN.shy[0]), 0, 1)
          : 0;
      this.k += clamp(want - this.k, -0.9 * dt, 0.6 * dt);
    }
    return [this.x, this.z, SUNKEN.size, this.k];
  }
}
