// The hero's frames, made by tools/hero. The bundler rewrites the path, so the game runs from any folder.
import data from '../../assets/hero/hero.json';
import url from '../../assets/hero/hero.webp?url';
import round from '../../assets/hero/round.json';
import roundUrl from '../../assets/hero/round.webp?url';
import type { Sheet } from '../../engine/renderer/Sprites';
export const HERO: Sheet = { ...data, url };
/** Him from all sides, for the moment in which time stands still (game/swarm/slow.ts). Fetched only in act 3. */
export const ROUNDS: Sheet = { ...round, url: roundUrl };
