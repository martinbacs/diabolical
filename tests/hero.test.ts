import { expect, it } from 'vitest';
import { COST, Hero, SHOULDER, type Keys } from '../game/player/Hero'; import { HERO } from '../game/player/sheet';
const play = (n: number, keys: (i: number) => Keys, h = new Hero()) => { for (let i = 0; i < n; i++) { h.update(1 / 60, keys(i), 192, i / 60); h.sprites(i / 60, 42).forEach(s => { if (!HERO.frames[s.frame]) throw new Error(`no frame ${s.frame}`); }); } return h; };
const angle = (k: Keys, h = new Hero()) => { h.shots = []; play(1, () => k, h); const s = h.shots[0]; return Math.round(Math.atan2(s.vy, s.vx) * 180 / Math.PI); };
it('fires in all eight directions', () => {
  expect(angle({ strike: true, right: true })).toBe(0); expect(angle({ strike: true, right: true, up: true })).toBe(45); expect(angle({ strike: true, up: true })).toBe(90); expect(angle({ strike: true, left: true, up: true })).toBe(135);
  expect(angle({ strike: true, left: true })).toBe(180); expect(angle({ strike: true, left: true, down: true })).toBe(-135); expect(angle({ strike: true, right: true, down: true })).toBe(-45); expect(angle({ strike: true, down: true }, play(8, i => ({ jump: i === 0 })))).toBe(-90);
});
it('holds his ground while aiming', () => { const h = play(40, () => ({ hold: true, right: true, up: true, strike: true })); expect(h.x).toBeCloseTo(-96, 0); expect(h.aim).toBe(2); });
it('lies flat, slides, and makes a smaller target', () => { const tall = new Hero().box[3], h = play(5, () => ({ down: true })); expect(h.prone).toBe(true); expect(h.box[3]).toBeLessThan(tall); const s = play(12, i => ({ dash: i === 0 })); expect(s.state).toBe('slide'); expect(s.x).toBeGreaterThan(-70); expect(s.box[3]).toBeLessThan(tall); });
it('jumps one time per press', () => { let jumps = 0, was = 0; const h = new Hero(); for (let i = 0; i < 180; i++) { h.update(1 / 60, { jump: true }, 192, i / 60); if (h.y > 0 && was === 0) jumps++; was = h.y; } expect(jumps).toBe(1); });
it('cannot be hurt twice in a row, and stays down when dead', () => { const h = new Hero(); expect(h.hit(0)).toBe(true); expect(h.hit(0)).toBe(false); play(120, () => ({}), h); expect(h.state).toBe('free'); expect(h.hit(0)).toBe(true); h.die(); play(120, () => ({ right: true, jump: true, strike: true }), h); expect(h.state).toBe('dead'); expect(h.y).toBe(0); expect(h.shots.length).toBe(0); });
it('walks off a ledge into the air, lands lower, and falls into a pit', () => { const h = new Hero(); h.x = 0; h.y = 40; h.bounds = [0, 2000]; h.floor = x => x < 30 ? 40 : x < 400 ? 0 : -Infinity; let flew = false; for (let i = 0; i < 90; i++) { h.update(1 / 60, { right: true }, 192, i / 60); flew ||= !h.grounded; } expect(flew).toBe(true); expect(h.y).toBe(0); play(240, () => ({ right: true }), h); expect(h.y).toBeLessThan(-100); expect(h.grounded).toBe(false); });
it('jumps up through a platform and lands on it', () => { const h = new Hero(); h.floor = (_, y) => y >= 40 ? 40 : 0; play(80, i => ({ jump: i < 30 }), h); expect(h.y).toBe(40); });

const peak = (keys: (i: number) => Keys, n = 90) => { const h = new Hero(); h.bounds = [-1e4, 1e4]; let top = 0, x = 0, left = 0; for (let i = 0; i < n; i++) { h.update(1 / 60, keys(i), 192, i / 60); if (h.y > 0 && !top) left = h.x; if (h.y > 0) x = h.x; top = Math.max(top, h.y); } return { top, far: x - left }; };
it('jumps lower on a tap, and a little higher and further from a sprint', () => {
  const full = peak(i => ({ right: true, jump: i > 25 })), tap = peak(i => ({ right: true, jump: i > 25 && i < 29 })), fast = peak(i => ({ right: true, sprint: true, jump: i > 25 }));
  expect(full.top).toBeGreaterThan(62); expect(tap.top).toBeGreaterThan(20); expect(tap.top).toBeLessThan(full.top * .7); expect(fast.top - full.top).toBeGreaterThan(4); expect(fast.top - full.top).toBeLessThan(12); expect(fast.far).toBeGreaterThan(full.far * 1.15); expect(fast.far).toBeLessThan(full.far * 1.5);
});
it('keeps turning over while he shoots where he aims', () => {
  const h = new Hero(), bodies = new Set<number>(); for (let i = 0; i < 40; i++) { h.update(1 / 60, { right: true, jump: true, strike: i > 8, aim: [-90, 60] }, 192, i / 60); const s = h.sprites(i / 60, 42), [at, n] = HERO.clips.ball; if (i > 10) { expect(s.length).toBe(2); expect(s[0].frame).toBeGreaterThanOrEqual(at); expect(s[0].frame).toBeLessThan(at + n); bodies.add(s[0].frame); expect(s[0].mirror).toBe(1); expect(s[1].mirror).toBe(-1); } }
  expect(bodies.size).toBe(8); expect(h.box[3]).toBe(7); for (const s of h.shots) { expect(s.vx).toBeLessThan(0); expect(s.vy).toBeGreaterThan(0); }
});
it('sprints until he is out of breath, then gets it back', () => { const h = new Hero(); h.bounds = [-1e4, 1e4]; play(60, () => ({ right: true, sprint: true }), h); expect(h.vx).toBeCloseTo(150, 0); expect(h.stamina).toBeLessThan(.5); play(60, () => ({ right: true, sprint: true }), h); expect(h.winded).toBe(true); expect(h.vx).toBeCloseTo(105, 0); play(150, () => ({}), h); expect(h.stamina).toBe(1); expect(h.winded).toBe(false); });
it('dashes level through the air, one time in each jump, whichever way he aims', () => {
  const h = new Hero(); play(20, i => ({ jump: true, dash: false, aim: [50, 0] }), h); const x = h.x, y = h.y; play(1, () => ({ left: true, jump: true, dash: true, aim: [50, 0] }), h); expect(h.state).toBe('dash'); play(8, () => ({ left: true, aim: [50, 0] }), h); expect(h.y).toBeCloseTo(y, 0); expect(h.x).toBeLessThan(x - 35);
  play(4, () => ({ left: true }), h); expect(h.state).toBe('free'); play(2, () => ({ dash: true }), h); expect(h.state).toBe('free');
});
it('turns around in the air', () => { const h = new Hero(); h.bounds = [-1e4, 1e4]; play(35, () => ({ right: true, jump: true }), h); expect(h.vx).toBeGreaterThan(100); play(14, () => ({ left: true, jump: true }), h); expect(h.grounded).toBe(false); expect(h.vx).toBeLessThan(-60); });
it('forgives a jump pressed just after an edge or just before landing', () => {
  const h = new Hero(); h.x = 0; h.y = 40; h.bounds = [0, 2000]; h.floor = x => x < 30 ? 40 : 0; while (h.grounded) play(1, () => ({ right: true }), h); play(3, () => ({ right: true }), h); play(1, () => ({ right: true, jump: true }), h); expect(h.vy).toBeGreaterThan(200);
  const g = new Hero(); play(20, () => ({ jump: true }), g); let early = false; for (let i = 0; i < 60 && !early; i++) { play(1, () => ({}), g); early = g.vy < 0 && g.y < 18; } play(8, () => ({ jump: true }), g); expect(g.vy).toBeGreaterThan(150);
});
it('crawls slowly both ways while down is held, and still lies low', () => {
  const h = new Hero(); h.bounds = [-1e4, 1e4]; const x = h.x; play(60, () => ({ down: true, right: true, sprint: true, aim: [50, 0] }), h); expect(h.prone).toBe(true); expect(h.x - x).toBeGreaterThan(25); expect(h.x - x).toBeLessThan(40); expect(h.box[3]).toBe(6); play(60, () => ({ down: true, left: true, aim: [50, 0] }), h); expect(Math.abs(h.x - x)).toBeLessThan(6); expect(h.dir).toBe(1);
  const keys = play(20, () => ({ down: true, right: true })); expect(keys.prone).toBe(false); const lay = play(20, i => ({ down: true, right: i > 5 })); expect(lay.prone).toBe(true);
});
it('cannot be hit in an air dash or early in a slide, and pays for both', () => {
  const h = new Hero(); h.bounds = [-1e4, 1e4]; play(15, () => ({ jump: true }), h); const x = h.x; play(1, () => ({ jump: true, dash: true, right: true }), h); expect(h.stamina).toBeCloseTo(1 - COST); let n = 0; while (h.immune) { expect(h.hit(0)).toBe(false); play(1, () => ({}), h); n++; } expect(n).toBeGreaterThan(7); expect(n).toBeLessThan(12); expect(h.x - x).toBeGreaterThan(50); expect(h.x - x).toBeLessThan(70); expect(h.hit(0)).toBe(true);
  const s = play(1, () => ({ dash: true })); expect(s.immune).toBe(true); play(14, () => ({}), s); expect(s.state).toBe('slide'); expect(s.immune).toBe(false); expect(s.hit(0)).toBe(true);
});
it('has breath for two dashes in a row, not three', () => { const h = new Hero(); h.bounds = [-1e4, 1e4]; let slides = 0, was = 'free', refused = false; for (let i = 0; i < 72; i++) { h.update(1 / 60, { dash: i % 4 === 0 }, 192, i / 60); if (h.state === 'slide' && was !== 'slide') slides++; was = h.state; refused ||= h.refused > 0; } expect(slides).toBe(2); // the third has to wait
  expect(refused).toBe(true); });
it('fires each weapon with its own button, and both twice as fast', () => {
  const count = (k: Keys) => { const h = new Hero(); h.bounds = [-1e4, 1e4]; const seen = new Set<object>(); for (let i = 0; i < 120; i++) { h.update(1 / 60, k, 192, i / 60); h.shots.forEach(s => seen.add(s)); } return [seen.size, h.x + 96]; };
  const [a, ax] = count({ strike: true, right: true }), [b, bx] = count({ strike2: true, right: true }), [c, cx] = count({ strike: true, strike2: true, right: true }); expect(b).toBe(a); expect(c).toBeGreaterThanOrEqual(a * 2 - 1); expect(c).toBeLessThanOrEqual(a * 2); expect(ax).toBeGreaterThan(180); expect(bx).toBeCloseTo(ax); expect(cx).toBe(0);
  const h = new Hero(); h.weapons = [h.weapons[0], null]; play(30, () => ({ strike2: true }), h); expect(h.shots.length).toBe(0); play(30, () => ({ strike: true, strike2: true, right: true }), h); expect(h.twin).toBe(false); expect(h.vx).toBeGreaterThan(90);
});
it('goes straight up and down with both weapons, and can still dash away', () => {
  const h = new Hero(); h.bounds = [-1e4, 1e4]; const both = { strike: true, strike2: true }; let top = 0; play(10, () => both, h); const x = h.x; for (let i = 0; i < 60; i++) { play(1, () => ({ ...both, right: true, jump: i < 30 }), h); top = Math.max(top, h.y); } expect(top).toBeGreaterThan(60); expect(h.x).toBe(x);
  play(20, () => ({ right: true, jump: true }), h); play(12, () => ({ ...both, right: true }), h); expect(h.grounded).toBe(false); expect(h.vx).toBe(0); play(4, () => ({ ...both, left: true, dash: true }), h); expect(h.state).toBe('dash'); expect(h.vx).toBeLessThan(-300);
});
it('sends both shots through the point he aims at', () => { for (const aim of [[120, 0], [90, 80], [-100, 60], [10, 110]] as [number, number][]) for (const jump of [false, true]) { const h = new Hero(); h.shots = []; play(24, i => ({ jump: jump && i < 20, strike: i > 14, strike2: i > 14, aim: [aim[0], aim[1] - h.y] }), h); expect(h.shots.length).toBeGreaterThan(1); for (const s of h.shots) { if (!jump) { const dx = h.x + aim[0] - s.x, dy = SHOULDER + aim[1] - s.y; expect(Math.abs(dx * s.vy - dy * s.vx) / 330).toBeLessThan(.6); } } } });
