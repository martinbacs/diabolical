// Renders one track on several processor cores: each worker plays and finishes some of the stems, then one mixes them.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import type { Stereo } from './dsp.ts';
import { Song, type Track } from './song.ts';
const load = async (name: string): Promise<Track> => { const [file, key] = name.split('#'), m = await import(`./${file}.ts`); return key ? m[key] : m.default; };

export async function render(name: string, only?: string[]): Promise<Stereo> {
  const track = await load(name), song = new Song(track); song.mine = () => false; track.score(song);
  // The slowest stems first, so they are spread out.
  const slow = ['growl', 'chug', 'pad', 'drone', 'arp', 'bass', 'lead', 'high', 'stab', 'under', 'sub'], names = Object.keys(track.desk(song)).filter(n => !only || only.includes(n)).sort((a, b) => (slow.indexOf(a) + 99) % 99 - (slow.indexOf(b) + 99) % 99);
  const done: [string, Stereo][] = [];
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), 4) }, () => new Promise<void>((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { name } }), next = () => { const n = names.shift(); if (n) w.postMessage(n); else { void w.terminate(); ok(); } };
    w.on('message', (m: [string, Stereo][]) => { done.push(...m); next(); }); w.on('error', no); next();
  })));
  done.sort((a, b) => a[0] < b[0] ? -1 : 1); return song.mix(done);
}
if (!isMainThread) { const track = await load(workerData.name); parentPort!.on('message', (stem: string) => { const s = new Song(track); s.mine = n => n === stem; track.score(s); parentPort!.postMessage(s.finish()); }); }
