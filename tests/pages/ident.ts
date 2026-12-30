// Draws the intro at any moment, and renders its soundtrack to samples. For checking and for recording a video.
import { IdentPicture } from '../../branding/marbac-games/ident';
import { CAPTIONS, CUES } from '../../branding/marbac-games/timeline';
import { score } from '../../branding/marbac-games/sound';
const pic = new IdentPicture(document.querySelector('canvas')!), words = document.querySelector('p')!, w = window as any;
while (!pic.prepare()) await new Promise(r => setTimeout(r, 10));
w.at = (t: number, calm = false) => { pic.draw(t, CUES, calm); words.textContent = CAPTIONS.find(c => t >= CUES[c.from] && t < CUES[c.to])?.text ?? ''; };
w.length = CUES.end;
w.sound = async () => { const c = new OfflineAudioContext(2, Math.ceil(48000 * (CUES.end + .1)), 48000); score(c, c.destination, 0); const b = await c.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), o = new Int16Array(l.length * 2); for (let i = 0; i < l.length; i++) { o[i * 2] = Math.max(-1, Math.min(1, l[i])) * 32767; o[i * 2 + 1] = Math.max(-1, Math.min(1, r[i])) * 32767; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
w.at(+(new URLSearchParams(location.search).get('t') ?? 3)); document.body.dataset.ok = '1';
