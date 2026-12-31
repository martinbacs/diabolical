// The room in the dark: where things are. x along the road, y above it. One new thing at a time, from left to right.
/** Ground that is always there: from, to, height. In steps of 40, because its meshes are that long. */ export const SOLID: [number, number, number][] = [[-200, 80, 0], [320, 440, 0], [740, 1000, 96], [1320, 1480, 96], [1920, 2080, 96], [2320, 2640, 96]];
/** How a wave behaves once light has found it. stone: heavy, stays for good. brief: stays a while. held: so light that it only exists while it is being hit. */ export type Kind = 'stone' | 'brief' | 'held';
/** What could be ground: middle, half width, height, kind. knot: it can only be settled there, not where he will stand; a string shows the way. */
export interface Place { x: number; w: number; y: number; kind: Kind; knot?: true }
export const PLACES: Place[] = [{ x: 200, w: 42, y: 0, kind: 'stone' }, { x: 530, w: 30, y: 34, kind: 'brief' }, { x: 640, w: 30, y: 70, kind: 'brief' }, { x: 1160, w: 74, y: 96, kind: 'stone', knot: true }, ...Array.from({ length: 6 }, (_, i): Place => ({ x: 1480 + (i + .5) * 440 / 6, w: 440 / 12, y: 96, kind: 'held' }))];
/** Thorns that are waves too. Nothing touches him until light touches them. */ export const THORNS = [{ x: 585, y: 114, r: 15 }];
/** The great thorn, tied to the bridge: it is there exactly as long as the bridge is. home: where it waits; from there it rolls towards the light. */ export const WHEEL = { home: 1364, y: 125, r: 27, speed: { normal: 96, hard: 104, nightmare: 112 }, end: 1896 }, BRIDGE = { a: 1480, b: 1920 };
/** The bowl that a pair of stone hands holds up to the hole. Light from below never gets in. x, y: the middle of its bottom, half its width, height of its rim. */ export const BOWL = { x: 870, y: 188, w: 36, high: 28 };
/** pull: how much it bends light. draw: how much it lifts him; only the great one is strong enough. */
export interface Hole { x: number; y: number; r: number; reach: number; pull: number; draw: number }
export const HOLES: Hole[] = [{ x: 870, y: 261, r: 12, reach: 170, pull: 8e4, draw: 0 }, { x: 2200, y: 300, r: 20, reach: 210, pull: 1e5, draw: 9e4 }];
/** Seconds until a wave is a wave again after the last hit. */ export const KEEP = { brief: { normal: 2.7, hard: 2.4, nightmare: 2.1 }, held: { normal: .75, hard: .68, nightmare: .62 }, thorn: 2.2 };
/** Where he comes back after dying: one before every new thing. */ export const CHECKPOINTS = [-60, 350, 780, 1350, 1960, 2400]; export const NAMES = ['Dark: the first light', 'Dark: what fades', 'Dark: round the hole', 'Dark: the bridge', 'Dark: the great hole'];
/** Past here the room is done. */ export const END = 2500;
