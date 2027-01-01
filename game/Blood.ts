// What the giant bleeds and vomits, as a flat list that the renderer draws in one call. Act 2's own danger: it is molten and it burns.
// Everything is given in the place where it hurts, like Marks. A bent road moves it with flattenBlood().
export class Blood {
  data: Float32Array;
  n = 0;
  constructor(readonly cap = 256) {
    this.data = new Float32Array(cap * 8);
  }
  clear() {
    this.n = 0;
  }
  private add(kind: number, x: number, y: number, r: number, a = 0, b = 0, c = 0, d = Math.abs(this.n * 0.618) % 1) {
    if (this.n < this.cap) this.data.set([kind, x, y, r, a, b, c, d], this.n++ * 8);
  }
  /** In flight, torn and blunt behind. seed stays with the thing. */
  drop(x: number, y: number, vx: number, vy: number, r: number, seed = 0) {
    this.add(0, x, y, r, Math.atan2(vy, vx), Math.min(1, Math.hypot(vx, vy) / 320), 0, (seed * 0.618) % 1);
  }
  /** The same with a face, screaming. */
  soul(x: number, y: number, vx: number, vy: number, r: number, seed = 0) {
    this.add(0, x, y, r, Math.atan2(vy, vx), Math.min(1, Math.hypot(vx, vy) / 220), 1, (seed * 0.618) % 1);
  }
  /** A lump. swell: 0 fresh, 1 about to burst. sits: on the ground. 'wound': it can be shot but does no harm, so it burns like the giant's eyes. 'flesh': under the skin, only seen moving. */
  clot(x: number, y: number, r: number, swell: number, sits: boolean | 'wound' | 'flesh', seed = 0) {
    this.add(1, x, y, r, swell, sits === 'wound' ? 2 : sits === 'flesh' ? 3 : sits ? 1 : 0, 0, (seed * 0.618) % 1);
  }
  /** Pouring from one point to another. rough: 0 a thread, 1 full of lumps; below 0 a thread that has cooled, -1 quite dark. */
  stream(x0: number, y0: number, x1: number, y1: number, r: number, rough = 1, seed = 0) {
    this.add(2, x0, y0, r, x1, y1, rough, (seed * 0.618) % 1);
  }
  /** A breaking wave that runs along the ground to dir. */
  wave(x: number, floor: number, half: number, high: number, dir: number, seed = 0) {
    this.add(3, x, floor, half, high, dir, 0, (seed * 0.618) % 1);
  }
  /** Blood lying or running from x0 to x1, in tiles that follow a bent road. high: its surface at a place; whatever rises there lifts it. flat: it lies on whole ground and ends in lobes, otherwise it hangs over an edge in threads. */
  pool(x0: number, x1: number, floor: number, high: (x: number) => number, half = 13, flat = false) {
    for (let i = Math.floor(x0 / half / 2); i * half * 2 < x1; i++) {
      const x = (i + 0.5) * half * 2,
        a = high(x - half),
        b = high(x + half);
      if (Math.max(a, b) > 0.3) this.add(flat ? 8 : 4, x, floor, half, a, (i * 2) % 4096, 0, b);
    }
  }
  /** Where nails have dragged through the skin, from x0 to x1: a faint glow in thin lines that cools and goes out. It does not hurt. fresh: 1 if the newest end is x0, -1 if it is x1. */
  scar(x0: number, x1: number, fresh: number, half = 13) {
    for (let i = Math.floor(x0 / half / 2); i * half * 2 < x1; i++) {
      const x = (i + 0.5) * half * 2,
        k = Math.min(1, Math.max(0, fresh > 0 ? (x1 - x) / (x1 - x0) : (x - x0) / (x1 - x0)));
      if (k > 0.03) this.add(6, x, 0, half, k, (i * 2) % 4096);
    }
  }
  /** A clot that has burst on the ground. age: 0 now, 1 burnt out. high: how high it burns him. */
  burst(x: number, floor: number, half: number, high: number, age: number, seed = 0) {
    this.add(7, x, floor, half, age, high, 0, (seed * 0.618) % 1);
  }
  /** It shoots up. */
  spout(x: number, floor: number, half: number, high: number, seed = 0) {
    if (high > 1) this.add(5, x, floor, half, high, 1, 0, (seed * 0.618) % 1);
  }
}
/** From the flat road to the picture. show: where a point is seen and how large; lean: how far the road leans there. */
export function flattenBlood(
  o: Blood,
  show: (x: number, y: number) => { x: number; y: number; k: number },
  lean: (x: number) => number,
) {
  const a = o.data;
  for (let i = 0; i < o.n * 8; i += 8) {
    const kind = a[i],
      x = a[i + 1],
      q = show(x, a[i + 2]),
      l = lean(x);
    if (kind === 2) {
      const e = show(a[i + 4], a[i + 5]);
      a[i + 4] = e.x;
      a[i + 5] = e.y;
    } else if (kind === 0) a[i + 4] += l;
    else {
      a[i + 6] = l;
      if (kind === 7) a[i + 5] *= q.k;
      else if (kind >= 3) a[i + 4] *= q.k;
      if (kind === 4 || kind === 8) a[i + 7] *= q.k;
    }
    a[i + 1] = q.x;
    a[i + 2] = q.y;
    a[i + 3] *= q.k;
  }
}
