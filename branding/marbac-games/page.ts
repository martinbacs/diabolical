// The studio intros on a page of their own. Nothing touches the graphics card before a click.
import { playIdent } from './ident';
import { SLOP } from './slop';
import { ROAR } from './roar';
const view = document.getElementById('view')!, buttons = [...document.querySelectorAll<HTMLButtonElement>('button')]; let audio: AudioContext | undefined;
for (const b of buttons) b.onclick = async () => {
  buttons.forEach(x => { x.disabled = true; }); try { audio ??= new AudioContext(); await Promise.race([audio.resume(), new Promise(r => setTimeout(r, 500))]); } catch { /* silent, then */ }
  await playIdent(view, { audio, show: b.id === 'roar' ? ROAR : SLOP }).done; buttons.forEach(x => { x.disabled = false; }); b.focus();
};
