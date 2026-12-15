// Phase 2 type rules for Arabic: no letter-spacing on Arabic text (it breaks the joins),
// and Arabic headings get a line-height of at least 1.45.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

const PAGES = ['index.html', 'collections.html', 'designs.html', 'product.html?id=model-2002', 'wholesale.html',
  'about.html', 'contact.html', '404.html', 'admin-login.html', 'styleguide.html'];

for (const route of PAGES) {
  test(`Arabic type rules on ${route}`, async () => {
    const o = await openPage(route, { lang: 'ar', db: 'abort', viewport: { width: 1440, height: 900 } });
    await o.page.waitForTimeout(500);
    const bad = await o.page.evaluate(() => {
      const AR = /[؀-ۿ]/;
      const out = [];
      for (const el of document.querySelectorAll('body *')) {
        const own = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent).join('');
        if (!AR.test(own) || !el.getClientRects().length) continue;
        const cs = getComputedStyle(el);
        const ls = parseFloat(cs.letterSpacing) || 0;
        if (ls !== 0) out.push(`${el.tagName}.${el.className} letter-spacing ${cs.letterSpacing}`);
        if (/^H[1-3]$/.test(el.tagName)) {
          const lh = parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
          if (lh < 1.45) out.push(`${el.tagName}.${el.className} line-height ${lh.toFixed(2)}`);
        }
      }
      return out;
    });
    await o.close();
    assert.deepEqual(bad, []);
  });
}
