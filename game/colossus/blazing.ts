// The faces of the furnace are in the fires of act 2's road too, smaller, because the wounds are narrow. They are made of the flames that stand there anyway and change neither how high those stand nor when they hurt.
import { clamp, ease } from '../combat';
import type { Visage } from '../zone/visage';
import { FIRES } from './Climb';
const roll = (n: number, k: number) => {
  const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/** One face at a time, in the fire nearest to him that has one. tide: what the fires count by, see blazeAt. */
export const blazing = (tide: number, x: number): Visage | null => {
  let out: Visage | null = null,
    near = 260;
  FIRES.forEach((f, i) => {
    const turn = Math.floor((tide - f.at) / f.every),
      k = (tide - f.at - turn * f.every - (f.every - f.burn)) / f.burn,
      id = turn * 7 + i,
      at = (f.a + f.b) / 2,
      d = Math.abs(at - x);
    // Two of five have one. It gathers once the fire stands, and is gone just as the flames begin to fall.
    if (k < 0.16 || d > near || f.b - f.a < 60 || roll(id, 4) > 0.4) return;
    near = d;
    out = {
      x: at + 5 * (roll(id, 5) - 0.5),
      y: 20 + 5 * k,
      size: 25 + 2 * roll(id, 1),
      show: ease((k - 0.16) / 0.3) * ease((1 - k) / 0.16),
      tilt: (roll(id, 2) - 0.5) * 0.4 + 0.12 * (k - 0.5),
      scream: ease(clamp((k - 0.3) / 0.5, 0, 1)) * (0.45 + 0.55 * roll(id, 3)),
    };
  });
  return out;
};
