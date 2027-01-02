// The ascent: whoever hangs still is hit, whoever reads the hand gets up, and its own claw is the only way through bone.
import { expect, test } from 'vitest';
import { Ascent } from '../game/colossus/ascent/Ascent';
import { NAIL, POUR, WAVE } from '../game/colossus/ascent/rules';
import { FEINT, Flank, LANCE, OFF, REAL, TAUNT, feint, tip } from '../game/colossus/ascent/Flank';
import { RESTS, ROWS, SIDE_RESTS, TOP } from '../game/colossus/ascent/shape';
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
  go(v, 5);
  expect(v.scene).toBe('climb');
  v.health = 1;
  (v as any).lose('test');
  go(v, 2);
  expect(v.scene).toBe('climb');
  expect(v.health).toBe(v.max);
  expect(v.hero.y).toBeLessThan(TOP);
});

const onSide = (act: 'lance' | 'hammer' | 'taunt', taunts = 1) => {
  const w = new Ascent('normal', { rest: RESTS.length }),
    f = w.flank as any;
  w.hero.y = 1480;
  f.stage = 9;
  f.wait = 1e9;
  f.taunts = taunts;
  go(w, 0.3);
  f.act = act;
  f.begin({ y: w.hero.y });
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
test('on the side, hanging still is punished by the stab and by the hammer', () => {
  for (const act of ['lance', 'hammer'] as const) expect(go(onSide(act), 6)).toContain('hurt');
  for (let i = 1; i < SIDE_RESTS.length; i++)
    expect(go(new Ascent('normal', { rest: RESTS.length + i }), 22)).toContain('hurt');
});
test('the stab is avoided by climbing or sinking once it is drawn back, without running', () => {
  for (const way of [{ up: true }, { down: true }] as Keys[]) {
    const w = onSide('lance');
    go(w, 3, () => (w.flank!.claws[0]?.t - w.flank!.claws[0]?.warn >= -LANCE.lock + 0.1 ? way : {}));
    expect(w.health).toBe(w.max);
  }
});
test('the taunt: no feint ever touches him, and the stab that is meant hits whoever still hangs there', () => {
  for (let taunts = 1; taunts < 6; taunts++) {
    const w = onSide('taunt', taunts),
      n = w.flank!.run,
      heard = go(w, TAUNT.come + TAUNT.lure + n * FEINT.every + REAL.warn - 0.1);
    expect(heard.filter(k => k === 'feint').length).toBe(n);
    expect(heard).not.toContain('hurt');
    expect(w.flank!.claws.length).toBe(1);
    expect(go(w, 0.5)).toContain('hurt');
  }
  /* The point stops well outside everything that is drawn of him. */
  let near = 1e9;
  for (let u = 0; u < FEINT.every; u += 1 / 240) near = Math.min(near, feint(u));
  expect(near - OFF).toBeGreaterThan(30);
});
test('the taunt: who moves once the finger is drawn far back is safe, and then the way is free', () => {
  for (const way of [{ up: true }, { down: true }] as Keys[])
    for (const late of [0, 0.15, 0.25]) {
      const w = onSide('taunt');
      let free = 0;
      const heard = go(w, 7, () => {
        const f = w.flank!,
          n = f.claws[0];
        if (f.fled >= 0 && f.fled < TAUNT.leave - 0.1) {
          free++;
          return { up: true, sprint: true };
        }
        return n && !n.struck && n.t > n.warn - n.lock + late ? way : {};
      });
      expect(heard, `${JSON.stringify(way)} ${late}`).not.toContain('hurt');
      expect(heard).toContain('handGone');
      expect(free).toBeGreaterThan(90);
    }
});
test('the taunt: who sprints early is hit, who stops in time is not', () => {
  expect(go(onSide('taunt'), 3, { up: true, sprint: true })).toContain('hurt');
  const w = onSide('taunt');
  let since = 0;
  const stops = go(w, 3, () => {
    if (w.flank!.claws.length) since++;
    return since > 15 ? {} : { up: true };
  });
  expect(stops).toContain('nailIn');
  expect(stops).not.toContain('hurt');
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
test('the first taunt only frightens', () => {
  const heard = go(onSide('taunt', 0), 3, { up: true, sprint: true });
  expect(heard).toContain('nailIn');
  expect(heard).not.toContain('hurt');
});
test('a claw on the side never jumps', () => {
  const f = onSide('lance').flank as Flank,
    n = f.claws[0];
  let was = tip(n);
  for (; n.t < n.warn + n.stuck + LANCE.lift; n.t += 1 / 60) {
    const at = tip(n);
    expect(Math.abs(at - was)).toBeLessThan(75);
    was = at;
  }
});

const breaking = () => {
  const w = onSide('lance'),
    f = w.flank!;
  f.hp[f.chief] = 1;
  const heard = go(w, 6, () => {
    const j = w.soft()[0],
      n = f.claws[0];
    if (j) return { aim: [j[0] - w.hero.x, j[1] - w.hero.y - 24], strike: true };
    return n && n.t > n.warn - 0.4 ? { up: true } : {};
  });
  return { w, f, heard };
};
test('a finger can only be hurt while it gapes, and only the one whose turn it is', () => {
  const f = onSide('lance').flank!,
    n = f.claws[0];
  n.t = n.warn - 0.02;
  expect(f.joint(n)).toBeNull();
  n.t = n.warn - n.lock * 0.6;
  expect(f.joint(n)).not.toBeNull();
  expect(f.joint({ ...n, chief: false })).toBeNull();
});
test('a broken finger is snapped off once, opens its gate and stays broken after a death', () => {
  const { w, f, heard } = breaking();
  for (const k of ['strain', 'crack', 'snapped']) expect(heard.filter(q => q === k).length).toBe(1);
  expect(heard).not.toContain('hurt');
  expect(w.scene).toBe('climb');
  expect(f.torn).toBe(1);
  expect(f.spoils.length).toBe(1);
  expect(f.plates.map(p => p.off >= 0)).toEqual([true, false, false, false]);
  w.health = 1;
  (w as any).lose('test');
  expect(go(w, 4)).not.toContain('snapped');
  expect(f.torn).toBe(1);
  expect(f.spoils.length).toBe(1);
});
test('no shot opens a gate', () => {
  const w = onSide('lance');
  w.flank!.claws = [];
  w.flank!.act = null;
  go(w, 6, { aim: [6, 160], strike: true, up: true });
  expect(w.flank!.plates[0].off).toBe(-1);
});
