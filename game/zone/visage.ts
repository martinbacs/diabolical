// A face that is in the furnace's fire for a moment. It is made of the same flames, never drawn over them, and it does nothing: whoever looks away has missed it.
import { FURNACE, furnace } from './level';
export interface Visage {
  /** Along the road, and over its floor. */
  x: number;
  y: number;
  /** Half its height. */
  size: number;
  /** How much of it is there, 0..1. */
  show: number;
  /** How far its head hangs to one side. */
  tilt: number;
  /** How far its jaw has dropped, 0..1. */
  scream: number;
}
const roll = (n: number, k: number) => {
    const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
    return v - Math.floor(v);
  },
  ease = (k: number) => {
    k = Math.min(1, Math.max(0, k));
    return k * k * (3 - 2 * k);
  };
/** Two fires of three have one, and never in the same place twice running. It gathers once the fire stands, its jaw drops, and it goes down with the flames. */
export const visage = (t: number): Visage | null => {
  const fire = Math.floor(t / FURNACE.every),
    lit = (t % FURNACE.every) - (FURNACE.every - FURNACE.burn);
  if (fire % 3 === 1 || lit < 0.16) return null;
  const k = lit / FURNACE.burn,
    show = ease((k - 0.16) / 0.3) * ease((0.93 - k) / 0.14),
    size = 33 + 6 * roll(fire, 1),
    // Counted in faces, not in fires. Between the slabs and beside them, where nothing hangs in front of it.
    face = 2 * Math.floor(fire / 3) + (fire % 3 ? 1 : 0),
    x = [0.36, 0.87, 0.13, 0.64][face % 4] * (FURNACE.b - FURNACE.a) + FURNACE.a;
  return {
    x,
    y: 2 + 9 * k - (k > 0.5 ? 48 * (1 - furnace(t)) : 0),
    size,
    show,
    tilt: (roll(fire, 2) - 0.5) * 0.5 + 0.12 * (k - 0.5),
    scream: ease((k - 0.3) / 0.5) * (0.45 + 0.55 * roll(fire, 3)),
  };
};
