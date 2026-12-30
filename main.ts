import { DEFAULTS, type Look } from './engine/renderer/settings';
import { gate } from './game/ui/gate';
const look: Look = { ...DEFAULTS };
if (matchMedia('(prefers-reduced-motion: reduce)').matches) Object.assign(look, { breath: 0, flow: .2, flowSpeed: .3, warp: 0, distort: 0 });
const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-p]')], mark = () => buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === look.theme)));
for (const b of buttons) b.onclick = () => { look.theme = b.dataset.p; mark(); b.blur(); };
mark(); gate(document.getElementById('view')!, look, s => { (window as any).stage = s; });
