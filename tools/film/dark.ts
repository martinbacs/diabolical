// Only your shots light the room: how the Saint is met.
import type { Light } from '../../engine/renderer/Renderer'; import { Run } from '../../game/Run'; import { ease } from '../../game/combat'; import { poseSaint } from '../../game/bosses/PelvicSaint'; import type { Film, Splash } from './film';
/** When, where to, how far the light reaches, how bright. */ const SHOTS: [number, [number, number], number, number][] = [[1.75, [100, 4], 150, 4.4], [3.15, [100, 13], 88, 4.2], [4.75, [97, 96], 185, 6]], EYES = 6.7, ROAR = 8.3;
export function dark(splash: Splash): Film {
  const run = new Run('normal', { saint: true }) as any; run.onHit = (x: number, y: number) => splash(x, y, run.time); run.fight.wait = 99; run.dark = 0; const wake = (t: number) => ease((t - ROAR) / .45); let glow: { x: number; y: number; t: number; range: number; k: number }[] = [];
  return { seconds: 12, places: run.places, step(t, dt) {
    const out: [string, number][] = [], now = (at: number) => t >= at && t - dt < at, h = run.hero; run.rise = t > 2.6 ? 1 : 0; run.wait = 0; const fire = SHOTS.find(([at]) => t > at && t < at + .03), n = SHOTS.filter(([at]) => t > at - .45).length, aim = SHOTS[Math.max(0, n - 1)];
    if (now(.1)) out.push(['gate1', 1]); if (now(2.7)) out.push(['bone1', .35]); if (now(3.9)) out.push(['bone2', .6]); if (now(5.9)) out.push(['giantBreath1', .5]); if (now(EYES)) out.push(['eyeOpen1', .9]); if (now(ROAR)) { out.push(['giantWake1', .8], ['break1', .9]); run.shock(0, 90, 1.3); run.shock(0, 70, .8, .25); run.jolt = 9; } for (const at of [5.6, 6.3, 6.95, 7.5, 7.95]) if (now(at)) out.push(['giantHeart1', .9]);
    // Its hand hangs over him, and he doesn't know.
    const f = run.fight; if (t < 5.6) { f.hands[-1] = { x: h.x + 30, y: 52 }; f.hands[1] = { x: 78, y: 50 }; }
    f.change = t > ROAR && t < ROAR + 1.7 ? .5 : 0; run.step(dt, { right: t < .72, strike: !!fire, aim: aim[1] }, 192);
    for (const s of h.shots) { const last = aim === SHOTS[2]; if (last && s.x > -6 && !s.dead) { s.dead = true; glow.push({ x: s.x, y: s.y, t: 0, range: 150, k: 6.5 }); splash(s.x, 42 + s.y, run.time); splash(s.x, 42 + s.y, run.time); out.push(['bone3', 1], ['solid1', .7]); } else if (s.x > 168 && !s.dead) { s.dead = true; glow.push({ x: s.x, y: s.y, t: 0, range: 90, k: 3 }); splash(s.x, 42 + s.y, run.time); out.push(['spark1', .8]); } }
    for (const g of glow) g.t += dt; glow = glow.filter(g => g.t < 1); for (const e of run.heard) if (e.kind !== 'bossRise') out.push([e.kind, 1]); run.heard.length = 0; return out;
  }, frame(t, look) {
    const f = run.frame(look, 192), door = 1 - ease(t / .85), k = wake(t), n = run.hero.shots.length ? 2 : 1, own: Light[] = f.lights.slice(0, n), rest: Light[] = f.lights.slice(n), aim = SHOTS.filter(([at]) => t > at).at(-1); own[0] = { ...own[0], range: 40, k: own[0].k * .55, air: .05 };
    if (own[1] && aim) own[1] = { ...own[1], at: [own[1].at[0], own[1].at[1], 84], range: aim[2] + (200 - aim[2]) * k, k: aim[3] * (1 - .7 * k), air: .3 }; for (const g of glow) own.push({ at: [g.x, 42 + g.y, 88], range: g.range, color: own[0].color, k: g.k * (1 - ease(g.t)) * (.8 + .2 * Math.sin(t * 60)), air: .25 });
    const see = ease((t - EYES) / .35), beat = Math.max(0, Math.sin((t - EYES) * 5)) ** 3; rest.forEach((l, i) => { l.k *= i === 0 ? k * (1 + 2.5 * Math.exp(-(t - ROAR) * 2)) : k; }); const lit = k > 0 ? rest : [];
    if (door > 0) lit.push({ at: [-215, 80, 50], range: 230, color: [.7, .12, .25], k: 4 * door, air: .5 });
    const at = Math.floor(run.time * look.animFps) / look.animFps, S = run.pose(at); if (see > 0 && k < 1) for (const [x, y] of S.eyes) lit.push({ at: [x, y, 47], range: 26, color: [1, .05, .01], k: (4 + 3 * beat) * see * (1 - k), air: 1.3 }); void poseSaint;
    const C = f.colours = { ...f.colours }, dim = (c: number[], v: number) => c.map(x => x * v); C.hazeIn = dim(C.hazeIn, Math.max(k, .004)); C.hazeOut = dim(C.hazeOut, .4 + .6 * k); C.amb = dim(C.amb, Math.max(k, .03)); C.smoke = dim(C.smoke, Math.max(k, .05)); C.veinA = dim(C.veinA, k); C.veinB = dim(C.veinB, k); C.dust = C.dust.map((v: number) => v * (.3 + .7 * k)); C.fire = dim(C.fire, Math.max(k, see * (.2 + .2 * beat)));
    return { ...f, lights: [...own, ...lit].slice(0, 8), waves: run.waves.filter((w: any) => w.t >= 0).map((w: any) => ({ x: w.x, y: w.y, radius: 6 + 330 * w.t, push: 8.5 * w.k * (1 - w.t / 1.1) ** 1.6 * Math.min(1, w.t / .05) })), fade: 0, open: .35 };
  } };
}
