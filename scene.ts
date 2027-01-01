import { DEFAULTS, type Look } from './engine/renderer/settings';
import { fullscreen } from './game/ui/fullscreen';
import { gate } from './game/ui/gate';
const look: Look = { ...DEFAULTS };
if (matchMedia('(prefers-reduced-motion: reduce)').matches)
  Object.assign(look, { breath: 0, flow: 0.2, flowSpeed: 0.3, warp: 0, distort: 0 });
const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-p]')],
  mark = () => buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === look.theme)));
for (const b of buttons)
  b.onclick = () => {
    look.theme = b.dataset.p;
    mark();
    b.blur();
  };
const view = document.getElementById('view')!;
fullscreen(view, document.getElementById('fullscreen') as HTMLButtonElement);
mark();
gate(view, look, s => {
  (window as any).stage = s;
});
