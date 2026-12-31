import { it } from 'vitest'; import { play, wise, prey } from './watcher';
const say=(n:string,r:any)=>console.log(n, r.seconds.toFixed(1) + ' s', 'hits', r.hits.length, 'falls', r.falls, 'slumps', r.slumps, 'landed', r.f.hits, r.bars.join(' | '));
for (const level of ['normal','hard','nightmare'] as const) for (const phase of [0,1,2]) { it(`${level} ${phase}`, () => say(`${level} ${phase}`, play(level, phase, wise())), 300000);
 it(`${level} ${phase} idle`, () => say(`IDLE ${level} ${phase}`, play(level, phase, f=>({gaze:prey(f)}))), 300000); }
for (const phase of [0,1,2]) for (const bar of [0,1,2]) for (const round of [0,9]) it(`walk ${phase}${bar}`, () => { const r=play('nightmare', phase, wise(false), 24, {solo:bar, round, hp:[9999,9999]} as any); say(`WALK ${phase} ${bar}`, r); }, 300000);
