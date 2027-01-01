// The giant's own vermin, as rules: no drawing, no clock, no randomness. Each asks for one thing the head fight asks for again.
//   tick     crawls up to him, leaps head first into the skin, bursts out below   be somewhere else
//   sty      whatever its eye looks at burns; it looks from its foot outwards   jump the flames, and shoot the eye while it is open
//   lash     rears up and cracks over the top, or folds up and cracks low       lie flat, or jump
//   molar    leaps to where he stood; its crown can't be hurt                   run underneath, and shoot the roots
//   cantor, twin and glutton are in Stars.ts
//   blister  hangs over him and drips; popped, it lets everything go            keep changing pace, and don't pop it overhead
import { LEVELS, clamp, ease, harm, touches, type Level, type Target } from '../../combat';
import type { Foe, Yard } from '../../enemies/Brood';
import { GLUTTON, implode, STARS_FIRST, STARS_HP, gaze, isStar, shine, type Star } from './Stars';
const { sin, cos, abs, sign, hypot, PI } = Math;
export const TICK = {
  speed: 78,
  near: 118,
  dive: 0.55,
  /** seconds out of sight */
  under: 0.22,
  lead: 0.4,
  clench: 0.6,
  strike: 0.4,
  out: 1.7,
  sink: 0.5,
  half: 15,
  high: 50,
};
export const STY = { eye: 34, open: 0.8, from: 26, to: 190, speed: 145, half: 10, high: 18, tired: 1, shut: 1.3 };
export const LASH = {
  reach: 104,
  rear: 0.62,
  crack: 0.15,
  hold: 0.16,
  back: 0.7,
  base: 13,
  /** half the thickness of the whip */
  r: 3,
};
export const MOLAR = {
  walk: 42,
  crouch: 0.45,
  up: 330,
  g: 620,
  land: 0.5,
  hip: 14,
  /** the skull it carries: from here to there above the hip nothing gets through */
  shell: [3, 26],
};
export const BLISTER = { high: 112, swell: 0.45, every: 1.25, g: 320, drop: 3 };
export const VERMIN_HP = { tick: 5, sty: 9, lash: 7, molar: 6, blister: 3, ...STARS_HP };
export type Pest = keyof typeof VERMIN_HP;
export const isPest = (k: string): k is Pest => k in VERMIN_HP;
/** What a newly born one does first. */
export const FIRST: Record<Pest, string> = {
  ...STARS_FIRST,
  tick: 'crawl',
  sty: 'shut',
  lash: 'stalk',
  molar: 'walk',
  blister: 'hang',
};
/** Where it can be hurt, and whether that is open now. */
export function weakness(f: Foe): [number, number, number, boolean] | null {
  if (isStar(f.kind)) return gaze(f);
  switch (f.kind as Exclude<Pest, Star>) {
    case 'tick':
      return f.mode === 'under' || f.mode === 'clench' ? null : [f.x, f.y + 11, 16, true];
    case 'sty':
      return [f.x, f.y + STY.eye, 14, f.mode !== 'shut'];
    case 'lash':
      return [f.x, f.y + 14, 16, true];
    case 'molar':
      return [f.x, f.y + 9, 13, f.mode === 'walk' || f.mode === 'leap'];
    case 'blister':
      return [f.x, f.y, 12, true];
  }
}
/** How tall the spikes of a tick stand now, 0 to 1. */
export const spikes = (f: Foe) =>
  f.mode === 'burst' ? clamp(f.t / 0.07, 0, 1) * (1 - ease((f.t - TICK.strike + 0.06) / 0.06)) : 0;
/** The length of each bone of a whip, from its root. */
export const BONES = [15, 14, 13.5, 12.5, 12, 11, 10.5, 10, 9, 8];
const D = PI / 180,
  HIGH = BONES.map((_, i) => (i === 0 ? 28 : i === 1 ? 10 : i > 7 ? -4 : 0) * D),
  LOW = BONES.map((_, i) => (i === 0 ? -32 : 0) * D),
  UP = BONES.map((_, i) => (88 + i * 7) * D),
  FOLD = BONES.map((_, i) => (i % 2 ? -76 : 76) * D);
/** The whip, joint by joint, relative to the place it stands. The rules and the drawing read the same points, so it hurts exactly where it is seen. */
export function whip(f: Foe, level: Level): [number, number][] {
  const warn = LASH.rear * LEVELS[level].warn,
    high = f.n === 1,
    rear = high ? UP : FOLD,
    hit = high ? HIGH : LOW,
    idle = (i: number) => (62 + 37 * i + 9 * sin(f.t * 2.3 - i * 0.55)) * D;
  const angle = (i: number): number => {
    const r = rear[i],
      h = hit[i];
    if (f.mode === 'rear') {
      const k = ease(f.t / (warn * 0.5));
      return idle(i) * (1 - k) + (r + sin(f.t * 55 + i) * 0.025 * k) * k;
    }
    if (f.mode === 'crack') {
      const k = ease((f.t / LASH.crack - i * 0.045) / (1 - i * 0.045));
      return r + (h - r) * k;
    }
    if (f.mode === 'back') {
      const k = ease(f.t / LASH.back);
      return h * (1 - k) + (62 + 37 * i + 9 * sin(-i * 0.55)) * D * k;
    }
    return idle(i);
  };
  let x = 3,
    y = LASH.base;
  const out: [number, number][] = [[f.dir * x, y]];
  BONES.forEach((l, i) => {
    const a = angle(i);
    x += cos(a) * l;
    y = Math.max(5, y + sin(a) * l);
    out.push([f.dir * x, y]);
  });
  return out;
}
/** The order in which a lash strikes: 1 high, 0 low. */
const TUNE = [0, 1, 1, 0, 1, 0, 0, 1];
export function stir(f: Foe, h: Target, w: Yard, dt: number) {
  const L = LEVELS[w.level],
    say = (kind: string, x = f.x, y = f.y) => w.events.push({ kind, x, y }),
    go = (m: string) => {
      f.mode = m;
      f.t = 0;
    },
    firm = (x: number) => w.floor(x, f.y + 1) !== -Infinity,
    dx = h.x - f.x,
    d = abs(dx);
  f.t += dt;
  f.pain = Math.max(0, f.pain - dt * 6);
  f.cool -= dt;
  if (isStar(f.kind)) shine(f, h, w, dt);
  else
    switch (f.kind as Exclude<Pest, Star>) {
      case 'tick': {
        // Always in sight, except for the blink between his leap and the ground opening. aim[0]: where he goes in and comes up; from[0]: how far he has crawled.
        if (f.mode === 'crawl') {
          f.y = 0;
          f.dir = d > 6 ? sign(dx) : f.dir;
          const go1 = d > 46 && firm(f.x + f.dir * 22);
          f.vx += clamp((go1 ? f.dir * TICK.speed : 0) - f.vx, -420 * dt, 420 * dt);
          if (!firm(f.x + sign(f.vx) * 20)) f.vx = 0;
          f.x += f.vx * dt;
          f.from[0] += abs(f.vx) * dt;
          if ((f.aim[1] -= dt) <= 0) {
            f.aim[1] = 0.24;
            if (abs(f.vx) > 30) say('tickDig');
          }
          // A narrow wound he leaps over, and goes on.
          if (!go1 && d > 60 && f.cool <= 0 && f.t > 0.5) {
            const to = [70, 85, 100].map(q => f.x + f.dir * q).find(firm);
            if (to !== undefined) {
              f.aim[0] = to;
              f.vx = (to - f.x) / TICK.dive;
              f.n = 1;
              go('dive');
              say('leap');
              break;
            }
          }
          if (f.cool <= 0 && f.t > 0.7 && d < TICK.near && h.y < 70) {
            const to = clamp(h.x - f.dir * 34, f.x - 74, f.x + 74);
            f.aim[0] = firm(to) ? to : f.x;
            f.vx = (f.aim[0] - f.x) / TICK.dive;
            go('dive');
            say('leap');
          }
        } else if (f.mode === 'dive') {
          const k = f.t / TICK.dive;
          f.x += f.vx * dt;
          f.y = 44 * 4 * k * (1 - k);
          if (k >= 1 && f.n) {
            f.n = 0;
            f.y = 0;
            f.cool = 0.4;
            go('crawl');
          } else if (k >= 1) {
            f.y = 0;
            f.vx = 0;
            go('under');
            say('tickStop');
            say('dust');
          }
        } else if (f.mode === 'under') {
          if (f.t > TICK.under) {
            const to = h.x + h.vx * TICK.lead;
            let x = clamp(to, f.x - 95, f.x + 95);
            while (!firm(x) && abs(x - f.x) > 4) x += sign(f.x - x) * 4;
            f.x = x;
            go('clench');
          }
        } else if (f.mode === 'clench') {
          if (f.t > TICK.clench * L.warn) {
            go('burst');
            say('tickBurst');
          }
        } else if (f.mode === 'burst') {
          if (f.t > 0.03 && f.t < TICK.strike - 0.05 && d < TICK.half + 5 && h.box[1] - h.box[3] < f.y + TICK.high)
            h.blow(f.x, 'Bursting tick');
          if (f.t > TICK.strike) go('out');
        } else if (f.mode === 'out') {
          f.dir = sign(dx) || 1;
          if (f.t > TICK.out * (0.55 + 0.5 * L.rest)) go('climb');
        } else if (f.t > TICK.sink) {
          f.cool = 1.1 * L.rest;
          go('crawl');
        }
        if ((f.mode === 'crawl' || f.mode === 'dive') && touches(h, f.x, f.y + 9, 8)) h.blow(f.x, 'Tick');
        break;
      }
      case 'sty': {
        f.y = w.floor(f.x, f.y + 6);
        if (f.mode === 'shut') {
          f.dir = sign(dx) || 1;
          if (f.t > STY.shut * L.rest && d < STY.to - 10) {
            go('open');
            say('styOpen');
            f.aim = [f.x + f.dir * STY.from, 0];
            f.n = 0;
          }
        } else if (f.mode === 'open') {
          if (f.t > STY.open * L.warn) {
            go('stare');
            f.vx = f.dir;
            say('styBeam');
          }
        } else if (f.mode === 'stare') {
          const far = f.aim[0] + f.vx * STY.speed * dt,
            out = abs(far - f.x);
          f.aim[0] = far;
          if (abs(h.x - far) < STY.half + 5 && h.box[1] - h.box[3] < STY.high && h.y > -20)
            h.blow(far, 'Boiling stare');
          if (f.vx === f.dir ? out > STY.to || !firm(far + f.dir * 8) : out < STY.from) {
            if (f.vx === f.dir && w.level !== 'normal') f.vx = -f.dir;
            else go('tired');
          }
        } else if (f.t > STY.tired) go('shut');
        if (touches(h, f.x, f.y + 13, 9)) h.blow(f.x, 'Sty');
        break;
      }
      case 'lash': {
        f.y = w.floor(f.x, f.y + 6);
        if (f.mode === 'stalk') {
          f.dir = sign(dx) || 1;
          if (d > LASH.reach - 14 && firm(f.x + f.dir * 22)) {
            f.x += f.dir * 48 * dt;
            f.from[0] += 48 * dt;
          }
          if (f.cool <= 0 && f.t > 0.5 && d < LASH.reach) {
            f.n = TUNE[(f.from[1] = (f.from[1] + 1) % TUNE.length)];
            go('rear');
            say(f.n ? 'lashHigh' : 'lashLow');
          }
        } else if (f.mode === 'rear') {
          if (f.t > LASH.rear * L.warn) {
            go('crack');
            say('lashCrack', f.x + f.dir * 60);
          }
        } else if (f.mode === 'crack') {
          for (const [x, y] of whip(f, w.level).slice(1))
            if (touches(h, f.x + x, f.y + y, LASH.r)) {
              h.blow(f.x, f.n ? 'High lash' : 'Low lash');
              break;
            }
          if (f.t > LASH.crack + LASH.hold) go('back');
        } else if (f.t > LASH.back) {
          f.cool = 0.55 * L.rest;
          go('stalk');
        }
        if (touches(h, f.x, f.y + 11, 10)) h.blow(f.x, 'Lash');
        break;
      }
      case 'molar': {
        if (f.mode === 'walk') {
          f.dir = sign(dx) || 1;
          f.y = w.floor(f.x, f.y + 6);
          if (d > 30 && firm(f.x + f.dir * 18)) {
            f.x += f.dir * MOLAR.walk * dt;
            f.from[0] += MOLAR.walk * dt;
          }
          if (f.cool <= 0 && f.t > 0.5 && d < 150 && w.floor(h.x, 1) === 0) {
            go('crouch');
            say('molarCrouch');
          }
        } else if (f.mode === 'crouch') {
          if (f.t < MOLAR.crouch * L.warn * 0.7) f.aim = [h.x, 0];
          if (f.t > MOLAR.crouch * L.warn) {
            const T = (2 * MOLAR.up) / MOLAR.g;
            f.vy = MOLAR.up;
            f.vx = clamp((f.aim[0] - f.x) / T, -165, 165);
            f.ground = false;
            go('leap');
            say('leap');
          }
        } else if (f.mode === 'leap') {
          f.x += f.vx * dt;
          f.vy -= MOLAR.g * dt;
          f.y += f.vy * dt;
          const u = w.floor(f.x, 1);
          if (f.vy < 0 && f.y <= u) {
            f.y = u;
            f.vx = f.vy = 0;
            go('land');
            say('molarLand');
            say('dust');
            if (w.level !== 'normal')
              for (const s of [-1, 1])
                w.bolts.push({
                  x: f.x + s * 14,
                  y: f.y + 8,
                  vx: s * 140,
                  vy: 70,
                  r: 2.8,
                  g: 480,
                  what: 'Tooth splinter',
                });
          }
          if (f.y < -110) f.gone = true;
        } else if (f.t > MOLAR.land * (0.4 + 0.6 * L.rest)) {
          f.cool = 0.7 * L.rest;
          go('walk');
        }
        if (touches(h, f.x, f.y + MOLAR.hip + 13, 13) || touches(h, f.x, f.y + 8, 8)) h.blow(f.x, 'Molar');
        break;
      }
      case 'blister': {
        const ripe = BLISTER.swell * L.warn;
        if (f.mode === 'hang') {
          if (d < 125) go('float');
        } else {
          f.vx += clamp((dx + sin(f.t * 0.9 + f.id) * 22) * 1.6 - f.vx, -120 * dt, 120 * dt);
          f.vx = clamp(f.vx, -88, 88);
          f.x += f.vx * dt;
          f.y += (BLISTER.high + sin(f.t * 1.7 + f.id) * 7 - f.y) * dt * 1.6;
          f.dir = sign(dx) || f.dir;
          f.n += dt;
          if (f.n > BLISTER.every * (0.5 + 0.55 * L.rest) + ripe) {
            f.n = 0;
            say('blisterDrip');
            w.bolts.push({ x: f.x, y: f.y - 18, vx: 0, vy: -50, r: BLISTER.drop, g: BLISTER.g, what: 'Falling blood' });
          }
        }
        if (touches(h, f.x, f.y, 9)) h.blow(f.x, 'Blister');
      }
    }
  const o = weakness(f),
    crown = f.kind === 'molar';
  for (const b of h.shots) {
    if (b.dead) continue;
    const on = o && hypot(b.x - o[0], b.y - o[1]) < o[2] + (b.wide ?? 0),
      hard =
        crown &&
        abs(b.x - f.x) < 16 &&
        b.y > f.y + MOLAR.hip + MOLAR.shell[0] &&
        b.y < f.y + MOLAR.hip + MOLAR.shell[1];
    if (!on && !hard) continue;
    b.dead = true;
    if (on && o[3]) {
      f.hp -= harm(h, b) * (f.kind === 'glutton' && f.mode === 'inhale' ? GLUTTON.deep : 1);
      f.pain = 1;
      say('hit', b.x, b.y);
    } else say('blocked', b.x, b.y);
    if (f.hp <= 0) {
      f.gone = f.slain = true;
      say('enemyDie', f.x, o![1]);
      if (f.kind === 'glutton' && f.mode === 'inhale') implode(f, w);
      if (f.kind === 'blister') {
        say('blisterPop');
        const n = w.level === 'normal' ? 5 : 7;
        for (let i = 0; i < n; i++) {
          const s = i - (n - 1) / 2;
          w.bolts.push({
            x: f.x + s * 4,
            y: f.y - 4,
            vx: s * 34,
            vy: 70 - abs(s) * 14,
            r: BLISTER.drop,
            g: BLISTER.g,
            what: 'Falling blood',
          });
        }
      }
      break;
    }
  }
}
