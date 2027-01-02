// Everything that can hurt the hero, and the warnings before it does. A flat list the renderer draws in one call.
// depth runs from 1 (at the boss, far behind) to 0 (the plane the hero stands on, where it can hit).
export class Marks {
  data: Float32Array;
  n = 0;
  /** A face in the fire: x, y, half its height, how much of it is there, tilt, jaw, -, -. It only shapes flames that burn there anyway. */
  readonly face = new Float32Array(8);
  constructor(readonly cap = 256) {
    this.data = new Float32Array(cap * 8);
  }
  clear() {
    this.n = 0;
    this.face.fill(0);
  }
  private add(kind: number, x: number, y: number, r: number, a = 0, b = 0, c = 0, seed = this.n * 0.618) {
    if (this.n < this.cap) {
      this.data.set([kind, x, y, r, a, b, c, Math.abs(seed) % 1], this.n * 8);
      this.n++;
    }
  }
  /** A burning skull flying out of the picture. Grows as it nears the hero. Small ones are plain fire. A seed that stays with the thing keeps its flames from jumping when others come and go. */
  coal(x: number, y: number, r: number, depth: number, seed = 0) {
    this.add(0, x, y, r * (1 - 0.62 * depth), depth, 0, 0, seed * 0.137);
  }
  /** An aimed bolt. dx, dy is where it is heading. */
  bolt(x: number, y: number, dx: number, dy: number, r: number) {
    const a = Math.atan2(dy, dx);
    this.add(1, x, y, r, a, 0, 0, a * 3.7);
  }
  /** His own cold fire. vx, vy: where it is going; age 0..1. */
  cold(x: number, y: number, r: number, vx: number, vy: number, age: number, seed: number) {
    this.add(7, x, y, r, Math.atan2(vy, vx), age, 0, seed);
  }
  /** One flame of his, standing by itself. x, y: the middle of its body; r: half its width; lean: which way its tip points, radians from straight up; age 0..1: a ball at first, tall at the end. */
  lick(x: number, y: number, r: number, lean: number, age: number, seed: number) {
    this.add(8, x, y, r, lean, age, 0, seed);
  }
  /** Floor mark. k goes 0 to 1 and is full at the moment of impact. */
  warn(x: number, floor: number, halfWidth: number, k: number) {
    this.add(2, x, floor, halfWidth, k);
  }
  /** A stream. heat 0 is only a thin aiming line, 1 is burning. */
  beam(x0: number, y0: number, x1: number, y1: number, r: number, heat: number) {
    this.add(3, x0, y0, r, x1, y1, heat);
  }
  /** A place that will be safe, in the hero's cyan. */
  safe(x: number, floor: number, halfWidth: number, k: number) {
    this.add(2, x, floor, halfWidth, k, 1);
  }
  /** Gold brackets around the part that can be hurt now. */
  weak(x: number, y: number, r: number) {
    this.add(5, x, y, r);
  }
  /** A place where fire has burst through the stone. It stays when the fire is gone; heat is how much it glows, height how high it burns now. */
  vent(x: number, floor: number, halfWidth: number, heat: number, height: number, seed = x) {
    const s = seed * 0.137;
    this.add(6, x, floor, halfWidth, heat, 0, 0, s);
    if (height > 0.5) this.add(4, x, floor, halfWidth, height, 1, 0, s);
    this.add(6, x, floor, halfWidth, heat, 1, 0, s);
  }
  /** Flames standing on the floor. */
  fire(x: number, floor: number, halfWidth: number, height: number, seed = x) {
    this.add(4, x, floor, halfWidth, height, 0, 0, seed * 0.137);
  }
}
