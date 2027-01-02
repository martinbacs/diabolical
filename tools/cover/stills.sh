#!/bin/sh
# The two stills that stand in for the moving picture: run the dev server, then  sh tools/cover/stills.sh http://localhost:5173
node -e "
const { chromium } = require('playwright'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  await p.goto(process.argv[1] + '/tests/pages/cover.html?w=1920');
  await p.waitForFunction(() => document.body.dataset.ok === '1');
  for (const [n, m] of [['asleep', { t: 0, woke: -1 }], ['awake', { t: 10.2, woke: 10.2 }]])
    fs.writeFileSync('/tmp/' + n + '.png', Buffer.from((await p.evaluate(m => draw(m), m)).split(',')[1], 'base64'));
  await b.close();
})()" "$1" && for n in asleep awake; do python3 -c "import sys; from PIL import Image; Image.open('/tmp/$n.png').convert('RGB').save('assets/cover/$n.webp', quality=82, method=6)"; done
