// The name of the game as a row of teeth: letters cut from one plate of bone, their stems running out into fangs, the whole row bent like a jaw.
type P = [number, number][];
interface Glyph {
  w: number;
  /** What there is of it, and what is cut out again. */
  full: P[];
  cut: P[];
}
/** A stem that ends in a fang. */
const fang = (x: number, w: number, top: number, drop: number, lean = 0.5): P => [
  [x - 0.05, top + 0.05],
  [x + w * 0.5, top - 0.03],
  [x + w, top],
  [x + w, 0.06],
  [x + w * lean, -drop],
  [x, 0.1],
];
const S = 0.25;
const GLYPHS: Record<string, Glyph> = {
  D: {
    w: 0.74,
    full: [
      fang(0, S, 1, 0.34, 0.25),
      [
        [-0.2, 1.1],
        [0.08, 1],
        [0.48, 1],
        [0.74, 0.78],
        [0.74, 0.24],
        [0.5, 0],
        [0.1, 0.02],
        [0.1, 0.9],
      ],
    ],
    cut: [
      [
        [S, 0.8],
        [0.4, 0.8],
        [0.49, 0.7],
        [0.49, 0.31],
        [0.4, 0.2],
        [S, 0.2],
      ],
    ],
  },
  I: {
    w: S,
    full: [
      fang(0, S, 1, 0.16),
      [
        [-0.07, 1.04],
        [S + 0.07, 1.04],
        [S, 0.84],
        [0, 0.84],
      ],
    ],
    cut: [],
  },
  A: {
    w: 0.76,
    full: [
      [
        [0, 0.1],
        [0, 0.62],
        [0.26, 1],
        [0.38, 1.2],
        [0.5, 1],
        [0.76, 0.62],
        [0.76, 0.1],
        [0.66, -0.16],
        [0.51, 0.06],
        [0.51, 0.3],
        [0.25, 0.3],
        [0.25, 0.06],
        [0.1, -0.16],
      ],
    ],
    cut: [
      [
        [0.25, 0.48],
        [0.25, 0.6],
        [0.38, 0.8],
        [0.51, 0.6],
        [0.51, 0.48],
      ],
    ],
  },
  B: {
    w: 0.7,
    full: [
      fang(0, S, 1, 0.16, 0.3),
      [
        [0.05, 1],
        [0.48, 1],
        [0.66, 0.84],
        [0.66, 0.64],
        [0.55, 0.53],
        [0.7, 0.4],
        [0.7, 0.17],
        [0.5, 0],
        [0.05, 0.02],
      ],
    ],
    cut: [
      [
        [S, 0.82],
        [0.38, 0.82],
        [0.43, 0.76],
        [0.43, 0.67],
        [0.37, 0.61],
        [S, 0.61],
      ],
      [
        [S, 0.42],
        [0.4, 0.42],
        [0.46, 0.36],
        [0.46, 0.25],
        [0.4, 0.19],
        [S, 0.19],
      ],
    ],
  },
  O: {
    w: 0.78,
    full: [
      [
        [0.22, 1],
        [0.39, 1.07],
        [0.56, 1],
        [0.78, 0.78],
        [0.78, 0.22],
        [0.56, 0.02],
        [0.39, -0.16],
        [0.22, 0.02],
        [0, 0.22],
        [0, 0.78],
      ],
    ],
    cut: [
      [
        [0.39, 0.86],
        [0.54, 0.64],
        [0.54, 0.38],
        [0.39, 0.16],
        [0.24, 0.38],
        [0.24, 0.64],
      ],
    ],
  },
  L: {
    w: 0.62,
    full: [
      fang(0, S, 1, 0.16, 0.3),
      [
        [-0.07, 1.04],
        [S + 0.07, 1.04],
        [S, 0.84],
        [0, 0.84],
      ],
      [
        [0.05, 0.22],
        [0.4, 0.22],
        [0.62, 0.42],
        [0.64, 0.1],
        [0.52, 0],
        [0.05, 0],
      ],
    ],
    cut: [],
  },
  /** The last one closes the row with the same long fang as the first. */
  l: {
    w: 0.66,
    full: [
      fang(0, S, 1, 0.1, 0.3),
      [
        [-0.07, 1.04],
        [S + 0.07, 1.04],
        [S, 0.84],
        [0, 0.84],
      ],
      [
        [0.05, 0.22],
        [0.36, 0.22],
        [0.78, 0.56],
        [0.68, 0.1],
        [0.56, -0.34],
        [0.42, 0],
        [0.05, 0],
      ],
    ],
    cut: [],
  },
  C: {
    w: 0.7,
    full: [
      [
        [0.22, 1],
        [0.38, 1.05],
        [0.54, 1],
        [0.76, 1.04],
        [0.7, 0.64],
        [0.5, 0.68],
        [0.45, 0.8],
        [0.32, 0.8],
        [0.25, 0.7],
        [0.25, 0.3],
        [0.32, 0.2],
        [0.44, 0.2],
        [0.5, 0.34],
        [0.7, 0.4],
        [0.7, 0.18],
        [0.52, 0.02],
        [0.37, -0.16],
        [0.22, 0.02],
        [0, 0.22],
        [0, 0.78],
      ],
    ],
    cut: [],
  },
};
/** Size of the picture, and where the letters stand in it. */
export const BOX = { w: 540, h: 190 };
/** The same packing as the figures: facing and height; colour's place for how deep inside a letter it is; and how much of the pixel is filled. */
export function letters(): ImageData {
  const Q = 4,
    w = BOX.w * Q,
    h = BOX.h * Q,
    cv = new OffscreenCanvas(w, h),
    x = cv.getContext('2d', { willReadFrequently: true })!,
    word = [...'DIABOLICAl'],
    gap = 0.085,
    all = word.reduce((n, c) => n + GLYPHS[c].w + gap, 0.12 - gap),
    size = (BOX.w - 48) / all;
  let at = 0.06;
  const put = (p: P, from: number) => {
    x.beginPath();
    p.forEach(([a, b], i) => {
      const u = ((from + a) / all) * 2 - 1,
        // The row is higher at its ends, and hangs lower there: a jaw.
        k = 0.98 + 0.3 * u * u,
        X = 24 + (from + a) * size,
        Y = 58 + size * 1.02 - (b - 0.5) * k * size * 1.34 - size * 0.42;
      i ? x.lineTo(X * Q, Y * Q) : x.moveTo(X * Q, Y * Q);
    });
    x.closePath();
    x.fill();
  };
  for (const c of word) {
    const g = GLYPHS[c];
    x.globalCompositeOperation = 'source-over';
    g.full.forEach(p => put(p, at));
    x.globalCompositeOperation = 'destination-out';
    g.cut.forEach(p => put(p, at));
    at += g.w + gap;
  }
  // Old and broken: small bites out of the edges, the same every time.
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    edge = x.getImageData(0, 0, w, h).data,
    full = (i: number, j: number) => edge[(j * w + i) * 4 + 3] > 127;
  x.globalCompositeOperation = 'destination-out';
  for (let n = 0; n < 60000; n++) {
    const i = 8 + Math.floor(r() * (w - 16)),
      j = 8 + Math.floor(r() * (h - 16));
    if (!full(i, j) || (full(i - 3, j) && full(i + 3, j) && full(i, j - 3) && full(i, j + 3))) continue;
    if (r() < 0.965) continue;
    const k = Q * (0.7 + 3.2 * r() * r()),
      a = r() * 6.28;
    x.beginPath();
    for (const q of [0, 2.2, 3.9]) x.lineTo(i + Math.cos(a + q) * k * 1.5, j + Math.sin(a + q) * k);
    x.fill();
  }
  const m = x.getImageData(0, 0, w, h).data,
    FAR = 1e9,
    d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = m[i * 4 + 3] > 127 ? FAR : 0;
  // How far it is to the edge, squared: once along the columns, once along the rows.
  const line = (n: number, get: (i: number) => number, set: (i: number, v: number) => void) => {
    const f = Float32Array.from({ length: n }, (_, i) => get(i)),
      v = new Int32Array(n),
      z = new Float32Array(n + 1);
    let k = 0;
    z[0] = -FAR;
    z[1] = FAR;
    for (let q = 1; q < n; q++) {
      const cut = () => (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      let s = cut();
      while (s <= z[k]) {
        k--;
        s = cut();
      }
      v[++k] = q;
      z[k] = s;
      z[k + 1] = FAR;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      set(q, (q - v[k]) ** 2 + f[v[k]]);
    }
  };
  for (let i = 0; i < w; i++)
    line(
      h,
      j => d[j * w + i],
      (j, v) => (d[j * w + i] = v),
    );
  for (let j = 0; j < h; j++)
    line(
      w,
      i => d[j * w + i],
      (i, v) => (d[j * w + i] = v),
    );
  const e = d.map(v => Math.sqrt(v) / Q),
    o = new ImageData(BOX.w * 3, BOX.h);
  for (let j = 0; j < BOX.h; j++)
    for (let i = 0; i < BOX.w; i++) {
      let gx = 0,
        gy = 0,
        deep = 0,
        n = 0;
      for (let b = 0; b < Q; b++)
        for (let a = 0; a < Q; a++) {
          const X = Math.min(w - 2, Math.max(1, i * Q + a)),
            Y = Math.min(h - 2, Math.max(1, j * Q + b)),
            k = Y * w + X;
          if (e[k] <= 0) continue;
          n++;
          gx += (e[k + 1] - e[k - 1]) * Q * 0.5;
          gy += (e[k + w] - e[k - w]) * Q * 0.5;
          deep += e[k];
        }
      const c = Math.max(1, n),
        put2 = (k: number, v: number[]) => o.data.set([...v, 255], (j * BOX.w * 3 + k * BOX.w + i) * 4);
      // A roof with two falling sides. Facing away from the ridge, up is up.
      put2(0, [128 - (gx / c) * 90, 128 + (gy / c) * 90, Math.min(255, (deep / c) * 22)]);
      put2(1, [Math.min(255, (deep / c) * 22), 0, 0]);
      put2(2, [0, 128, (n / (Q * Q)) * 255]);
    }
  return o;
}
