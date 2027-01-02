import { WEAPONS } from '../game/weapons';
import { expect, it } from 'vitest';
import { COST, HANG, Hero, SHOULDER, type Keys } from '../game/player/Hero';
import { HERO } from '../game/player/sheet';
const play = (n: number, keys: (i: number) => Keys, h = new Hero()) => {
  for (let i = 0; i < n; i++) {
    h.update(1 / 60, keys(i), 192, i / 60);
    h.sprites(i / 60, 42).forEach(s => {
      if (!HERO.frames[s.frame]) throw new Error(`no frame ${s.frame}`);
    });
  }
  return h;
};
const angle = (k: Keys, h = new Hero()) => {
  h.shots = [];
  play(1, () => k, h);
  const s = h.shots[0];
  return Math.round((Math.atan2(s.vy, s.vx) * 180) / Math.PI);
};
it('fires in all eight directions', () => {
  expect(angle({ strike: true, right: true })).toBe(0);
  expect(angle({ strike: true, right: true, up: true })).toBe(45);
  expect(angle({ strike: true, up: true })).toBe(90);
  expect(angle({ strike: true, left: true, up: true })).toBe(135);
  expect(angle({ strike: true, left: true })).toBe(180);
  expect(angle({ strike: true, left: true, down: true })).toBe(-135);
  expect(angle({ strike: true, right: true, down: true })).toBe(-45);
  expect(
    angle(
      { strike: true, down: true },
      play(8, i => ({ jump: i === 0 })),
    ),
  ).toBe(-90);
});
it('holds his ground while aiming', () => {
  const h = play(40, () => ({ hold: true, right: true, up: true, strike: true }));
  expect(h.x).toBeCloseTo(-96, 0);
  expect(h.aim).toBe(2);
});
it('lies flat, slides, and makes a smaller target', () => {
  const tall = new Hero().box[3],
    h = play(5, () => ({ down: true }));
  expect(h.prone).toBe(true);
  expect(h.box[3]).toBeLessThan(tall);
  const s = play(12, i => ({ dash: i === 0 }));
  expect(s.state).toBe('slide');
  expect(s.x).toBeGreaterThan(-70);
  expect(s.box[3]).toBeLessThan(tall);
});
it('jumps one time per press', () => {
  let jumps = 0,
    was = 0;
  const h = new Hero();
  for (let i = 0; i < 180; i++) {
    h.update(1 / 60, { jump: true }, 192, i / 60);
    if (h.y > 0 && was === 0) jumps++;
    was = h.y;
  }
  expect(jumps).toBe(1);
});
it('cannot be hurt twice in a row, and stays down when dead', () => {
  const h = new Hero();
  expect(h.hit(0)).toBe(true);
  expect(h.hit(0)).toBe(false);
  play(120, () => ({}), h);
  expect(h.state).toBe('free');
  expect(h.hit(0)).toBe(true);
  h.die();
  play(120, () => ({ right: true, jump: true, strike: true }), h);
  expect(h.state).toBe('dead');
  expect(h.y).toBe(0);
  expect(h.shots.length).toBe(0);
});
it('walks off a ledge into the air, lands lower, and falls into a pit', () => {
  const h = new Hero();
  h.x = 0;
  h.y = 40;
  h.bounds = [0, 2000];
  h.floor = x => (x < 30 ? 40 : x < 400 ? 0 : -Infinity);
  let flew = false;
  for (let i = 0; i < 90; i++) {
    h.update(1 / 60, { right: true }, 192, i / 60);
    flew ||= !h.grounded;
  }
  expect(flew).toBe(true);
  expect(h.y).toBe(0);
  play(240, () => ({ right: true }), h);
  expect(h.y).toBeLessThan(-100);
  expect(h.grounded).toBe(false);
});
it('jumps up through a platform and lands on it', () => {
  const h = new Hero();
  h.floor = (_, y) => (y >= 40 ? 40 : 0);
  play(80, i => ({ jump: i < 30 }), h);
  expect(h.y).toBe(40);
});

const shelf = (x = 0) => {
  const h = new Hero();
  h.x = x;
  h.y = 40;
  h.bounds = [-1e4, 1e4];
  h.floor = (_, y) => (y >= 40 ? 40 : 0);
  play(2, () => ({}), h);
  return h;
};
it('drops straight down through a platform on down and dash, also when he is out of breath', () => {
  for (const keys of [
    (i: number) => ({ down: true, dash: i > 5 }),
    (i: number) => ({ down: i > 2, dash: true }),
    () => ({ down: true, dash: true }),
  ] as ((i: number) => Keys)[]) {
    const h = shelf();
    h.stamina = keys(0).dash && !keys(0).down ? 1 : 0.1;
    let dashed = false;
    for (let i = 0; i < 40; i++) {
      play(1, () => keys(i), h);
      dashed ||= h.state === 'dash';
    }
    expect(dashed).toBe(false);
    expect(h.y).toBe(0);
    expect(h.grounded).toBe(true);
    expect(Math.abs(h.x)).toBeLessThan(16);
  }
  const free = shelf();
  play(1, () => ({ down: true, dash: true }), free);
  play(12, () => ({ right: true }), free);
  expect(free.x).toBeGreaterThan(8);
  const twice = shelf();
  twice.floor = (_, y) => (y >= 40 ? 40 : y >= 0 ? 0 : -60);
  play(60, i => ({ down: true, dash: i === 0 }), twice);
  expect(twice.y).toBe(0);
});
it('never falls through a platform by crawling, sliding or lying down, nor through solid ground', () => {
  for (const keys of [
    () => ({ down: true }),
    () => ({ down: true, right: true, aim: [50, 0] }),
    (i: number) => ({ down: true, right: true, dash: i > 5, aim: [50, 0] }),
    (i: number) => ({ right: true, sprint: true, dash: i > 5 }),
    (i: number) => ({ dash: i < 9, down: i > 8 }),
  ] as ((i: number) => Keys)[]) {
    const h = shelf();
    for (let i = 0; i < 90; i++) {
      play(1, () => keys(i), h);
      expect(h.y).toBe(40);
    }
  }
  for (const floor of [() => 0, (_: number, y: number) => (y >= -12 ? 0 : -Infinity)]) {
    const h = new Hero();
    h.floor = floor;
    play(3, () => ({ down: true }), h);
    play(4, () => ({ down: true, dash: true }), h);
    expect(h.y).toBe(0);
    expect(h.state).toBe('slide');
  }
});

const peak = (keys: (i: number) => Keys, n = 90) => {
  const h = new Hero();
  h.bounds = [-1e4, 1e4];
  let top = 0,
    x = 0,
    left = 0;
  for (let i = 0; i < n; i++) {
    h.update(1 / 60, keys(i), 192, i / 60);
    if (h.y > 0 && !top) left = h.x;
    if (h.y > 0) x = h.x;
    top = Math.max(top, h.y);
  }
  return { top, far: x - left };
};
it('jumps lower on a tap, and a little higher and further from a sprint', () => {
  const full = peak(i => ({ right: true, jump: i > 25 })),
    tap = peak(i => ({ right: true, jump: i > 25 && i < 29 })),
    fast = peak(i => ({ right: true, sprint: true, jump: i > 25 }));
  expect(full.top).toBeGreaterThan(62);
  expect(tap.top).toBeGreaterThan(20);
  expect(tap.top).toBeLessThan(full.top * 0.7);
  expect(fast.top - full.top).toBeGreaterThan(4);
  expect(fast.top - full.top).toBeLessThan(12);
  expect(fast.far).toBeGreaterThan(full.far * 1.15);
  expect(fast.far).toBeLessThan(full.far * 1.5);
});
it('keeps turning over while he shoots where he aims', () => {
  const h = new Hero(),
    bodies = new Set<number>();
  for (let i = 0; i < 40; i++) {
    h.update(1 / 60, { right: true, jump: true, strike: i > 8, aim: [-90, 60] }, 192, i / 60);
    const s = h.sprites(i / 60, 42),
      [at, n] = HERO.clips.ball;
    if (i > 10) {
      expect(s.length).toBe(2);
      expect(s[0].frame).toBeGreaterThanOrEqual(at);
      expect(s[0].frame).toBeLessThan(at + n);
      bodies.add(s[0].frame);
      expect(s[0].mirror).toBe(1);
      expect(s[1].mirror).toBe(-1);
    }
  }
  expect(bodies.size).toBe(HERO.clips.ball[1]);
  expect(h.box[3]).toBe(8);
  for (const s of h.shots) {
    expect(s.vx).toBeLessThan(0);
    expect(s.vy).toBeGreaterThan(0);
  }
});
it('rolls tightly folded, about his own middle', () => {
  for (const name of ['spin', 'ball']) {
    const [at, n] = HERO.clips[name];
    for (const [, , w, h, left, bottom] of HERO.frames.slice(at, at + n)) {
      const t = HERO.texel;
      // the middle he turns about is AXIS in tools/hero/clips.ts
      expect(Math.max(-left, left + w * t, 21 - bottom, bottom + h * t - 21)).toBeLessThan(13);
    }
  }
});
it('holds the rifle low at his hip, and his shots come out of it there', () => {
  for (const [keys, clip] of [
    [{}, 'aimFire'],
    [{ right: true }, 'leanFire'],
    [{ right: true, sprint: true }, 'diveFire'],
  ] as const) {
    const h = new Hero(),
      middle = HERO.frames[HERO.clips[clip][0] + 4];
    // the muzzle when he aims level: under his shoulders, over his hips
    expect(middle[9]).toBeLessThan(27);
    expect(middle[9]).toBeGreaterThan(21);
    let shots = 0;
    for (let i = 0; i < 30; i++) {
      play(1, () => ({ ...keys, strike: true, aim: [90, 0] }), h);
      for (const from of h.fired) {
        shots++;
        expect(from.y - h.y).toBeGreaterThan(17);
        expect(from.y - h.y).toBeLessThan(27);
      }
    }
    expect(shots).toBeGreaterThan(2);
  }
});
it('sprints until he is out of breath, then gets it back', () => {
  const h = new Hero();
  h.bounds = [-1e4, 1e4];
  play(60, () => ({ right: true, sprint: true }), h);
  expect(h.vx).toBeCloseTo(150, 0);
  expect(h.stamina).toBeLessThan(0.5);
  play(60, () => ({ right: true, sprint: true }), h);
  expect(h.winded).toBe(true);
  expect(h.vx).toBeCloseTo(105, 0);
  play(150, () => ({}), h);
  expect(h.stamina).toBe(1);
  expect(h.winded).toBe(false);
});
it('dashes level through the air, one time in each jump, whichever way he aims', () => {
  const h = new Hero();
  play(20, i => ({ jump: true, dash: false, aim: [50, 0] }), h);
  const x = h.x,
    y = h.y;
  play(1, () => ({ left: true, jump: true, dash: true, aim: [50, 0] }), h);
  expect(h.state).toBe('dash');
  play(8, () => ({ left: true, aim: [50, 0] }), h);
  expect(h.y).toBeCloseTo(y, 0);
  expect(h.x).toBeLessThan(x - 35);
  play(4, () => ({ left: true }), h);
  expect(h.state).toBe('free');
  play(2, () => ({ dash: true }), h);
  expect(h.state).toBe('free');
});
it('turns around in the air', () => {
  const h = new Hero();
  h.bounds = [-1e4, 1e4];
  play(35, () => ({ right: true, jump: true }), h);
  expect(h.vx).toBeGreaterThan(100);
  play(14, () => ({ left: true, jump: true }), h);
  expect(h.grounded).toBe(false);
  expect(h.vx).toBeLessThan(-60);
});
it('forgives a jump pressed just after an edge or just before landing', () => {
  const h = new Hero();
  h.x = 0;
  h.y = 40;
  h.bounds = [0, 2000];
  h.floor = x => (x < 30 ? 40 : 0);
  while (h.grounded) play(1, () => ({ right: true }), h);
  play(3, () => ({ right: true }), h);
  play(1, () => ({ right: true, jump: true }), h);
  expect(h.vy).toBeGreaterThan(200);
  const g = new Hero();
  play(20, () => ({ jump: true }), g);
  let early = false;
  for (let i = 0; i < 60 && !early; i++) {
    play(1, () => ({}), g);
    early = g.vy < 0 && g.y < 18;
  }
  play(8, () => ({ jump: true }), g);
  expect(g.vy).toBeGreaterThan(150);
});
it('crawls slowly both ways while down is held, and still lies low', () => {
  const h = new Hero();
  h.bounds = [-1e4, 1e4];
  const x = h.x;
  play(60, () => ({ down: true, right: true, sprint: true, aim: [50, 0] }), h);
  expect(h.prone).toBe(true);
  expect(h.x - x).toBeGreaterThan(25);
  expect(h.x - x).toBeLessThan(40);
  expect(h.box[3]).toBe(6);
  play(60, () => ({ down: true, left: true, aim: [50, 0] }), h);
  expect(Math.abs(h.x - x)).toBeLessThan(6);
  expect(h.dir).toBe(1);
  const keys = play(20, () => ({ down: true, right: true }));
  expect(keys.prone).toBe(false);
  const lay = play(20, i => ({ down: true, right: i > 5 }));
  expect(lay.prone).toBe(true);
});
it('cannot be hit in an air dash or early in a slide, and pays for both', () => {
  const h = new Hero();
  h.bounds = [-1e4, 1e4];
  play(15, () => ({ jump: true }), h);
  const x = h.x;
  play(1, () => ({ jump: true, dash: true, right: true }), h);
  expect(h.stamina).toBeCloseTo(1 - COST);
  let n = 0;
  while (h.immune) {
    expect(h.hit(0)).toBe(false);
    play(1, () => ({}), h);
    n++;
  }
  expect(n).toBeGreaterThan(7);
  expect(n).toBeLessThan(12);
  expect(h.x - x).toBeGreaterThan(50);
  expect(h.x - x).toBeLessThan(70);
  expect(h.hit(0)).toBe(true);
  const s = play(1, () => ({ dash: true }));
  expect(s.immune).toBe(true);
  play(14, () => ({}), s);
  expect(s.state).toBe('slide');
  expect(s.immune).toBe(false);
  expect(s.hit(0)).toBe(true);
});
it('has breath for two dashes in a row, not three', () => {
  const h = new Hero();
  h.bounds = [-1e4, 1e4];
  let slides = 0,
    was = 'free',
    refused = false;
  for (let i = 0; i < 72; i++) {
    h.update(1 / 60, { dash: i % 4 === 0 }, 192, i / 60);
    if (h.state === 'slide' && was !== 'slide') slides++;
    was = h.state;
    refused ||= h.refused > 0;
  }
  expect(slides).toBe(2); // the third has to wait
  expect(refused).toBe(true);
});
it('fires each weapon with its own button, and both twice as fast', () => {
  const count = (k: Keys) => {
    const h = new Hero();
    h.weapons = [WEAPONS.rifle, WEAPONS.rifle];
    h.bounds = [-1e4, 1e4];
    const seen = new Set<object>();
    for (let i = 0; i < 120; i++) {
      h.update(1 / 60, k, 192, i / 60);
      h.shots.forEach(s => seen.add(s));
    }
    return [seen.size, h.x + 96];
  };
  const [a, ax] = count({ strike: true, right: true }),
    [b, bx] = count({ strike2: true, right: true }),
    [c, cx] = count({ strike: true, strike2: true, right: true });
  expect(b).toBe(a);
  expect(c).toBeGreaterThanOrEqual(a * 2 - 1);
  expect(c).toBeLessThanOrEqual(a * 2);
  expect(ax).toBeGreaterThan(180);
  expect(bx).toBeCloseTo(ax);
  expect(cx).toBe(0);
  const h = new Hero();
  play(30, () => ({ strike2: true }), h);
  expect(h.shots.length).toBe(0);
  play(30, () => ({ strike: true, strike2: true, right: true }), h);
  expect(h.twin).toBe(false);
  expect(h.vx).toBeGreaterThan(90);
});
it('goes straight up and down with both weapons, and can still dash away', () => {
  const h = new Hero();
  h.weapons = [WEAPONS.rifle, WEAPONS.rifle];
  h.bounds = [-1e4, 1e4];
  const both = { strike: true, strike2: true };
  let top = 0;
  play(10, () => both, h);
  const x = h.x;
  for (let i = 0; i < 60; i++) {
    play(1, () => ({ ...both, right: true, jump: i < 30 }), h);
    top = Math.max(top, h.y);
  }
  expect(top).toBeGreaterThan(60);
  expect(h.x).toBe(x);
  play(20, () => ({ right: true, jump: true }), h);
  play(12, () => ({ ...both, right: true }), h);
  expect(h.grounded).toBe(false);
  expect(h.vx).toBe(0);
  play(4, () => ({ ...both, left: true, dash: true }), h);
  expect(h.state).toBe('dash');
  expect(h.vx).toBeLessThan(-300);
});
it('lies down while both weapons fire, without losing a shot, and stays where he is', () => {
  const fired = (k: (i: number) => Keys) => {
    const h = new Hero(),
      hands = [0, 0];
    h.weapons = [WEAPONS.rifle, WEAPONS.seeker];
    h.bounds = [-1e4, 1e4];
    play(10, () => ({}), h);
    const x = h.x;
    for (let i = 0; i < 120; i++) {
      play(1, () => ({ strike: true, strike2: true, aim: [120, 0], ...k(i) }), h);
      h.fired.forEach(f => hands[f.hand]++);
    }
    expect(h.x).toBeCloseTo(x);
    return { h, hands };
  };
  const up = fired(() => ({})),
    low = fired(i => ({ down: i > 31, right: i > 60 }));
  expect(low.hands).toEqual(up.hands);
  expect(low.h.prone).toBe(true);
  expect(low.h.twin).toBe(true);
  const [, y, , tall] = low.h.box;
  expect(y + tall - low.h.y).toBeLessThan(13);
  for (const f of low.h.fired) expect(f.y - low.h.y).toBeLessThan(14);
});
it('sends both shots through the point he aims at', () => {
  for (const aim of [
    [120, 0],
    [90, 80],
    [-100, 60],
    [10, 110],
  ] as [number, number][])
    for (const jump of [false, true]) {
      const h = new Hero();
      h.weapons = [WEAPONS.rifle, WEAPONS.rifle];
      h.shots = [];
      play(24, i => ({ jump: jump && i < 20, strike: i > 14, strike2: i > 14, aim: [aim[0], aim[1] - h.y] }), h);
      expect(h.shots.length).toBeGreaterThan(1);
      for (const s of h.shots) {
        if (!jump) {
          const dx = h.x + aim[0] - s.x,
            dy = SHOULDER + aim[1] - s.y;
          expect(Math.abs(dx * s.vy - dy * s.vx) / 330).toBeLessThan(0.6);
        }
      }
    }
});
it('climbs a wall in all directions while he shoots, and hops onto the ledge at its top', () => {
  const h = new Hero();
  h.weapons = [WEAPONS.rifle, WEAPONS.rifle];
  h.x = 0;
  h.bounds = [-1e4, 1e4];
  h.grip = (x, y) => (Math.abs(x) < 40 && y < 146 ? 'wall' : null);
  h.floor = (_, y) => (y >= 130 ? 130 : 0);
  play(30, () => ({ up: true, aim: [90, -20], strike: true, strike2: true }), h);
  expect(h.on).toBe('wall');
  expect(h.y).toBeGreaterThan(20);
  expect(h.shots.length).toBeLessThan(6);
  expect(h.shots.length).toBeGreaterThan(1);
  const y = h.y;
  play(30, () => ({ right: true, aim: [90, 0] }), h);
  expect(h.x).toBeGreaterThan(25);
  expect(h.y).toBe(y);
  play(60, () => ({ right: true, aim: [90, 0] }), h);
  expect(h.x).toBeLessThan(40);
  expect(h.on).toBe('wall');
  play(200, () => ({ up: true, aim: [90, 0] }), h);
  expect(h.on).toBe(null);
  expect(h.y).toBe(130);
  expect(h.grounded).toBe(true);
});
it('climbs down to the floor and stands', () => {
  const h = new Hero();
  h.grip = () => 'wall';
  play(30, () => ({ up: true }), h);
  play(60, () => ({ down: true, aim: [50, 0] }), h);
  expect(h.y).toBe(0);
  expect(h.grounded).toBe(true);
  expect(h.on).toBe(null);
});
it('catches a bar, travels along it, leaps off and can drop', () => {
  const make = () => {
    const h = new Hero();
    h.x = 0;
    h.bounds = [-1e4, 1e4];
    h.floor = () => -500;
    h.y = 60;
    h.grounded = false;
    h.grip = (x, y) => (Math.abs(x) < 60 && Math.abs(y - 90) < 30 ? 90 : null);
    return play(30, () => ({}), h);
  };
  const h = make();
  expect(h.on).toBe('bar');
  expect(h.y).toBe(90 - HANG);
  play(30, () => ({ right: true }), h);
  expect(h.x).toBeGreaterThan(30);
  play(60, () => ({ right: true }), h);
  expect(h.on).toBe('bar');
  expect(h.x).toBeLessThanOrEqual(60);
  play(10, () => ({ right: true, jump: true }), h);
  expect(h.on).toBe(null);
  expect(h.y).toBeGreaterThan(60);
  const d = make();
  play(30, () => ({ down: true, jump: true }), d);
  expect(d.on).toBe(null);
  expect(d.y).toBeLessThan(0);
});
it('is taken along by what he holds or stands on, and is knocked off by a blow', () => {
  const h = new Hero();
  h.x = 0;
  h.bounds = [-1e4, 1e4];
  h.carry = () => [30, 0];
  play(60, () => ({}), h);
  expect(h.x).toBeCloseTo(30, 0);
  h.grip = () => 'wall';
  play(60, () => ({ up: true }), h);
  expect(h.x).toBeCloseTo(60, 0);
  expect(h.on).toBe('wall');
  h.hit(0);
  expect(h.on).toBe(null);
  play(5, () => ({ up: true }), h);
  expect(h.on).toBe(null);
  play(40, () => ({ up: true }), h);
  expect(h.on).toBe('wall');
});
it('steers through a long fall inside its circle, and leaves the shots to the level', () => {
  const h = new Hero();
  h.x = h.y = 0;
  h.falling = { r: 60 };
  let fired = 0;
  const far = () => Math.hypot(h.x, h.y);
  for (let i = 0; i < 120; i++) {
    play(1, () => ({ right: true, up: true, strike: i > 30, aim: [0, -90] }), h);
    fired += h.fired.length;
    expect(far()).toBeLessThanOrEqual(60.01);
  }
  expect(h.on).toBe('fall');
  expect(far()).toBeGreaterThan(59);
  expect(h.x).toBeCloseTo(h.y);
  expect(fired).toBeGreaterThan(8);
  expect(h.shots.length).toBe(0);
  play(1, () => ({ left: true, down: true, dash: true }), h);
  expect(h.state).toBe('dash');
  expect(h.immune).toBe(true);
  play(9, () => ({ left: true, down: true }), h);
  expect(h.x).toBeLessThan(15);
  expect(h.x).toBeCloseTo(h.y);
  play(10, () => ({}), h);
  expect(h.on).toBe('fall');
  expect(h.hit(0)).toBe(true);
  play(40, () => ({}), h);
  expect(h.on).toBe('fall');
  h.falling = null;
  h.y = 100;
  play(200, () => ({}), h);
  expect(h.grounded).toBe(true);
  expect(h.on).toBe(null);
});
it('is limp when thrown, goes where the level puts him, and can still shoot', () => {
  const h = new Hero();
  h.flung = true;
  h.y = 50;
  let fired = 0;
  for (let i = 0; i < 60; i++) {
    h.y += 2;
    play(1, () => ({ left: true, jump: true, strike: i > 30, aim: [40, 80] }), h);
    fired += h.fired.length;
  }
  expect(h.y).toBeCloseTo(170);
  expect(h.x).toBe(-96);
  expect(fired).toBeGreaterThan(2);
  expect(h.shots.length).toBeGreaterThan(2);
  h.flung = false;
  play(200, () => ({}), h);
  expect(h.grounded).toBe(true);
});

/** A wound with a ring over its middle. */
const wound = (w: number, x = -60) => {
  const h = new Hero();
  h.x = x;
  h.bounds = [-600, 900];
  h.floor = q => (q > 0 && q < w ? -Infinity : 0);
  h.hooks = [{ id: 1, x: w / 2, y: 125 }];
  return h;
};
it('swings over a wound he could never jump, and lands running', () => {
  for (const w of [150, 200])
    for (const at of [-35, -20, -2])
      for (const off of ['jump', 'claw'] as const)
        for (const sprint of [false, true]) {
          const h = wound(w, -160);
          let thrown = false,
            gone = false;
          for (let i = 0; i < 240 && !(h.grounded && h.x > w); i++) {
            const go: boolean = !thrown && h.x > at,
              let_: boolean = h.on === 'rope' && !gone && h.x > w / 2 + 20;
            play(
              1,
              () => ({ right: true, sprint, claw: go || (let_ && off === 'claw'), jump: let_ && off === 'jump' }),
              h,
            );
            thrown ||= go;
            gone ||= let_;
            expect(h.y).toBeGreaterThan(-45);
          }
          expect(h.grounded).toBe(true);
          expect(h.vx).toBeGreaterThan(150);
        }
});
it('hangs still over the ground, shoots, winds himself up and down, and is hit off the cable', () => {
  const h = new Hero();
  h.x = -40;
  h.bounds = [-600, 600];
  h.hooks = [{ id: 1, x: 0, y: 125 }];
  play(1, () => ({ claw: true }), h);
  expect(h.clawed).toBe('throw');
  play(100, () => ({}), h);
  expect(h.on).toBe('rope');
  expect(h.y).toBeGreaterThan(6);
  expect(Math.abs(h.vx)).toBeLessThan(60);
  const y = h.y;
  play(20, () => ({ up: true, strike: true, aim: [80, 10] }), h);
  expect(h.y).toBeGreaterThan(y + 15);
  expect(h.shots.length).toBeGreaterThan(1);
  play(200, () => ({ down: true }), h);
  expect(h.on).toBe('rope');
  expect(h.y).toBeGreaterThanOrEqual(0);
  expect(h.box[1]).toBeCloseTo(h.y + 22);
  expect(h.hit(50)).toBe(true);
  expect(h.on).toBe(null);
  play(90, () => ({}), h);
  expect(h.claw).toBe(null);
  expect(h.grounded).toBe(true);
});
it('holds on for as long as the key is kept down, and goes from hook to hook', () => {
  const h = wound(400, -20);
  h.hooks = [
    { id: 1, x: 60, y: 125 },
    { id: 2, x: 200, y: 125 },
    { id: 3, x: 340, y: 125 },
  ];
  const seen = new Set<number>();
  let pressed = 0;
  for (let i = 0; i < 400 && !(h.grounded && h.x > 400); i++) {
    const id = h.on === 'rope' ? h.claw!.id! : 0;
    if (id) seen.add(id);
    const go = i - pressed > 14 && ((!h.claw && h.x > -10 && !seen.size) || (id > 0 && h.x > id * 140 - 80 + 25));
    if (go) pressed = i;
    play(1, () => ({ right: true, claw: go && !(id === 3), jump: go && id === 3 }), h);
  }
  expect([...seen]).toEqual([1, 2, 3]);
  expect(h.x).toBeGreaterThan(400);
  const g = wound(150, -20);
  play(40, () => ({ right: true, claw: true }), g);
  expect(g.on).toBe('rope');
  play(1, () => ({ right: true }), g);
  expect(g.on).toBe(null);
});
it('misses, tears loose what is light, picks the hook he points at, and follows one that moves', () => {
  const h = new Hero();
  play(5, () => ({ claw: true }), h);
  expect(h.claw).toBe(null);
  h.hooks = [];
  play(1, () => ({ claw: true }), h);
  expect(h.claw).not.toBe(null);
  let missed = false;
  for (let i = 0; i < 40; i++) {
    play(1, () => ({}), h);
    missed ||= h.clawed === 'miss';
  }
  expect(missed).toBe(true);
  expect(h.claw).toBe(null);
  h.hooks = [{ id: 7, x: h.x + 60, y: 20, light: true }];
  let torn = 0;
  play(1, () => ({ claw: true, aim: [60, -4] }), h);
  for (let i = 0; i < 40; i++) {
    play(1, () => ({}), h);
    if (h.yanked === 7) torn++;
  }
  expect(torn).toBe(1);
  expect(h.on).toBe(null);
  h.hooks = [
    { id: 1, x: h.x + 60, y: 120 },
    { id: 2, x: h.x - 60, y: 120 },
  ];
  play(1, () => ({}), h);
  expect(h.aimed).toBe(1);
  play(1, () => ({ aim: [-60, 96] }), h);
  expect(h.aimed).toBe(2);
  play(1, () => ({ aim: [100, -20] }), h);
  expect(h.aimed).toBe(1);
  play(1, () => ({ claw: true }), h);
  play(60, () => ({}), h);
  const x = h.x;
  for (let i = 0; i < 90; i++) {
    h.hooks[0].x += 1;
    play(1, () => ({}), h);
  }
  expect(h.x).toBeGreaterThan(x + 25);
  expect(h.on).toBe('rope');
  h.hooks = [];
  play(1, () => ({}), h);
  expect(h.on).toBe(null);
});
it('winds himself above a hand as high as two men in under half a second', () => {
  for (const off of [-85, -40, 0, 40, 85]) {
    const h = new Hero();
    h.x = off;
    h.bounds = [-600, 600];
    h.hooks = [{ id: 1, x: 0, y: 150 }];
    let i = 0,
      bit = -1;
    for (; i < 90 && !(h.y > 85); i++) {
      play(1, () => ({ claw: i === 0, up: true }), h);
      if (h.clawed === 'bite') bit = i;
    }
    expect(bit).toBeGreaterThan(0);
    expect(i - bit).toBeLessThan(27);
    let low = 1e9;
    for (let j = 0; j < 60; j++) {
      play(1, () => ({ up: true }), h);
      low = Math.min(low, h.y);
    }
    expect(low).toBeGreaterThan(80);
  }
});

it('can be hit from his shins to his chin, and by nothing that only grazes his crown, shoulders or gun', () => {
  const span = (h: Hero) => [h.box[1] - h.box[3] - h.y, h.box[1] + h.box[3] - h.y].map(Math.round);
  for (const k of [{}, { right: true }, { left: true, sprint: true }]) {
    const h = play(40, () => ({ ...k, aim: [80, 0] }));
    expect(span(h)).toEqual([3, 32]);
    expect(h.box[2]).toBe(5);
  }
  const h = play(14, i => ({ jump: i < 14 }));
  expect(h.grounded).toBe(false);
  expect(span(h)).toEqual([15, 31]);
});
