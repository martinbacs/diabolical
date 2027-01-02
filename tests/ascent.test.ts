// The ascent: whoever hangs still is hit, whoever reads the hand gets up, and its own claw is the only way through bone.
import { expect, test } from 'vitest';
import { DEFAULTS } from '../engine/renderer/settings';
import { Colossus } from '../game/colossus/Colossus';
import { Ascent } from '../game/colossus/ascent/Ascent';
import { BONE, NAIL, POUR, WAVE } from '../game/colossus/ascent/rules';
import { LIFE, OFF } from '../game/colossus/ascent/Flank';
import { KINDS, climber } from '../game/colossus/ascent/Vermin';
import { RESTS, ROWS, TOP } from '../game/colossus/ascent/shape';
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
  60000,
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
  (w.rules as any).nest = 1e9;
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
  r.wounds = more.map((m, id) => ({ x: 0, y: 0, t: 9, from: 0, long: POUR.long, dry: false, id, ...m }));
  for (let i = 0; i < 150; i++) w.step(1 / 60, keys(i / 60), 192);
  return w;
};
test('the muscle shakes off whoever holds on, and a leap as it arrives is enough, still or climbing', () => {
  expect(tense(() => ({})).health).toBe(2);
  const at = WAVE.from / WAVE.speed;
  for (const up of [false, true])
    for (const early of [0.1, 0.18, 0.24]) {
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
test('a nail strikes where it hung when it was drawn back, and a step aside is enough', () => {
  for (const way of [{ left: true }, { right: true }, { down: true }] as Keys[]) {
    const w = new Ascent('normal');
    w.hero.x = -60;
    w.hero.y = 225;
    let t = 0,
      at = 0;
    for (; t < 300 && !w.rules.nails.some(n => n.struck); t++) {
      const n = w.rules.nails[0],
        locked = n && n.t - n.warn >= -NAIL.lock;
      if (locked && !at) at = n.x;
      w.step(1 / 60, locked ? way : {}, 192);
      if (locked) expect(n.x).toBeCloseTo(at, 5);
    }
    expect(w.health).toBe(w.max);
  }
});
test('flesh bleeds fire downwards, bone stays dry', () => {
  const w = new Ascent('normal', { rest: 1 }),
    wound = { x: 0, y: 300, t: POUR.after + 0.5, dry: false, id: 0, from: 0, long: POUR.long };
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
  expect(v.hero.y).toBeLessThan(TOP);
});

const onSide = (rest = 0, flies = false) => {
  const w = new Ascent('normal', { rest: RESTS.length + rest }),
    f = w.flank!;
  f.hp = 1e9;
  w.health = 999;
  if (!flies) (f as any).away = 1e9;
  return w;
};
test('the arm turns under him once, and after it nothing comes for a while', () => {
  const w = new Ascent('normal', { rest: RESTS.length - 1 });
  w.hero.y = TOP - 2;
  go(w, 0.1, { up: true });
  expect(w.scene).toBe('twist');
  const heard = go(w, 8);
  expect(w.scene).toBe('climb');
  expect(w.flank).toBeTruthy();
  expect(heard).not.toContain('hurt');
  w.health = 1;
  (w as any).lose('test');
  go(w, 2);
  expect(w.scene).toBe('climb');
  expect(w.checkpoint).toBe(RESTS.length);
  expect(w.hero.y).toBeGreaterThan(TOP);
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
      w.hero.shots.push({ x: j[0] - 176, y: j[1], vx: 0, vy: 0, t: 0, power: 400 } as any);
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
test('flyers come one and then two, and what they spit can be climbed away from', () => {
  for (const rest of [0, 1, 2]) {
    const w = onSide(rest, true);
    w.flank!.hp = 1e9;
    go(w, 14, answer(w, { up: true, sprint: true }));
    expect(w.flank!.flyers.length).toBe(rest);
  }
});
test('climbers come for him, die of two shots, and are thrown off by what throws him off', () => {
  const w = new Ascent('normal', { rest: 1 }),
    r = w.rules as any;
  r.wait = 1e9;
  r.stage = 9;
  expect(go(w, 9)).toContain('hurt');
  const c = climber(9, 60, w.hero.y + 90, true);
  r.climbers = [c];
  w.hero.shots.push({ x: 60, y: c.y, power: 1, dead: false, vx: 0, vy: 0 } as any);
  go(w, 1 / 60);
  expect(c.hp).toBeLessThan(KINDS.reaper.hp);
  r.climbers = [climber(10, 110, w.hero.y + 150, true)];
  r.waves = [{ y: w.hero.y + 200, t: 0.1, spent: true }];
  expect(go(w, 0.8)).toContain('shaken');
});
test('climbers hide behind rocks, strike from there, fall with them, and can be shot on top of them', () => {
  const at = (look: 'spine' | 'reaper', mode: string) => {
    const w = new Ascent('normal', { rest: 1 }),
      r = w.rules as any;
    r.wait = r.nest = 1e9;
    r.stage = 9;
    w.hero.y = 612;
    go(w, 0.5);
    const den = r.plates.findIndex((p: any) => p.y === 730 && p.x === 0),
      p = r.plates[den],
      c = climber(2, p.x, p.y + (mode === 'lurk' ? -19 : 6), true, look);
    Object.assign(c, mode === 'lurk' ? { mode, den } : { t: -9 });
    r.climbers = [c];
    return { w, p, c };
  };
  for (const look of ['spine', 'reaper'] as const) {
    const a = at(look, 'lurk');
    a.w.hero.y = 655;
    expect(go(a.w, 2.6)).toContain('hurt');
    const b = at(look, 'lurk');
    go(b.w, 0.1);
    b.p.off = 0;
    go(b.w, 0.1);
    expect(b.c.mode).toBe('off');
  }
  const { w, p, c } = at('reaper', 'climb');
  go(w, 0.3);
  expect(c.high).toBe(1);
  w.hero.shots.push({ x: c.x, y: p.y - 18, vx: 0, vy: 420, t: 0, power: 1, dead: false } as any);
  const hp = c.hp;
  go(w, 0.12);
  expect(c.hp).toBeLessThan(hp);
  expect(p.hp).toBe(BONE);
});
test('act 2 loads the picture of everything that lives on the climb', () => {
  const w = new Ascent('normal', { rest: 1 }),
    r = w.rules as any;
  go(w, 1);
  r.climbers = (['spine', 'reaper', 'hanged'] as const).map((look, i) => climber(i, 30 * i, w.hero.y + 80, true, look));
  const drawn = (w.frame(DEFAULTS, 192).pieces ?? []).map(p => p.piece),
    loaded = new Colossus('normal').places;
  expect(drawn).toContain('hangedhead');
  expect(drawn.filter(p => !loaded.includes(p))).toEqual([]);
});
test('each climber hits who stays where he is, and misses who steps aside once it has chosen its way', () => {
  for (const look of ['spine', 'reaper', 'hanged'] as const)
    for (const moves of [false, true]) {
      const w = new Ascent('normal', { rest: 1 }),
        r = w.rules as any;
      r.wait = r.nest = 1e9;
      r.stage = 9;
      go(w, 1);
      const c = climber(2, 0, w.hero.y + 150, true, look);
      r.climbers = [c];
      const heard = go(w, 4, () => {
        if (c.mode === 'rest') r.climbers = [];
        return moves && (c.mode === 'leap' || (c.mode === 'coil' && c.t > 0.25)) ? { left: true } : {};
      });
      expect([look, moves, heard.includes('hurt')]).toEqual([look, moves, !moves]);
    }
});
test('between two muscles there is room for all of him and as much again', () => {
  const w = new Ascent('normal', { rest: 3 }),
    r = w.rules as any;
  r.stage = 9;
  r.wait = 1e9;
  r.waves = [0, 1].map(i => ({ y: w.hero.y + 22 + WAVE.from, t: -i * WAVE.apart, spent: false }));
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
  r.waves = [0, 1].map(i => ({ y: w.hero.y + 22 + WAVE.from, t: -i * WAVE.apart, spent: false }));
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
