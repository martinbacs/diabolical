// The heart can always be hurt. It drinks through its vessels: cut all of them and it hangs open for a short while, and every shot goes deep. Then it shakes, closes and drives in new ones.
import { expect, it } from 'vitest';
import {
  BACK,
  BEAT,
  BITE,
  GULP,
  FACE,
  FOUNT,
  OPEN,
  PHASES,
  ROUSE,
  VESSELS,
  begin,
  fan,
  ground,
  loose,
  onFace,
  shock,
  shut,
  step,
  sweep,
  targets,
  way,
  type Fight,
} from '../game/colossus/Heart';
import { Colossus } from '../game/colossus/Colossus';
import type { Target } from '../game/combat';
const DT = 1 / 60,
  still = (x: number): Target => ({ x, y: 0, vx: 0, box: [0, 14, 5, 11], shots: [], blow: () => false }),
  pulse = PHASES[0].bars.findIndex(b => b.name === 'Pulse');
const run = (f: Fight, h: Target, seconds: number, each: (f: Fight) => void = () => {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    step(f, h, DT);
    each(f);
  }
};
/** Awake, and its first pattern has begun. */
const awake = (phase: number, solo = -1) => {
  const f = begin('normal', phase, solo);
  f.wait = 0;
  run(f, still(0), 0.1);
  return f;
};
/** One shot that lands there, in one step. */
const shoot = (f: Fight, h: Target, x: number, y: number, power = 1) => {
  h.shots = [{ x, y, power }];
  step(f, h, DT);
  h.shots = [];
};
const live = (f: Fight) => f.vessels.filter(v => v.live),
  cut = (f: Fight, h: Target, v: { x: number; grown: number }) => {
    for (let n = 0; v.grown >= 1 && n < 99; n++) shoot(f, h, v.x, VESSELS.knot);
  },
  face = (f: Fight) => ground(...onFace(f, 0, FACE.mouth.y));
it('what it squeezes out reaches the floor on the beat, out of the mouths of the vessels it drinks through', () => {
  const f = awake(0, pulse),
    h = still(0),
    off: number[] = [],
    mouths = new Set<number>();
  run(f, h, 14, f => {
    for (const e of f.events)
      if (e.kind === 'vesselSpit') {
        const b = f.clock / BEAT;
        off.push(Math.abs(b - Math.round(b)) * BEAT);
        mouths.add(e.x);
      }
  });
  expect(off.length).toBeGreaterThan(6);
  expect(Math.max(...off)).toBeLessThan(0.04);
  expect([...mouths].every(x => live(f).some(v => v.x === x))).toBe(true);
});
it('it can be hurt all the time, and many times as much when the last vessel is cut', () => {
  for (const phase of [0, 1, 2]) {
    const f = awake(phase),
      h = still(0),
      hp = f.hp,
      all = live(f);
    let n = 0;
    expect(all.length).toBe(PHASES[phase].veins);
    for (const v of all) {
      expect(shut(f)).toBe(true);
      shoot(f, h, ...face(f));
      expect(f.hp).toBe(hp - ++n);
      expect(f.events.some(e => e.kind === 'hit' && !e.deep)).toBe(true);
      cut(f, h, v);
    }
    expect(shut(f)).toBe(false);
    expect(f.attacks.length + f.drops.length + f.waves.length + f.souls.length + f.spears.length).toBe(0);
    shoot(f, h, ...face(f));
    expect(f.hp).toBe(hp - n - OPEN.power);
    expect(f.events.some(e => e.kind === 'hit' && e.deep)).toBe(true);
  }
});
it('it hangs open for as long as its phase says, nothing comes meanwhile, then it closes and as many vessels as before are in the floor', () => {
  for (const phase of [0, 1, 2]) {
    const f = awake(phase),
      h = still(0);
    for (const v of live(f)) cut(f, h, v);
    let t = 0;
    while (!shut(f) && t < 20) {
      step(f, h, DT);
      t += DT;
      expect(f.attacks.length + f.drops.length).toBe(0);
    }
    expect(t).toBeCloseTo(PHASES[phase].open * BEAT, 1);
    run(f, h, ROUSE.beats * BEAT + 0.1);
    expect(live(f).filter(v => v.grown >= 1).length).toBe(PHASES[phase].veins);
  }
});
it('the one that is cut first never comes back, and the others are weaker when they do', () => {
  const f = awake(0),
    h = still(0),
    all = live(f),
    first = all[1];
  cut(f, h, first);
  for (const v of all) cut(f, h, v);
  run(f, h, PHASES[0].open * BEAT + ROUSE.beats * BEAT + 0.1);
  expect(first.dry).toBe(true);
  expect(first.live).toBe(false);
  expect(all.filter(v => v.live).every(v => v.hp < VESSELS.hp && v.hp >= VESSELS.hp / 2)).toBe(true);
  expect(all.filter(v => v.live).length).toBe(PHASES[0].veins - 1);
});
it('a vessel strikes the floor only where its mouth is, and later than it can be seen coming', () => {
  for (const [d, want] of [
    [0, true],
    [ROUSE.r + 8, false],
  ] as const) {
    const f = awake(0),
      h = still(0),
      hits: string[] = [];
    h.blow = (_, w) => {
      hits.push(w!);
      return true;
    };
    for (const v of live(f)) cut(f, h, v);
    run(f, h, PHASES[0].open * BEAT - 0.1);
    hits.length = 0;
    const v = f.vessels.find(v => !v.dry && v.cuts > 0)!;
    h.x = v.x + d;
    while (shut(f) === false) step(f, h, DT);
    expect(v.plant).toBeGreaterThan(0.7);
    while (v.plant !== null) step(f, h, DT);
    expect(hits.includes('Its vein')).toBe(want);
  }
});
it('in the second phase what is left bleeds harder for each one that is cut', () => {
  expect(fan(0, 3).length).toBeGreaterThan(fan(0).length + 4);
  const most = (phase: number, n: number) => {
    const f = awake(phase, 0),
      h = still(0);
    for (const v of live(f).slice(0, n)) cut(f, h, v);
    let top = 0;
    run(f, h, 9, f => {
      top = Math.max(
        top,
        ...f.vessels.map(v =>
          f.events.some(e => e.kind === 'vesselSpit' && e.x === v.x)
            ? f.drops.filter(q => Math.abs(way(q.x, v.x)) < 9).length
            : 0,
        ),
      );
    });
    return top;
  };
  expect(most(1, 2)).toBeGreaterThan(most(1, 0));
  expect(most(2, 2)).toBe(most(2, 0));
});
it('in the third they grow back while he works, so all must be down at the same time; in the others they wait', () => {
  for (const phase of [0, 1, 2]) {
    const f = awake(phase),
      h = still(0),
      v = live(f)[0];
    cut(f, h, v);
    run(f, h, (PHASES[phase].back ?? 30) * BEAT + 0.2);
    expect(v.grown >= 1).toBe(phase === 2);
    expect(loose(f)).toBe(phase === 2 ? 0 : 1);
  }
});
it('it drinks where he is: he never has to run after a vessel, and what he has shot away stays shot away', () => {
  const f = awake(1),
    h = still(0);
  for (const x of [0, 500, 1100, 1700]) {
    h.x = x;
    step(f, h, DT);
    step(f, h, DT);
    step(f, h, DT);
    expect(live(f).length).toBe(PHASES[1].veins);
    for (const v of live(f)) expect(Math.abs(way(v.x, x))).toBeLessThan(VESSELS.far);
  }
  const v = live(f)[0];
  v.hp = 2;
  h.x += 700;
  run(f, h, 0.1);
  expect(live(f).some(v => v.hp === 2)).toBe(true);
});
it('its burning blood lands in a new place each time, with room to stand between, and stops when its vessels are cut', () => {
  for (const phase of [0, 1, 2]) {
    const f = awake(
        phase,
        PHASES[phase].bars.findIndex(b => b.name === 'Fount'),
      ),
      h = still(0),
      at: number[] = [];
    let top = 0;
    run(f, h, 9, f => {
      top = Math.max(top, f.y);
      for (const e of f.events) if (e.kind === 'soulLand') at.push(way(e.x, 0));
    });
    expect(top).toBeGreaterThan(FOUNT.high - 20);
    expect(at.length).toBeGreaterThan(8);
    const arms = Array.from({ length: 24 }, (_, k) => sweep(k)[0]);
    for (let k = 1; k < 24; k++) expect(Math.abs(arms[k] - arms[k - 1])).toBeLessThanOrEqual(FOUNT.step);
  }
  const f = awake(0),
    h = still(0);
  f.bar = 1;
  f.clock = 4 * BEAT;
  f.cued = 0;
  run(f, h, 2.5);
  expect(f.flames.length).toBeGreaterThan(10);
  for (const v of live(f)) cut(f, h, v);
  expect(shut(f)).toBe(false);
  expect(f.flames.length).toBe(0);
});
it('its jaws bite through its own vessel', () => {
  const f = awake(1),
    v = live(f)[0],
    h = still(v.x + BITE.r - 10);
  f.attacks = [{ kind: 'bite', t: 0, warn: 1, n: 0, done: false, x: h.x, dir: 1, long: 0, hit: false }];
  run(f, h, 1.1);
  expect(v.grown).toBeLessThan(1);
  expect(v.cuts).toBe(1);
});
it('a nuke tears through the one nearest to him', () => {
  const f = awake(0);
  shock(f, 0);
  expect(loose(f)).toBe(1);
  expect(shut(f)).toBe(true);
});
it('the knots and its face are hit from where he can see them, with the picture as it is in the game', () => {
  const w = new Colossus('normal', { heart: 0 });
  const f = w.heart!;
  for (let i = 0; i < 90; i++) w.step(DT, {}, 192);
  for (const x of [-60, 0, 60])
    for (const k of targets(f).keys()) {
      let [gx, y] = ground(targets(f)[k][0], targets(f)[k][1]);
      if (Math.abs(way(gx, x)) > 260) continue;
      let hits = 0;
      const seen = new Set<object>();
      for (let i = 0; i < 90; i++) {
        f.clock = 0;
        f.cued = 0;
        f.spears = [];
        f.vessels.forEach(v => {
          v.hp = 99;
        });
        f.attacks = [];
        f.drops = [];
        f.waves = [];
        f.pumps = [];
        w.health = w.max;
        f.hp = f.full;
        w.hero.x = x;
        [gx, y] = ground(targets(f)[k][0], targets(f)[k][1]);
        const p = w.place(way(gx, w.hero.x) + w.hero.x, y);
        w.step(DT, { strike: i < 40, aim: w.aim(p) }, 192);
        for (const s of w.hero.shots) seen.add(s);
        hits += f.events.filter(e => e.kind === 'clotHit' || e.kind === 'hit').length;
      }
      expect(seen.size).toBeGreaterThan(3);
      expect(hits / seen.size, `from ${x} to ${gx}`).toBeGreaterThan(0.85);
    }
});
it('the same input gives the same fight', () => {
  const go = () => {
    const f = begin('hard', 2),
      h = still(0);
    for (let i = 0; i < 2400; i++) {
      h.x = 200 * Math.sin(i / 90);
      h.shots = i % 9 ? [] : [{ x: h.x, y: 60 }];
      step(f, h, DT);
    }
    return JSON.stringify(f);
  };
  expect(go()).toBe(go());
});
it('cut while fire is on its way down inside it, a vessel throws the fire back into its throat; cut before or after, it does not', () => {
  for (const [k, want] of [
    [0.5, true],
    [0.05, false],
    [0.95, false],
  ] as const) {
    const f = awake(1),
      h = still(0),
      v = live(f)[0];
    v.hp = 1;
    f.pumps = [{ t: k * VESSELS.run * BEAT, n: 0 }];
    shoot(f, h, v.x, VESSELS.knot);
    expect(v.grown).toBeLessThan(1);
    const hp = f.hp;
    run(f, h, BACK.up + 0.05);
    expect(hp - f.hp).toBe(want ? BACK.harm : 0);
    expect(f.choke > 0).toBe(want);
  }
});
it('the fire that comes back can end a phase, and nothing of it is left in the next', () => {
  const f = awake(1),
    h = still(0),
    v = live(f)[0];
  f.hp = 9;
  v.hp = 1;
  f.pumps = [{ t: 0.5 * VESSELS.run * BEAT, n: 0 }];
  shoot(f, h, v.x, VESSELS.knot);
  run(f, h, BACK.up + 0.05);
  expect(f.change).not.toBe(null);
  expect(f.backs.length).toBe(0);
});
it('before the first change it drinks the room: nothing can hurt him, a new press of jump ends it, and he is thrown as before', () => {
  const play = (skip: boolean) => {
    const w = new Colossus('normal', { heart: 0 }),
      f = w.heart!;
    let hurt = 0,
      n = 0;
    for (let i = 0; i < 90; i++) w.step(DT, {}, 192);
    f.hp = 0;
    w.hero.shots = [];
    const hp = f.hp;
    void hp;
    f.backs = [{ v: 0, k: 0.5, t: 9 }];
    w.step(DT, {}, 192);
    expect(f.change).toBeLessThan(0);
    const health = w.health;
    while (f.phase === 0 && n++ < 900) {
      w.step(DT, { jump: skip && n > 60 }, 192);
      if (w.health < health) hurt++;
    }
    expect(hurt).toBe(0);
    expect(f.phase).toBe(1);
    return n / 60;
  };
  const whole = play(false),
    short = play(true);
  expect(whole).toBeGreaterThan(GULP);
  expect(whole - short).toBeGreaterThan(2);
});
