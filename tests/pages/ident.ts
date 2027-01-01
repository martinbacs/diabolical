// Draws a studio intro at any moment, and renders its soundtrack to samples. For checking and for recording a video.
// ?show=roar, ?show=spaghetti or ?show=slop picks a stored one, ?t=3.2 the moment.
import { SLOP } from '../../branding/marbac-games/slop';
import { ROAR } from '../../branding/marbac-games/roar';
import { SPAGHETTI } from '../../branding/marbac-games/spaghetti';
import { SUPPER } from '../../branding/marbac-games/supper';
const q = new URLSearchParams(location.search),
  show = { roar: ROAR, spaghetti: SPAGHETTI, slop: SLOP }[q.get('show') ?? ''] ?? SUPPER,
  pic = show.open(document.querySelector('canvas')!),
  words = document.querySelector('p')!,
  w = window as any;
while (!pic.prepare()) await new Promise(r => setTimeout(r, 10));
w.at = (t: number, calm = false) => {
  pic.draw(t, calm);
  words.textContent = show.captions.find(c => t >= c.from && t < c.to)?.text ?? '';
};
w.end = show.end;
w.sound = async () => {
  const c = new OfflineAudioContext(2, Math.ceil(48000 * (show.end + 0.1)), 48000);
  show.score(c, c.destination, 0);
  const b = await c.startRendering(),
    l = b.getChannelData(0),
    r = b.getChannelData(1),
    o = new Int16Array(l.length * 2);
  for (let i = 0; i < l.length; i++) {
    o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767;
    o[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767;
  }
  const u = new Uint8Array(o.buffer);
  let s = '';
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(s);
};
w.at(+(q.get('t') ?? 3));
document.body.dataset.ok = '1';
