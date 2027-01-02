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
it('over the pit with the birds, whoever runs on blindly is struck, and whoever shoots mostly is not', () => {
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
/** Over the furnace with its birds. wait: on the low slab until they have passed overhead. shoot: he sees them late and points badly. */
const furnace =
  (how: 'rush' | 'wait' | 'shoot', sprint = true): (() => Way) =>
  () => {
    const seen = new Map<number, number>();
    let n = 0;
    return (h, r) => {
      const k = hop(r, true, sprint) ?? { right: true },
        back = r.foes.find(f => f.mode === 'swoop' && f.vx > 0 && h.x - f.x < 90 && f.x - h.x < 25),
        f = r.foes.find(
          f => f.mode === 'swoop' && f.vx < 0 && f.x > h.x - 6 && (how === 'wait' || Math.abs(f.x - r.cam) < 188),
        );
      n++;
      if (back && how !== 'rush' && h.grounded && h.y > 70) return { down: true };
      if (!f || how === 'rush') return k;
      if (how === 'wait') return h.grounded && h.x > 4168 && h.x < 4242 ? {} : k;
      if (!seen.has(f.id)) seen.set(f.id, n);
      if (n - seen.get(f.id)! > 21)
        Object.assign(k, {
          aim: [f.x + 15 - h.x, f.y - h.y - 24 + 16 * Math.sin(n / 15)],
          strike: true,
        });
      return k;
    };
  };
it('over the furnace the birds strike whoever only runs, and whoever waits for them or shoots them gets across', () => {
  const over = (l: Level, way: () => Way) => clean(all(l, [4050, 4480], way, 24, true, FURNACE.every));
  for (const l of levels) {
    expect(over(l, furnace('rush'))).toBe(0);
    expect(over(l, furnace('wait'))).toBeGreaterThanOrEqual(21);
    expect(over(l, furnace('shoot', false))).toBeGreaterThanOrEqual(21);
  }
});
it('nobody can just stay on the high slab, but he can lie down under each bird', () => {
  for (const flat of [false, true]) {
    const r = new Run('normal', { checkpoint: 6 }) as any;
    Object.assign(r, { coming: [], slams: 3, flock: 0, health: 99, cam: 4305 });
    r.hero.x = 4305;
    r.hero.y = 90;
    let hurt = 0;
    r.cheats = { ...r.cheats, struck: () => hurt++ };
    for (let i = 0; i < 60 * 12; i++)
      r.step(DT, flat && r.foes.some((f: any) => Math.abs(f.x - r.hero.x) < 70) ? { down: true } : {}, 192);
    expect([flat, hurt > 1, r.hero.y > 70]).toEqual([flat, !flat, true]);
  }
});
it('whoever stands low over the furnace when it comes burns, and up on the high slab he does not', () => {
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

it('a lung burns when he comes back to it: the first bounce never hurts, the second costs one hit and still carries him', () => {
  for (const l of levels)
    for (let k = 0; k < 12; k++) {
      const r = new Run(l) as any,
        x = LUNGS[2].x;
      for (const f of FLIGHTS) r.flown.add(f.lung);
      let burnt = 0,
        other = 0;
      Object.assign(r, {
        coming: [],
        fought: 1,
        rain: 1e9,
        slams: 3,
        health: 99,
        checkpoint: 3,
        time: 5 + (k / 12) * BREATH,
      });
      r.cheats = { ...r.cheats, struck: (w: string) => (w === 'Burning lung' ? burnt++ : other++) };
      r.hero.x = r.cam = x;
      r.hero.y = 70;
      r.hero.grounded = false;
      let n = 0,
        was = 0;
      for (let i = 0; i < 300 && n < 3; i++) {
        const h = r.hero;
        r.step(DT, { right: h.x < x - 3, left: h.x > x + 3 }, 192);
        if (h.vy > 150 && was <= 0) {
          n++;
          expect([l, k, n, burnt]).toEqual([l, k, n, n - 1 ? burnt : 0]);
        }
        was = h.vy;
      }
      expect([l, k, n, other]).toEqual([l, k, 3, 0]);
      expect(burnt, `${l} ${k}`).toBeGreaterThan(0);
      expect(burnt).toBeLessThan(3);
    }
});
it('one bounce always reaches the next lung, walking or sprinting, whenever he lands', () => {
  for (const sprint of [false, true])
    for (const w of [-8, 0, 8]) {
      const c = () => {
        const q = new Crosser();
        return ((h: Hero) => ({ ...q.keys(h, sprint, w), sprint })) as Way;
      };
      expect([sprint, w, clean(all('normal', PIT, c, 24, false))]).toEqual([sprint, w, 24]);
    }
});

it('on the high slab one comes from behind: it strikes whoever stands there, mostly also whoever goes back to the low slab, and he can lie down, jump it or turn and shoot it, whatever the furnace does', () => {
  type How = 'stand' | 'back' | 'lie' | 'jump' | 'shoot' | 'low and lie';
  const play = (l: Level, how: How, at: number) => {
    const r = new Run(l, { checkpoint: 6 }) as any;
    Object.assign(r, { coming: [], slams: 3, flock: 0, health: 99, cam: 4290, time: at });
    r.hero.x = 4300;
    r.hero.y = 90;
    r.hero.safe = 0;
    let hurt = 0,
      seen = 0,
      came = false;
    r.cheats = { ...r.cheats, struck: (w: string) => w === 'Flock' && hurt++ };
    for (let i = 0; i < 130; i++) {
      const h = r.hero,
        f = r.foes.find((f: any) => f.vx > 0),
        near = f && h.x - f.x < 75 && f.x - h.x < 25,
        k: Keys = {};
      // the others over the furnace are tested above
      r.foes.splice(0, r.foes.length, ...r.foes.filter((f: any) => f.vx > 0));
      if (f && f.x > r.cam - 188) seen++;
      if (f && !came && how === 'low and lie') Object.assign(h, { x: 4205, y: 45 });
      came ||= !!f;
      if (how.startsWith('back') && h.x > 4205) Object.assign(k, { left: true });
      if (how.endsWith('lie') && near && h.grounded) k.down = true;
      if (how === 'jump' && f && ((h.grounded && h.x - f.x < 62 && h.x > f.x) || h.vy > 0)) k.jump = true;
      if (how === 'shoot' && seen > 24)
        Object.assign(k, { strike: true, aim: [f ? f.x + 8 - h.x : -1, f ? f.y - h.y - 24 : 0] });
      r.step(DT, k, 192);
    }
    expect(came).toBe(true);
    return hurt;
  };
  for (const l of levels)
    for (const how of ['stand', 'back', 'lie', 'jump', 'shoot', 'low and lie'] as const) {
      const n = Array.from({ length: 12 }, (_, k) => play(l, how, 36 + (k / 12) * FURNACE.every)).filter(
        Boolean,
      ).length;
      if (how === 'back') expect(n).toBeGreaterThan(7);
      else expect([l, how, n]).toEqual([l, how, how === 'stand' ? 12 : 0]);
    }
});
