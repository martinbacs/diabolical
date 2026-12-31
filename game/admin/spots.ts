// Every place admin mode can start from, in the order they are played.
import type { Level } from '../combat'; import { Run } from '../Run'; import { Colossus } from '../colossus/Colossus'; import { PHASES as SAINT } from '../bosses/SaintFight'; import { PHASES as GIANT } from '../colossus/CrownFight'; import { PHASES as HEART } from '../colossus/Heart';
export interface Spot { name: string; second: boolean; start: (level: Level) => Run | Colossus }
const one = (name: string, from: ConstructorParameters<typeof Run>[1]): Spot => ({ name, second: false, start: l => new Run(l, from) }), two = (name: string, from: ConstructorParameters<typeof Colossus>[1]): Spot => ({ name, second: true, start: l => new Colossus(l, from) });
export const SPOTS: Spot[] = [
  ...['Start of the road', 'The flock pit', 'The ambush', 'The bridge', 'The hand before the gate'].map((n, checkpoint) => one(n, { checkpoint })), ...SAINT.map((p, phase) => one(`Saint ${phase + 1}: ${p.name}`, { saint: true, phase })),
  ...['The palm and the pan out', 'The slaps', 'The arm rises', 'The hand that chases'].map((n, checkpoint) => two(n, { checkpoint })), ...GIANT.map((p, crown) => two(`Head ${crown + 1}: ${p.name}`, { crown })), two('Down the throat', { fall: true }), ...HEART.map((p, heart) => two(`Heart ${heart + 1}: ${p.name}`, { heart })), two('It bursts', { blast: true }), two('The black sun', { sun: 0 }), two('The black sun, half way', { sun: 10.9 }),
];
