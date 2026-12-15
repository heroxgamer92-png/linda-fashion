// CS-12: catalogue filters only above eight designs; phone filter sheet; filters kept in the URL.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

/* ten designs: the two real ones, five copies each (2001-a…, 2002-a…) */
function tenDesigns() {
  const out = [];
  for (let i = 0; i < 5; i++) for (const p of SNAPSHOT.products) {
    const c = JSON.parse(JSON.stringify(p));
    c.slug = p.slug + '-' + i; c.model_number = p.model_number + (i ? '-' + i : ''); c.id = p.id.slice(0, -1) + i;
    out.push(c);
  }
  return out;
}
const visible = (sel) => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; };

for (const vp of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`two designs at ${vp.width} px: no toolbar, no filter buttons, no one-season bar; designs come first`, async () => {
    const o = await openPage('designs.html', { lang: 'ar', db: 'abort', viewport: vp });
    await o.page.waitForSelector('#designs-grid .product-card');
    const r = await o.page.evaluate((vis) => {
      const v = new Function('sel', 'return (' + vis + ')(sel)');
      return { toolbar: v('#designs-toolbar'), phonebar: v('#catalog-phonebar'), seasons: v('.season-bar'),
        firstCardTop: Math.round(document.querySelector('#designs-grid .product-card').getBoundingClientRect().top) };
    }, visible.toString());
    await o.close();
    assert.deepEqual({ toolbar: r.toolbar, phonebar: r.phonebar, seasons: r.seasons }, { toolbar: false, phonebar: false, seasons: false });
    assert.ok(r.firstCardTop < vp.height * 0.75, 'first design starts in the first view: ' + r.firstCardTop);
  });
}

test('ten designs on a computer: inline toolbar; the search goes into the URL and survives a reload', async () => {
  const products = tenDesigns();
  const o = await openPage('designs.html', { lang: 'en', db: { mode: 'healthy', products }, snapshot: { products }, viewport: { width: 1440, height: 900 } });
  await o.page.waitForSelector('#designs-grid .product-card');
  assert.equal(await o.page.isVisible('#designs-toolbar'), true);
  assert.equal(await o.page.isVisible('#catalog-phonebar'), false);
  await o.page.fill('#designs-search', '2002');
  await o.page.waitForTimeout(300);
  assert.equal(await o.page.$$eval('#designs-grid .product-card', (c) => c.length), 5);
  assert.match(o.page.url(), /[?&]q=2002/);
  await o.page.reload();
  await o.page.waitForSelector('#designs-grid .product-card');
  await o.page.waitForTimeout(300);
  const r = await o.page.evaluate(() => [document.getElementById('designs-search').value, document.querySelectorAll('#designs-grid .product-card').length]);
  await o.close();
  assert.deepEqual(r, ['2002', 5]);
});

test('ten designs on a phone: Filter opens a modal sheet; nothing changes until Apply; Escape cancels; Reset; count', async () => {
  const products = tenDesigns();
  const o = await openPage('designs.html', { lang: 'en', db: { mode: 'healthy', products }, snapshot: { products }, viewport: { width: 390, height: 844 } });
  const pg = o.page;
  await pg.waitForSelector('#designs-grid .product-card');
  assert.equal(await pg.isVisible('#designs-toolbar'), false);
  assert.equal(await pg.isVisible('#catalog-phonebar'), true);
  const cards = () => pg.$$eval('#designs-grid .product-card', (c) => c.length);

  await pg.click('#open-filters');
  assert.equal(await pg.evaluate(() => document.getElementById('filter-sheet').open), true);
  assert.equal(await pg.evaluate(() => document.getElementById('filter-sheet').contains(document.activeElement)), true, 'focus moves into the sheet');
  await pg.fill('#designs-search', '2001');
  assert.equal(await pg.textContent('#filter-apply'), 'Show 5 designs');
  assert.equal(await cards(), 10, 'the page waits for Apply');
  /* focus stays inside the sheet */
  for (let i = 0; i < 10; i++) {
    await pg.keyboard.press('Tab');
    assert.equal(await pg.evaluate(() => document.getElementById('filter-sheet').contains(document.activeElement) || document.activeElement === document.body), true);
  }
  await pg.keyboard.press('Escape');
  await pg.waitForTimeout(200);
  assert.equal(await pg.evaluate(() => document.getElementById('filter-sheet').open), false);
  assert.equal(await pg.inputValue('#designs-search'), '', 'Escape cancels the change');
  assert.equal(await cards(), 10);
  assert.equal(await pg.evaluate(() => document.activeElement.id), 'open-filters', 'focus returns to the button');

  await pg.click('#open-filters');
  await pg.fill('#designs-search', '2001');
  await pg.click('#filter-apply');
  await pg.waitForTimeout(200);
  assert.equal(await cards(), 5);
  assert.equal((await pg.textContent('#open-filters')).replace(/\s+/g, ' ').trim(), 'Filter (1)');
  assert.match(pg.url(), /[?&]q=2001/);

  await pg.click('#open-sort');
  assert.equal(await pg.evaluate(() => document.activeElement.id), 'designs-sort');
  await pg.click('#filter-reset');
  assert.equal(await pg.textContent('#filter-apply'), 'Show 10 designs');
  await pg.click('#filter-apply');
  await pg.waitForTimeout(200);
  const r = { cards: await cards(), url: pg.url() };
  await o.close();
  assert.equal(r.cards, 10);
  assert.doesNotMatch(r.url, /[?&]q=/);
});
