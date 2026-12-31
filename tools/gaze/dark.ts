// The dark room's sculpture: two stone hands, grown together into a bowl, held up out of the dark to the hole above. Its bottom is at the origin; inside it is 72 wide, and its rim is 28 high.
import { BONE, SINEW, STONE, cone, ell, fbm, hypot, max, min, muscle, type P, type Shape } from '../colossus/kit.ts';
import type { Part } from '../colossus/mesh.ts';
const bowl: Shape = (x, y, z, r) => {
  const s = Math.abs(x), a = Math.atan2(z, x), q = hypot(x, z * 1.35), fold = 1.1 * Math.cos(a * 11);
  let d = max(ell(x, y - 30, z * 1.35, 43.5 + fold * .5, 30.5, 43.5), -ell(x, y - 32, z * 1.35, 36, 27, 36)); d = max(d, y - 25 - 1.5 * Math.cos(a * 9)); r.add(d * .8, STONE);
  // Fingers from below, bent round the rim and longer than fingers are.
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const t = .35 + i * .52, c = Math.cos(t), n = Math.sin(t), p = (R: number, h: number): P => [e * R * c, h, R * n / 1.35]; r.add(cone(x, y, z, p(17, -1), p(37, 9), 5, 4.2), BONE, 3); r.add(cone(x, y, z, p(37, 9), p(44.5, 25), 4.2, 3), BONE, 1.4); r.add(cone(x, y, z, p(44.5, 25), p(43, 34 - i), 2.8, .5), BONE, 1); }
  // Wrists and arms go back into the dark.
  r.add(muscle(s, y, z, [7, -2, 0], [22, -26, -46], 11, 10, 13, 9), SINEW, 9); r.add(muscle(s, y, z, [22, -26, -46], [44, -92, -84], 13, 15, 18, 9), STONE, 8); if (r.d < 4) r.d += (fbm(x * .16, y * .16, z * .16) - .45) * 1.6; void q; void min;
};
export const PARTS: Record<string, Part> = { 'd-bowl': { shape: bowl, lo: [-70, -120, -106], hi: [70, 38, 48], cell: 1.7 } };
