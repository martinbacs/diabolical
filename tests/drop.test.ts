// Down and dash drops the hero through what he can jump up through. No ground in any zone may answer as such a platform.
import { expect, it } from 'vitest';
import { Hero } from '../game/player/Hero';
import * as Up from '../game/colossus/Climb';
import { Room } from '../game/gaze/Room';
const stays = (floor: (x: number, y: number) => number, x: number) => {
  const h = new Hero();
  h.bounds = [-1e5, 1e5];
  h.floor = floor;
  h.x = x;
  const y = floor(x, 1e3);
  if (y === -Infinity) return;
  h.y = y;
  h.update(1 / 60, { down: true }, 192, 0);
  h.update(1 / 60, { down: true, dash: true }, 192, 0);
  expect([x, h.state]).toEqual([x, 'slide']);
};
it("the giant's arm and the stones of act 3 are ground, not platforms", () => {
  for (let x = 0; x < 3400; x += 20) stays(a => Up.floorAt(a), x);
  const room = new Room('normal', 1);
  room.slabs.forEach(s => {
    s.solid = 1;
  });
  for (let x = 0; x < 3600; x += 15) stays((a, y) => room.floorAt(a, y), x);
});
