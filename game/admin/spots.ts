// Every place admin mode can start from, in the order they are played.
import type { Level } from '../combat';
import { Run } from '../Run';
import { Colossus } from '../colossus/Colossus';
import { Unseen } from '../gaze/Unseen';
import { Swarm } from '../swarm/Swarm';
import { PARTS } from '../swarm/Horde';
import { PHASES as SPIDER } from '../swarm/boss/Spider';
import { CHECKPOINTS, WATCH } from '../gaze/shape';
import { PHASES as SAINT } from '../bosses/SaintFight';
import { PHASES as GIANT, TRIAL } from '../colossus/CrownFight';
import { PHASES as HEART } from '../colossus/Heart';
import { CHECKPOINTS as ROAD } from '../colossus/Climb';
/** The zones by number. The start screen has its own order: see PLACES in main.ts. */
export const ZONES = ['The Procession', 'The One Who Kneels', 'The Unseen', 'Under the Cloth'] as const;
/** What follows a zone when it is beaten. The Unseen is set aside for now, so the giant's black sun leads under the cloth. */
export const NEXT_ZONE: Partial<Record<number, number>> = { 0: 1, 1: 3 };
export interface Spot {
  name: string;
  zone: number;
  start: (level: Level) => Run | Colossus | Unseen | Swarm;
}
/** The resting points of act 2's climb come after those of its road. */
const CLIMB = ROAD.length;
const one = (name: string, from: ConstructorParameters<typeof Run>[1]): Spot => ({
    name,
    zone: 0,
    start: l => new Run(l, from),
  }),
  two = (name: string, from: ConstructorParameters<typeof Colossus>[1]): Spot => ({
    name,
    zone: 1,
    start: l => new Colossus(l, from),
  }),
  three = (name: string, from: number, phase?: number): Spot => ({
    name,
    zone: 2,
    start: l => {
      const w = new Unseen(l, Date.now() % 1e6, from);
      if (phase !== undefined) {
        w.room.rouse(phase);
        w.hero.x = WATCH.x - 60;
        w.hero.bounds = w.room.bounds;
      }
      return w;
    },
  });
export const SPOTS: Spot[] = [
  ...[
    'Start of the road',
    'The first husks',
    'The flock pit',
    'The ambush',
    'The bridge',
    'The hand before the gate',
    'The furnace',
  ].map((n, checkpoint) => one(n, { checkpoint })),
  ...SAINT.map((p, phase) => one(`Saint ${phase + 1}: ${p.name}`, { saint: true, phase })),
  two('Thrown out of the hall', { cast: 'whole' }),
  ...['The palm and the pan out', 'The blood gap and the claw', 'After the claw', 'The hand that chases'].map(
    (n, checkpoint) => two(n, { checkpoint }),
  ),
  two('The arm tips', { arm: 'tips' }),
  ...[
    'The climb: first hold',
    'The climb: above the first bone',
    'The climb: half way up its front',
    'The climb: its last stretch',
    'The climb: the claw goes berserk',
    'Its side: the claw',
    'Its side: the claw, angry',
    'Its side: the claw, raging',
  ].map((n, i) => two(n, { checkpoint: CLIMB + i })),
  two('The hand covers the sun', { arm: 'ends' }),
  ...GIANT.map((p, crown) => two(`Head ${crown + 1}: ${p.name}`, { crown })),
  ...TRIAL.map((p, crown) => two(`TRIAL, head ${crown + 1}: ${p.name}`, { crown, trial: true })),
  two('Down the throat', { fall: true }),
  ...HEART.map((p, heart) => two(`Heart ${heart + 1}: ${p.name}`, { heart })),
  two('It bursts', { blast: true }),
  ...['In store: the arm rises', 'In store: the chase on the raised arm'].map((n, i) =>
    two(n, { raised: true, checkpoint: 2 + i }),
  ),
  ...['The arrival', 'The ground that needs a look', 'The hall', 'The sea', 'The Choir', 'The Watcher'].map((n, i) =>
    three(n, i),
  ),
  ...[1, 2, 3].map(i => three(`Watcher ${i + 1}`, CHECKPOINTS.length - 1, i)),
  ...PARTS.map((p, i): Spot => ({ name: p.name, zone: 3, start: l => new Swarm(l, Date.now() % 1e6, i) })),
  ...SPIDER.map((p, i): Spot => ({
    name: `Spider ${i + 1}: ${p.name}`,
    zone: 3,
    start: l => new Swarm(l, Date.now() % 1e6, PARTS.length + i),
  })),
  {
    name: 'Spider: she plays her web',
    zone: 3,
    start: l => {
      const w = new Swarm(l, Date.now() % 1e6, PARTS.length + 2);
      w.straight = true;
      return w;
    },
  },
];
