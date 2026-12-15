// CS-09: Home "House Edit".
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

for (const [w, h] of [[390, 844], [360, 740]]) {
  for (const lang of ['ar', 'en']) {
    test(`first view at ${w}×${h} (${lang}) shows a real design photo, the title and one action`, async () => {
      const o = await openPage('index.html', { lang, db: 'abort', viewport: { width: w, height: h } });
      await o.page.waitForFunction(() => document.querySelector('.hx-media img').complete);
      const r = await o.page.evaluate(() => {
        const inView = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; };
        const img = document.querySelector('.hx-media img');
        return { photo: /assets\/img\/products\//.test(img.getAttribute('src')) && img.naturalWidth > 0,
          title: inView('#hx-title'), cta: inView('#hero-cta'), alt: img.alt,
          brandArtNote: /not a photograph|ليست تصميمًا/.test(document.body.innerText) };
      });
      await o.close();
      assert.deepEqual({ photo: r.photo, title: r.title, cta: r.cta, brandArtNote: r.brandArtNote }, { photo: true, title: true, cta: true, brandArtNote: false });
      assert.match(r.alt, lang === 'ar' ? /موديل 2001/ : /Model 2001/);
    });
  }
}

test('with designs published there is no empty-state text, and two featured designs', async () => {
  const o = await openPage('index.html', { lang: 'ar', db: 'healthy' });
  await o.page.waitForSelector('#featured-grid .product-card');
  await o.page.waitForTimeout(300);
  const r = await o.page.evaluate(() => ({
    cards: document.querySelectorAll('#featured-grid .product-card').length,
    emptyVisible: Array.from(document.querySelectorAll('.empty-state')).some((e) => e.getClientRects().length > 0)
  }));
  await o.close();
  assert.deepEqual(r, { cards: 2, emptyVisible: false });
});

test('the hero action follows the season that has designs', async () => {
  const summerOnly = SNAPSHOT.products.map((p) => Object.assign({}, p, { season: 'summer' }));
  const o = await openPage('index.html', { lang: 'en', db: { mode: 'healthy', products: summerOnly }, snapshot: { products: summerOnly } });
  await o.page.waitForFunction(() => /#summer$/.test(document.getElementById('hero-cta').getAttribute('href')));
  const r = await o.page.evaluate(() => [document.getElementById('hero-cta').textContent.trim(),
    document.querySelector('.season-card-winter').hidden]);
  await o.close();
  assert.deepEqual(r, ['View the Summer edit', true]);
});

test('phone hero: the photo fills the screen and the title and action sit on it; entrance is off with reduced motion', async () => {
  for (const reducedMotion of [false, true]) {
    const o = await openPage('index.html', { lang: 'ar', db: 'abort', viewport: { width: 390, height: 844 }, reducedMotion });
    await o.page.waitForTimeout(1500);
    const r = await o.page.evaluate(() => {
      const R = (s) => document.querySelector(s).getBoundingClientRect();
      const img = R('.hx-media img'), hdr = R('.site-header'), t = R('#hx-title'), c = R('#hero-cta');
      const inside = (x) => x.top >= img.top && x.bottom <= img.bottom && x.left >= img.left && x.right <= img.right;
      const anim = getComputedStyle(document.querySelector('.hx-title')).animationName;
      return { full: Math.abs(img.top - hdr.bottom) < 2 && img.bottom >= innerHeight - 2 && img.width >= innerWidth - 1,
        onPhoto: inside(t) && inside(c), titleOpaque: getComputedStyle(document.querySelector('.hx-title')).opacity === '1', anim };
    });
    await o.close();
    assert.equal(r.full, true, 'photo fills the screen'); assert.equal(r.onPhoto, true); assert.equal(r.titleOpaque, true);
    assert.equal(r.anim, reducedMotion ? 'none' : 'hxRise');
  }
});
