// The heart's second change. It has drunk the giant empty, its third beat never comes, and the giant that stands outside goes limp and falls with him inside. Only looks: nothing can hurt him meanwhile.
// Two beats, silence, the chamber leans, and for three seconds nothing weighs anything. Then one blow: he stands on what was the ceiling, the wall is torn open to the sky, and the blow has split the skull of the heart.
import type { Mesh } from "../../engine/renderer/Deep";
import { ease } from "../combat";
import { place } from "./giant";
import { CHEST } from "./shape";
import * as Heart from "./Heart";
import { add, mixShot, unit, type Shot, type Spot, type V3 } from "./space";
const { sin, cos, PI, max, min, exp, floor, round } = Math,
  { R } = CHEST;
/** Seconds after the last hit. beats: the last two; lean: the giant goes limp; loose: nothing holds him any more; blow: it has fallen; wakes: its eyes open again, upside down; rights: it turns its face up; end: the last phase. */
export const AT = {
  beats: [0.12, 1.15],
  lean: 2.5,
  loose: 3.3,
  blow: 6.5,
  wakes: 8.1,
  rights: 8.5,
  end: 9.5,
};
const hash = (i: number, k: number) => {
  const v = sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - floor(v);
};
/** Seconds since this change began, or null. */
export const at = (f: Heart.Fight | null) =>
  f && f.phase === 1 && f.change !== null ? f.change : null;
/** How far he has come, 0 on the floor he leaves and 1 on the ceiling: he drifts, and the end goes fast. */
export const drift = (t: number) => {
  const u = max(0, t - AT.loose),
    long = AT.blow - AT.loose,
    fall = max(0, (t - AT.blow + 0.55) / 0.55);
  return t >= AT.blow ? 1 : 0.6 * ease(u / long) + 0.4 * fall * fall;
};
/** How far the chamber has turned round him, 0..1. */
export const turned = (t: number) =>
  0.1 * ease((t - AT.lean) / 0.9) +
  0.9 * ease((t - AT.loose) / (AT.blow - AT.loose));
/** How dead the heart is, 0..1. */
export const limp = (t: number) =>
  ease((t - AT.beats[1] - 0.35) / 0.9) * (1 - ease((t - AT.wakes) / 0.25));
/** How much is weightless, 0..1. */
export const afloat = (t: number) =>
  ease((t - AT.lean) / 1) * (1 - ease((t - AT.blow) / 0.12));
const shot = (half: number, x = 0, y = 0): Shot => ({
  half,
  x,
  y,
  yaw: 0,
  pitch: 0,
  roll: 0,
});
/** from: his x on the floor he leaves. close: the picture of the fight. */
export function course(
  from: number,
  t: number,
  close: Shot,
  still: boolean,
): { spot: Spot; shot: Shot } {
  const a = Heart.facing(from),
    k = drift(t),
    L = R - 2 * R * k,
    up = a + PI + PI * turned(t),
    aside = 120 * sin(PI * k) ** 2,
    // Across the way he goes, so that he passes its face and not through it.
    p: V3 = [
      cos(a) * L - sin(a) * aside,
      sin(a) * L + cos(a) * aside,
      30 * sin(PI * k),
    ];
  let s = mixShot(close, shot(104, 0, 92), ease((t - 0.2) / 1.6));
  s = mixShot(s, shot(430, 0, 190), ease((t - AT.lean) / 1.5));
  s = mixShot(s, shot(still ? 430 : 150, 62, 14), ease((t - 4) / 1.2));
  s = mixShot(s, shot(330, 0, 60), ease((t - AT.blow + 0.8) / 0.75));
  s = mixShot(s, shot(470, 0, 330), ease((t - AT.blow - 0.25) / 1.1));
  s = mixShot(s, close, ease((t - AT.wakes + 0.25) / 1.2));
  return {
    spot: {
      p,
      t: [sin(up), -cos(up), 0],
      u: [cos(up), sin(up), 0],
      n: [0, 0, 1],
    },
    shot: s,
  };
}
/** He turns once, slowly, and lands on his feet. */
export const tumble = (t: number, still: boolean) =>
  still ? 0 : -2 * PI * ease((t - AT.loose) / (AT.blow - AT.loose - 0.1));
/** Where the heart is, measured from the floor he left: it comes loose to the middle, falls with everything else, and is caught by its own vessels, upside down. */
export function hang(t: number): number {
  const u = t - AT.blow,
    from = Heart.FACE.high,
    mid = R + 20,
    low = 2 * R - 205;
  if (u < 0)
    return (
      from +
      (mid - from) * ease((t - AT.lean - 0.2) / 3) +
      90 * max(0, (u + 0.5) / 0.5) ** 2
    );
  return (
    low +
    62 * exp(-u * 2.6) * sin(u * 11) -
    (low - mid - 90) * exp(-u * 16) +
    48 * ease((t - AT.rights) / 0.8)
  );
}
/** How its head is turned: it hangs the way the room did, and rights itself at the end. */
export const roll = (t: number) =>
  0.5 * sin(t * 0.8) * afloat(t) * 0.5 +
  0.22 *
    exp(-max(0, t - AT.blow) * 1.3) *
    sin((t - AT.blow) * 7) *
    +(t > AT.blow) +
  PI * ease((t - AT.rights) / 0.7);
/** The blood that lay on the floor and ran in its vessels. Dark and wet, because none of it can hurt him. from: his x on the floor he left. */
export function blood(from: number, t: number): Mesh[] {
  const out: Mesh[] = [];
  if (t < AT.lean) return out;
  const a = Heart.facing(from),
    down: V3 = [-cos(a), -sin(a), 0],
    fall = max(0, t - AT.blow + 0.3);
  for (let i = 0; i < 130; i++) {
    const h = (k: number) => hash(i + 1, k),
      big = i % 13 === 0,
      born = AT.lean + 0.25 + 1.5 * h(1) ** 1.5,
      u = t - born;
    if (u < 0) continue;
    const g = a + (h(2) - 0.5) * 2.3,
      rise =
        14 +
        (150 + 820 * h(3)) *
          (1 - exp(-u * (0.22 + 0.3 * h(4)))) *
          ease(u / 0.9),
      side = 26 * sin(u * (0.5 + h(5)) + i),
      L = R - rise,
      z = big ? -60 - 260 * h(6) : 120 - 420 * h(6);
    let p: V3 = [
      cos(g) * L - sin(g) * side,
      sin(g) * L + cos(g) * side,
      z * ease(u / 1.4),
    ];
    p = add(p, down, 1500 * fall * fall);
    if (Math.hypot(p[0], p[1]) > R + 10 && fall > 0) continue;
    const size =
        (big ? 0.62 + 0.5 * h(7) : 0.07 + 0.3 * h(7) ** 2) * ease(u / 0.5),
      wob = 0.16 * sin(u * (3.2 - 1.6 * h(8)) + i) * exp(-u * 0.25),
      pull = 1 + 0.9 * ease(1 - u / 0.8) + 0.8 * min(1, fall * 3),
      b = g + PI / 2 + (1 - ease(u / 0.6)) * 0 + u * 0.3 * (h(9) - 0.5),
      X: V3 = [cos(b), sin(b), 0],
      Y: V3 = [-sin(b), cos(b), 0];
    out.push({
      mesh: "gout",
      model: place(
        p,
        X,
        Y,
        [0, 0, 1],
        [size * (1 + wob), size * pull * (1 - wob), size],
      ),
      tile: 60,
      dim: 2,
    });
  }
  return out;
}
/** What broke off: teeth and ribs of the chamber that float with him. */
export function bones(from: number, t: number): Mesh[] {
  const out: Mesh[] = [];
  if (t < AT.lean) return out;
  const a = Heart.facing(from),
    fall = max(0, t - AT.blow + 0.25);
  for (let i = 0; i < 26; i++) {
    const h = (k: number) => hash(i + 101, k),
      u = t - AT.lean - 0.3 - 1.1 * h(1);
    if (u < 0) continue;
    const g = a + (h(2) - 0.5) * 2.6,
      L = R + 6 - (110 + 760 * h(3)) * (1 - exp(-u * 0.34)) * ease(u / 0.8),
      p = add(
        [cos(g) * L, sin(g) * L, 90 - 330 * h(4)],
        [-cos(a), -sin(a), 0],
        1500 * fall * fall,
      );
    if (Math.hypot(p[0], p[1]) > R + 14 && fall > 0) continue;
    const b = h(5) * 6.3 + u * (h(6) - 0.5) * 1.6,
      c = h(7) * 6.3 + u * (h(8) - 0.5) * 1.3,
      X: V3 = [cos(b), sin(b), 0],
      Y: V3 = [-sin(b) * cos(c), cos(b) * cos(c), sin(c)],
      Z: V3 = [sin(b) * sin(c), -cos(b) * sin(c), cos(c)],
      size = 0.3 + 0.5 * h(9);
    out.push({
      mesh: i % 3 ? "thorn" : "cage",
      model: place(p, X, Y, Z, [size, size, size]),
      tile: 60,
      dim: 0.75,
    });
  }
  return out;
}
/** Whether this twelfth of the chamber is torn open, once the giant has fallen. onto: the x he landed at. */
export const open = (i: number, onto: number) =>
  (((i - first(onto)) % 3) + 3) % 3 === 0;
const first = (onto: number) =>
  round((Heart.facing(onto) + PI / 2) / (PI / 6)) + 1;
/** Where the black sun stands: behind the hole nearest to where he landed. As long as the picture stands back it follows that hole; in the fight it stays where it is. */
export function sun(f: Heart.Fight, onto: number, eye: V3): V3 {
  const g = (first(onto) * PI) / 6 - PI / 2,
    a = Heart.facing(onto),
    from: V3 = f.phase > 1 ? [cos(a) * (R - 84), sin(a) * (R - 84), 292] : eye;
  return unit([cos(g) * 435 - from[0], sin(g) * 435 - from[1], -475 - from[2]]);
}
/** How far its parts have been knocked out of place: outwards, towards the camera, and turned. */
export const knocked = (i: number): [number, number, number] => [
  16 * hash(i, 31),
  -34 * hash(i, 32),
  0.05 * (hash(i, 33) - 0.5),
];
