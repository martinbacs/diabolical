// What admin mode may change in a run. A run that nobody cheats in reads FAIR and plays exactly as designed.
export interface Cheats {
  /** Attacks land and are counted, but take no health and don't throw him. */ immune: boolean; /** How much one shot takes. */ power: number; /** Never out of stamina. */ breath: boolean;
  /** Told about every hit, also when he is not immune. */ struck?: (what: string, x: number, y: number) => void;
}
export const FAIR: Readonly<Cheats> = Object.freeze({ immune: false, power: 1, breath: false });
