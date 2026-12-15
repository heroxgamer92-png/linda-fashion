// CS-08 stable, honest design page; CS-05 back view on request; D-07 plain bundle line.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

const CLS = () => {
  window.__cls = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
};

for (const lang of ['ar', 'en']) {
  test(`design page at 390×844 (${lang}): title and price in the first view, uncovered; CLS ≤ 0.1; 44 px controls`, async () => {
    const o = await openPage('product.html?id=model-2002', { lang, db: 'abort', viewport: { width: 390, height: 844 } });
    await o.page.addInitScript(CLS);
    await o.page.reload();
    await o.page.waitForSelector('#pd-thumbs .pd-thumb img');
    await o.page.waitForTimeout(1500);
    const r = await o.page.evaluate(() => {
      const vis = (sel) => { const el = document.querySelector(sel), b = el.getBoundingClientRect();
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return b.top >= 0 && b.bottom <= innerHeight && !!hit && el.contains(hit); };
      const small = Array.from(document.querySelectorAll('#product-root button, #product-root a.btn'))
        .filter((el) => el.getClientRects().length).filter((el) => { const b = el.getBoundingClientRect(); return b.width < 44 || b.height < 44; })
        .map((el) => el.className);
      return { title: vis('#pd-name'), price: vis('#pd-wholesale'), cls: window.__cls, small,
        sticky: document.getElementById('pd-sticky').classList.contains('is-on') };
    });
    await o.close();
    assert.equal(r.title, true, 'title visible and uncovered');
    assert.equal(r.price, true, 'price visible and uncovered');
    assert.ok(r.cls <= 0.1, 'CLS ' + r.cls);
    assert.deepEqual(r.small, []);
    assert.equal(r.sticky, false, 'the sticky bar waits until the price has scrolled away');
  });
}

test('thumbnails are real photos only (Model 2001 has no mannequin front: 4 views, no empty slot)', async () => {
  const o = await openPage('product.html?id=model-2001', { lang: 'en', db: 'abort' });
  await o.page.waitForSelector('#pd-thumbs .pd-thumb img');
  const r = await o.page.evaluate(() => ({
    slots: Array.from(document.querySelectorAll('#pd-thumbs .pd-thumb')).map((b) => b.dataset.slot),
    names: Array.from(document.querySelectorAll('#pd-thumbs .pd-thumb')).map((b) => b.getAttribute('aria-label')),
    empty: !!document.querySelector('#gallery-main-slot .slot'),
    count: document.getElementById('gal-count').textContent
  }));
  await o.close();
  assert.deepEqual(r.slots, ['modelFront', 'modelBack', 'mannequinBack', 'isolated']);
  assert.deepEqual(r.names, ['Front', 'Back', 'On a mannequin, back', 'The abaya alone']);
  assert.equal(r.empty, false);
  assert.equal(r.count, '1 / 4');
});

test('bundle is one plain line with the per-piece value; no strike-through, no saving badge (D-07)', async () => {
  const o = await openPage('product.html?id=model-2002', { lang: 'en', db: 'abort' });
  await o.page.waitForSelector('#pd-bundle:not([hidden])');
  const r = await o.page.evaluate(() => ({ line: document.getElementById('pd-bundle').textContent,
    strike: document.querySelectorAll('#product-root s, #product-root del').length,
    save: /save|instead/i.test(document.querySelector('.product-info').innerText) }));
  await o.close();
  assert.match(r.line, /^4 pieces · EGP\s?4,200 \(EGP\s?1,050 each\)$/);
  assert.deepEqual({ strike: r.strike, save: r.save }, { strike: 0, save: false });
});

test('a colour with no back view shows "Back view on request" with a WhatsApp ask (CS-05)', async () => {
  const products = JSON.parse(JSON.stringify(SNAPSHOT.products));
  const p = products.find((x) => x.slug === 'model-2002');
  const navy = p.product_variants.find((v) => v.color_slug === 'navy');
  navy.variant_images = navy.variant_images.filter((i) => !/back/.test(i.slot));
  const o = await openPage('product.html?id=model-2002&color=navy', { lang: 'en', db: { mode: 'healthy', products }, snapshot: { products } });
  await o.page.waitForSelector('#pd-thumbs .pd-thumb[data-slot="backRequest"]');
  const slots = await o.page.$$eval('#pd-thumbs .pd-thumb', (bs) => bs.map((b) => b.dataset.slot));
  await o.page.click('#pd-thumbs .pd-thumb[data-slot="backRequest"]');
  const r = await o.page.evaluate(() => ({ title: document.querySelector('.back-request-title').textContent,
    href: decodeURIComponent(document.querySelector('.pd-back-ask').getAttribute('href')) }));
  await o.page.click('#pd-colors .color-swatch[data-color="burgundy"]');
  const burgundy = await o.page.$$eval('#pd-thumbs .pd-thumb', (bs) => bs.map((b) => b.dataset.slot));
  await o.close();
  assert.ok(!slots.includes('modelBack') && !slots.includes('mannequinBack') && slots[slots.length - 1] === 'backRequest', slots.join());
  assert.equal(r.title, 'Back view on request');
  assert.ok(r.href.startsWith('https://wa.me/') && /2002/.test(r.href) && /Navy/.test(r.href) && /back view/.test(r.href), r.href);
  assert.ok(burgundy.includes('modelBack') && !burgundy.includes('backRequest'), 'colours with a back view keep it');
});

test('phone sticky bar appears once the price and the main button are out of view', async () => {
  const o = await openPage('product.html?id=model-2002', { lang: 'ar', db: 'abort', viewport: { width: 390, height: 844 } });
  await o.page.waitForSelector('#pd-bundle:not([hidden])');
  await o.page.evaluate(() => document.querySelector('.pd-details').scrollIntoView({ block: 'start' }));
  await o.page.waitForTimeout(500);
  const on = await o.page.evaluate(() => document.getElementById('pd-sticky').classList.contains('is-on'));
  await o.close();
  assert.equal(on, true);
});
