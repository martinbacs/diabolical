// The intro on a page of its own. Nothing touches the graphics card before the click.
import { playIdent } from './ident';
const view = document.getElementById('view')!, start = document.getElementById('start') as HTMLButtonElement; let audio: AudioContext | undefined;
start.onclick = async () => {
  start.disabled = true; try { audio ??= new AudioContext(); await Promise.race([audio.resume(), new Promise(r => setTimeout(r, 500))]); } catch { /* silent, then */ }
  await playIdent(view, { audio }).done; start.disabled = false; start.textContent = 'Play it again'; start.focus();
};
