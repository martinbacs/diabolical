// Everything that can hurt the hero, and the warnings before it does. A flat list the renderer draws in one call.
// depth runs from 1 (at the boss, far behind) to 0 (the plane the hero stands on, where it can hit).
export class Marks {
  data: Float32Array; n = 0;
  constructor(readonly cap = 256) { this.data = new Float32Array(cap * 8); }
  clear() { this.n = 0; }
  private add(kind: number, x: number, y: number, r: number, a = 0, b = 0, c = 0) { if (this.n < this.cap) { this.data.set([kind, x, y, r, a, b, c, this.n * .618 % 1], this.n * 8); this.n++; } }
  /** A burning coal flying out of the picture. Grows as it nears the hero. */ coal(x: number, y: number, r: number, depth: number) { this.add(0, x, y, r * (1 - .62 * depth), depth); }
  /** An aimed bolt. dx, dy is where it is heading. */ bolt(x: number, y: number, dx: number, dy: number, r: number) { this.add(1, x, y, r, Math.atan2(dy, dx)); }
  /** Floor mark. k goes 0 to 1 and is full at the moment of impact. */ warn(x: number, floor: number, halfWidth: number, k: number) { this.add(2, x, floor, halfWidth, k); }
  /** A stream. heat 0 is only a thin aiming line, 1 is burning. */ beam(x0: number, y0: number, x1: number, y1: number, r: number, heat: number) { this.add(3, x0, y0, r, x1, y1, heat); }
  /** A place that will be safe, in the hero's cyan. */ safe(x: number, floor: number, halfWidth: number, k: number) { this.add(2, x, floor, halfWidth, k, 1); }
  /** Gold brackets around the part that can be hurt now. */ weak(x: number, y: number, r: number) { this.add(5, x, y, r); }
  /** Flames standing on the floor. */ fire(x: number, floor: number, halfWidth: number, height: number) { this.add(4, x, floor, halfWidth, height); }
}
