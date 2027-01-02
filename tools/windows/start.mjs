// Starts every zone of the built game in Chrome and fails when the graphics card refuses anything. Run by .github/workflows/windows.yml:
// on Windows, Chrome translates shaders to Direct3D, which refuses things that Linux takes. Needs `npm i --no-save playwright-core`.
// node tools/windows/start.mjs [address] [folder for stills]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [, , url = 'http://localhost:4173/', out = 'stills'] = process.argv,
  win = process.platform === 'win32';
mkdirSync(out, { recursive: true });
const args = win
  ? ['--use-angle=d3d11-warp', '--ignore-gpu-blocklist']
  : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({
  ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
  args,
});
let bad = 0;
// Every drawing call is followed by a question whether it was refused. Slow, but nothing is missed.
const watch = () => {
  const P = WebGL2RenderingContext.prototype;
  window.refused = {};
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced']) {
    const real = P[k];
    P[k] = function (...a) {
      real.apply(this, a);
      window.draws = (window.draws ?? 0) + 1;
      const e = this.getError();
      if (e) window.refused[`${k} ${e}`] = (window.refused[`${k} ${e}`] ?? 0) + 1;
    };
  }
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...a) {
    const g = get.apply(this, a),
      e = g?.getExtension?.('WEBGL_debug_renderer_info');
    if (e) window.card = g.getParameter(e.UNMASKED_RENDERER_WEBGL);
    return g;
  };
};
// In the start screen's order: first those under Levels, then those under In progress. They can be chosen while they are still hidden.
const PLACES = [
  'The Procession',
  'The One Who Kneels',
  'Under the Cloth',
  'The Unseen',
  'The spider',
  'The shaft',
  'The chosen',
  'The hand',
  'The raised arm',
];
for (const n of PLACES.keys()) {
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } }),
    said = [];
  page.on('console', m => {
    if (/WebGL|GL_|shader|context/i.test(m.text()) && !/GPU stall/.test(m.text())) said.push(m.text().slice(0, 300));
  });
  page.on('pageerror', e => said.push(e.message.slice(0, 600)));
  await page.addInitScript(watch);
  await page.goto(url);
  await page.waitForTimeout(1000);
  // The cover has shaders of its own, and nothing may use the graphics card before the first press.
  if (n === 0) {
    const early = await page.evaluate(() => window.draws ?? 0);
    await page.keyboard.press('Enter');
    const woke = await page
      .waitForFunction(() => window.draws > 30 && !document.querySelector('.front-menu').hidden, null, {
        timeout: 60000,
      })
      .then(
        () => true,
        () => false,
      );
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${out}/start.png` });
    const alive = await page.evaluate(() => !document.querySelector('.front-frame canvas').hidden);
    console.log(`${early || !woke || !alive ? 'FAIL' : 'ok  '} start screen`);
    if (early || !woke || !alive) bad++;
  }
  const zone = page.locator(':is([aria-label="Levels"], [aria-label="In progress"]) button[title]').nth(n),
    name = (await zone.textContent()) ?? '';
  if (!name.startsWith(PLACES[n])) {
    console.log(`FAIL place ${n + 1} on the start screen is "${name}", not ${PLACES[n]}`);
    bad++;
    await page.close();
    continue;
  }
  const t = Date.now();
  await zone.dispatchEvent('click');
  const up = await page
      .waitForFunction(() => document.body.dataset.ok === '1', null, { timeout: 240000, polling: 200 })
      .then(
        () => true,
        () => false,
      ),
    took = ((Date.now() - t) / 1000).toFixed(0);
  // A few shots, for the pieces that fly off what is hit.
  if (up && n === 0) {
    await page.mouse.move(420, 236);
    await page.mouse.down();
    await page.waitForTimeout(1500);
    await page.mouse.up();
  }
  if (up) {
    await page.keyboard.down('d');
    await page.waitForTimeout(6000);
    /* His nuke has a shader of its own. */ await page.keyboard.down('g');
    await page.waitForTimeout(1500);
    await page.keyboard.up('g');
    await page.waitForTimeout(8000);
    await page.keyboard.up('d');
    /* The softer pictures have a shader of their own; the fifth press is the picture as it is. */ for (
      let i = 0;
      i < 5;
      i++
    ) {
      await page.keyboard.press('o');
      await page.waitForTimeout(1500);
    }
  }
  // The bent light round the crushed bike, and the shots of what it meets, have shaders of their own.
  if (up && n === 5)
    for (let i = 0; i < 12; i++) {
      await page.keyboard.down('Space');
      await page.waitForTimeout(900);
      await page.keyboard.up('Space');
      await page.waitForTimeout(1300);
    }
  // The sea of the third zone is a shader of its own, far down the road.
  if (up && n === 3) {
    await page.keyboard.press('F2');
    await page.selectOption('.admin select >> nth=0', { label: 'The sea' });
    await page.waitForTimeout(3000);
    await page.keyboard.down('d');
    await page.waitForTimeout(5000);
    await page.keyboard.up('d');
    await page.waitForTimeout(14000);
  }
  // The Saint's death turns the camera inside the picture, with shaders that nothing else uses. Admin mode jumps there and hits 25 times as hard.
  let died = true,
    landed = true,
    how = '';
  if (up && n === 0) {
    await page.keyboard.press('F2');
    for (let i = 0; i < 6 && !(await page.locator('.admin button', { hasText: 'Damage x25' }).count()); i++) {
      await page.keyboard.press('2');
      await page.waitForTimeout(500);
    }
    await page.locator('select[aria-label="Jump to"]').selectOption({
      label: await page.locator('select[aria-label="Jump to"] option', { hasText: 'Saint 3' }).innerText(),
    });
    // The living light and air have shaders of their own. Without a graphics card they are far too slow, so they switch themselves off and say so, which shows that they were there. On the road that has mostly happened already, so they are asked for again.
    await page.evaluate(() => document.activeElement?.blur());
    await page.waitForTimeout(1500);
    if (await page.evaluate(() => JSON.parse(localStorage.getItem('diabolical-light') ?? '{}').living === 0))
      await page.keyboard.press('t');
    const air = await page
      .waitForFunction(() => /too slow|can't draw/.exec(document.querySelector('#say').textContent)?.[0], null, {
        timeout: 120000,
        polling: 100,
      })
      .then(
        h => h.jsonValue(),
        () => 'never came',
      );
    console.log('     living air:', air);
    if (air !== 'too slow') bad++;
    await page.mouse.move(320, 236);
    await page.mouse.down();
    const t0 = Date.now(),
      since = () => `${((Date.now() - t0) / 1000).toFixed(0)} s`;
    died = await page
      .waitForFunction(() => document.querySelector('#boss-bar').firstElementChild.style.width === '0%', null, {
        timeout: 240000,
        polling: 100,
      })
      .then(
        () => true,
        () => false,
      );
    // How the fight stands, so that a failure can be understood from the log alone.
    const state = () =>
      page.evaluate(() =>
        [
          document.querySelector('#boss-name').textContent,
          document.querySelector('#boss-bar').firstElementChild.style.width,
          ...[...document.querySelectorAll('.admin button')].slice(0, 2).map(b => b.textContent),
          document.querySelector('.admin p').textContent,
        ].join(', '),
      );
    how = `${await state()}, after ${since()}`;
    await page.waitForTimeout(4000);
    await page.screenshot({ path: `${out}/last-shot.png` });
    died &&= await page
      .waitForFunction(() => /Emptied/.test(document.querySelector('#boss-name').textContent), null, {
        timeout: 120000,
        polling: 200,
      })
      .then(
        () => true,
        () => false,
      );
    how += died ? `, dead after ${since()}` : ` | later: ${await state()}`;
    await page.mouse.up();
    await page.waitForTimeout(500);
    // Then the hall is broken to pieces and he lands in the second zone, without a page in between.
    if (died) {
      await page
        .waitForFunction(() => document.querySelector('#hud').classList.contains('away'), null, {
          timeout: 60000,
          polling: 100,
        })
        .catch(() => {});
      landed = await page
        .waitForFunction(
          () => document.querySelector('#boss').hidden && !document.querySelector('#hud').classList.contains('away'),
          null,
          { timeout: 300000, polling: 200 },
        )
        .then(
          () => true,
          () => false,
        );
      how += `, zone 2 after ${since()}`;
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${out}/way-out.png` });
    }
  }
  const s = await page.evaluate(() => ({
    card: window.card,
    draws: window.draws,
    refused: window.refused,
    stopped:
      document.querySelector('.gate')?.hidden || document.querySelector('.gate')?.classList.contains('fade')
        ? ''
        : document.querySelector('.gate p')?.textContent,
  }));
  await page.screenshot({ path: `${out}/zone${n + 1}.png` });
  const ok = up && died && landed && !s.stopped && !Object.keys(s.refused).length && !said.length;
  if (!ok) bad++;
  console.log(
    ok ? 'ok  ' : 'FAIL',
    name,
    `started: ${up}, ${took} s,${n ? '' : ` the Saint died: ${died}, thrown into zone 2: ${died && landed}, the fight: ${how},`} ${s.draws} drawing calls, refused: ${JSON.stringify(s.refused)}`,
    s.stopped ? `stopped: ${s.stopped}` : '',
    s.card,
    [...new Set(said)].slice(0, 6),
  );
  await page.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
