// The last shot: time stops, but its light does not. The camera swings round the Saint while it goes through him.
import { swing, type Frame, type Light, type Orbit } from '../../engine/renderer/Renderer'; import { Run } from '../../game/Run'; import { ease } from '../../game/combat'; import type { Film, Splash } from './film';
/** Seconds of play before, seconds that time stands still, and how long it takes to run again. */ const BEFORE = 2.4, STILL = 5.2, G = 42;
export function last(splash: Splash): Film {
  let run: any, on = false; const heardOff = () => { run.heard.length = 0; };
  const fresh = () => { run = new Run('normal', { saint: true, phase: 2 }); run.cheats = { ...run.cheats, torn: true }; run.onHit = (x: number, y: number) => { if (on) splash(x, y, run.time); }; run.rise = 1; run.dark = 0; run.fight.only = 'alms'; run.fight.wait = .1; run.fight.hp = 60; run.hero.x = -168; run.health = 9; let q = 3; const rnd = () => (q = q * 48271 % 2147483647) / 2147483647, body = run.body();
    for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, R = 46 * Math.sqrt(rnd()), [cx, cy, k] = i % 3 ? [0, 67, ['body']] : [6, 118, ['skull', 'jaw']] as any; run.flesh.tear(body, k, { kind: 'hit', x: 0, y: 0, vx: 1, vy: .4 }, cx + Math.cos(a) * R - 8, G + cy + Math.sin(a) * R, [cx, G + cy], 1.6); } run.flesh.bits = []; };
  // He runs in, leaps, and fires at the burning heart until it breaks.
  const keys = (n: number) => { const t = n / 60, h = run.hero; return { right: t < .75 || t > 1.5 && t < 1.9, jump: t > 1.62 && t < 2.1, strike: t > .4, aim: [0 - h.x, 67 - h.y - 24] as [number, number] }; };
  /** Any hit after he has leapt is the last. */ let hits = 0; const doom = () => { const g = run.fight; if (run.time < 1.85) hits = g.hits; else if (g.hits > hits) g.hp = 0; };
  fresh(); let N = 0; for (; N < 1200; N++) { doom(); run.step(1 / 60, keys(N), 192); if (run.fight.won) break; } const kill = N; if (kill >= 1200) throw new Error('he never dies'); fresh(); on = true; let n = 0; const start = Math.max(0, kill / 60 - BEFORE);
  for (; n < start * 60 - .5; n++) { doom(); run.step(1 / 60, keys(n), 192); } heardOff(); let T0 = 0, froze = -1;
  /** How far the light has come, 0..1 and past. */ const still = (t: number) => froze < 0 ? -1 : (t - froze) / STILL;
  return { seconds: BEFORE + STILL + 4.2, places: run.places, step(t, dt) {
    const out: [string, number][] = [], u = still(t), now = (v: number) => froze >= 0 && u >= v && still(t - dt) < v; if (now(.02)) out.push(['lost1', .5]); if (now(.36)) out.push(['sunPass1', .7]); if (now(.84)) out.push(['warnBreath1', .55]);
    if (u >= 0 && u < 1) return out; if (n === kill && froze < 0) { froze = t; run.fight.coals = run.fight.coals.filter((c: any) => c.x > 30); out.push(['solid1', 1], ['sunOut1', .8]); return out; }
    T0 += froze < 0 ? 1 : .25 + .75 * ease((t - froze - STILL) / 1.1); while (T0 >= 1) { T0--; if (!run.fight.won) doom(); if (n > kill + 1) run.fight.fires = []; run.step(1 / 60, n > kill ? {} : keys(n), 192); n++; for (const e of run.heard) out.push([e.kind, 1]); heardOff(); } return out;
  }, frame(t, look): Frame {
    const f = run.frame(look, 192), u = still(t); if (u < 0) return f; const s = Math.min(1, u), go = ease(s * 1.12), back = u > 1 ? ease((t - froze - STILL) / .9) : 0, k = (ease(s / .2)) * (1 - back);
    // Out to one side, slowly round to the other, and in towards the light.
    const side = 100 * (-Math.sin(Math.min(1, s * 1.05) * Math.PI * 1.5 + 0) * (s < .67 ? 1 : 1)) * k, o: Orbit = { x: side, y: -26 * Math.sin(s * Math.PI) * k, far: 520, roll: .05 * Math.sin(s * Math.PI * 1.5) * k, pivot: [0, 110, 20], zoom: 1 + (.3 + .24 * ease(s)) * k, at: [-34 * k + 34 * ease(s) * k, 108 + 15 * k], relief: 1.7 };
    const move = (x: number, y: number, z: number) => swing(o, x, y, z), m = f.marks; for (let i = 0; i < m.n; i++) { const q = i * 8, [x, y] = move(m.data[q + 1], m.data[q + 2], 58); m.data[q + 1] = x; m.data[q + 2] = y; }
    // The light goes on alone: in through the ribs, up his spine, and out of his face.
    const hit = [0, G + 67], a: [number, number, number][] = [[-34, G + 60, 90], [-6, hit[1], 34], [10, hit[1] + 14, -28], [-8, 134, -34], [2, 158, 6], [4, 168, 70]], v = Math.min(4.999, go * 5), i = Math.floor(v), c = v - i, P = [0, 1, 2].map(j => a[i][j] + (a[i + 1][j] - a[i][j]) * c) as [number, number, number], [X, Y] = move(...P), end = ease((s - .84) / .16);
    const lights: Light[] = f.lights.map((l: Light) => { const [x, y] = move(l.at[0], l.at[1], Math.max(-480, l.at[2])); return { ...l, at: [x, y, l.at[2]] as [number, number, number], k: l.k * (1 - .78 * k), air: l.air * (1 - .6 * k) }; }).slice(0, 7); if (s < 1 || back < 1) lights.unshift({ at: [X, Y, P[2]], range: 150 + 190 * end, color: [.35, .95, 1.1], k: (4.2 + 5 * Math.max(0, Math.min(1, -P[2] / 25)) + 12 * end) * (1 - back), air: .28 + .7 * end });
    const C = f.colours = { ...f.colours }, dim = (c: number[], d: number) => c.map(x => x * d); C.hazeIn = dim(C.hazeIn, 1 - .8 * k); C.hazeOut = dim(C.hazeOut, 1 - .5 * k); C.amb = dim(C.amb, 1 - .55 * k); const [wx, wy] = move(C.win[0], C.win[1], -480); C.win = [wx, wy];
    const flash = u > 1 ? Math.exp(-(t - froze - STILL) * 9) : ease((s - .975) / .025), h = move(f.focus[0], f.focus[1], 60);
    return { ...f, lights, orbit: k > 0 ? o : undefined, focus: h, fade: -.8 * flash, shake: u < 1 ? [0, 0] : f.shake };
  } };
}
