// The ascent: whoever hangs still is hit, whoever reads the hand gets up, and its own claw is the only way through bone.
import { expect, test } from 'vitest';
import { DEFAULTS } from '../engine/renderer/settings';
import { Colossus } from '../game/colossus/Colossus';
import { Ascent } from '../game/colossus/ascent/Ascent';
import { BEAT, CALL, FLINCH, NAIL, POUR, RAGE, WAVE, calls } from '../game/colossus/ascent/rules';
import { BATS, LIFE, OFF } from '../game/colossus/ascent/Flank';
import { bat } from '../game/colossus/ascent/Bats';
import { RESTS, ROWS } from '../game/colossus/ascent/shape';
import type { Keys } from '../game/player/Hero';
import { dodger } from './dodger';
const LEVELS = ['normal', 'hard', 'nightmare'] as const;
const go = (w: Ascent, s: number, keys: Keys | ((i: number) => Keys) = {}) => {
  const heard: string[] = [];
  for (let i = 0; i < s * 60; i++) {
    w.step(1 / 60, typeof keys === 'function' ? keys(i) : keys, 192);
    heard.push(...w.heard.map(e => e.kind));
    w.heard.length = 0;
  }
  return heard;
};
test.each(LEVELS)(
  'a player who reads the hand reaches the top: %s',
  level => {
    const w = new Ascent(level);
    for (let i = 0; i < 240 * 60 && !w.ending; i++) w.step(1 / 60, dodger(w, i), 192);
    expect(w.ending).toBe(true);
    expect(w.deaths).toBeLessThan(level === 'normal' ? 1 : 3);
  },
  120000,
);
test('hanging still is punished at every rest, and nothing comes in the first stretch', () => {
  const calm = new Ascent('normal');
  expect(go(calm, 12)).not.toContain('hurt');
  for (let rest = 1; rest < RESTS.length; rest++) {
    const w = new Ascent('normal', { rest });
    expect(go(w, 9)).toContain('hurt');
  }
});
test('his claws find nothing in bone, and its claw breaks it', () => {
  const w = new Ascent('normal');
  w.hero.x = -60;
  w.rules.plates.forEach(p => p.y === ROWS[0][0] && (p.off = 99));
  (w.rules as any).wait = 99;
  (w.rules as any).stage = 9;
  go(w, 9, { up: true });
  const row = ROWS[1][0];
  expect(w.hero.y + 26).toBeLessThan(row);
  expect(w.rules.skids).toBe(true);
  /* its claw: at once */
  (w.rules as any).wait = 0;
  (w.rules as any).stage = 0;
  expect(go(w, 2, { up: true })).toContain('boneBreak');
  expect(w.rules.soft(-60, row)).toBe(true);
});
test('a few shots break a piece of bone, one does not', () => {
  const w = new Ascent('normal');
  w.hero.y = ROWS[1][0] - 60;
  (w.rules as any).wait = 99;
  (w.rules as any).stage = 9;
  const aim: [number, number] = [0, 60];
  go(w, 0.3, { aim, strike: true });
  expect(w.rules.soft(0, ROWS[1][0])).toBe(false);
  go(w, 1.2, { aim, strike: true });
  expect(w.rules.soft(0, ROWS[1][0])).toBe(true);
  expect(w.rules.soft(60, ROWS[1][0])).toBe(false);
});
const tense = (keys: (t: number) => Keys, more: Partial<Ascent['rules']['wounds'][0]>[] = []) => {
  const w = new Ascent('normal', { rest: 1 }),
    r = w.rules as any;
  r.wait = 99;
  r.stage = 9;
  r.waves = [{ y: w.hero.y + 22 + WAVE.from, t: 0, spent: false }];
  r.wounds = more.map((m, id) => ({
    x: 0,
    y: 0,
    t: 9,
    from: 0,
    long: POUR.long,
    dry: false,
    id,
    ...m,
  }));
  for (let i = 0; i < 150; i++) w.step(1 / 60, keys(i / 60), 192);
  return w;
};
test('the muscle shakes off whoever holds on, and a leap as it arrives is enough, still or climbing', () => {
  expect(tense(() => ({})).health).toBe(2);
  const at = WAVE.from / WAVE.speed;
  for (const up of [false, true])
    for (const early of [0.1, 0.18, 0.24, 0.32]) {
      const t0 = up ? WAVE.from / (WAVE.speed + 66) : at;
      expect(tense(t => ({ up, jump: t > t0 - early && t < t0 })).health, `${up} ${early}`).toBe(3);
    }
});
test('a muscle presses old wounds out once more', () => {
  const w = tense(t => ({ jump: t > 1.25 && t < 1.4 }), [{ x: 90, y: 420 }]);
  expect(w.rules.wounds[0].from).toBeGreaterThan(0);
});
test('sprinting climbs faster and costs breath', () => {
  const run = (sprint: boolean) => {
    const w = new Ascent('normal');
    (w.rules as any).wait = 99;
    (w.rules as any).stage = 9;
    w.hero.x = -60;
    go(w, 1.5, { up: true, sprint });
    return w.hero;
  };
  expect(run(true).y).toBeGreaterThan(run(false).y * 1.25);
  expect(run(true).stamina).toBeLessThan(0.5);
});
/** He hangs at a rest, and the claw calls. */
const called = (rest: number, keys: (w: Ascent) => Keys = () => ({})) => {
  const w = new Ascent('normal', { rest }),
    r = w.rules as any;
  w.hero.y += 40;
  w.health = 999;
  r.stage = rest;
  r.next = 0;
  r.wait = 0;
  for (let i = 0; i < 60 && !r.nails.length; i++) w.step(1 / 60, keys(w), 192);
  return { w, n: w.rules.nails[0], c: w.rules.nails[0].call! };
};
test('it stabs the places it tapped, in the same order and two beats later, whatever he does in between', () => {
  for (const rest of [1, 2, 3]) {
    const { w, n, c } = called(rest),
      taps: [number, number, number][] = [],
      stabs: [number, number, number][] = [];
    for (let i = 0; i < 400 && stabs.length < c.marks.length; i++) {
      const told = c.told,
        struck = n.struck,
        next = c.next;
      w.step(1 / 60, i % 50 < 25 ? { left: true, up: true } : { right: true }, 192);
      if (c.told > told) taps.push([n.t, n.x, n.y]);
      if (n.struck && (!struck || c.next > next)) stabs.push([n.t, n.x, n.y]);
    }
    expect(stabs.length).toBe(taps.length);
    stabs.forEach(([t, x, y], i) => {
      expect(Math.abs(t - taps[i][0] - 2 * BEAT)).toBeLessThan(0.04);
      expect(Math.hypot(x - taps[i][1], y - taps[i][2])).toBeLessThan(2);
    });
  }
});
test('a call lands on him if he goes on as he did, hanging or climbing, and stopping or a dash is enough', () => {
  const ends = (keys: (w: Ascent) => Keys, then = keys) => {
    const { w, c } = called(0, keys);
    for (let i = 0; i < 200; i++) w.step(1 / 60, (c.told ? then : keys)(w), 192);
    return 999 - w.health;
  };
  let n = 0;
  expect(ends(() => ({}))).toBe(1);
  expect(ends(() => ({ up: true }))).toBe(1);
  expect(
    ends(
      () => ({ up: true }),
      () => ({}),
    ),
  ).toBe(0);
  expect(
    ends(
      () => ({}),
      () => ({ right: true, dash: ++n > 40 && n < 44 }),
    ),
  ).toBe(0);
});
test('its first tap falls on the beat of the music, when there is music', () => {
  const w = new Ascent('normal', { rest: 1 }),
    r = w.rules;
  w.health = 999;
  let t = 0.2,
    heard = 0;
  for (let i = 0; i < 20 * 60; i++) {
    r.pulse = (t += 1 / 60 / BEAT) % 1;
    const n = r.nails[0]?.call?.told;
    w.step(1 / 60, {}, 192);
    if (n === 0 && r.nails[0]?.call?.told === 1) {
      heard++;
      expect(Math.min(t % 1, 1 - (t % 1))).toBeLessThan(0.2);
    }
  }
  expect(heard).toBeGreaterThan(1);
});
test('its last stab gets stuck, and whoever shoots the flesh gets a pause and a shorter rage', () => {
  const { w, n } = called(0, () => ({ left: true })),
    r = w.rules;
  for (let i = 0; i < 400 && !r.flinched; i++) {
    const g = r.gape;
    w.step(1 / 60, g ? { aim: [g[0] - w.hero.x, g[1] - w.hero.y - 24], strike: true } : { left: true }, 192);
  }
  expect(r.flinched).toBe(1);
  expect(n.t - n.warn).toBeLessThan(CALL.open);
  let calm = 0;
  for (; calm < 600 && !r.nails.some(q => q !== n); calm++) w.step(1 / 60, {}, 192);
  expect(calm / 60).toBeGreaterThan(FLINCH.calm - 0.1);
  expect((r as any).fury).toBe(RAGE.hp - FLINCH.rage);
  (w as any).lose('test');
  r.again();
  expect(r.flesh).toBe(RAGE.hp - FLINCH.rage);
});
test('flesh bleeds fire downwards, bone stays dry', () => {
  const w = new Ascent('normal', { rest: 1 }),
    wound = {
      x: 0,
      y: 300,
      t: POUR.after + 0.5,
      dry: false,
      id: 0,
      from: 0,
      long: POUR.long,
    };
  const p = w.rules.pour(wound)!;
  expect(p[1]).toBe(300);
  expect(p[0]).toBeCloseTo(300 - POUR.speed * 0.5);
  expect(w.rules.pour({ ...wound, dry: true })).toBeNull();
  expect(w.rules.pour({ ...wound, t: 9 })).toBeNull();
});
test('he catches hold again after a leap, and dying never shows the film again', () => {
  const w = new Ascent('normal');
  go(w, 1);
  go(w, 0.1, { jump: true });
  expect(w.hero.on).toBeNull();
  go(w, 1.5);
  expect(w.hero.on).toBe('wall');
  const v = new Ascent('normal', { film: true });
  go(v, 6);
  expect(v.scene).toBe('climb');
  v.health = 1;
  (v as any).lose('test');
  go(v, 2);
  expect(v.scene).toBe('climb');
  expect(v.health).toBe(v.max);
  expect(v.hero.y).toBeLessThan(RESTS[1]);
});

const onSide = (rest = 0, flies = false) => {
  const w = new Ascent('normal', { rest: RESTS.length + rest }),
    f = w.flank!;
  f.hp = 1e9;
  w.health = 999;
  if (!flies) {
    f.bats = [];
    (f as any).opens = () => {};
    (f as any).nest.n = 0;
  }
  return w;
};
test('the arm turns under him once, and after it nothing comes for a while', () => {
  const w = new Ascent('normal', { rest: RESTS.length - 1 });
  for (let i = 0; i < 45 * 60 && w.scene !== 'twist'; i++) {
    w.health = 9;
    w.step(1 / 60, {}, 192);
  }
  expect(w.scene).toBe('twist');
  w.heard.length = 0;
  const y = w.hero.y;
  const heard = go(w, 5.6);
  expect(w.scene).toBe('climb');
  expect(w.flank).toBeTruthy();
  expect(heard).not.toContain('hurt');
  w.health = 1;
  (w as any).lose('test');
  go(w, 2);
  expect(w.scene).toBe('climb');
  expect(w.checkpoint).toBe(RESTS.length);
  expect(w.hero.y).toBeGreaterThan(y - 10);
});
/** Once its jaws have snapped shut, and as long as it strikes, he does this. */
const answer = (w: Ascent, keys: Keys) => () => {
  const f = w.flank!,
    [warn, lock] = f.sign;
  return (f.mode === 'rear' && f.t > warn - lock + 0.22) || f.mode === 'stuck' || f.mode === 'reap' ? keys : {};
};
test('on the side nothing done without thinking is safe', () => {
  for (let rest = 0; rest < 3; rest++)
    for (const keys of [{}, { up: true }, { down: true }, { up: true, sprint: true }] as Keys[])
      expect(go(onSide(rest), 25, keys), `${rest} ${JSON.stringify(keys)}`).toContain('hurt');
});
test('whoever runs once its jaws snap shut is safe from every blow, and has breath for it', () => {
  for (let rest = 0; rest < 3; rest++)
    for (const way of [{ up: true }, { down: true }] as Keys[]) {
      const w = onSide(rest),
        heard = go(w, 40, answer(w, { ...way, sprint: true }));
      expect(heard, `${rest} ${JSON.stringify(way)}`).not.toContain('hurt');
      expect(heard.filter(k => k === 'nailIn').length).toBeGreaterThan(3);
    }
});
test('only climbing out of its way is not enough, it tears on after him', () => {
  const w = onSide(1);
  expect(go(w, 25, answer(w, { up: true }))).toContain('nailDrag');
  expect(w.health).toBeLessThan(999);
});
test('its game alone never touches him', () => {
  for (const rest of [0, 1]) {
    const w = onSide(rest);
    for (let i = 0; i < 25 * 60; i++) {
      const m = w.flank!.mode;
      w.step(1 / 60, answer(w, { up: true, sprint: true })(), 192);
      if (m === 'tease' || m === 'fake') expect(w.flank!.out - OFF).toBeGreaterThan(25);
    }
    expect(w.health).toBe(999);
  }
});
test('the claw stays in the picture and can be hurt, wherever he goes', () => {
  for (const keys of [{ up: true, sprint: true }, { down: true, sprint: true }, {}] as Keys[]) {
    const w = onSide(1);
    go(w, 1.5);
    for (let i = 0; i < 30 * 60; i++) {
      w.step(1 / 60, keys, 192);
      const j = w.flank!.joint!,
        [x, y] = w.place(j[0] - 176, j[1]);
      expect(Math.abs(x)).toBeLessThan(192);
      expect(Math.abs(y - 108), `${JSON.stringify(keys)} ${i} ${w.flank!.mode}`).toBeLessThan(116);
    }
  }
});
test('the side has no end while the claw lives, up or down', () => {
  for (const [keys, far] of [
    [{ up: true }, 1],
    [{ down: true }, -1],
  ] as [Keys, number][]) {
    const w = onSide(),
      y = w.hero.y;
    (w.flank as any).step = () => {};
    go(w, 60, keys);
    expect((w.hero.y - y) * far).toBeGreaterThan(3000);
    expect(w.scene).toBe('climb');
  }
});
test('a leap from the side is a fall to his death, unless he steers back himself', () => {
  const w = onSide();
  w.health = 3;
  const y = w.hero.y;
  expect(go(w, 2.2, i => ({ jump: i < 8, up: i > 20 }))).toContain('death');
  go(w, 1.5);
  expect(w.scene).toBe('climb');
  expect(w.hero.on).toBe('wall');
  expect(Math.abs(w.hero.y - y)).toBeLessThan(20);
  const v = onSide();
  expect(go(v, 1.5, i => ({ jump: i < 8, right: i > 8 }))).not.toContain('death');
  expect(v.hero.on).toBe('wall');
});
test('a blow never throws him off the side', () => {
  const w = onSide();
  go(w, 1.2);
  (w as any).blow(w.hero.x - 20);
  go(w, 1.2, { down: true });
  expect(w.hero.on).toBe('wall');
  expect(w.health).toBe(998);
});
test('on the side he never aims into the arm', () => {
  const w = onSide();
  for (const aim of [
    [100, 0],
    [80, 90],
    [80, -90],
    [-90, 20],
  ] as [number, number][]) {
    go(w, 0.3, { aim, strike: true });
    expect(w.hero.dir).toBe(-1);
    for (const s of w.hero.shots) expect(s.vx ?? 0).toBeLessThan(12);
  }
});
test('shots wear it down temper by temper, dying keeps the temper, and then it is snapped off once', () => {
  const w = new Ascent('normal', { rest: RESTS.length }),
    f = w.flank!,
    shoot = () => {
      const j = f.joint!;
      w.hero.shots.push({
        x: j[0] - 176,
        y: j[1],
        vx: 0,
        vy: 0,
        t: 0,
        power: 400,
      } as any);
      go(w, 1 / 60);
    };
  go(w, 1.5);
  shoot();
  expect(f.rest).toBe(1);
  expect(f.hp).toBe(LIFE[1]);
  go(w, 2.5);
  f.hp = 5;
  w.health = 1;
  (w as any).lose('test');
  go(w, 2);
  expect(w.checkpoint).toBe(RESTS.length + 1);
  expect(f.hp).toBe(LIFE[1]);
  go(w, 1.5);
  shoot();
  go(w, 2.5);
  shoot();
  expect(w.scene).toBe('snap');
  expect(go(w, 6)).not.toContain('hurt');
  expect(w.scene).toBe('climb');
  expect(w.soft().length).toBe(0);
  expect(go(w, 8, { up: true })).toContain('reached');
  expect(w.scene).toBe('top');
});
test('bats come only out of wounds, never too many, and two hits kill one', () => {
  for (const rest of [0, 1, 2]) {
    const w = onSide(rest, true),
      f = w.flank!;
    let most = 0;
    go(w, 20, i => {
      most = Math.max(most, f.bats.length);
      for (const b of f.bats)
        if (b.t < 1 / 59 && b.mode === 'burst') expect(f.holes.some(o => Math.abs(o.y - b.y) < 12)).toBe(true);
      return answer(w, { up: true, sprint: true })();
    });
    expect(most).toBe(BATS[rest]);
    const b = f.bats[0],
      n = f.bats.length;
    for (let i = 0; i < 2; i++) {
      w.hero.shots.push({
        x: b.x - 176,
        y: b.y,
        vx: 0,
        vy: 0,
        t: 0,
        power: 1,
        dead: false,
      } as any);
      go(w, 1 / 60);
    }
    expect(f.bats.length).toBeLessThan(n);
  }
});
test('what a bat spits hits whoever hangs still and misses whoever climbs on', () => {
  for (const moves of [false, true]) {
    const w = onSide(0),
      f = w.flank!;
    f.step = f.step.bind(f);
    (f as any).go = () => {};
    f.takes([bat(0, 0, w.hero.y + 20)]);
    const heard = go(w, 7, () => {
      f.mode = 'prowl';
      f.t = 0;
      return moves && f.spits.length ? { up: true } : {};
    });
    expect(heard).toContain('enemyShot');
    expect(heard.includes('hurt'), `${moves}`).toBe(!moves);
  }
});
test('its rage ends with the wound that turns the arm, and a new try begins right before it', () => {
  const w = new Ascent('normal', { rest: RESTS.length - 1 });
  w.health = 999;
  const heard = go(w, 42, i =>
    w.scene === 'climb' && i % 90 < 45 ? { left: true } : w.scene === 'climb' ? { right: true } : {},
  );
  expect(heard.filter(k => k === 'rage').length).toBe(3);
  expect(heard).toContain('deep');
  expect(heard).toContain('batOut');
  expect(w.flank).toBeTruthy();
  const v = new Ascent('normal', { rest: RESTS.length - 1 });
  go(v, 5);
  v.health = 1;
  (v as any).lose('test');
  go(v, 1.5);
  expect(v.rules.rage).toBeLessThan(0);
  expect(v.hero.y).toBeGreaterThan(RESTS[RESTS.length - 1]);
});
test('while it only calls it never touches him', () => {
  const w = new Ascent('normal', { rest: 1 }),
    r = w.rules;
  w.health = 999;
  let seen = 0;
  for (let i = 0; i < 40 * 60; i++) {
    const play = r.nails.some(calls);
    w.step(1 / 60, {}, 192);
    if (play && !r.waves.length && !r.wounds.some(o => r.pour(o))) {
      seen++;
      expect(w.heard.map(e => e.kind)).not.toContain('hurt');
    }
    w.heard.length = 0;
  }
  expect(seen).toBeGreaterThan(60);
});
test('act 2 loads the picture of everything that lives on the climb', () => {
  const w = onSide(2, true);
  go(w, 2);
  const drawn = (w.frame(DEFAULTS, 192).pieces ?? []).map(p => p.piece),
    loaded = new Colossus('normal').places;
  expect(drawn).toContain('lavabathead');
  expect(drawn.filter(p => !loaded.includes(p))).toEqual([]);
});
test('between two muscles there is room for all of him and as much again', () => {
  const w = new Ascent('normal', { rest: 3 }),
    r = w.rules as any;
  r.stage = 9;
  r.wait = 1e9;
  r.waves = [0, 1].map(i => ({
    y: w.hero.y + 22 + WAVE.from,
    t: -i * WAVE.apart,
    spent: false,
  }));
  go(w, WAVE.apart + 0.3);
  const [a, b] = w.rules.waves,
    /* from his soles to the top of his head, hanging */
    tall = 46;
  expect(b.y - a.y - 2 * WAVE.r).toBeGreaterThan(tall * 2.5);
});
test('both muscles of a pair can be leapt, one after the other', () => {
  const w = new Ascent('normal', { rest: 3 }),
    r = w.rules as any,
    at = WAVE.from / WAVE.speed;
  r.stage = 9;
  r.wait = 1e9;
  r.waves = [0, 1].map(i => ({
    y: w.hero.y + 22 + WAVE.from,
    t: -i * WAVE.apart,
    spent: false,
  }));
  const jumps = [0, 0];
  const heard = go(w, 4, () => {
    const v = w.rules.waves.find(v => !v.spent && v.t > 0),
      d = v ? v.y - w.hero.y - 22 : 1e9;
    if (d < 34 && d > -12) jumps[w.rules.waves.indexOf(v!)]++;
    return { jump: d < 34 && d > -12 };
  });
  expect(at).toBeGreaterThan(1);
  expect(heard).not.toContain('hurt');
  expect(w.hero.on).toBe('wall');
});
/** Someone who sees a claw that is meant for him a third of a second late. He steps aside from a stab, leaves the height of one that will tear across, and shoots the flesh of the one that is stuck. climbs: he goes up in between. watches: he knows of more than stabs. */
const late = (w: Ascent, climbs: boolean, watches = true) => {
  const seen = new Set<unknown>();
  let under = true;
  let dir = 1;
  return (): Keys => {
    const h = w.hero,
      r = w.rules,
      v = r.waves.find(v => !v.spent && v.t > 0),
      d = v ? v.y - h.y - 22 : 1e9,
      k: Keys = { jump: d < 26 && d > -14, ...(climbs ? { up: true, aim: [0, 60], strike: true } : { sprint: true }) },
      n = r.nails.find(
        n => !n.struck && !n.rip && n.t - n.warn > 0.35 - n.lock && Math.hypot(n.x - h.x, n.y - h.y - 26) < 42,
      );
    if (w.scene !== 'climb') return k;
    const q = watches && r.nails.find(n => n.rip && n.t - n.warn > 0.35 - n.lock && (n.x - h.x) * n.rip < 20),
      g = watches && r.gape;
    if (q) {
      const up = q.y - h.y - 23;
      if (!seen.has(q)) under = up > 4;
      seen.add(q);
      k.up = false;
      if (Math.abs(up) < 44) Object.assign(k, { [under ? 'down' : 'up']: true, sprint: true });
    }
    if (g) Object.assign(k, { aim: [g[0] - h.x, g[1] - h.y - 24], strike: true });
    if (!n) return k;
    if (!seen.has(n)) dir = h.x > 70 ? -1 : h.x < -70 ? 1 : seen.size % 3 ? 1 : -1;
    seen.add(n);
    return { ...k, [dir > 0 ? 'right' : 'left']: true };
  };
};
test('in its rage a person who sees late gets through unhurt, and whoever does not watch is hit', () => {
  const seconds: number[] = [];
  const hits = (x: number, way: (w: Ascent) => (i: number) => Keys) => {
    const w = new Ascent('normal', { rest: RESTS.length - 1 }),
      f = way(w);
    w.health = 999;
    w.hero.x = x;
    let i = 0;
    for (; i < 45 * 60 && w.scene === 'climb'; i++) w.step(1 / 60, f(i), 192);
    seconds.push(i / 60);
    expect(w.scene).toBe('twist');
    return 999 - w.health;
  };
  for (const x of [-90, -40, 0, 50, 100]) {
    expect(
      hits(x, w => late(w, false)),
      `${x}`,
    ).toBe(0);
    expect(
      hits(x, w => late(w, true)),
      `climbing ${x}`,
    ).toBe(0);
    expect(hits(x, () => () => ({}))).toBeGreaterThan(4);
    expect(hits(x, () => () => ({ up: true }))).toBeGreaterThan(1);
    /* Holding up and stepping aside is not enough, not even in time. */
    expect(
      hits(x, w => late(w, true, false)),
      `up and aside ${x}`,
    ).toBeGreaterThan(1);
    /* Whoever shoots what gapes is done sooner than whoever only hangs there. */
    const [shoots, , hangs] = seconds.splice(0);
    expect(shoots).toBeLessThan(hangs - 5);
  }
});
test('in its rage only one stab at a time is meant for him, and the others land far away', () => {
  const w = new Ascent('normal', { rest: RESTS.length - 1 });
  w.health = 999;
  const at = new Map<unknown, number>();
  go(w, 17, i => {
    for (const n of w.rules.nails)
      if (n.struck && n.wild && !at.has(n)) {
        at.set(n, i);
        if (n.show) expect(Math.hypot(n.x - w.hero.x, n.y - w.hero.y - 26)).toBeGreaterThan(60);
      }
    return {};
  });
  const meant = [...at].filter(([n]) => !(n as { show: boolean }).show).map(([, i]) => i);
  for (let i = 1; i < meant.length; i++) expect(meant[i] - meant[i - 1]).toBeGreaterThan(44);
});
test('pressing jump never ends a scene, however often, and holding it does', () => {
  const scenes: Record<string, () => Ascent> = {
    tip: () => new Ascent('normal', { film: true }),
    twist: () => {
      const w = new Ascent('normal', { rest: RESTS.length - 1 });
      go(w, 0.5);
      (w.rules as any).done = true;
      return w;
    },
    snap: () => {
      const w = new Ascent('normal', { rest: RESTS.length });
      go(w, 0.5);
      w.flank!.snap = { y: w.hero.y + 60, a: 0, stuck: false } as any;
      return w;
    },
    top: () => {
      const w = new Ascent('normal', { rest: RESTS.length });
      go(w, 0.5);
      w.flank!.done = true;
      return w;
    },
  };
  for (const [name, make] of Object.entries(scenes)) {
    /* How long it lasts, and where it leaves him. */
    const lasts = (jump: (i: number) => boolean) => {
      const w = make();
      let n = 0,
        seen = false;
      for (let i = 0; i < 20 * 60 && !w.finished; i++) {
        w.step(1 / 60, { jump: jump(n) }, 192);
        if ((w.scene as string) === name) ((seen = true), n++);
        else if (seen) break;
      }
      expect(seen, name).toBe(true);
      return n / 60;
    };
    const whole = lasts(() => false);
    expect(
      lasts(i => i % 20 < 10),
      name,
    ).toBeCloseTo(whole, 1);
    expect(
      lasts(i => i % 60 < 50),
      name,
    ).toBeCloseTo(whole, 1);
    /* What is held from before does not count; let go once and held again, it does. */
    expect(
      lasts(() => true),
      name,
    ).toBeCloseTo(whole, 1);
    expect(
      lasts(i => i > 20),
      name,
    ).toBeLessThan(whole - 0.3);
  }
});
