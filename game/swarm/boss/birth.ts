// How it comes into the world: through the slit of the great eye. Its legs come first, one, then the other, and grip the rim; each pair pulls it further apart; then all of it bursts out at once, rears up and comes down.
// Everything here is a function of u: seconds since the eye has given it over. Nothing of it hurts.
const { max, min, exp, sin, PI } = Math;
export const BIRTH = {
  /** When each foot slams down; the last pair only when it is out. */
  hits: [0.34, 0.98, 1.14, 1.72, 0.68, 1.04, 1.2, 1.78],
  /** So long a leg is on its way. */
  reach: [0.46, 0.36, 0.32, 0.3],
  out: 1.42,
  /** down on the floor again */
  lands: 1.86,
  /** it has screamed */
  stands: 2.8,
  /** The slit: how far it can be torn to either side, and how long it is to either end. */
  half: 40,
  long: 78,
};
/** Where each foot holds the rim: along the slit. */
export const HOLDS = [46, 10, -26, -54];
/** After a foot has gripped, it pulls. */
const PULLS: [number, number][] = [
  [0.4, 0.09],
  [0.74, 0.17],
  [1.04, 0.12],
  [1.2, 0.14],
];
/** 0..1: how far the slit is torn open. It goes in jerks, and then all at once. */
export function torn(u: number) {
  if (u <= 0) return 0;
  let q = 0.04 * min(1, u * 5);
  for (const [at, k] of PULLS) if (u > at) q += k * (1 - exp(-(u - at) * 11));
  if (u > BIRTH.out) {
    const v = u - BIRTH.out;
    q += (1 - q) * (1 - exp(-v * 16));
  }
  return min(1, q);
}
/** How strongly a foot holds the rim. */
export const grip = (i: number, u: number) => (u < BIRTH.hits[i] ? 0 : max(0, 1 - max(0, u - BIRTH.out) * 5));
const ease = (k: number) => {
  const q = max(0, min(1, k));
  return q * q * (3 - 2 * q);
};
/** How high its body is over the floor, how far its front is up, how wide its jaws are. */
export function heave(u: number) {
  const B = BIRTH,
    pull = PULLS.reduce(
      (q, [at, k]) =>
        q + (u > at ? k * 95 * (1 - exp(-(u - at) * 9)) - 9 * exp(-(u - at) * 7) * min(1, (u - at) * 30) : 0),
      0,
    ),
    deep = -112 + pull + ease(u / 0.4) * 10;
  if (u < B.out) return { y: deep, tilt: 0.5 * ease(u / 1), gape: 0.35 * ease((u - 0.7) / 0.5), strain: ease(u / 0.3) };
  const v = (u - B.out) / (B.lands - B.out),
    from = -112 + 10 + PULLS.reduce((q, [, k]) => q + k * 95, 0);
  if (v < 1) {
    const k = min(1, v / 0.55);
    return {
      y: v < 0.55 ? from + (62 - from) * (1 - (1 - k) ** 2) : 62 * (1 - ((v - 0.55) / 0.45) ** 2),
      tilt: 0.5 + 0.35 * sin(v * PI),
      gape: 1,
      strain: 0,
    };
  }
  const w = u - B.lands;
  return {
    y: 0,
    tilt: 0.42 * ease(w / 0.18) * (1 - ease((w - 0.55) / 0.35)),
    gape: 1 - 0.85 * ease((w - 0.6) / 0.3),
    strain: 0,
    low: exp(-w * 9),
  };
}
