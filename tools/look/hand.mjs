// Fails when a creature looks like it comes from another game than the hero it fights. It lets a test player play, and measures the real picture: see tests/pages/hand.ts.
// It catches big gaps only. Creatures may be richer than he is. What lies behind the fight (webs, light, backgrounds) is not measured and may be as smooth as it likes.
// node tools/look/hand.mjs [address of `npx vite`]. Needs playwright-core, and Chrome or CHROME=<path>.
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:5199/',
  win = process.platform === 'win32',
  browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: win
      ? ['--use-angle=d3d11-warp', '--ignore-gpu-blocklist']
      : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
/** The horde is brought over after the spider. Take this line away then, so that it counts too. */
const SMALL_LATER = false;
let bad = 0,
  seen = 0;
for (const [name, checkpoint] of [
  ['small ones', 1],
  ['spider, closed', 4],
  ['spider, torn open', 5],
]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => {
    console.log('FAIL', name, e.message);
    bad++;
  });
  await page.goto(`${url}tests/pages/swarm.html?checkpoint=${checkpoint}`);
  await page.waitForSelector('body[data-ok]', { timeout: 240000 });
  const all = await page.evaluate(() => {
      go(9, 'bot', true);
      return hand();
    }),
    him = all.hero;
  for (const who of ['spider', 'small']) {
    const h = all[who];
    if (h.cells < 3000) continue;
    seen++;
    const why = [
      h.inside > 0.03 && `it changes inside his pixels (${h.inside}, at most .03)`,
      h.soft > him.soft * 1.5 + 0.05 && `its shading is too smooth (${h.soft}, his is ${him.soft})`,
      h.specks > him.specks + 0.05 && `it is too grainy (${h.specks}, his is ${him.specks})`,
    ].filter(Boolean);
    const late = who === 'small' && SMALL_LATER;
    if (why.length && !late) bad++;
    console.log(!why.length ? 'ok  ' : late ? 'LATER' : 'FAIL', name, why.join(', ') || JSON.stringify(h));
  }
  await page.close();
}
if (seen < 3) {
  console.log(`FAIL only ${seen} creatures were in the picture`);
  bad++;
}
await browser.close();
process.exit(bad ? 1 : 0);
