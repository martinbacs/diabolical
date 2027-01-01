// The giant's meshes: nothing that is in the picture may be left out, and the far copies exist and are lighter.
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Deep, parcels, sight, type Mesh } from '../engine/renderer/Deep';
import { Camera, onArm } from '../game/colossus/space';
import { arm } from '../game/colossus/giant';
const read = (name: string) => {
  const b = gunzipSync(readFileSync(`assets/colossus/${name}.bin`)),
    N = b.readUInt32LE(0),
    Q = b.readUInt32LE(4),
    f = [0, 1, 2, 3, 4, 5].map(i => b.readFloatLE(8 + i * 4)),
    p = new Float64Array(N * 3);
  for (let k = 0, o = 32; k < 3; k++, o += N * 2)
    for (let i = 0, v = 0; i < N; i++) {
      v = (v + b[o + i] + (b[o + N + i] << 8)) & 65535;
      p[i * 3 + k] = f[k] + (v / 65535) * f[k + 3];
    }
  const at = 32 + N * 10,
    first = new Uint32Array(Q);
  for (let i = 0, v = 0; i < Q; i++) {
    const z = (b[at + i] | (b[at + Q + i] << 8) | (b[at + 2 * Q + i] << 16) | (b[at + 3 * Q + i] << 24)) >>> 0;
    first[i] = v += z & 1 ? -((z + 1) / 2) : z / 2;
  }
  return { N, Q, p, first, lo: f.slice(0, 3), size: f.slice(3) };
};
it('halving finds every face once', () => {
  for (const n of [0, 1, 5000, 5001, 118077]) {
    const c = parcels(n);
    expect(c[0]).toBe(0);
    expect(c.at(-1)).toBe(n);
    for (let i = 1; i < c.length; i++) {
      expect(c[i] - c[i - 1]).toBeLessThanOrEqual(5000);
      expect(c[i]).toBeGreaterThanOrEqual(c[i - 1]);
    }
  }
});
it('a part of the arm is only left out when none of its points is in the picture', () => {
  const g = read('arm'),
    cuts = parcels(g.Q);
  let left = 0;
  const boxes = cuts.slice(1).map((end, c) => {
    const lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (let i = cuts[c]; i < end; i++)
      for (let k = 0; k < 3; k++) {
        const v = g.p[g.first[i] * 3 + k];
        lo[k] = Math.min(lo[k], v);
        hi[k] = Math.max(hi[k], v);
      }
    return { lo, size: hi.map((v, k) => v - lo[k]), from: cuts[c], end };
  });
  for (const elbow of [-0.9, 0, 0.82])
    for (const s of [200, 900, 1500, 2100, 2900])
      for (const yaw of [-0.6, 0, 0.6]) {
        const pose = { fore: 0.4, elbow },
          cam = new Camera();
        cam.aim(onArm(s, pose), { half: 118, x: 0, y: 66, yaw, pitch: 0.1, roll: 0 }, 16 / 9);
        const m: Mesh = arm(pose)[0];
        for (const b of boxes)
          if (sight(m, b, cam.pv) === null) {
            left++;
            for (let i = b.from; i < b.end; i += 97) {
              const v = g.first[i] * 3;
              expect(sight(m, { lo: [g.p[v], g.p[v + 1], g.p[v + 2]], size: [0, 0, 0] }, cam.pv)).toBeNull();
            }
          }
      }
  expect(left).toBeGreaterThan(200);
});
it('every far copy is lighter than its original', () => {
  const far = readdirSync('assets/colossus')
    .filter(f => f.endsWith('-far.bin'))
    .map(f => f.slice(0, -8));
  expect(far).toEqual(expect.arrayContaining(['arm', 'palm', 'skull']));
  for (const n of far) expect(read(`${n}-far`).Q).toBeLessThan(read(n).Q / 2);
});
it('zones that each have a mesh of the same name get their own, in whichever order they are played', async () => {
  const gl = new Proxy({}, { get: (_, k) => (typeof k === 'string' && /^[A-Z]/.test(k) ? 1 : () => ({})) }) as any,
    was = globalThis.fetch;
  globalThis.fetch = (async (url: string) => new Response(new Uint8Array(readFileSync(url)))) as any;
  try {
    const zone2 = { arm: 'assets/colossus/arm.bin' },
      zone3 = { arm: 'assets/gaze/arm.bin' },
      sides: number[] = [],
      d = new Deep(gl),
      put = async (z: Record<string, string>) => {
        for (let i = 0; i < 200 && !d.loaded('arm'); i++) {
          d.want(z, null, { get: () => ({ w: 1, h: 1, bind() {} }) } as any);
          await new Promise(f => setTimeout(f, 5));
        }
      };
    for (const z of [zone3, zone2, zone3]) {
      d.want(z, null, { get: () => ({ w: 1, h: 1, bind() {} }) } as any);
      await put(z);
      sides.push(d.loaded('arm')!.size[0]);
    }
    expect(sides[1]).toBeGreaterThan(sides[0] * 5);
    expect(sides[2]).toBe(sides[0]);
  } finally {
    globalThis.fetch = was;
  }
});
