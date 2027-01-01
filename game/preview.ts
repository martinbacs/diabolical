// Harmless rehearsals of the boss's shots, for judging in the laboratory whether they can be read. Not the fight itself.
import type { Marks } from './Marks';
type V = [number, number];
const hash = (n: number) => {
  const x = Math.sin(n * 127.1) * 43758.5453;
  return x - Math.floor(x);
};
export function preview(kind: string, t: number, m: Marks, boss: { core: V; mouth: V }, hero: V, G: number) {
  if (kind === 'coals')
    for (let i = 0; i < 6; i++) {
      const n = Math.floor(t / 2.4 + i / 6),
        k = (t / 2.4 + i / 6) % 1,
        x = (hash(n * 6 + i) - 0.5) * 330;
      if (k < 0.92) {
        const f = k / 0.92;
        m.warn(x, G - 2, 19, f);
        const e = f * f * (3 - 2 * f),
          y = boss.core[1] + (G + 6 - boss.core[1]) * e + Math.sin(f * Math.PI) * 58;
        m.coal(boss.core[0] + (x - boss.core[0]) * e, y, 13, 1 - f);
      } else m.fire(x, G - 2, 18, 40 * (1 - (k - 0.92) / 0.08));
    }
  else if (kind === 'spit') {
    const c = t % 2.2,
      [mx, my] = boss.mouth;
    m.weak(mx, my, 22);
    const a = Math.atan2(hero[1] + 20 - my, hero[0] - mx);
    if (c < 0.8) m.beam(mx, my, hero[0], hero[1] + 20, 2, c);
    else
      for (let i = -1; i <= 1; i++) {
        const q = a + i * 0.27,
          d = (c - 0.8) * 170;
        m.bolt(mx + Math.cos(q) * d, my + Math.sin(q) * d, Math.cos(q), Math.sin(q), 5);
      }
  } else if (kind === 'ring') {
    const c = t % 2.6,
      gap = -Math.PI / 2 + (hash(Math.floor(t / 2.6)) - 0.5) * 1.6,
      sx = boss.core[0] + Math.tan(gap + Math.PI / 2) * (boss.core[1] - G);
    m.weak(...boss.core, 27);
    m.safe(sx, G - 2, 20, Math.min(1, c / 0.8));
    for (let i = 0; i < 60; i++) {
      const q = (i / 60) * Math.PI * 2,
        off = Math.abs(((((q - gap) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (off > 0.24) m.coal(boss.core[0] + Math.cos(q) * c * 100, boss.core[1] + Math.sin(q) * c * 100, 4, 0);
    }
  } else if (kind === 'stream') {
    const c = t % 4,
      [mx, my] = boss.mouth,
      x = -170 + (Math.max(0, c - 1) / 3) * 340;
    m.beam(mx, my, x, G, 7, c < 1 ? c * 0.9 : 1);
    if (c < 1) m.warn(x, G - 2, 16, c);
    else for (let i = 0; i < 5; i++) m.fire(x - i * 17, G - 2, 11, 34 - i * 6);
  }
}
