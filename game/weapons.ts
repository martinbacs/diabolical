// The five weapons, the nuke, and how he comes by them. Every number that can be tuned is in this file. No drawing, no clock.
// The powers below are the weapons against each other. MIGHT makes all of them stronger: twelve rifle shots a second of three quarters are 9, and so 27 a second on what walks the road and 18 on a boss.
/** What every shot and every burst is multiplied by: on the road, where things have to die, and in a boss fight. The user's own numbers. */
export const MIGHT = { mobs: 3, bosses: 2 };
export type Gun = 'rifle' | 'fan' | 'flame' | 'missile' | 'seeker';
/** What a hand can hold. gap: seconds between shots. power: what one shot does. */
export interface Weapon {
  id: Gun;
  name: string;
  gap: number;
  speed: number;
  power: number;
  /** seconds a shot lives; without it, until it leaves the picture */
  life?: number;
  /** How far beside a target a shot still counts, at first and at the end of its life. */
  wide?: [number, number];
  /** How many times its power it has grown to at the end of its life. */
  ripe?: number;
  /** It bursts: how far, and what that does to whatever stands beside the target. */
  blast?: [number, number];
  /** How fast it turns after a target, radians a second. */
  turn?: number;
  /** How many seconds it flies with nothing to go after, before it burns out. About as far as the picture reaches: nobody can fill the air with them and wait for a creature to come. */
  idle?: number;
  /** It fires several at once: how many, and how far to each side of the aim the outermost go, radians: when he aims right before him, and when he aims far away. */
  fan?: [number, number, number];
  /** For so many seconds its shots are still too close together to do more than this share: what he nearly touches burns faster in the flames. */
  tight?: [number, number];
  /** What is left of its power in a boss fight. */
  boss?: number;
  /** The sound it leaves with, and how close together those may be. */
  sound: string;
  every?: number;
  /** How loud it still is in a long burst: the ear has it by then. */
  hush?: number;
}
export const WEAPONS: Record<Gun, Weapon> = {
  /** A machine gun: small shots, close together, all of them where he aims. Good everywhere, best nowhere but in precision. 9 a second. */
  rifle: { id: 'rifle', name: 'Rifle', gap: 5 / 60, speed: 400, power: 0.75, sound: 'shot', hush: 0.6 },
  /** A cone that reaches across the picture, wide when he aims close by and narrow when he aims far away. Each shot does little, so it is for many weak things at once. Of what stands alone most of it goes past, and a boss is too big to mind splinters. */
  fan: {
    id: 'fan',
    name: 'Scattergun',
    gap: 16 / 60,
    speed: 330,
    power: 0.75,
    wide: [1, 8],
    fan: [9, 0.95, 0.3],
    tight: [0.07, 0.45],
    boss: 0.36,
    sound: 'scatter',
    hush: 0.7,
  },
  /** A blast of flames, thirty a second, so close that they join. Each keeps the way it left, so the whole blast bends after him like a whip when he swings the aim. The most of all over time, within 140; at its end it burns a little hotter and reaches widest, but that fire arrives more than half a second after he aimed. Each flame does little: together they do 12 a second before any might. */
  flame: {
    id: 'flame',
    name: 'Flamethrower',
    gap: 2 / 60,
    speed: 225,
    power: 0.4,
    life: 0.62,
    wide: [2, 12],
    ripe: 1.2,
    boss: 0.87,
    sound: 'flame',
    every: 0.12,
  },
  /** A little slower, and it hurts: the hardest single blow there is, 10 a second, and it bursts. For what is big and slow. */
  missile: {
    id: 'missile',
    name: 'Missile',
    gap: 0.35,
    speed: 255,
    power: 3.6,
    wide: [3, 3],
    blast: [34, 1.6],
    sound: 'rocket',
  },
  /** Finds its own way, and does the least: 7.1 a second, in many small ones. */
  seeker: {
    id: 'seeker',
    name: 'Seeker',
    gap: 8 / 60,
    speed: 294,
    power: 0.95,
    life: 1.6,
    idle: 0.75,
    wide: [2, 2],
    turn: 9.2,
    sound: 'seeker',
  },
};
/** How far to each side the outermost shots go when he aims at something so far from his shoulder; without a point to aim at, in between. */
export const spread = ([, near, far]: [number, number, number], d = 110) => {
  const k = Math.max(0, Math.min(1, (d - 45) / 145));
  return near + (far - near) * Math.sqrt(k);
};
export const GUNS = Object.keys(WEAPONS) as Gun[];
/** What can lie somewhere for him to find. Never the rifle: everybody starts with it. */
export const FINDS = GUNS.filter(g => g !== 'rifle');
/** How hard the picture jolts when a missile bursts: the first one, those that follow while it still rings, and for how many seconds that is. One after the other with the same force shook it without end. */
export const THUD = { first: 1, next: 0.45, rings: 0.9 };
/** draw: seconds in which he pulls all light in, before it lands. ward: seconds after it in which nothing touches him yet. weight: how long before that its sound begins, so that the heavy part falls with it. hold: steps in which everything stands still as it lands. small: what it does to anything on the screen that isn't a boss. share: how much of a phase's full health it takes from a boss, and least: how much it always leaves. */
export const NUKE = {
  start: 1,
  most: 5,
  draw: 0.45,
  ward: 0.15,
  hold: 5,
  weight: 0.16,
  small: 14,
  share: 0.15,
  least: 0.03,
  speed: 330,
  lasts: 1.5,
};
/** chance: for the first enemy after a drop; more: added for each one that leaves nothing. pause: seconds between two. nuke: how many of them are nukes. lies: seconds before one fades. */
export const DROPS = { chance: 0.08, more: 0.042, pause: 5.8, nuke: 0.14, lies: 16, most: 3, reach: 17 };
/** In a horde: weapons rain, he takes one by running over it, and for so many seconds a weapon he has just taken makes all he holds fire faster, by this share of the pause between two shots. */
export const RAIN = { chance: 0.04, more: 0.0077, pause: 5.25, nuke: 0.12, hot: 9, gap: 0.58 };
/** The same weapon, firing faster: k is the share of the pause between two shots that is left. What can't fire any faster hits harder instead. */
export const hasten = (w: Weapon, k: number): Weapon => {
  const gap = Math.max(w.gap * k, Math.min(w.gap, 2 / 60));
  return { ...w, gap, power: (w.power * gap) / (w.gap * k) };
};
/** Dying takes his weapons and leaves the rifle. nukes: what he comes back with at least. */
export const DEATH = {
  weapons: true,
  nukes: 1,
};
/** What a boss has left after a nuke. It never ends a phase. */
export const nuked = (hp: number, full: number) => Math.min(hp, Math.max(full * NUKE.least, hp - full * NUKE.share));
/** A shot in the air. */
export interface Shot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dead?: boolean;
  gun?: Weapon;
  /** the share of its power it still has to do with, this close to the others */
  tight?: number;
  /** what it does; 1 if left out */
  power?: number;
  /** how far beside a target it still counts */
  wide?: number;
  /** the how manieth he fired: what is drawn by it stays the same as long as the shot lives */
  n?: number;
  /** how much it turned in this step, radians */
  turned?: number;
  /** what it is after */
  goal?: [number, number] | null;
  /** for how long it has had nothing to go after */
  lone?: number;
  /** where it has been */
  tail?: [number, number][];
  burst?: boolean;
}
const turnTo = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** A shot of the cone has room now, and does all it can. */
export const loosen = (s: Shot) => {
  if (s.tight) s.power! /= s.tight;
  s.tight = undefined;
};
/** Once a step, after its age has been added to: what widens and burns hotter on its way does so, and what has lived its life goes out. */
export function ripen(s: Shot, dt: number) {
  const g = s.gun;
  if (!g) return;
  const u = Math.min(1, s.t / (g.life ?? 1)),
    was = Math.max(0, u - dt / (g.life ?? 1));
  if (g.wide) s.wide = g.wide[0] + (g.wide[1] - g.wide[0]) * u;
  if (g.ripe) s.power = ((s.power ?? 1) * (1 + (g.ripe - 1) * u)) / (1 + (g.ripe - 1) * was);
  if (g.life && s.t > g.life) s.dead = s.burst = true;
}
/** Once a step for every shot in the air. A seeker looks for what lies ahead of it, the nearer the better, and stays with it. When that is gone, or was never settled, it flies straight on and soon burns out. prey: what can be hurt now. */
export function seek(s: Shot, prey: readonly (readonly number[])[], dt: number) {
  if (s.tight && s.t >= s.gun!.tight![0]) loosen(s);
  s.turned = 0;
  const turn = s.gun?.turn;
  if (!turn) return;
  const at = Math.atan2(s.vy, s.vx);
  if (s.goal) {
    const [gx, gy] = s.goal,
      q = prey
        .filter(p => Math.hypot(p[0] - gx, p[1] - gy) < 30)
        .sort((a, b) => Math.hypot(a[0] - gx, a[1] - gy) - Math.hypot(b[0] - gx, b[1] - gy))[0];
    s.goal = q ? [q[0], q[1]] : null;
  }
  if (!s.goal && s.t > 0.03) {
    let top = 1e9;
    for (const p of prey) {
      const d = Math.hypot(p[0] - s.x, p[1] - s.y),
        off = Math.abs(turnTo(at, Math.atan2(p[1] - s.y, p[0] - s.x)));
      if (d > 300 || off > 1.9) continue;
      const v = d * (1 + 2.5 * off);
      if (v < top) {
        top = v;
        s.goal = [p[0], p[1]];
      }
    }
  }
  s.lone = s.goal ? 0 : (s.lone ?? 0) + dt;
  if (s.lone > (s.gun!.idle ?? 1e9)) s.dead = s.burst = true;
  if (!s.goal || s.t < 0.06) return;
  const a = Math.max(-turn * dt, Math.min(turn * dt, turnTo(at, Math.atan2(s.goal[1] - s.y, s.goal[0] - s.x)))),
    c = Math.cos(a),
    n = Math.sin(a);
  s.turned = a;
  [s.vx, s.vy] = [s.vx * c - s.vy * n, s.vx * n + s.vy * c];
}
