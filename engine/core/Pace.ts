// How many fixed steps of 1/60 s the world owes for the time since the last picture.
export const STEP = 1 / 60;
/** Screens that fit the steps: how many steps one of their pictures is worth, and how far off its time may be reported, in ms. */
const FITS = [
  [2, 1],
  [1, 1],
  [0.5, 0.7],
  [0.25, 0.2],
];
/**
 * A 60 Hz screen reports its pictures as 16.6 or 16.7 ms apart, never as the exact 16.667. Added up as they come, every now
 * and then a picture gets no step and the next one two, and the motion stutters. So a time that is almost a whole picture
 * counts as exactly that. What this rounds away is kept and paid back a whole step at a time, so the game's clock stays true.
 */
export class Pace {
  private debt = 0;
  private off = 0;
  /** ms: since the last picture. speed: 1 is real time. */
  steps(ms: number, speed = 1): number {
    let time = ms / 1000;
    const fit = FITS.find(([n, slack]) => Math.abs(ms - n * STEP * 1000) <= slack);
    if (fit) {
      this.off += time - fit[0] * STEP;
      time = fit[0] * STEP;
    }
    if (Math.abs(this.off) >= STEP) {
      time += this.off;
      this.off = 0;
    }
    // After a long wait it does not try to catch up with more than six steps.
    this.debt = Math.min(this.debt + time * speed, STEP * 6);
    const n = Math.max(0, Math.floor(this.debt / STEP + 1e-6));
    this.debt -= n * STEP;
    return n;
  }
  /** Owes nothing. */
  clear() {
    this.debt = 0;
  }
}
