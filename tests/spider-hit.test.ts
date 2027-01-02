import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { LAIR, Swarm } from '../game/swarm/Swarm';
import type { Bone } from '../engine/renderer/Beast';
import { fighter } from './fighter';
/** Corners of a carved piece, every tenth of them. */
const corners = (name: string) => {
  const d = gunzipSync(readFileSync(new URL(`../assets/spider/${name.replace('spider-', '')}.bin`, import.meta.url))),
    N = d.readUInt32LE(0),
    out: number[][] = Array.from({ length: N }, () => []);
  for (let k = 0, o = 32; k < 3; k++, o += N * 2)
    for (let i = 0, v = 0; i < N; i++) {
      v = (v + d[o + i] + (d[o + N + i] << 8)) & 65535;
      out[i].push(d.readFloatLE(8 + k * 4) + (v / 65535) * d.readFloatLE(20 + k * 4));
    }
  return out.filter((_, i) => i % 10 === 0);
};
const kept = new Map<string, number[][]>();
/** How many of the corners one sees are met by a shot that is over them in the picture, and how much of what is met lies beside her. */
const covered = (w: Swarm) => {
  const s = w.spider!,
    seen: [number, number][] = [];
  let met = 0;
  for (const b of (w as any).body.bones(s) as Bone[]) {
    if (b.seed === 30) continue;
    if (!kept.has(b.mesh)) kept.set(b.mesh, corners(b.mesh));
    for (const [x, y, z] of kept.get(b.mesh)!) {
      const m = b.model,
        p = w.see(
          m[0] * x + m[4] * y + m[8] * z + m[12],
          m[2] * x + m[6] * y + m[10] * z + m[14],
          m[1] * x + m[5] * y + m[9] * z + m[13],
        ),
        [X, Z] = w.under([p.x, p.y]);
      seen.push([X, Z]);
      if (s.hull!.near(X, Z, 3)) met++;
    }
  }
  let beside = 0,
    all = 0;
  for (let x = -110; x <= 110; x += 5)
    for (let z = -140; z <= 90; z += 5) {
      const X = s.x + x,
        Z = s.z + z;
      if (!s.hull!.near(X, Z, 3)) continue;
      all++;
      if (!seen.some(q => Math.hypot(q[0] - X, q[1] - Z) < 8)) beside++;
    }
  return [met / seen.length, beside / all];
};
it(
  'a shot lands wherever one sees her, in every form and whatever she does, and nowhere beside her',
  { timeout: 30000 },
  () => {
    for (const form of [0, 1, 2]) {
      const w = new Swarm('normal', 1, LAIR + form),
        by: Record<string, [number, number]> = {};
      w.blind = true;
      w.cheats = { ...w.cheats, immune: true };
      for (let i = 0; i < 60 * 40; i++) {
        const k = fighter(w, 'good');
        k.strike = false;
        w.step(1 / 60, k, 192);
        w.heard.length = 0;
        const s = w.spider!;
        if (i % 37 || !s.hull || !s.solid) continue;
        const [a, b] = covered(w),
          q = (by[s.act] ??= [1, 0]);
        q[0] = Math.min(q[0], a);
        q[1] = Math.max(q[1], b);
      }
      if (process.env.SHOW) process.stderr.write(`HIT ${form} ${JSON.stringify(by)}\n`);
      for (const [act, [a, b]] of Object.entries(by)) {
        expect(a, `${form} ${act}: met`).toBeGreaterThan(0.95);
        expect(b, `${form} ${act}: beside`).toBeLessThan(0.15);
      }
    }
  },
);
