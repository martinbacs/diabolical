// Where music is, in plain numbers, so it can be tested without a sound card.
export interface Section {
  name: string;
  from: number;
  to: number;
}
/** Seconds into the song, for music that began `elapsed` seconds ago at `offset` and repeats from `a` to `b`. */
export const position = (elapsed: number, offset: number, a: number, b: number) => {
  const p = offset + elapsed;
  return p < b ? p : a + ((p - a) % (b - a));
};
/** The next bar line, at least `lead` seconds from now. Every loop is a whole number of bars, so bars never drift. */
export const nextBar = (now: number, began: number, bar: number, lead = 0.06) =>
  began + Math.max(0, Math.ceil((now + lead - began) / bar - 1e-6)) * bar;
/** Decoders put a different sliver of silence before the same file. The render hides one tick near the start; this finds it. */
export function findTick(data: Float32Array, rate: number, within = 0.2): number {
  let at = 0,
    top = 0;
  for (let i = 0; i < Math.min(data.length, within * rate); i++) {
    const v = Math.abs(data[i]);
    if (v > top) {
      top = v;
      at = i;
    }
  }
  return at / rate;
}
/** Left to right, and how much quieter something off the screen is. */
export function place(x: number, centre: number, half: number) {
  const d = (x - centre) / half,
    over = Math.max(0, Math.abs(d) - 1);
  return { pan: Math.max(-1, Math.min(1, d)) * 0.7, gain: 1 / (1 + 4 * over * over) };
}
