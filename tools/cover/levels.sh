#!/bin/sh
# The pictures of the Levels screen, from the real game: run the dev server, then  sh tools/cover/levels.sh http://localhost:5173 [names]
# What is recorded of each place, and which part of the picture is shown, stands in levels.json.
set -e
at=$1; shift; to=$(mktemp -d)
node -e "
const { chromium } = require('playwright'), fs = require('fs'), all = JSON.parse(fs.readFileSync('tools/cover/levels.json'));
const [at, to, ...only] = process.argv.slice(1);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const [n, o] of Object.entries(all)) {
    if (only.length && !only.includes(n)) continue;
    const p = await b.newPage(), bot = o.page ? 'bot' : false;
    await p.goto(at + '/tests/pages/' + (o.page ?? 'levels') + '.html?w=960&h=540&' + o.q);
    await p.waitForFunction(() => document.body.dataset.ok === '1', null, { timeout: 240000 });
    await p.evaluate(([t, bot]) => (bot ? go(t, bot) : (go(t - 0.5), go(0.5, true))), [o.t, bot]);
    fs.mkdirSync(to + '/' + n);
    for (let i = 0; i < (o.secs ?? 3.5) * 30; i++) {
      const u = await p.evaluate(() => (draw(), document.querySelector('canvas').toDataURL('image/png')));
      fs.writeFileSync(to + '/' + n + '/' + String(i).padStart(3, '0') + '.png', Buffer.from(u.split(',')[1], 'base64'));
      await p.evaluate(bot => go(1 / 30, bot), bot);
    }
    await p.close();
  }
  await b.close();
})()" "$at" "$to" "$@"
python3 tools/cover/levels.py "$to" "$@"
