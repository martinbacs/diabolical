// The hero's frames, made by tools/hero. The bundler rewrites the path, so the game runs from any folder.
import data from '../../assets/hero/hero.json';
import url from '../../assets/hero/hero.webp?url';
import type { Sheet } from '../../engine/renderer/Sprites';
export const HERO: Sheet = { ...data, url };
