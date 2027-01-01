// What shots do to the Saint's body: every hit tears something, exactly where it lands, and none of it touches the rules.
import { expect, it } from 'vitest';
import { Flesh, SIZE, inward, keyOf, partsAt, solid } from '../game/bosses/Flesh';
import { poseSaint, SAINT, type Pose } from '../game/bosses/PelvicSaint';
import { begin, targets, PHASES, type Attack } from '../game/bosses/SaintFight';
import { Run } from '../game/Run';
import { bot } from './bot';
import { FAIR } from '../game/admin/cheats';
const G = 42,
  sum = (d: Uint8Array) => d.reduce((a, b) => a + b, 0),
  total = (f: Flesh) => Object.values(f.wounds).reduce((a, w) => a + sum(w.data), 0);
const depth = (f: Flesh, p: Pose, x: number, y: number) => {
  const [a, b] = inward(p, x, y),
    [u, v, w, h] = SAINT[p.piece].box;
  return f.wounds[keyOf(p)].data[
    Math.floor((((b - v) / h) * 0.5 + 0.5) * SIZE) * SIZE + Math.floor((((a - u) / w) * 0.5 + 0.5) * SIZE)
  ];
};
it('tears the part that is attacking, at the place it says it hit', () => {
  for (const kind of ['spit', 'alms', 'litany', 'hand', 'toll', 'sweep', 'bite', 'offering', 'tide'] as Attack[]) {
    const s = begin('normal');
    s.attacks = [
      {
        kind,
        t: 2,
        warn: 1,
        n: 0,
        rolls: 1,
        rounds: 1,
        wave: false,
        done: false,
        x: 126,
        y: 0,
        side: 1,
        gap: 20,
        times: 2,
      },
    ];
    const act = kind === 'bite' ? { bite: { x: 20, rise: 1, down: 1, open: 0 }, jaw: 1 } : {},
      hands = { [-1]: { ...s.hands[-1], front: 0 }, 1: { ...s.hands[1], front: 1 } },
      poses = poseSaint(1, 0, G, 31, [0, 60], 0, { hands, ...act }).pose;
    expect(targets(s).length, kind).toBeGreaterThan(0);
    for (const [x, y, r] of targets(s))
      for (const g of [0, 0.8, 1.6, 2.4, 3.1]) {
        const f = new Flesh(),
          vx = -Math.cos(g) * 400,
          vy = -Math.sin(g) * 400,
          X = x + Math.cos(g) * r * 0.95,
          Y = y + Math.sin(g) * r * 0.95,
          part = partsAt(s, X, Y)!,
          at = f.tear(poses, part.keys, { kind: 'hit', x: X, y: Y, vx, vy }, X, G + Y, [part.x, G + part.y]),
          torn = poses.filter(p => part.keys.includes(keyOf(p)) && solid(p, ...at));
        expect(torn.length, `${kind} ${g}: there is flesh there`).toBeGreaterThan(0);
        expect(
          torn.some(p => depth(f, p, ...at) > 20),
          `${kind} ${g}: and it is torn`,
        ).toBe(true);
        expect(Math.hypot(at[0] - X, at[1] - G - Y), `${kind} ${g}: close to the hit`).toBeLessThan(2.2 * r + 16);
      }
  }
});
it('plain shots never cut a hole, and hands keep their shape', () => {
  const f = new Flesh(),
    poses = poseSaint(1, 0, G, 31, [0, 60], 0).pose;
  for (const p of poses)
    for (let i = 0; i < 200; i++)
      f.tear(poses, [keyOf(p)], { kind: 'hit', x: 0, y: 0, vx: 0, vy: 400 }, p.x, p.y - 20, [p.x, p.y - G], 5);
  for (const [k, w] of Object.entries(f.wounds))
    expect(Math.max(...w.data), k).toBeLessThanOrEqual(k.startsWith('fore') ? 150 : 204);
  expect(f.bits.length).toBeLessThanOrEqual(60);
});
it('keeps the teeth of the falling skull until he is dead', () => {
  const f = new Flesh(),
    rows = SIZE / 2;
  f.part(0);
  f.part(1);
  let holes = 0;
  for (let j = 0; j < rows; j++) for (let i = 0; i < SIZE; i++) if (f.wounds.skull.data[j * SIZE + i] > 237) holes++;
  expect(holes / (rows * SIZE)).toBeLessThan(0.02);
});
it('stays torn from phase to phase, and goes back to how the phase began when the hero dies', () => {
  const r = new Run('normal', { saint: true });
  let n = 0;
  const go = (until: () => boolean) => {
    for (let i = 0; i < 20000 && !until(); i++) {
      r.health = 3;
      r.step(1 / 60, bot(r, n++), 192);
    }
  };
  go(() => r.fight!.phase === 1);
  go(() => r.flesh.shards.length > 0);
  expect(r.fight!.change, 'it breaks off while he changes').toBeGreaterThan(0);
  expect(r.flesh.shards.length).toBe(1);
  const begun = total(r.flesh);
  expect(begun).toBeGreaterThan(200000);
  const shot = r.fight!.hits;
  go(() => r.fight!.hits > shot + 60);
  expect(total(r.flesh)).toBeGreaterThan(begun);
  r.health = 0;
  r.hero.die();
  for (let i = 0; i < 150; i++) r.step(1 / 60, {}, 192);
  expect(r.fight!.phase).toBe(1);
  expect(r.fight!.hp).toBe(PHASES[1].hp);
  expect(total(r.flesh)).toBe(begun);
}, 60000);
it('sends no rings through the picture when the player asked for less motion', () => {
  for (const still of [false, true]) {
    const r = new Run('normal', { saint: true });
    r.still = still;
    r.cheats = { ...FAIR, torn: true };
    let most = 0;
    for (let i = 0; i < 900; i++) {
      r.health = 3;
      r.step(1 / 60, {}, 192);
      most = Math.max(most, r.frame({ animFps: 15 }, 192).waves!.length);
    }
    still ? expect(most).toBe(0) : expect(most).toBeGreaterThan(0);
  }
});
it('shows nothing of it unless it is switched on', () => {
  const seen = (torn: boolean) => {
    const r = new Run('normal', { saint: true });
    r.cheats = { ...FAIR, torn };
    let wounds = 0,
      waves = 0;
    for (let i = 0, n = 0; i < 600 /* before he changes: then bones do come off */; i++) {
      r.health = 3;
      r.step(1 / 60, bot(r, n++), 192);
      const f = r.frame({ animFps: 15 }, 192);
      wounds += f.pieces.filter(p => p.wound?.version).length;
      waves += f.waves!.length;
    }
    return [wounds, waves];
  };
  expect(seen(false)).toEqual([0, 0]);
  for (const n of seen(true)) expect(n).toBeGreaterThan(0);
}, 60000);
