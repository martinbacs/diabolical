// Draws the same moment with each control at its lowest and highest value and measures the difference. A control that
// changes nothing is a bug. Open tests/pages/controls.html on the dev server. ?part=0/3 runs every third control.
import { Renderer } from '../../engine/renderer/Renderer';
import { DEFAULTS, SETTINGS, type Look } from '../../engine/renderer/settings';
import { CARVINGS, FILES } from '../../game/carvings';
import { HERO } from '../../game/player/sheet';
import { Encounter } from '../../game/Encounter';
// Some controls only act together with another one.
const WITH: Record<string, Look> = {
  panX: { zoom: 2 },
  panY: { zoom: 2 },
  follow: { zoom: 2 },
  bits: { quant: 1 },
  quant: { bits: 2 },
  pixelAmt: { pixelSize: 16 },
  dither: { palLock: 1 },
  distSpeed: { distort: 0.8 },
  distNoise: { distort: 0.8 },
  fxAmt: { fx: 'contour' },
  lightCol: { lightTint: 1 },
  fogCol: { fogTint: 1 },
  guard: { corrupt: 1, rot: 1, tear: 1 },
  complex: { surf: 1, organic: 1 },
  flowSpeed: { flow: 2 },
  dustRes: { dust: 1600, dustSize: 3 },
  dustSize: { dust: 1600 },
};
// These act on time or on the canvas size, outside a single drawing, so this page cannot judge them. Check them by eye.
const OUTSIDE = ['speed', 'dispRes'],
  W = 480,
  H = 270;
async function run() {
  const c = document.createElement('canvas'),
    r = new Renderer(
      c,
      CARVINGS,
      FILES,
      Object.keys(CARVINGS).filter(k => !['ossuary', 'ultraviolet', 'womb'].includes(k)),
      HERO,
    );
  r.resize(W, H, 1);
  const { gl } = r,
    load = async (t: string) => {
      while (r.prepare(t) < 1) await new Promise(f => setTimeout(f, 8));
    };
  const shot = async (look: Look) => {
    await load(look.theme);
    const e = new Encounter();
    e.pointer = [-60, 120];
    const b = r.base[2];
    for (let i = 0; i < 100; i++) {
      e.step(1 / 60, { strike: i > 70, right: i < 40 }, b);
    }
    for (let i = 0; i < 3; i++) {
      e.step(1 / 60, {}, b);
      r.render(e.frame(look, b), look);
    }
    const px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  };
  const [part, of] = (new URLSearchParams(location.search).get('part') ?? '0/1').split('/').map(Number),
    bad: string[] = [];
  const only = new URLSearchParams(location.search).get('only')?.split(',');
  for (const [i, s] of SETTINGS.entries()) {
    if (only ? !only.includes(s.key) : i % of !== part || OUTSIDE.includes(s.key)) continue;
    const ends =
        'options' in s ? Object.keys(s.options).slice(0, 2) : 'colour' in s ? ['#ff2010', '#1040ff'] : [s.min, s.max],
      base = { ...DEFAULTS, ...WITH[s.key] };
    const a = await shot({ ...base, [s.key]: ends[0] }),
      b = await shot({ ...base, [s.key]: ends[1] });
    let n = 0;
    for (let j = 0; j < a.length; j++) if (Math.abs(a[j] - b[j]) > 12) n++;
    const share = (n / (W * H * 3)) * 100,
      ok = share > 0.05;
    if (!ok) bad.push(s.key);
    const row = document.createElement('tr');
    row.className = ok ? '' : 'bad';
    for (const t of [s.tab, s.label, `${share.toFixed(2)}% of the picture`])
      row.append(Object.assign(document.createElement('td'), { textContent: t }));
    document.getElementById('out')!.append(row);
  }
  document.getElementById('sum')!.textContent =
    `${bad.length ? 'No visible change: ' + bad.join(', ') : 'Every control changes the picture.'} Graphics error code ${gl.getError()}.`;
  document.body.dataset.ok = '1';
}
document.getElementById('go')!.onclick = run;
if (location.search) run();
