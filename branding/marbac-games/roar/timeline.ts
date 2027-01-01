// What happens when. Everything on screen is worked out from the time alone, so any moment can be drawn on its own,
// and the picture and the sound share one list of cues.
export const CUES = {
  /** The shape comes out of the dark. */
  rise: 0.4,
  /** The eyes light up. */
  eyes: 1.35,
  /** It starts to breathe in. */
  inhale: 2.15,
  /** Everything stops. */
  hold: 3.95,
  /** The mighty roar. */
  squeak: 4.3,
  /** Did anybody hear that? */
  left: 4.95,
  right: 5.4,
  front: 5.85,
  /** The jaw slams and the name lands. */
  slam: 6.2,
  /** GAMES turns up late, and crooked. */
  games: 6.75,
  /** It looks down, and GAMES corrects itself. */
  glare: 7.05,
  fix: 7.35,
  fade: 7.95,
  end: 8.4,
};
export type Cues = typeof CUES;
export const CAPTIONS: { from: keyof Cues; to: keyof Cues; text: string }[] = [
  { from: 'inhale', to: 'hold', text: '[ANCIENT EVIL INHALES]' },
  { from: 'squeak', to: 'front', text: '[squeak]' },
];
const { sin, exp, min, max, abs } = Math,
  sat = (x: number) => max(0, min(1, x)),
  ramp = (t: number, a: number, b: number) => {
    const x = sat((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const hit = (t: number, at: number, fall: number) => (t < at ? 0 : exp(-(t - at) / fall));
export type V4 = [number, number, number, number];
export interface Frame {
  head: V4;
  jaw: V4;
  name: V4;
  games: V4;
  look: [number, number];
  puff: [number, number, number];
  shake: [number, number];
  lit: number;
  eyes: number;
  lid: number;
  suck: number;
  glow: number;
  boom: number;
  nameOn: number;
  gamesOn: number;
  dim: number;
  ca: number;
}

/** The picture at one moment. `calm` leaves out shaking and flashing, for people who asked their system for less motion. */
export function frame(t: number, c: Cues = CUES, calm = false): Frame {
  const breath = sat((t - c.inhale) / (c.hold - c.inhale)),
    rise = ramp(t, c.rise, c.inhale),
    shut = ramp(t, c.slam - 0.09, c.slam),
    inhaling = t >= c.inhale && t < c.hold,
    boom = hit(t, c.slam, 0.16),
    sq = hit(t, c.squeak, 0.1);
  // The mouth: wide open for the roar, twitches with the squeak, stays embarrassingly ajar, then slams.
  const wide = breath * breath * (3 - 2 * breath),
    sag = ramp(t, c.squeak + 0.12, c.left),
    open = (wide * 0.92 - sag * 0.5 + sq * 0.1 * sin((t - c.squeak) * 70)) * (1 - shut);
  const back = ramp(t, c.slam - 0.12, c.slam),
    near = 1 + 0.16 * wide - 0.1 * sag,
    S = (56 + 12 * rise) * near * (1 - back) + 42 * back;
  const tremble = calm || !inhaling ? 0 : breath * breath * 1.3,
    bob = sin(t * 1.3) * 1.2,
    x = sin(t * 91) * tremble,
    glare = ramp(t, c.glare, c.glare + 0.12);
  const y = (-14 + 14 * rise + wide * 14 + bob) * (1 - back) + 49 * back + (calm ? 0 : -boom * 6),
    tilt =
      sin(t * 0.8) * 0.015 * (1 - back) -
      breath * 0.035 * (1 - sag) +
      (calm ? 0 : sq * 0.05 * sin((t - c.squeak) * 60));
  // The eyes: left, right, a blink, front. Later, down at GAMES.
  const lx =
      -0.11 * ramp(t, c.left, c.left + 0.07) +
      0.22 * ramp(t, c.right, c.right + 0.07) -
      0.11 * ramp(t, c.front, c.front + 0.07),
    blink = (a: number) => 1 - exp(-(((t - a) / 0.045) ** 2));
  const fixed = ramp(t, c.fix, c.fix + 0.1),
    wob = t > c.games ? sin((t - c.games) * 38) * exp(-(t - c.games) * 9) : 0,
    drop = sat((t - (c.games - 0.16)) / 0.16);
  const k = calm ? 0 : 1,
    amp = (boom * 0.02 + hit(t, c.games, 0.05) * 0.004) * k;
  return {
    head: [x, y, S, tilt],
    jaw: [x, y - (0.24 + open) * S, S, tilt * 1.4],
    name: [0, -58, 37 * (1 + 5 * (1 - ramp(t, c.slam - 0.1, c.slam))), 0],
    games: [
      0,
      -112 + 150 * (1 - drop * drop),
      15,
      (-0.13 + wob * 0.12) * (1 - fixed) + (t > c.fix ? sin((t - c.fix) * 45) * exp(-(t - c.fix) * 14) * 0.03 : 0),
    ],
    look: [lx, -0.07 * glare * (1 - ramp(t, c.fix + 0.2, c.fix + 0.3)) + 0.03 * wide * (1 - sag)],
    puff: [x, y - S * 1.15 - (t - c.squeak) * 14, t < c.squeak ? 0 : max(0, 1 - (t - c.squeak) / 1.1)],
    shake: [sin(t * 131) * amp, sin(t * 113 + 1) * amp],
    lit: rise * (0.6 + 0.4 * wide) + 0.3 * shut,
    eyes: ramp(t, c.eyes, c.eyes + 0.25) * (0.8 + 0.5 * wide * (1 - sag)),
    lid: (1 + 0.35 * hit(t, c.squeak, 0.3)) * blink(c.front - 0.12) * blink(c.slam - 0.02 + 0.32) * (1 - 0.55 * glare),
    suck: inhaling ? min(1, breath * 2.2) : 0,
    glow: wide * (1 - sag) * (1 - shut),
    boom: boom * (calm ? 0.15 : 1),
    nameOn: t >= c.slam - 0.1 ? 1 : 0,
    gamesOn: t >= c.games - 0.16 ? 1 : 0,
    dim: 1 - ramp(t, c.fade, c.end - 0.08),
    ca: 0.004 + (inhaling ? breath * 0.012 : 0) * k + boom * 0.05 * k + abs(sq) * 0.004,
  };
}
