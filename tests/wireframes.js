// Renders docs/phase1/wireframes.html to one PNG per frame (docs/phase1/wireframes/).
//   node tests/wireframes.js
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs/phase1/wireframes');
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto('file://' + path.join(ROOT, 'docs/phase1/wireframes.html'));
  await page.evaluate(() => document.fonts.ready);
  for (const id of await page.$$eval('section.frame', (els) => els.map((e) => e.id))) {
    await page.locator('#' + id).screenshot({ path: path.join(OUT, id + '.png') });
    console.log('wrote', id);
  }
  await browser.close();
})();
