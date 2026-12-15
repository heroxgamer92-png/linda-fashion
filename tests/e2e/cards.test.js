// CS-07: calm, photo-first design card.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

for (const w of [360, 390, 430]) {
  test(`cards at ${w} px: no control on the photo, 44 px targets, named swatches, visible pause`, async () => {
    const o = await openPage('designs.html', { lang: 'ar', db: 'abort', viewport: { width: w, height: 844 } });
    await o.page.waitForSelector('#designs-grid .product-card .card-swatch');
    const r = await o.page.evaluate(() => Array.from(document.querySelectorAll('#designs-grid .product-card')).map((card) => {
      const photo = card.querySelector('.card-gallery').getBoundingClientRect();
      const controls = Array.from(card.querySelectorAll('button, a')).filter((el) => !el.classList.contains('card-photo') && el.getClientRects().length);
      const onPhoto = controls.filter((el) => { const b = el.getBoundingClientRect(); return b.top < photo.bottom - 1 && b.bottom > photo.top + 1; }).length;
      const small = controls.filter((el) => el.tagName === 'BUTTON').filter((el) => { const b = el.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).length;
      const names = Array.from(card.querySelectorAll('.card-swatch')).map((s) => s.getAttribute('aria-label'));
      const pause = card.querySelector('.card-pause');
      return { onPhoto, small, unnamed: names.filter((n) => !n).length, swatches: names.length,
        pause: !!pause && !pause.hidden, ratio: Math.round(photo.width / photo.height * 100) / 100,
        pill: !!card.querySelector('.badge-wholesale, .season-tag'), bundle: (card.querySelector('.card-bundle') || {}).textContent || '' };
    }));
    await o.close();
    assert.ok(r.length >= 2);
    for (const c of r) {
      assert.deepEqual({ onPhoto: c.onPhoto, small: c.small, unnamed: c.unnamed, pause: c.pause, ratio: c.ratio, pill: c.pill },
        { onPhoto: 0, small: 0, unnamed: 0, pause: true, ratio: 0.8, pill: false });
      assert.ok(c.swatches >= 2);
      assert.match(c.bundle, /^4 قطع · /);
    }
  });
}

test('card: a swatch shows that colour and its name; pause stops the rotation and says so', async () => {
  const o = await openPage('designs.html', { lang: 'en', db: 'abort', viewport: { width: 390, height: 844 } });
  await o.page.waitForSelector('#designs-grid .product-card .card-swatch');
  const card = o.page.locator('#designs-grid .product-card').nth(1);
  await card.locator('.card-swatch').nth(2).click();
  const r = await card.evaluate((c) => {
    const sw = c.querySelectorAll('.card-swatch')[2];
    return { pressed: sw.getAttribute('aria-pressed'), name: c.querySelector('.card-colour-name').textContent, label: sw.getAttribute('aria-label'),
      slide: c.querySelector('.card-slide.is-active').getAttribute('data-color') === sw.getAttribute('data-color') };
  });
  assert.deepEqual(r, { pressed: 'true', name: r.label, label: r.label, slide: true });
  const pause = card.locator('.card-pause');
  await pause.click();
  assert.equal(await pause.getAttribute('aria-pressed'), 'true');
  assert.equal(await pause.getAttribute('aria-label'), 'Play slideshow');
  await o.close();
});

test('card keyboard order: swatches, pause, then the design link (photo link is skipped)', async () => {
  const o = await openPage('designs.html', { lang: 'en', db: 'abort', viewport: { width: 1280, height: 900 } });
  await o.page.waitForSelector('#designs-grid .product-card .card-swatch');
  const order = await o.page.evaluate(() => {
    const c = document.querySelector('#designs-grid .product-card');
    return Array.from(c.querySelectorAll('a, button')).filter((el) => el.tabIndex >= 0).map((el) => el.className.split(' ')[0]);
  });
  await o.close();
  assert.equal(order[order.length - 1], 'product-card-body');
  assert.equal(order[order.length - 2], 'card-pause');
  assert.ok(order.slice(0, -2).every((c) => c === 'card-swatch'), order.join(','));
});

test('card rotation: the next colour comes after 4.5 s, not sooner', async () => {
  const o = await openPage('designs.html', { lang: 'en', db: 'abort', viewport: { width: 1280, height: 900 } });
  await o.page.waitForSelector('#designs-grid .product-card .card-slide.is-active');
  await o.page.mouse.move(2, 890);
  const active = () => o.page.evaluate(() => document.querySelector('#designs-grid .product-card .card-slide.is-active').getAttribute('data-color'));
  const first = await active();
  await o.page.waitForTimeout(3800); /* the timer started a moment before the first read */
  const at4 = await active();
  await o.page.waitForTimeout(1100);
  const at49 = await active();
  await o.close();
  assert.equal(at4, first, 'still the first colour at 3.8 s');
  assert.notEqual(at49, first, 'moved on by 4.9 s');
});
