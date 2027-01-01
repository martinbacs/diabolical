// What his shots can hurt, for the outline in neat.glsl. A target comes and goes from one step to the next; the picture follows a little later, so that nothing blinks.
const MOST = 24, FADE = .14, NEAR = 45;
export class Softs {
  /** x, y, radius, how much it counts, 0..1. */ readonly data = new Float32Array(MOST * 4); n = -1; private all: number[][] = []; private at = 0;
  /** now: x, y, radius in the picture; left out, everything counts. */
  step(now: number[][] | undefined, time: number) {
    const dt = time - this.at; this.at = time; if (!now) { this.n = -1; this.all = []; return this; } const jump = this.n < 0 || dt < 0 || dt > .5, by = dt / FADE, left = jump ? [] : this.all.slice(), next: number[][] = [];
    for (const [x, y, r] of now) { let best = -1, far = NEAR; left.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < far) { far = d; best = i; } }); const old = best < 0 ? null : left.splice(best, 1)[0]; next.push([x, y, r, jump ? 1 : Math.min(1, (old?.[3] ?? 0) + by)]); }
    for (const q of left) if (q[3] > by) next.push([q[0], q[1], q[2], q[3] - by]); this.all = next.slice(0, MOST); this.n = this.all.length; this.data.fill(0); this.all.forEach((q, i) => this.data.set(q, i * 4)); return this;
  }
}
