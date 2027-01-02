// How much life he gets back, and where he goes on from after dying. All of it is here, so that it can be changed in one place.
// The rule: every boss begins with full hearts, and nothing comes back when it changes form. Whoever dies goes on from the form he died in, with full hearts. On the way there, passing a checkpoint gives nothing back; only the few places in MENDS do.
// Dying always gives full hearts, at the last place that was kept. How many hearts there are: `lives` in combat.ts.
/** Which of the places he can start from (CHECKPOINTS of each zone) are kept when he passes them. Admin mode and the Levels screen still reach all of them.
 * Meant to be 15 to 50 seconds apart: dying costs something, but never more than one real stretch. */
export const KEPT = {
  /** After the first fights, after the ambush, before the furnace. */
  procession: [2, 4, 6],
  /** After the great look back and where it raises its arm, so that neither is shown twice, and before the hand that chases. */
  arm: [1, 2, 3],
  /** Seconds into the fall down the throat: where a place begins, and from when on it is kept. */
  throat: [{ from: 18.4, back: 17.9 }],
};
/** Hearts he gets back for what he has just lived through. */
export const MENDS = {
  /** Act 1: the ambush is beaten. */
  ambush: 1,
  /** Act 3: he has lived through the pasture. By the part that begins then. */
  parts: { 2: 1 } as Partial<Record<number, number>>,
};
/** His hearts after getting `n` back. */
export const mend = (w: { health: number; max: number }, n = 0) => Math.max(w.health, Math.min(w.max, w.health + n));
/** Where the fall goes on after a death at t. */
export const caught = (t: number) => KEPT.throat.filter(q => t > q.from).at(-1)?.back ?? 0;
