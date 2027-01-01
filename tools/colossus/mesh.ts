// Turns a distance shape into a mesh (surface nets) and packs it small. engine/renderer/Deep.ts reads the same layout.
import { gzipSync } from 'node:zlib';
import { Blend, type P, type Shape } from './kit.ts';
export interface Part {
  shape: Shape;
  lo: P;
  hi: P;
  cell: number;
}
export function mesh({ shape, lo, hi, cell }: Part) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / cell / 8) * 8),
    [X, Y, Z] = n,
    B = 8,
    W = X + 1,
    H = Y + 1,
    r = new Blend(),
    at = (x: number, y: number, z: number) => {
      r.reset();
      shape(x, y, z, r);
      return r.d;
    };
  const f = new Float32Array(W * H * (Z + 1)).fill(1e6),
    id = (x: number, y: number, z: number) => x + W * (y + H * z),
    diag = (B * cell * Math.sqrt(3)) / 2;
  let calls = 0;
  const blocks: number[][] = [];
  for (let z = 0; z < Z; z += B)
    for (let y = 0; y < Y; y += B)
      for (let x = 0; x < X; x += B) {
        const d = at(lo[0] + (x + 4) * cell, lo[1] + (y + 4) * cell, lo[2] + (z + 4) * cell);
        calls++;
        const far = Math.abs(d) > diag * 1.45;
        if (far && d > 0) continue;
        if (!far) blocks.push([x, y, z]);
        for (let k = 0; k <= B; k++)
          for (let j = 0; j <= B; j++)
            for (let i = 0; i <= B; i++) {
              const q = id(x + i, y + j, z + k);
              if (far) {
                if (f[q] === 1e6) f[q] = -1e5;
              } else if (Math.abs(f[q]) >= 1e5) {
                f[q] = at(lo[0] + (x + i) * cell, lo[1] + (y + j) * cell, lo[2] + (z + k) * cell);
                calls++;
              }
            }
      }
  const vid = new Map<number, number>(),
    pos: number[] = [],
    C = [
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [0, 0, 1],
      [1, 0, 1],
      [0, 1, 1],
      [1, 1, 1],
    ],
    E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ],
    v = new Float64Array(8);
  for (const [bx, by, bz] of blocks)
    for (let k = 0; k < B; k++)
      for (let j = 0; j < B; j++)
        for (let i = 0; i < B; i++) {
          const x = bx + i,
            y = by + j,
            z = bz + k;
          let s = 0;
          for (let c = 0; c < 8; c++) {
            v[c] = f[id(x + C[c][0], y + C[c][1], z + C[c][2])];
            if (v[c] < 0) s |= 1 << c;
          }
          if (!s || s === 255) continue;
          let a = 0,
            b = 0,
            d = 0,
            m = 0;
          for (const [p, q] of E)
            if (v[p] < 0 !== v[q] < 0) {
              const t = Math.max(0.02, Math.min(0.98, v[p] / (v[p] - v[q])));
              a += C[p][0] + (C[q][0] - C[p][0]) * t;
              b += C[p][1] + (C[q][1] - C[p][1]) * t;
              d += C[p][2] + (C[q][2] - C[p][2]) * t;
              m++;
            }
          vid.set(id(x, y, z), pos.length / 3);
          pos.push(lo[0] + (x + a / m) * cell, lo[1] + (y + b / m) * cell, lo[2] + (z + d / m) * cell);
        }
  const quads: number[] = [];
  for (const [q, me] of vid) {
    const x = q % W,
      y = Math.floor(q / W) % H,
      z = Math.floor(q / W / H),
      v0 = f[q] < 0;
    const face = (o: number, a: number, b: number, flip: boolean) => {
      if (f[o] < 0 === v0) return;
      const p = vid.get(q - a),
        r1 = vid.get(q - b),
        s = vid.get(q - a - b);
      if (p === undefined || r1 === undefined || s === undefined) return;
      if (v0 !== flip) quads.push(me, p, s, r1);
      else quads.push(me, r1, s, p);
    };
    if (y && z) face(q + 1, W, W * H, false);
    if (x && z) face(q + W, W * H, 1, false);
    if (x && y) face(q + W * H, 1, W, false);
  }
  // Neighbours together, by halving along the longest side until at most 5000 are left: Deep.ts leaves out what lies beside the picture.
  {
    const mid = (q: number, k: number) => pos[quads[q * 4] * 3 + k],
      out: number[] = [],
      cut = (a: number[]) => {
        if (a.length <= 5000) {
          a.sort((p, q) => p - q);
          for (const q of a) out.push(quads[q * 4], quads[q * 4 + 1], quads[q * 4 + 2], quads[q * 4 + 3]);
          return;
        }
        const d = [0, 1, 2].map(k => {
            let l = 1e9,
              h = -1e9;
            for (const q of a) {
              const v = mid(q, k);
              if (v < l) l = v;
              if (v > h) h = v;
            }
            return h - l;
          }),
          k = d.indexOf(Math.max(...d));
        a.sort((p, q) => mid(p, k) - mid(q, k) || p - q);
        const h = a.length >> 1;
        cut(a.slice(0, h));
        cut(a.slice(h));
      };
    cut(Array.from({ length: quads.length / 4 }, (_, i) => i));
    for (let i = 0; i < out.length; i++) quads[i] = out[i];
  }
  // Pull each point onto the true surface, then read its direction, material and how hidden it is.
  const N = pos.length / 3,
    e = cell * 0.55,
    out = { p: new Uint16Array(N * 3), n: new Int8Array(N * 2), m: new Uint8Array(N), ao: new Uint8Array(N) },
    g: P = [0, 0, 0],
    grad = (x: number, y: number, z: number) => {
      const a = at(x + e, y - e, z - e),
        b = at(x - e, y - e, z + e),
        c = at(x - e, y + e, z - e),
        d = at(x + e, y + e, z + e);
      g[0] = a - b - c + d;
      g[1] = -a - b + c + d;
      g[2] = -a + b - c + d;
      const l = Math.hypot(...g) || 1;
      g[0] /= l;
      g[1] /= l;
      g[2] /= l;
    };
  for (let i = 0; i < N; i++) {
    let x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2];
    grad(x, y, z);
    const d = Math.max(-cell * 0.6, Math.min(cell * 0.6, at(x, y, z)));
    x -= g[0] * d;
    y -= g[1] * d;
    z -= g[2] * d;
    at(x, y, z);
    out.m[i] = r.m;
    let o = 0,
      s = 1,
      w = 0;
    for (const q of [1.6, 4, 9, 18]) {
      o +=
        s *
        Math.max(0, Math.min(1, at(x + g[0] * q * cell, y + g[1] * q * cell, z + g[2] * q * cell) / (q * cell * 0.85)));
      w += s;
      s *= 0.8;
    }
    out.ao[i] = Math.round((255 * o) / w);
    // Octahedral normal.
    const L = Math.abs(g[0]) + Math.abs(g[1]) + Math.abs(g[2]);
    let a = g[0] / L,
      b = g[1] / L;
    if (g[2] < 0) {
      const c = a;
      a = (1 - Math.abs(b)) * (c < 0 ? -1 : 1);
      b = (1 - Math.abs(c)) * (b < 0 ? -1 : 1);
    }
    out.n[i * 2] = Math.round(a * 127);
    out.n[i * 2 + 1] = Math.round(b * 127);
    [x, y, z].forEach((q, k) => {
      out.p[i * 3 + k] = Math.max(0, Math.min(65535, Math.round(((q - lo[k]) / (n[k] * cell)) * 65535)));
    });
  }
  // Split into planes and differences, which gzip likes.
  const Q = quads.length / 4,
    bytes = new Uint8Array(32 + N * 10 + Q * 16),
    dv = new DataView(bytes.buffer);
  dv.setUint32(0, N, true);
  dv.setUint32(4, Q, true);
  [...lo, ...n.map(q => q * cell)].forEach((q, i) => dv.setFloat32(8 + i * 4, q, true));
  let o = 32;
  for (let k = 0; k < 3; k++) {
    let was = 0;
    for (let i = 0; i < N; i++) {
      const d = (out.p[i * 3 + k] - was) & 65535;
      was = out.p[i * 3 + k];
      bytes[o + i] = d & 255;
      bytes[o + N + i] = d >> 8;
    }
    o += N * 2;
  }
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < N; i++) bytes[o + i] = out.n[i * 2 + k] & 255;
    o += N;
  }
  bytes.set(out.m, o);
  o += N;
  bytes.set(out.ao, o);
  o += N;
  for (let k = 0; k < 4; k++) {
    for (let i = 0; i < Q; i++) {
      const d = quads[i * 4 + k] - (k ? quads[i * 4 + k - 1] : i ? quads[i * 4 - 4] : 0),
        z = d < 0 ? -d * 2 - 1 : d * 2;
      for (let b = 0; b < 4; b++) bytes[o + b * Q + i] = (z >>> (b * 8)) & 255;
    }
    o += Q * 4;
  }
  return { file: gzipSync(bytes, { level: 9 }), verts: N, tris: Q * 2, calls };
}
