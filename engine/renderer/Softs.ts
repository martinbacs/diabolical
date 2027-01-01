// What his shots can hurt, for the outline in neat.glsl. A target comes and goes from one step to the next; the picture follows a little later, so that nothing blinks.
const MOST = 24,
  FADE = 0.14,
  NEAR = 45,
  JUMP = 0.3,
  /** A burst holds the line a little thicker instead of making it throb. */
  MOST_HIT = 0.5;
export class Softs {
  /** x, y, radius, how much it counts (0..1) plus twice how freshly it was hit (0..15). */
  readonly data = new Float32Array(MOST * 4);
  n = -1;
  private all: number[][] = [];
  private hits: number[][] = [];
  /** One of his shots struck here: the line round that target jumps. */
  hit(x: number, y: number) {
    this.hits.push([x, y]);
  }
  private at = 0;
  /** now: x, y, radius in the picture; left out, everything counts. */
  step(now: number[][] | undefined, time: number) {
    const dt = time - this.at;
    this.at = time;
    if (!now) {
      this.n = -1;
      this.all = [];
      this.hits = [];
      return this;
    }
    const jump = this.n < 0 || dt < 0 || dt > 0.5,
      by = dt / FADE,
      left = jump ? [] : this.all.slice(),
      next: number[][] = [];
    for (const [x, y, r] of now) {
      let best = -1,
        far = NEAR;
      left.forEach((q, i) => {
        const d = Math.hypot(q[0] - x, q[1] - y);
        if (d < far) {
          far = d;
          best = i;
        }
      });
      const old = best < 0 ? null : left.splice(best, 1)[0];
      next.push([x, y, r, jump ? 1 : Math.min(1, (old?.[3] ?? 0) + by), Math.max(0, (old?.[4] ?? 0) - dt / JUMP)]);
    }
    for (const q of left) if (q[3] > by) next.push([q[0], q[1], q[2], q[3] - by, 0]);
    for (const [x, y] of this.hits) {
      let top: number[] | null = null,
        far = 30;
      for (const q of next) {
        const d = Math.hypot(q[0] - x, q[1] - y) - q[2];
        if (d < far) {
          far = d;
          top = q;
        }
      }
      if (top) top[4] = Math.min(MOST_HIT, top[4] + 0.25);
    }
    this.hits = [];
    this.all = next.slice(0, MOST);
    this.n = this.all.length;
    this.data.fill(0);
    this.all.forEach((q, i) => this.data.set([q[0], q[1], q[2], q[3] + 2 * Math.round(q[4] * 15)], i * 4));
    return this;
  }
}
