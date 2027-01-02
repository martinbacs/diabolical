// The lungs in the road: the birds that wait until he has landed on one, and the bridge where the hand follows him. And the iron rings at the end of the road.
import { expect, it } from 'vitest';
import { Run } from '../game/Run';
import type { Level } from '../game/combat';
import type { Hero, Keys } from '../game/player/Hero';
import { heart } from '../game/enemies/Brood';
import { Crosser, hop } from './bot';
import { LUNGS, CHASE, FLIGHTS, FURNACE, floorAt } from '../game/zone/level';
import { BREATH } from '../game/zone/lungs';
const DT = 1 / 60,
  PIT: [number, number] = [1120, 1512],
  BRIDGE: [number, number] = [2095, 3250];
type Way = (h: Hero, r: Run) => Keys;
const way = (sprint = true, wrong = 0): Way => {
  const c = new Crosser();
  return h => c.keys(h, sprint, wrong);
};
function go(level: Level, [a, b]: [number, number], at: number, play: Way, birds = true) {
  const r = new Run(level) as any;
  r.coming = [];
  r.fought = a > 1800 ? 1 : 0;
  r.rain = 1e9;
  r.slams = 3;
  if (!birds) for (const f of FLIGHTS) r.flown.add(f.lung);
  r.time = at;
  r.checkpoint = 5;
  r.health = 99;
  r.hero.x = r.cam = a;
  r.hero.y = 0;
  r.hero.grounded = true;
  let high = 0,
    hurt = 0,
    low = 1;
  for (let i = 0; i < 60 * 15; i++) {
    const h = r.hero;
    r.step(DT, play(h, r), 192);
    high = Math.max(high, h.y);
    low = Math.min(low, h.stamina);
    hurt += r.heard.filter((e: any) => e.kind === 'hurt').length;
    r.heard.length = 0;
    if (h.x > b && h.grounded) return { over: true, high, hurt, low };
  }
  return { over: false, high, hurt, low };
}
const all = (level: Level, part: [number, number], play: () => Way, n = 24, birds = true, every = BREATH) =>
    Array.from({ length: n }, (_, k) => go(level, part, (k / n) * every + 5, play(), birds)),
  clean = (q: ReturnType<typeof all>) => q.filter(x => x.over && !x.hurt).length;
const levels: Level[] = ['normal', 'hard', 'nightmare'];
/** The same, and he shoots the birds that are above him. */
const armed = (wrong = 0): Way => {
  const c = new Crosser();
  return (h, r) => {
    const k = c.keys(h, true, wrong),
      f = r.foes
        .filter(f => Math.abs(f.x - h.x) < 185 && (h.x > 2000 || f.y > h.y + 18))
        .sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x))[0];
    if (f) {
      const o = heart(f)!;
      k.aim = [o[0] - h.x, o[1] - h.y - 24];
      k.strike = true;
    }
    return k;
  };
};
/** Runs and jumps at every edge, and never looks up. */
const blind =
  (sprint: boolean): Way =>
  h => ({ right: true, sprint, jump: (h.grounded && floorAt(h.x + 12, 1) === -Infinity) || h.vy > 0 });
it('without its birds the bridge can be crossed unhurt at a sprint, from every moment and on every level, also when he steers a little wrong', () => {
  for (const l of levels)
    for (const w of [0, -7, 7])
      expect([l, w, clean(all(l, BRIDGE, () => way(true, w), 24, false))]).toEqual([l, w, 24]);
});
it('whoever shoots the birds gets over the bridge unhurt', () => {
  for (const l of levels) expect([l, clean(all(l, BRIDGE, () => armed()))]).toEqual([l, 24]);
});
it('holding sprint and running is not enough: the first bird strikes him down', () => {
  for (const l of levels)
    for (const p of [() => blind(true), () => way()]) {
      const q = all(l, BRIDGE, p, 12);
      expect(clean(q)).toBe(0);
    }
});
it('without sprinting nobody gets over the bridge', () => {
  for (const l of levels)
    for (const p of [() => way(false), () => blind(false)])
      expect(all(l, BRIDGE, p, 6, false).filter(q => q.over).length).toBe(0);
});
/** Someone who needs a third of a second to see a bird, and then points roughly at where it just was. how: what he does about it. */
const person = (react: number, err: number, how: 'shoot' | 'dash', until = Infinity, seed = 7): Way => {
  const c = new Crosser(),
    seen = new Map<number, number>(),
    was: number[][] = [];
  let n = 0,
    e = [0, 0],
    dashed = false;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 1073741823 - 1;
  return (h, r) => {
    const k = c.keys(h),
      f = r.foes.find(f => f.x > h.x - 10 && Math.abs(f.x - r.cam) < 188 && f.y < 165);
    if (n++ % 15 === 0) e = [rnd() * err, rnd() * err];
    if (!f || h.x > until) return k;
    if (!seen.has(f.id)) seen.set(f.id, n);
    was.push([f.x, f.y]);
    const [x, y] = was[Math.max(0, was.length - 6)];
    if ((n - seen.get(f.id)!) / 60 < react) return k;
    if (how === 'shoot') {
      k.aim = [x - h.x + e[0], y - h.y - 24 + e[1]];
      k.strike = true;
    } else if (!dashed && f.x - h.x < 80 + e[0]) {
      dashed = true;
      k.dash = k.right = true;
    }
    return k;
  };
};
it('the birds on the bridge leave time for a person: slow to see them and pointing badly he still shoots them, or dashes through the first', () => {
  for (const l of levels)
    for (const p of [() => person(0.35, 22, 'shoot'), () => person(0.5, 16, 'shoot'), () => person(0.3, 12, 'dash')])
      expect(clean(all(l, BRIDGE, p))).toBeGreaterThanOrEqual(21);
});
it('the last bird passes whoever keeps his rhythm, also when he steers a little wrong', () => {
  for (const l of levels)
    for (const w of [0, -7, 7]) {
      const q = all(l, BRIDGE, () => {
        const a = person(0.35, 10, 'shoot'),
          b = way(true, w);
        return (h, r) => (h.x < 2700 ? a(h, r) : b(h, r));
      });
      expect([l, w, clean(q) >= 23]).toEqual([l, w, true]);
    }
});
it('the breath lasts over the bridge, but not with much to spare', () => {
  const low = Math.min(...all('normal', BRIDGE, () => armed()).map(q => q.low));
  expect(low).toBeGreaterThan(0.3);
  expect(low).toBeLessThan(0.7);
});
it('no bird shows itself before he has landed on a lung, then one, two and three', () => {
  const r = new Run('normal') as any;
  r.coming = [];
  r.rain = 1e9;
  r.hero.x = r.cam = 1170;
  const land = (i: number) => {
    r.hero.x = LUNGS[i].x;
    r.hero.y = 30;
    r.hero.vy = -50;
    r.hero.grounded = false;
    let most = 0;
    r.yard.foes = [];
    for (let n = 0; n < 75; n++) {
      r.step(DT, {}, 192);
      most = Math.max(most, r.foes.length);
    }
    return most;
  };
  for (let i = 0; i < 300; i++) r.step(DT, {}, 192);
  expect(r.foes.length).toBe(0);
  expect([land(1), land(2), land(3)]).toEqual([1, 2, 3]);
});
it('over the pit with the birds, whoever runs on blindly is struck, and whoever waits for the lungs and shoots mostly is not', () => {
  for (const l of levels) {
    expect(clean(all(l, PIT, () => blind(false)))).toBeLessThan(6);
    expect(clean(all(l, PIT, () => armed()))).toBeGreaterThanOrEqual(15);
    expect(all(l, PIT, () => armed()).every(q => q.over && q.hurt <= 1)).toBe(true);
  }
});
const slabs: Way = (_h, r) => hop(r) ?? { right: true };
it('the slab carries him over the pit, walking or sprinting, and no jump does without it', () => {
  for (const l of levels) {
    expect(clean(all(l, [3745, 4010], () => slabs, 12))).toBe(12);
    expect(clean(all(l, [3745, 4010], () => (_h, r) => hop(r, true, false) ?? { right: true }, 12))).toBe(12);
  }
});
it('over the furnace, going when it has just burned is enough, and whoever stands low when it comes burns', () => {
  for (const l of levels)
    for (const sprint of [true, false])
      expect(
        clean(all(l, [4050, 4480], () => (_h, r) => hop(r, true, sprint) ?? { right: true }, 24, true, FURNACE.every)),
      ).toBe(24);
  expect(
    clean(all('normal', [4050, 4480], () => (_h, r) => hop(r, false) ?? { right: true }, 24, true, FURNACE.every)),
  ).toBeLessThan(20);
  for (const [x, y, burns] of [
    [4205, 44, true],
    [4305, 82, false],
    [4405, 44, true],
  ] as const) {
    const r = new Run('normal', { checkpoint: 6 }) as any;
    r.coming = [];
    r.slams = 3;
    r.hero.x = r.cam = x;
    r.hero.y = y + 6;
    r.hero.grounded = false;
    let hurt = 0;
    r.cheats = { ...r.cheats, immune: true, struck: (w: string) => w === 'The furnace' && hurt++ };
    for (let i = 0; i < 300; i++) r.step(DT, {}, 192);
    expect([x, hurt > 0]).toEqual([x, burns]);
  }
});
it('being struck over a pit costs one hit, not a second for the fall', () => {
  const r = new Run('normal') as any;
  r.coming = [];
  r.checkpoint = 2;
  r.hero.x = r.cam = 1290;
  r.hero.y = 60;
  r.hero.safe = 0;
  r.hero.grounded = false;
  r.target.blow(1300, 'Flock');
  expect(r.health).toBe(r.max - 1);
  for (let i = 0; i < 90; i++) r.step(DT, {}, 192);
  expect(r.health).toBe(r.max - 1);
  expect(r.hero.y).toBeGreaterThanOrEqual(0);
});
it('never throws him off the picture', () => {
  expect(
    Math.max(...[...all('normal', PIT, () => way()), ...all('normal', BRIDGE, () => way())].map(q => q.high)),
  ).toBeLessThan(134);
});
it('crushes whoever waits on the bridge', () => {
  const r = new Run('normal') as any;
  r.coming = [];
  r.fought = 1;
  r.checkpoint = 5;
  r.hero.x = r.cam = CHASE.at[0];
  r.hero.y = 40;
  r.hero.grounded = false;
  const was = r.health;
  for (let i = 0; i < 60 * 4 && r.health === was; i++) r.step(DT, {}, 192);
  expect(r.health).toBeLessThan(was);
});
it('a shot lung chokes first, then coughs burning ash', () => {
  const r = new Run('normal') as any;
  r.coming = [];
  const l = LUNGS[0];
  r.hero.x = l.x - 80;
  r.step(DT, {}, 192);
  r.hero.shots.push({ x: l.x, y: l.y - 8, vx: 0, vy: 0, t: 0 });
  const kinds: [string, number][] = [];
  for (let i = 0; i < 90; i++) {
    r.step(DT, {}, 192);
    for (const e of r.heard) kinds.push([e.kind, i / 60]);
    r.heard.length = 0;
  }
  const at = (k: string) => kinds.find(e => e[0] === k)![1];
  expect(at('lungCough') - at('lungHurt')).toBeCloseTo(0.35, 1);
});
