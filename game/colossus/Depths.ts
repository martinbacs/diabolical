// Inside its chest: where things are, what the camera sees, and how the last fight is drawn. The rules are in Heart.ts. The middle of the wheel is at 0,0,0.
import type { Blaze } from "../../engine/renderer/Blazes";
import type { Mesh } from "../../engine/renderer/Deep";
import type { Light } from "../../engine/renderer/Renderer";
import type { Shot as Bolt } from "../player/Hero";
import type { Blood } from "../Blood";
import type { Clear } from "../clear";
import { THEMES, lin } from "../levels/themes";
import { clamp, ease } from "../combat";
import { limb, place } from "./giant";
import { CHEST } from "./shape";
import * as Heart from "./Heart";
import * as Tip from "./Tip";
import * as Turns from "./Turns";
import {
  add,
  mixShot,
  unit,
  type Camera,
  type Shot,
  type Spot,
  type V3,
} from "./space";
const { sin, cos, PI, abs, hypot, max, min } = Math,
  { R } = CHEST,
  K = Heart.FACE.k;
/** A place in the wheel; up: the direction that is up there, as an angle. */
const stand = (X: number, Y: number, up: number): Spot => ({
  p: [X, Y, 0],
  t: [sin(up), -cos(up), 0],
  u: [cos(up), sin(up), 0],
  n: [0, 0, 1],
});
/** Upright on the ground at x. */
export function inside(x: number): Spot {
  const [X, Y] = Heart.plane(x, 0);
  return stand(X, Y, Heart.facing(x) + PI);
}
/** Close, so that he is nearly as large as in the first act: the user's rule is that the picture never zooms far out while he fights. All that can hurt him or that he has to shoot fits in it. */
export const SHOT: Shot = { half: 124, x: 0, y: 84, yaw: 0, pitch: 0, roll: 0 };
/** The middle of the wheel, from the floor. */
export const HIGH = R;
const WHOLE: Shot = { half: 720, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 };
/** Seconds: falling in, and thrown across. */
export const FALL_IN = 3.3,
  HANG = 1.15,
  ACROSS = 1.9;
/** Still falling the way he fell all along, into the picture: the wheel comes up at the bottom of the throat with the heart in the middle, dead. Then down is down again, and he drops past it on to the ribs. */
export function fallIn(t: number): { spot: Spot; shot: Shot; deep: boolean } {
  const k = min(1, t / FALL_IN),
    z = 2300 * (1 - min(1, k / 0.7)) ** 1.35,
    q = ease((k - 0.5) / 0.5),
    a = PI * 0.5 * (1 - q),
    L =
      R *
      (0.55 * ease((k - 0.3) / 0.35) + 0.45 * ease((k - 0.66) / 0.34) ** 1.5),
    p: V3 = [sin(a) * L, -cos(a) * L, z];
  return {
    spot: { ...stand(p[0], p[1], PI / 2), p },
    deep: k < 0.6,
    shot: mixShot(
      mixShot(
        { half: 150, x: 0, y: 0, yaw: 0, pitch: 0, roll: 0 },
        { ...WHOLE, half: 460, x: -160, y: 120, roll: 0.4 },
        ease((k - 0.3) / 0.4),
      ),
      SHOT,
      ease((k - 0.66) / 0.34),
    ),
  };
}
/** The end of the throat, as long as he is still in it. */
const neck = (from: number): Mesh[] =>
  Array.from({ length: 9 }, (_, i) => {
    const z = 330 + (i + 1) * 320,
      a = i * 1.1,
      c = cos(a),
      s = sin(a);
    return {
      mesh: "gullet",
      model: place([0, 0, z], [c, s, 0], [-s, c, 0]),
      tile: 150,
      dim: 0.6,
    };
  }).filter((_, i) => 330 + (i + 1) * 320 < from + 300);
/** It throws him across, past the middle to the other side. from: his x on the ground he leaves. The world rolls half round, because up is the other way there. */
export function across(from: number, t: number): { spot: Spot; shot: Shot } {
  const k = ease((t - HANG) / ACROSS),
    a = Heart.facing(from),
    L = R - 2 * R * k;
  return {
    spot: stand(cos(a) * L, sin(a) * L, a + PI + PI * k),
    shot: mixShot(
      mixShot(SHOT, { ...WHOLE, half: 400 }, ease((t - HANG + 0.15) / 0.8)),
      SHOT,
      ease((t - HANG - ACROSS + 0.8) / 0.8),
    ),
  };
}
/** How far it has drunk the room, 0 to 1, and null when it doesn't. */
const gulp = (f: Heart.Fight) =>
  f.change !== null && f.change < 0 ? 1 + f.change / Heart.GULP : null;
/** It drinks: nothing can hurt him, so the camera may stand back and show the whole wheel, and lean in again on what has drunk. */
export function gulping(
  x: number,
  f: Heart.Fight,
  still: boolean,
): { spot: Spot; shot: Shot } {
  const t = f.change! + Heart.GULP,
    out = ease((t - 0.25) / 1.3) * (1 - ease((t - Heart.GULP + 0.85) / 0.8));
  return {
    spot: inside(x),
    shot: mixShot(
      SHOT,
      {
        ...SHOT,
        half: 640,
        y: R - 40,
        roll: still ? 0 : 0.1 * ease(t / Heart.GULP),
      },
      out,
    ),
  };
}
/** Shots fly straight in the picture, though the ground they are measured from is round. */
export class Straight {
  private known = new WeakMap<Bolt, [number, number, number, number]>();
  step(shots: Bolt[], x: number, dt: number) {
    const q = inside(x);
    for (const s of shots) {
      let w = this.known.get(s);
      if (!w) {
        const a = s.x - x,
          b = s.y;
        w = [
          q.p[0] + q.t[0] * a + q.u[0] * b,
          q.p[1] + q.t[1] * a + q.u[1] * b,
          q.t[0] * s.vx + q.u[0] * s.vy,
          q.t[1] * s.vx + q.u[1] * s.vy,
        ];
        this.known.set(s, w);
      } else {
        if (s.turned) {
          const c = Math.cos(s.turned),
            n = Math.sin(s.turned);
          [w[2], w[3]] = [w[2] * c - w[3] * n, w[2] * n + w[3] * c];
        }
        w[0] += w[2] * dt;
        w[1] += w[3] * dt;
      }
      const [a, b] = Heart.ground(w[0], w[1]),
        here = inside(a);
      s.x = x + Heart.way(a, x);
      s.y = b;
      s.vx = w[2] * here.t[0] + w[3] * here.t[1];
      s.vy = w[2] * here.u[0] + w[3] * here.u[1];
      if (hypot(w[0], w[1]) > R + 6 || b < -2) s.dead = true;
    }
  }
}
/** As closed as they are while it drinks: its face looks out between them, and can be hurt. */
const HALF = 0.72;
/** How far its ribs are closed over its face: 1 all the way, 0 thrown wide open, and every shot goes deep. They give a little for every vessel that is cut, and tremble before they close again. */
export function ribs(f: Heart.Fight): number {
  if (f.change !== null || f.won) return 0;
  if (f.bar < 0 && Heart.shut(f))
    return HALF * ease(((f.phase ? 0.6 : 0.8) - f.wait) / 0.22);
  if (f.open > 0) {
    const u = Heart.PHASES[f.phase].open * Heart.BEAT - f.open,
      end = ease((0.8 - f.open) / 0.7);
    return max(1 - ease(u / 0.13), (0.22 + 0.08 * sin(f.t * 41)) * end);
  }
  if (f.rouse > 0)
    return max(0.25, ease((Heart.ROUSE.beats * Heart.BEAT - f.rouse) / 0.14));
  const a = f.attacks.find((a) => a.kind === "fount"),
    up = a ? ease(a.t / a.warn) * (a.t < a.warn || a.hit ? 1 : 0.4) : 0;
  return HALF - 0.12 * Heart.loose(f) - 0.05 * f.thump - 0.3 * up;
}
/** The ribs stand round its face at these angles; reach: how far out they are hinged, up: the same above and below. */
const CAGE = {
  at: [
    0.12,
    0.62,
    1.14,
    1.57 + 0.43,
    1.57 + 0.95,
    PI - 0.12,
    PI + 0.5,
    PI + 1.02,
    2 * PI - 1.02,
    2 * PI - 0.5,
  ],
  reach: 128,
  up: 132,
  back: -30,
  wide: 1.6,
};
/** How its face is held. */
export interface Face {
  /** on its forehead looking down, sideways towards him, leaning */
  pitch: number;
  yaw: number;
  roll: number;
  jaw: number;
  /** how wide its eyes are */
  eyes: number;
}
/** What its face does, from what it is doing. x: his place. */
export function mien(f: Heart.Fight, x: number, time: number): Face {
  const d = Heart.way(x, f.x),
    awake = Heart.awake(f),
    o: Face = {
      yaw: clamp(d / 260, -1, 1) * 0.5 * awake,
      pitch: 0.1 + 0.5 * (1 - awake),
      roll: clamp(d / 300, -1, 1) * 0.14 * awake + 0.035 * sin(time * 1.3),
      jaw: 0.06 + 0.05 * sin(time * 2.1) + 0.1 * f.heat[0],
      eyes: awake * (0.5 + 0.5 * f.heat[1]),
    };
  if (f.bar < 0) {
    const at = f.phase ? 0.75 : Heart.ROARS,
      u = at - f.wait;
    o.jaw = max(
      0.02,
      ease(u / 0.18) *
        (1 - ease((u - at + 0.35) / 0.3)) *
        (1 + 0.04 * sin(time * 47)),
    );
    if (u > 0) {
      o.pitch = -0.22 * o.jaw;
      o.eyes = 1;
    }
    return o;
  }
  for (const a of f.attacks) {
    const u = a.t - a.warn;
    if (a.kind === "fount") {
      const k = ease(a.t / a.warn),
        dir = a.dir * Heart.sweep(max(0, a.n - 1))[1];
      o.yaw *= 1 - k;
      if (u < 0) {
        o.jaw = 0.05 + 0.25 * k * (0.5 + 0.5 * sin(a.t * a.t * 9));
        o.pitch = 0.3 * k;
        o.roll = 0.05 * sin(time * 40) * k;
      } else if (a.hit) {
        o.jaw = 0.8 + 0.2 * f.thump;
        o.pitch = -0.1;
        o.yaw = dir * 0.3;
        o.roll = dir * 0.26;
      }
    }
    if (a.kind === "jet" || a.kind === "souls") {
      o.jaw = max(
        o.jaw,
        0.35 * ease(a.t / a.warn) + 0.65 * ease((u + 0.12) / 0.12),
      );
      o.pitch = -0.12 - 0.2 * ease(a.t / a.warn) * +(u < 0);
      if (a.kind === "jet" && u > 0) {
        o.yaw = a.dir * 0.1;
        o.roll = 0.03 * sin(time * 40);
      }
    }
    if (a.kind === "bite") {
      o.yaw = o.roll = 0;
      o.jaw =
        u < 0
          ? ease(a.t / (a.warn * 0.6))
          : u < Heart.BITE.stuck
            ? 0.12 + 0.05 * sin(time * 31) * +(u > 0.2)
            : 0.2;
      o.pitch = u < -0.13 ? -0.4 * ease(a.t / a.warn) : 0.1;
      if (u > 0.1 && u < Heart.BITE.stuck)
        o.roll = 0.1 * sin(time * 17) * (u > 0.5 ? 1 : 0);
    }
    if (a.kind === "clench" && a.t > 0.3)
      o.jaw = max(o.jaw, 0.3 + 0.3 * f.thump);
    if ((a.kind === "wave" || a.kind === "spear") && u < 0.2)
      o.pitch = max(o.pitch, 0.16);
  }
  if (f.choke > 0) {
    const k = min(1, f.choke * 1.6);
    o.jaw = max(o.jaw, k);
    o.pitch -= 0.5 * k;
    o.roll += 0.4 * k * sin(time * 29);
    o.eyes = 1;
  }
  if (gulp(f) !== null) {
    const k = ease(gulp(f)! / 0.6);
    o.jaw = 0.1 + 0.15 * k;
    o.pitch = -0.3 * k;
    o.eyes = 1;
    o.roll = 0.05 * k * sin(time * 37);
    o.yaw *= 1 - k;
  }
  if (f.rouse > 0) {
    o.jaw = 0.9;
    o.yaw = 0.5 * sin(f.t * 27);
    o.roll = 0.3 * sin(f.t * 33);
    o.pitch = -0.2;
    o.eyes = 1;
  }
  if (f.open > 0) {
    o.jaw = 0.75 + 0.1 * sin(time * 6);
    o.pitch = 0.32;
    o.roll = 0.3 * sin(time * 1.9);
    o.yaw = 0.12 * sin(time * 2.7);
    o.eyes = 0.8;
  }
  return o;
}
/** Its two hands: where the finger tips are, on the ground and how high, how wide the hand is, and how much of a threat it is, 0..1: from when it leaves its place until it can't hurt any more. */
export function hands(
  f: Heart.Fight,
  x: number,
  time: number,
): { x: number; y: number; wide: number; tilt: number; keen?: number }[] {
  const live = Heart.awake(f),
    high = f.y - 42;
  return [-1, 1].map((side) => {
    const idle = {
        x: f.x + side * (90 + 5 * sin(time * 1.1 + side)),
        y: high + 8 * sin(time * 1.6 + side * 1.2) - 33 * (1 - live),
        wide: 0.125,
        tilt: side * 0.22,
      },
      s = f.spears.find((s) => s.hand === side),
      w = f.attacks.find(
        (a) =>
          a.kind === "wave" &&
          (Heart.way(a.x, f.x) < 0 ? -1 : 1) === side &&
          !(s && a.t < 0.1),
      ),
      to = (q: { x: number; y: number }, k: number, wide: number) => ({
        x: idle.x + Heart.way(q.x, idle.x) * k,
        y: idle.y + (q.y - idle.y) * k,
        wide: idle.wide + (wide - idle.wide) * k,
        tilt: idle.tilt * (1 - k),
      });
    if (s) {
      const u = s.t - s.warn,
        k = u < 0 ? ease(s.t / 0.3) : 1 - ease((u - Heart.SPEAR.stay) / 0.35);
      return {
        ...to({ x: s.x, y: Heart.poised(s) }, k, 0.11),
        keen: cools(u, k),
      };
    }
    if (w) {
      const u = w.t - w.warn,
        k = u < 0 ? ease(w.t / 0.35) : 1 - ease((u - 0.5) / 0.4);
      return {
        ...to({ x: w.x, y: Heart.slam(w) }, k, 0.14),
        keen: cools(u, k),
      };
    }
    if (f.open > 0) return { ...idle, y: idle.y - 24 };
    const c = f.attacks.find((a) => a.kind === "clench");
    if (c) {
      const q = Heart.clench(c);
      return {
        ...idle,
        x: idle.x - side * 19 * (q ? 1 - q.out : 0),
        y: idle.y + 13,
      };
    }
    const b = f.attacks.find((a) => a.kind === "bite");
    if (f.attacks.some((a) => a.kind === "fount"))
      return { ...idle, x: f.x + side * 70, y: f.y - 14, tilt: side * 0.7 };
    if (b) {
      const u = b.t - b.warn;
      return {
        ...idle,
        x: f.x + side * 104,
        y: u < 0 ? idle.y : f.y + 10,
        tilt: side * 0.5,
      };
    }
    return idle;
  });
}
/** Hot until it has struck, then it cools at once. u: seconds since it struck. */
const cools = (u: number, k: number) =>
  u < 0.1 ? k : max(0, 1 - (u - 0.1) / 0.2);
/** Everything carved: the wheel, what lives in it, and what stabs. wake: 0 while he still falls in. torn: 0..1, how far it has come apart. deep: how far away he still is. */
export function chest(
  f: Heart.Fight | null,
  time: number,
  x: number,
  torn = 0,
  deep = -1,
  clear?: Clear,
  turn: number | null = null,
  /** His x where the giant's fall has thrown him, once it has fallen; before that the x he left, see Tip.ts. */
  tipped = 0,
): Mesh[] {
  const out: Mesh[] = [],
    mad = f ? f.phase / 2 : 0,
    thump = f?.thump ?? 0;
  const tip = Tip.at(f),
    broken = f ? f.phase > 1 || (tip !== null && tip >= Tip.AT.blow) : false,
    onto = tip !== null ? Heart.across(tipped) : tipped;
  const dark =
    tip !== null
      ? 1 - 0.35 * Tip.limp(tip)
      : f && gulp(f) !== null
        ? 1 - 0.8 * ease((gulp(f)! - 0.2) / 0.7)
        : 1;
  for (let i = 0; i < 12; i++) {
    const c = cos((i * PI) / 6),
      s = sin((i * PI) / 6);
    out.push(
      {
        mesh: broken && Tip.open(i, onto) ? "breach" : "chest",
        model: place([0, 0, 0], [c, s, 0], [-s, c, 0]),
        tile: 150,
        dim: 0.8 * dark,
      },
      {
        mesh: "flank",
        model: place([0, 0, 0], [c, s, 0], [-s, c, 0]),
        tile: 210,
        dim: 0.6 * dark,
      },
    );
    if (broken) {
      // Its outer folds no longer meet.
      const [far, back, a] = Tip.knocked(i),
        C = cos((i * PI) / 6 + a),
        S = sin((i * PI) / 6 + a);
      out[out.length - 1].model = place(
        [S * far, -C * far, back],
        [C, S, 0],
        [-S, C, 0],
      );
    }
  }
  if (deep > 0) out.push(...neck(deep));
  if (tip !== null)
    out.push(...Tip.blood(tipped, tip), ...Tip.bones(tipped, tip));
  const q = f ?? { ...Heart.begin("normal", 0, -1, true) },
    hot = clamp(
      (f ? 0.35 + 0.5 * thump + 0.4 * mad : 0.1) * Heart.awake(q) + torn * 2.2,
      0,
      2.6,
    );
  if (torn < 1) out.push(...body(q, x, time, hot, torn, clear, turn));
  if (f)
    for (const a of f.attacks)
      if (a.kind === "clench") {
        const c = Heart.clench(a);
        if (c)
          for (let p = 0; p < Heart.PLATES; p++)
            if (
              p % 2 === c.odd &&
              abs(Heart.way((p + 0.5) * Heart.PLATE, x)) < 400
            )
              for (const d of [-24, 0, 24]) {
                const y = (Heart.CLENCH.high / 100) * c.out * (d ? 0.92 : 1.08),
                  g = Heart.facing((p + 0.5) * Heart.PLATE + d),
                  C = cos(g),
                  S = sin(g);
                out.push({
                  mesh: "thorn",
                  model: place(
                    [C * (R + 4), S * (R + 4), d ? 5 : -5],
                    [-S, C, 0],
                    [-C, -S, 0],
                    [0, 0, -1],
                    [1.3, max(0.05, y), 1.3],
                  ),
                  tile: 60,
                  dim: 2.2,
                  heat: [1, 1, 1, hot],
                  keen: c.out > 0.2 || (!c.hurts && a.t < a.warn) ? 1 : 0.8,
                });
                if (clear) clear.quiet = 1;
              }
      }
  return out;
}
/** What it looks like in each phase. */
const FORMS = ["fiend", "shade", "riven"];
/** Its face, its jaw, its eyes, the vessels it hangs in, and its arms. */
function body(
  f: Heart.Fight,
  x: number,
  time: number,
  hot: number,
  torn: number,
  clear?: Clear,
  /** Seconds since it broke, see Turns.ts. */
  turn: number | null = null,
): Mesh[] {
  const out: Mesh[] = [],
    m = mien(f, x, time),
    [X, Y] = Heart.plane(f.x, f.y),
    u0 = Heart.facing(f.x) + PI,
    change = f.change ?? -1,
    tip = Tip.at(f),
    old =
      tip !== null
        ? tip < Tip.AT.blow
        : turn !== null && turn < Turns.SWAP.drink,
    pain =
      change >= 0 && turn !== null ? Turns.throes(turn, f.phase > 0) : null,
    form = f.phase + +(change >= 0 && !old),
    second = form > 0,
    last = form > 1,
    shake =
      torn * 9 * sin(time * 71) +
      (pain && !old ? 7 * sin(time * 67) * (1 - ease((change - 1) / 0.4)) : 0),
    T: V3 = [sin(u0), -cos(u0), 0],
    U: V3 = [cos(u0), sin(u0), 0],
    o: V3 = add([X, Y, -26 + (pain?.near ?? 0)], T, shake);
  if (tip !== null) {
    const dead = Tip.limp(tip);
    m.yaw *= 1 - dead;
    m.pitch = 0.1 + 0.3 * dead;
    m.roll = Tip.roll(tip);
    m.jaw = 0.1 + 0.32 * dead + 0.06 * sin(time * 1.1) * dead;
    m.eyes = 1 - 0.7 * dead;
    if (tip > Tip.AT.rights) {
      m.jaw = ease((tip - Tip.AT.rights - 0.45) / 0.2);
      m.pitch = -0.2 * m.jaw;
    }
  }
  if (pain) {
    /* drawn together, its head down; then it roars in his face */ const k =
      old && !f.phase ? 0 : 1;
    m.jaw = k;
    m.eyes = k;
    m.pitch = k ? -0.25 : 0.35;
    m.roll = pain.roll + (old ? 0 : 0.12 * sin(time * 31));
  }
  if (torn) {
    m.jaw = 1;
    m.pitch = -0.35;
    m.roll = 0.25 * sin(time * 23) * torn;
    m.eyes = 1;
  }
  const beat =
      1 +
      0.05 * f.thump +
      0.12 * torn +
      (pain ? pain.size - 1 : 0) +
      0.22 * f.choke ** 3 +
      (gulp(f) !== null ? 0.3 * ease((gulp(f)! - 0.2) / 0.8) : 0),
    cy = cos(m.yaw),
    sy = sin(m.yaw),
    cr = cos(m.roll),
    sr = sin(m.roll),
    turn2 = (v: V3, p = m.pitch): V3 => {
      let [a, b, c] = v;
      {
        const C = cos(p),
          S = sin(p);
        [b, c] = [b * C - c * S, b * S + c * C];
      }
      [a, c] = [a * cy + c * sy, c * cy - a * sy];
      [a, b] = [a * cr + b * sr, b * cr - a * sr];
      return [T[0] * a + U[0] * b, T[1] * a + U[1] * b, c];
    },
    at = (v: V3): V3 => {
      const w = turn2(v);
      return [
        o[0] + w[0] * K * beat,
        o[1] + w[1] * K * beat,
        o[2] + w[2] * K * beat,
      ];
    },
    S: V3 = [K * beat, K * beat, K * beat],
    heat: Mesh["heat"] = [1, 1, 1, min(2.6, hot + 1.1 * f.heat[0])],
    whole = (
      mesh: string,
      p: V3,
      pitch = m.pitch,
      more: Partial<Mesh> = {},
    ): Mesh => ({
      mesh,
      model: place(
        at(p),
        turn2([1, 0, 0], pitch),
        turn2([0, 1, 0], pitch),
        turn2([0, 0, 1], pitch),
        S,
      ),
      heat,
      tile: 74,
      dim: 1.25,
      ...more,
    });
  if (pain?.gap && old)
    for (const half of [-1, 1]) {
      const w = [
        [cos(0.42 * half * pain.gap), -sin(0.42 * half * pain.gap), 0],
        [sin(0.42 * half * pain.gap), cos(0.42 * half * pain.gap), 0],
        [0, 0, 1],
      ] as V3[];
      out.push({
        ...whole(FORMS[1], [half * 30 * pain.gap, -10 * pain.gap, 0]),
        model: place(
          at([half * 30 * pain.gap, -10 * pain.gap, 0]),
          ...(w.map((v) => turn2(v)) as [V3, V3, V3]),
          S,
        ),
        half,
      });
    }
  else out.push(whole(FORMS[min(2, form)], [0, 0, 0]));
  // The blow has split its old skull: the halves fly off what was under it.
  if (tip !== null && tip >= Tip.AT.blow && tip < Tip.AT.blow + 1.1)
    for (const half of [-1, 1]) {
      const u = tip - Tip.AT.blow,
        a = half * (0.3 + 2.6 * u),
        w = [
          [cos(a), -sin(a), 0],
          [sin(a), cos(a), 0],
          [0, 0, 1],
        ] as V3[],
        p = add(
          at([half * (26 + 420 * u), 0, 20 + 60 * u]),
          U,
          700 * u * u - 120 * u,
        );
      out.push({
        ...whole(FORMS[1], [0, 0, 0]),
        model: place(p, ...(w.map((v) => turn2(v)) as [V3, V3, V3]), S),
        half,
      });
    }
  const gape = max(0, m.jaw);
  out.push(
    whole(
      last ? "hooks" : "maw",
      [0, -34 - 12 * gape, second ? -8 : -4],
      m.pitch + 0.62 * gape,
    ),
  );
  {
    const b = f.attacks.find((a) => a.kind === "bite");
    if (b && clear) {
      const u = b.t - b.warn,
        k = u < 0 ? ease(b.t / (b.warn * 0.7)) : u < Heart.BITE.stuck ? 1 : 0;
      if (k) clear.threat(k * 0.75, ...out.slice(0, 2));
      if (u < 0) {
        const q = inside(b.x);
        clear.shade([q.p], (200 * -u) / b.warn, Heart.BITE.r * 0.8, k, q.u);
      }
    }
  }
  if (second && !f.attacks.some((a) => a.kind === "bite"))
    for (const q of out) q.dim = 1.01;
  // Its ribs. Closed they lie over its face like fingers.
  if (!torn) {
    const shutK = ribs(f),
      lean = CAGE.wide * (1 - shutK);
    for (const [i, a] of CAGE.at.entries()) {
      const w =
          lean * (1 + 0.12 * sin(i * 2.3)) + 0.02 * sin(time * 2.6 + i * 1.9),
        c = cos(w),
        q = sin(w),
        e: V3 = [cos(a), sin(a), 0],
        X: V3 = turn2([-e[0] * c, -e[1] * c, q]),
        Y: V3 = turn2([e[0] * q, e[1] * q, c]),
        Z: V3 = turn2([-e[1], e[0], 0]),
        long = K * beat * (1.24 + 0.1 * sin(i * 1.7));
      out.push({
        mesh: "cage",
        model: place(
          at([e[0] * CAGE.reach, e[1] * CAGE.up, CAGE.back]),
          X,
          Y,
          Z,
          [long, long, long],
        ),
        heat: [1, 1, 1, hot],
        tile: 60,
        dim: 2.1,
      });
    }
    if (f.open > 0) for (const q of out.slice(0, 2)) q.dim = 1.6;
  }
  // The eyes: a ball and two lids each, slanting inwards.
  {
    const [ex, ey, ez, size] = last
        ? [48, 14, 74, 0.62]
        : second
          ? [38, 11, 74, 0.56]
          : [46, 15, 80, 0.58],
      burn = f.heat[1],
      wide = last ? 1.5 * m.eyes : m.eyes,
      shut = 0.5 * (1 - wide) - 0.1 * wide,
      e: Mesh["heat"] = [
        0.35 * wide + 1.1 * burn,
        0.35 * wide + 1.1 * burn,
        0.35 * wide + 1.1 * burn,
        1,
      ];
    for (const side of [-1, 1]) {
      const a = side * 0.5,
        ca = cos(a),
        sa = sin(a),
        part = (mesh: string, roll: number, flip: number): Mesh => {
          const C = cos(roll),
            Q = sin(roll),
            v = (p: V3): V3 => {
              let [i, j, k] = p;
              i *= flip;
              j *= flip;
              [j, k] = [j * C - k * Q, j * Q + k * C];
              return turn2([i * ca - j * sa, i * sa + j * ca, k]);
            },
            z = K * beat * size;
          return {
            mesh,
            model: place(
              at([side * ex, ey, ez]),
              v([1, 0, 0]),
              v([0, 1, 0]),
              v([0, 0, 1]),
              [z, z, z],
            ),
            heat: e,
            tile: 60,
            dim: 1.2,
          };
        };
      out.push(
        part("ball", 0, 1),
        part("lid", shut, 1),
        part("lid", -shut * 0.8, -1),
      );
    }
  }
  // It hangs in its own vessels, from many places in the floor all round the wheel. Those it drinks through are thick and wet, the rest are thin and dark. What is cut hangs loose; where the first was cut only a stump is left. New ones whip down out of it.
  for (const [i, v] of f.vessels.entries()) {
    const S = Heart.VESSELS,
      foot = inside(v.x),
      low = add(add(foot.p, foot.u, -14), foot.n, -16),
      knot = add(add(foot.p, foot.u, S.knot), foot.n, -16),
      to = at([34 * cos(i * 2.4), 30 + 34 * sin(i * 2.4), -70]),
      part = (a: V3, b: V3, k: number): V3 => [
        a[0] + (b[0] - a[0]) * k,
        a[1] + (b[1] - a[1]) * k,
        a[2] + (b[2] - a[2]) * k,
      ];
    if (v.plant !== null) {
      const k =
          v.plant < 0.1
            ? 0.86 + 0.14 * (1 - v.plant / 0.1)
            : 0.1 + 0.76 * ease(1 - (v.plant - 0.1) / 0.85),
        aim = add(foot.p, foot.u, 2),
        side = 26 * sin(time * 23 + i) * (1 - k),
        end = add(part(to, aim, k), foot.t, side),
        back = unit([to[0] - end[0], to[1] - end[1], to[2] - end[2]]),
        x1 = unit([-back[1], back[0], 0]),
        z1: V3 = [
          x1[1] * back[2] - x1[2] * back[1],
          x1[2] * back[0] - x1[0] * back[2],
          x1[0] * back[1] - x1[1] * back[0],
        ],
        whip = rope(to, end, 0.55, 1.2),
        tip: Mesh = {
          mesh: "thorn",
          model: place(
            add(end, back, 26),
            x1,
            [-back[0], -back[1], -back[2]],
            z1,
            [0.62, 0.3, 0.62],
          ),
          tile: 60,
          dim: 1.8,
          heat: [1, 1, 1, hot],
        };
      if (clear) {
        clear.threat(ease((k - 0.2) / 0.3), whip, tip);
        clear.shade(
          [foot.p],
          200 * (1 - k),
          Heart.ROUSE.r * 1.4,
          ease((k - 0.2) / 0.3),
          foot.u,
        );
      }
      out.push(whip, tip);
      continue;
    }
    const close = abs(Heart.way(v.x, x)) < 470,
      root = (size: number, dim: number) => {
        if (close)
          out.push({
            mesh: "sprout",
            model: place(add(foot.p, foot.n, -14), foot.t, foot.u, foot.n, [
              size,
              size,
              size,
            ]),
            heat: [1, 1, 1, hot],
            tile: 60,
            dim,
          });
      },
      idle = { phase: i * 1.7, sag: -14 + 9 * sin(i * 2.1) };
    // Nothing runs in them any more: they hang slack, and the blow tears some of them off.
    if (tip !== null) {
      const loose = Tip.afloat(tip),
        gone = tip >= Tip.AT.blow && i % 3 === 1,
        sway = {
          phase: i * 1.7 + 0,
          sag: idle.sag + 95 * loose * sin(i * 2.7),
          writhe: 3 + 22 * loose,
          long: 2,
        };
      root(0.8, 0.6);
      if (gone)
        out.push(
          vein(to, part(to, low, 0.18), 0.34, 0.7, sway),
          vein(low, part(low, to, 0.14), 0.34, 0.7, sway),
        );
      else out.push(vein(to, low, 0.34, 0.75, sway));
      continue;
    }
    // It drinks the room: fire climbs all of them at once, first from the far side, and it swells on it.
    if (gulp(f) !== null && v.plant === null) {
      const t = f.change! + Heart.GULP,
        far = (abs(Heart.way(v.x, f.x)) / Heart.ROUND) * 2,
        q = (n: number) => 1 - (t - 0.5 - 0.9 * (1 - far) - n * 0.75) / 1.1,
        all = (n: number) => (q(n) < 1.15 ? q(n) : 9),
        lit = ease(t / 0.5);
      root(0.9, 0.6);
      out.push(
        vein(to, low, 0.34 + 0.22 * ease((t - 0.6) / 1.5), 0.5 + 0.8 * lit, {
          ...idle,
          sag: idle.sag * (1 - ease(t / 2)),
          writhe: 5,
          lumps: [all(0), all(1)],
          swell: 1.5,
          long: 2.4,
          lit,
        }),
      );
      continue;
    }
    if (v.dry) {
      root(0.8, 0.8);
      out.push(
        vein(to, part(to, knot, 0.16), 0.34, 0.4, idle),
        vein(low, add(foot.p, foot.u, 13), 0.4, 0.6, { phase: i }),
      );
      continue;
    }
    if (!v.live) {
      root(0.62, 0.6);
      out.push(
        vein(to, knot, 0.3, 0.5, idle),
        vein(low, knot, 0.28, 0.5, { phase: i }),
      );
      continue;
    }
    const whole = v.grown >= 1,
      k = whole ? 1 : 0.22 + 0.7 * v.grown,
      press = Heart.PHASES[f.phase].press ? 0.1 * Heart.loose(f) : 0,
      runs = whole ? f.pumps.map((p) => p.t / (S.run * Heart.BEAT)) : [],
      near = max(0, ...runs.map((q) => 1 - abs(q - 0.8) / 0.14)),
      back = f.backs.find((o) => o.v === i),
      end = back
        ? knot
        : add(
            part(to, knot, k),
            foot.t,
            whole ? 0 : 16 * sin(time * 3 + i) * (1 - v.grown),
          ),
      swell = 1 + 4 * press;
    root(1 + 0.18 * max(0, ...runs.map((q) => 1 - abs(q - 1) / 0.12)), 0.62);
    out.push(
      vein(
        to,
        end,
        (0.5 + press + 0.09 * f.thump) * (back ? 1 : 0.6 + 0.4 * k),
        1.35,
        {
          ...idle,
          lumps: back
            ? [min(1, back.k / 0.8) * (1 - ease(back.t / Heart.BACK.up))]
            : runs.map((q) => q / 0.8),
          swell: back ? 2 : swell,
          lit: 1,
          writhe: whole ? 3 : 9,
        },
      ),
      vein(
        low,
        add(foot.p, foot.u, whole ? S.knot : 16 + 34 * v.grown),
        0.44 + press,
        1.35,
        {
          phase: i,
          lumps: runs.map((q) => 1 - (q - 0.8) / 0.2),
          swell,
          lit: 1,
        },
      ),
    );
    // The soft place has grown out of it: raw flesh, like its face, and it stretches when a lump is forced through.
    if (whole) {
      const c = add(add(foot.p, foot.u, S.knot), foot.n, -8),
        away = unit([to[0] - c[0], to[1] - c[1], 0]),
        y = unit(add(away, foot.u, 0.9)),
        g = 0.66 + 0.04 * f.thump + 0.1 * press + 0.07 * v.hurt,
        fat = g * (1 + 0.4 * ease(near)),
        shake = v.hurt * 1.6 * sin(time * 80);
      out.push({
        mesh: "tangle",
        model: place(
          add(c, foot.t, shake),
          [y[1], -y[0], 0],
          y,
          [0, 0, 1],
          [fat, g, fat],
        ),
        heat: [1, 1, 1, hot],
        tile: 60,
        dim: 0.62,
      });
    }
  }
  // Everything that holds its face is hard and cold. The face itself is raw flesh, and that is what can be hurt.
  const quick: NonNullable<Mesh["quick"]> = {
    at: change >= 0 || torn ? [] : [[...at([0, 2, 60]), 94 * K * beat]],
    cold: torn ? 0 : 0.8,
    cord: 13,
    red: 1,
  };
  for (const q of out)
    if (q.mesh === "tangle") {
      const M = q.model;
      q.quick = {
        at: [[M[12], M[13], M[14], 46]],
        cold: 0.8,
        cord: 11,
        red: 1,
      };
    } else if (q.mesh === "sprout") q.quick = { ...quick, at: [] };
    else if (q.mesh === "vessel") {
      const lit = q.vein?.lit ?? 0;
      q.quick = {
        ...quick,
        at: [],
        cold: quick.cold * (1 - 0.75 * lit),
        red: 0,
      };
      q.dim = (q.dim ?? 1) * (1 - 0.45 * quick.cold * (1 - lit));
    } else if (q.mesh !== "ball") {
      q.quick = quick;
      /* its own glow would drown the flesh */ if (quick.at.length && q.heat)
        q.heat = [q.heat[0], q.heat[1], q.heat[2], q.heat[3] * 0.14];
    }
  for (const q of out)
    if (q.mesh !== "sprout") q.boss = q.mesh === "vessel" ? 2 : 1;
  const body = out.length;
  // Two arms. Each hand stands where the rules say that it strikes, in his own plane.
  const falls = tip,
    hand = hands(f, x, time),
    adrift = (t: number, side: number): Spot => {
      const k = Tip.afloat(t),
        c = cos(m.roll),
        n = sin(m.roll),
        t2: V3 = [T[0] * c - U[0] * n, T[1] * c - U[1] * n, 0],
        u2: V3 = [U[0] * c + T[0] * n, U[1] * c + T[1] * n, 0],
        h = hand[side > 0 ? 1 : 0].y;
      return {
        t: t2,
        u: u2,
        n: [0, 0, 1],
        p: add(
          add([X, Y, 0], t2, side * (88 + 46 * k)),
          u2,
          -44 + 40 * k * sin(t * 0.9 + side) - h,
        ),
      };
    };
  for (const [i, h] of hand.entries()) {
    const side = i ? 1 : -1,
      q = falls === null ? inside(h.x) : adrift(falls, side),
      c = cos(h.tilt),
      s = sin(h.tilt),
      w = h.wide,
      X1: V3 = [q.t[0] * c + q.u[0] * s, q.t[1] * c + q.u[1] * s, 0],
      Y1: V3 = [q.u[0] * c - q.t[0] * s, q.u[1] * c - q.t[1] * s, 0],
      tip = add(add(q.p, q.u, h.y), q.n, 0),
      p = add(tip, Y1, 78 * w * 1.15),
      wrist = add(add(p, Y1, 330 * w), [0, 0, 1], -430 * w),
      sh = at([side * 62, -4, -40]),
      mid = add(
        add(
          [
            (wrist[0] + sh[0]) / 2,
            (wrist[1] + sh[1]) / 2,
            (wrist[2] + sh[2]) / 2,
          ],
          T,
          side * 25,
        ),
        U,
        29,
      ),
      tight: V3 = [-side * w * (w < 0.15 ? 0.62 : 1), w * 1.15, w];
    const claw: Mesh = {
      mesh: "claw",
      model: place(p, X1, Y1, [0, 0, 1], tight),
      heat: [1, 1, 1, h.keen ? hot * (1 - h.keen) : hot + f.heat[1]],
      tile: 60,
      dim: h.keen ? 1.7 : 1.6,
    };
    if (h.keen && clear) {
      clear.threat(h.keen, claw);
      clear.shade([q.p], h.y, 150 * w, h.keen, q.u);
    }
    out.push(
      claw,
      { ...limb(mid, wrist, 0.065), tile: 60 },
      { ...limb(sh, mid, 0.09), tile: 60 },
    );
  }
  for (const q of out.slice(body)) {
    q.boss = 1;
    if (!q.keen) q.quick = { ...quick, at: [] };
  }
  return out;
}
/** One that lives, see Mesh.vein. lumps: how far along they are, 0 at a to 1 at b. sag: to the side, writhe: how far it winds, both as the picture's units. */
const vein = (
  a: V3,
  b: V3,
  wide: number,
  dim: number,
  o: {
    lumps?: number[];
    /** times as long as they are in the fight */
    long?: number;
    swell?: number;
    sag?: number;
    writhe?: number;
    phase?: number;
    lit?: number;
  } = {},
): Mesh => {
  const long = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    at = (n: number) => 1000 * (o.lumps?.[n] ?? -9);
  return {
    ...rope(a, b, wide, dim),
    vein: {
      lumps: [at(0), at(1)],
      wide: (17000 * (o.long ?? 1)) / max(30, long),
      swell: 0.6 * (o.swell ?? 1),
      sag: (o.sag ?? 0) / wide,
      writhe: (o.writhe ?? 2) / wide,
      phase: o.phase ?? 0,
      lit: o.lit ?? 0,
    },
  };
};
/** A vessel between two points. */
const rope = (a: V3, b: V3, wide: number, dim: number): Mesh => ({
  ...limb(a, b, wide),
  mesh: "vessel",
  tile: 90,
  dim,
});
/** Its blood, on the flat ground, and the light of it. x: his place. show: from the ground to the stage. */
export function bleeding(
  f: Heart.Fight,
  x: number,
  g: Blood,
  l: Light[],
  show: (x: number, y: number) => { x: number; y: number; k: number },
  time: number,
  flick: number,
) {
  const sick = lin(THEMES.giant.blood!),
    home = (v: number) => x + Heart.way(v, x),
    glow = (X: number, y: number, range: number, k: number, air = 0.1) => {
      const q = show(X, y);
      if (l.length < 7 && abs(q.x) < 260)
        l.push({ at: [q.x, q.y, 58], range, color: sick, k, air });
    },
    mouth: [number, number] = [home(f.x), f.y - 27],
    v = f.heat[0];
  if (v > 0.05)
    glow(mouth[0], mouth[1], 70 + 40 * v, 2.2 * v * flick, 0.12 * v);
  const S = Heart.VESSELS,
    near = f.vessels.filter((v) => v.live && abs(Heart.way(v.x, x)) < 430);
  for (const v of near) {
    const X = home(v.x),
      i = f.vessels.indexOf(v),
      whole = v.grown >= 1,
      low = whole && f.pumps.some((p) => p.t / (S.run * Heart.BEAT) > 0.6);
    if (low) glow(X, 8, 60, 1.2);
    if (whole) glow(X, S.knot, 50, 0.06 + 1.2 * v.hurt);
    else if (v.plant === null && v.grown < 0.6) {
      const k = (time * 1.6 + i * 0.3) % 1;
      g.drop(X + 3 * sin(i + time), S.knot * 0.5 * (1 - k * k), 0, -60, 3.5, i);
    }
  }
  for (const a of f.attacks) {
    const u = a.t - a.warn;
    if (a.kind !== "jet" || u < 0) continue;
    const X = home(a.x),
      w = u < a.long ? 1 : 1 - (u - a.long) / 0.3;
    if (abs(X - x) > 480) continue;
    g.stream(mouth[0], mouth[1], X, 0, 13 * w, 0.6, 1);
    g.pool(X - 40, X + 40, -3, (q) =>
      max(0, (15 - abs(q - X) * 0.42) * w + 2 * sin(q * 0.3 - time * 20)),
    );
    glow(X, 30, 110, 2 * w * flick);
  }
  // Before the ribs come through, blood wells up between those plates.
  for (const a of f.attacks)
    if (a.kind === "clench") {
      const c = Heart.clench(a),
        p0 = Math.floor(x / Heart.PLATE);
      if (c)
        for (let i = -5; i <= 5; i++)
          if ((((p0 + i) % 2) + 2) % 2 === c.odd) {
            const p = (p0 + i + 0.5) * Heart.PLATE,
              half = Heart.PLATE / 2;
            g.pool(
              p - half + 2,
              p + half - 2,
              -4,
              (q) => max(0, (4 + 14 * c.out) * (1 - (abs(q - p) / half) ** 3)),
              6,
            );
          }
    }
  for (const w of f.waves) {
    const X = home(w.x),
      k = min(1, w.t * 8) * min(1, (Heart.WAVE.life - w.t) * 4);
    if (abs(X - x) > 460) continue;
    g.wave(X - w.dir * 5, -3, 14, 23 * k, w.dir, w.dir + 3);
    if (abs(X - x) < 240) glow(X, 10, 70, 1.5 * k * flick);
  }
  for (const [i, s] of f.souls.entries()) {
    const [a, b] = Heart.ground(s.X, s.Y),
      t = Heart.facing(a),
      c = cos(t),
      n = sin(t),
      grow = min(1, 0.4 + s.t * 5);
    g.soul(
      home(a),
      b,
      -n * s.vx + c * s.vy,
      -c * s.vx - n * s.vy,
      8.5 * grow,
      i,
    );
  }
  // It chokes on its own fire, and throws it up. All of it flies up and away from him, so it can't hurt.
  if (f.choke > 0) {
    const u = (1 - f.choke) / 0.9,
      [mx, my] = Heart.ground(...Heart.onFace(f, 0, Heart.FACE.mouth.y));
    for (let i = 0; i < 22; i++) {
      const late = (i % 5) * 0.045,
        t = u - late;
      if (t < 0) continue;
      const a = (((i * 0.618) % 1) - 0.5) * 2.1,
        q = 250 + 130 * ((i * 0.37) % 1),
        vx = q * sin(a),
        vy = q * cos(a) + 60;
      g.drop(home(mx) + vx * t, my + vy * t, vx, vy, 7 - 2 * (i % 2), 900 + i);
    }
    glow(home(mx), my, 150, 1.6 * f.choke ** 2);
  }
  for (const q of f.drops) g.drop(home(q.x), q.y, q.vx, q.vy, 6, q.id);
  for (const s of f.flames) {
    const [a, b] = Heart.ground(s.X, s.Y),
      X = home(a);
    if (abs(X - x) > 520) continue;
    const t = Heart.facing(a),
      c = cos(t),
      n = sin(t);
    g.drop(X, b, -n * s.vx + c * s.vy, -c * s.vx - n * s.vy, 6.5, s.id);
  }
}
/** The light in there: its face from below, a cold rim from above, and a little of its violet everywhere. */
export function glowing(cam: Camera, f: Heart.Fight | null, torn = 0): Light[] {
  const tip = Tip.at(f),
    out = f
      ? f.phase > 1
        ? 1
        : tip !== null
          ? ease((tip - Tip.AT.blow) / 0.2)
          : 0
      : 0;
  const at: V3 = f ? ([...Heart.plane(f.x, f.y), 60] as V3) : [0, 0, 60],
    p = cam.see(at),
    mad = f ? f.phase / 2 : 0,
    live = f ? Heart.awake(f) * (tip === null ? 1 : 1 - Tip.limp(tip)) : 0.25;
  return [
    {
      at: [p.x, p.y - 30, 100],
      range: max(60, 230 * p.k * (1 + 0.1 * (f?.thump ?? 0))),
      color: lin("#ffe2c8"),
      k:
        (0.8 + 0.7 * (f?.thump ?? 0) + 0.25 * mad + 2 * (f?.choke ?? 0)) *
          live +
        5 * torn,
      air: 0.05 + 0.1 * (f?.thump ?? 0) + torn * 0.5,
    },
    /* Through the torn wall: the black sun. */ out
      ? {
          at: [-190, 215, 70],
          range: 460,
          color: lin("#ff8450"),
          k: 1.2 + 1.5 * out,
          air: 0.02,
        }
      : {
          at: [-170, 230, 110],
          range: 420,
          color: lin("#8f7bff"),
          k: 1.7,
          air: 0.0001,
        },
    {
      at: [0, 24, 105],
      range: 210,
      color: lin("#f2d2c0"),
      k: 1.3,
      air: 0.0001,
    },
    {
      at: [190, -10, 90],
      range: 330,
      color: lin(mad > 0.9 ? "#ff2f2a" : "#a23cff"),
      k: f && !torn ? 0.7 : 1.4,
      air: 0.0001,
    },
  ];
}
/** Once the giant has fallen, the black sun shines in through the torn wall and throws hard shadows. win: where it stands in the picture. */
export function sunlit(
  f: Heart.Fight,
  out: Blaze[],
  win: { x: number; y: number },
  close: number,
) {
  const tip = Tip.at(f),
    k = f.phase > 1 ? 1 : tip !== null ? ease((tip - Tip.AT.blow) / 0.25) : 0;
  if (k > 0 && abs(win.x) < 400)
    out.push({
      x: win.x,
      y: win.y,
      z: 60,
      reach: 330,
      wide: 20,
      color: lin("#ff8450"),
      k: (1.3 + 1.1 * (1 - close)) * k,
    });
}
/** What burns in there and throws its light on the ribs: the heart, harder with every beat, its mouth as it fills, its blood where it lands and runs. The light is paler than the blood, and round each of them it stays dark, so that the blood stands out. */
export function burning(
  f: Heart.Fight,
  x: number,
  out: Blaze[],
  show: (x: number, y: number) => { x: number; y: number; k: number },
  flick: number,
) {
  const warm = lin("#ff9c68"),
    home = (v: number) => x + Heart.way(v, x),
    put = (
      X: number,
      y: number,
      z: number,
      reach: number,
      wide: number,
      k: number,
    ) => {
      const q = show(X, y);
      if (k > 0.02 && q.k > 0.1 && abs(q.x) < 300)
        out.push({
          x: q.x,
          y: q.y,
          z,
          reach: reach * q.k,
          wide: wide * q.k,
          color: warm,
          k,
        });
    };
  const live = Heart.awake(f),
    v = f.heat[0];
  put(
    home(f.x),
    f.y + 6,
    30,
    420,
    62,
    (1.9 + 1.5 * f.thump + 0.4 * f.phase + 2 * f.choke) * live,
  );
  if (v > 0.05) put(home(f.x), f.y - 27, 80, 260, 16, 2.4 * v * flick);
  for (const a of f.attacks) {
    const u = a.t - a.warn;
    if (a.kind === "jet" && u >= 0)
      put(
        home(a.x),
        16,
        50,
        270,
        30,
        3 * (u < a.long ? 1 : max(0, 1 - (u - a.long) / 0.3)) * flick,
      );
  }
  for (const w of f.waves)
    put(
      home(w.x),
      12,
      50,
      190,
      20,
      1.7 *
        min(1, w.t * 8) *
        max(0, min(1, (Heart.WAVE.life - w.t) * 4)) *
        flick,
    );
}
