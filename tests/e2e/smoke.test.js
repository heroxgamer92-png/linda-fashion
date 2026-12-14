// Smoke matrix — 10 public routes × EN/AR × 5 widths = 100 page loads (plan §15.2).
// The database is unreachable (snapshot path), as on a paused free project.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

const ROUTES = ['index.html', 'collections.html', 'designs.html', 'product.html?id=model-2001', 'product.html?id=model-2002',
  'product.html?id=no-such-design', 'wholesale.html', 'about.html', 'contact.html', '404.html'];
const WIDTHS = [360, 390, 430, 768, 1440];

for (const lang of ['en', 'ar']) {
  for (const width of WIDTHS) {
    test(`smoke ${lang} ${width}px — no script error, no sideways scroll, right direction, no missing file`, { timeout: 180000 }, async () => {
      const problems = [];
      for (const route of ROUTES) {
        const p = await openPage(route, { lang, viewport: { width, height: width < 768 ? 844 : 900 }, db: 'abort' });
        await p.page.waitForTimeout(600);
        const r = await p.page.evaluate(() => ({
          dir: document.documentElement.dir,
          lang: document.documentElement.lang,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          objectSrc: !!document.querySelector('img[src*="[object"]')
        }));
        const want = lang === 'ar' ? 'rtl' : 'ltr';
        if (r.dir !== want) problems.push(`${route}: dir=${r.dir}`);
        if (r.overflow > 1) problems.push(`${route}: ${r.overflow}px sideways overflow`);
        if (r.objectSrc) problems.push(`${route}: [object Object] image`);
        p.errors.forEach((e) => problems.push(`${route}: page error ${e}`));
        p.failed.forEach((f) => problems.push(`${route}: ${f}`));
        await p.close();
      }
      assert.deepEqual(problems, []);
    });
  }
}
