// What can hurt, what can't, and whether it missed: the same answer in every zone, without a mark on the ground.
//   keen  the thing in his plane has a calm surface, pale tips and a cold edge (Mesh.keen). Nothing in the background ever has them.
//   quiet everything behind it steps back while it threatens.
//   casts the sky lights the ground, and what comes down darkens it (Scene.casts).
//   near  a blow that missed him by a hair is answered: his armour glints and the dust goes past him.
// A drawing must never be wider than what it hurts, and it stops being keen as soon as it can't hurt any more.
//   raw   where a boss can be hurt he is brown, knotted, wet flesh that stands out of him, and all the rest of him is hard, cold and darker. It follows what the rules
//         say can be hit, so it goes away when nothing can. It never glows: fire is danger, flesh is a way in. Only a hint, no mark. common/tender.glsl, Mesh.quick, Piece.quick.
// Nothing harmless looks like a shot: no burning embers in the air where fire is the danger.
// The standard, measured in the finished picture at 1280x720 with tests/pages/clear.ts (window.clarity and window.creatures on tests/pages/run.html):
//   clear   2 or more against what is around it. Under 1.5 the eye has to search for it.
//   lost    at most .3 of its edge may drown.
//   specks  as low as it goes, about .5: its light and dark should be form, not fine detail. Fine detail is for things that are big or far away.
//   body    .5 or more: one main shape with a head, and few thin parts.
// And by eye: filled with black at game size, it can still be told what it is, where its head is and what it is about to do.
import type { Mesh, Scene } from '../engine/renderer/Deep';
type V3 = [number, number, number];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Nearer than this to the side of a blow counts as a close one. */
export const HAIR = 34;
/** After a blow came down at these places, each hurting this far to either side: how far from him the nearest was, or null when it was not close. off: from him to a place. */
export function missed(places: number[], half: number, off: (x: number) => number): number | null {
  const q = places.map(off).sort((a, b) => Math.abs(a) - Math.abs(b))[0];
  return q !== undefined && Math.abs(q) >= half && Math.abs(q) < half + HAIR ? q : null;
}
export class Clear {
  /** 1 at a close miss, then it fades. */
  near = 0;
  /** How far everything behind steps back, 0..1. */
  quiet = 0;
  casts: Scene['casts'];
  step(dt: number) {
    this.near = Math.max(0, this.near - dt * 2.6);
  }
  /** Before each picture. */
  begin() {
    this.quiet = 0;
    this.casts = undefined;
  }
  /** These can hurt him now or soon. k: how much, 0..1. */
  threat(k: number, ...meshes: Mesh[]) {
    for (const m of meshes) m.keen = k;
    this.quiet = Math.max(this.quiet, k);
  }
  /** Their shadows, four at most. places: on the ground. up: how high above it, in world units. half: how wide the thing is. */
  shade(places: V3[], up: number, half: number, k: number, away: V3 = [0, 1, 0]) {
    const low = clamp(1 - up / 330, 0, 1),
      at = [...this.shadows, ...places.map(p => [...p, k * (0.7 + 0.3 * low)])].slice(-4);
    this.casts = {
      at: [...at.flat(), ...Array((4 - at.length) * 4).fill(0)],
      reach: half * (1.9 - 0.8 * low),
      up: away,
      light: Math.max(this.casts?.light ?? 0, k * 0.9),
    };
  }
  private get shadows(): number[][] {
    const a = this.casts?.at;
    if (!a) return [];
    const out: number[][] = [];
    for (let i = 0; i < 16; i += 4) if (a[i + 3] > 0) out.push(a.slice(i, i + 4));
    return out;
  }
  /** Everything that is not a threat, except the ground he stands on. */
  dim(meshes: Mesh[], ground: string[]) {
    if (this.quiet > 0)
      for (const m of meshes)
        if (!m.keen && !m.own && !ground.includes(m.mesh)) {
          m.dim = (m.dim ?? 1) * (1 - 0.6 * this.quiet);
          if (m.heat) m.heat = m.heat.map(v => (v > 0 ? v * (1 - 0.45 * this.quiet) : v)) as Mesh['heat'];
        }
  }
}
