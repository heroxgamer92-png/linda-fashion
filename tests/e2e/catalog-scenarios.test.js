// Catalogue loading scenarios — plan §4.4 / CS-01. Each test watches the page
// from the first paint and records when cards, the error state and the
// "empty" blocks became visible.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown, saveShot, SNAPSHOT } = require('../lib/harness');

after(teardown);

const LOAD_BUDGET_MS = 1500; /* designs visible within 1.5 s of the page's load event */

async function observe(page, ms) {
  await page.waitForTimeout(ms);
  return page.evaluate(() => ({
    seen: Object.assign({}, window.__lfSeen),
    shifts: window.__lfShifts.slice(),
    load: performance.getEntriesByType('navigation')[0].loadEventEnd,
    state: document.documentElement.getAttribute('data-catalog')
  }));
}
const fmt = (o) => JSON.stringify(o.seen) + ' load=' + Math.round(o.load) + ' state=' + o.state;

for (const [name, db, wait] of [['healthy database', 'healthy', 3000], ['database fails fast', 'abort', 3000], ['database hangs', 'hang', 10000]]) {
  test('designs: ' + name + ' — designs shown at once, never an error or "empty"', { timeout: 60000 }, async () => {
    const p = await openPage('designs.html', { db });
    const o = await observe(p.page, wait);
    await saveShot(p.page, 'scenario-' + db);
    await p.close();
    assert.ok('cards' in o.seen, 'designs never appeared — ' + fmt(o));
    assert.ok(o.seen.cards <= o.load + LOAD_BUDGET_MS, `designs took ${Math.round(o.seen.cards - o.load)} ms after load — ` + fmt(o));
    assert.ok(!('error' in o.seen), '"could not load" was shown — ' + fmt(o));
    assert.ok(!('empty' in o.seen), '"Coming Soon" was shown although designs exist — ' + fmt(o));
    assert.deepEqual(p.errors, []);
  });
}

test('designs: database AND snapshot fail — calm error with Try again + WhatsApp, never "empty"', { timeout: 60000 }, async () => {
  const p = await openPage('designs.html', { db: 'abort', snapshot: '404' });
  const o = await observe(p.page, 8000);
  const retry = await p.page.isVisible('#designs-retry');
  const wa = await p.page.isVisible('#designs-error a[href*="wa.me/"]');
  await saveShot(p.page, 'scenario-both-fail');
  await p.close();
  assert.ok('error' in o.seen, 'no error state — ' + fmt(o));
  assert.ok(retry && wa, 'error state lacks Try again or WhatsApp');
  assert.ok(!('empty' in o.seen), 'claimed the catalogue is empty — ' + fmt(o));
});

test('designs: genuinely empty catalogue — the honest empty state, and only that', { timeout: 60000 }, async () => {
  const p = await openPage('designs.html', { db: 'abort', snapshot: 'empty' });
  const o = await observe(p.page, 4000);
  await saveShot(p.page, 'scenario-empty');
  await p.close();
  assert.ok('empty' in o.seen, 'empty state not shown — ' + fmt(o));
  assert.ok(!('error' in o.seen), 'error shown for an empty catalogue — ' + fmt(o));
  assert.ok(!('cards' in o.seen));
});

test('designs: live data newer than the snapshot — snapshot first, then one quiet update', { timeout: 60000 }, async () => {
  const products = JSON.parse(JSON.stringify(SNAPSHOT.products));
  products[0].name_en = products[0].name_en + ' (updated)';
  const p = await openPage('designs.html', { db: { mode: 'healthy', delay: 3000, products } });
  const o = await observe(p.page, 6000);
  const names = await p.page.$$eval('#designs-grid .product-card h3', (hs) => hs.map((h) => h.textContent));
  await p.close();
  assert.ok('cards' in o.seen && o.seen.cards <= o.load + LOAD_BUDGET_MS, 'snapshot designs not shown first — ' + fmt(o));
  assert.ok(names.some((n) => /\(updated\)/.test(n)), 'live update never rendered: ' + names.join(', '));
  const after = o.shifts.filter((s) => s.t > o.seen.cards).reduce((a, s) => a + s.v, 0);
  assert.ok(after <= 0.05, 'layout shift after the update: ' + after.toFixed(3));
  assert.ok(!('error' in o.seen) && !('empty' in o.seen), fmt(o));
});

test('home + collections: database hangs — no "Coming Soon" / "No collections" while designs exist', { timeout: 60000 }, async () => {
  for (const route of ['index.html', 'collections.html']) {
    const p = await openPage(route, { db: 'hang' });
    const o = await observe(p.page, 10000);
    await p.close();
    assert.ok(!('empty' in o.seen), route + ': empty block shown — ' + fmt(o));
    assert.deepEqual(p.errors, [], route);
  }
});

test('design page: database hangs — real name at once, never the "LINDA FASHION" placeholder', { timeout: 60000 }, async () => {
  const p = await openPage('product.html?id=model-2002', { db: 'hang' });
  const o = await observe(p.page, 10000);
  await p.close();
  assert.ok('productName' in o.seen && o.seen.productName <= o.load + LOAD_BUDGET_MS, 'design name late or missing — ' + fmt(o));
  assert.ok(!('placeholderTitle' in o.seen), 'placeholder title shown — ' + fmt(o));
});

test('no JavaScript: nothing claims the catalogue is empty; WhatsApp is reachable', { timeout: 60000 }, async () => {
  for (const route of ['index.html', 'designs.html', 'collections.html']) {
    const p = await openPage(route, { js: false });
    const text = await p.page.evaluate(() => document.body.innerText);
    const wa = await p.page.$$eval('a[href*="wa.me/"]', (as) => as.filter((a) => a.getClientRects().length).length);
    await p.close();
    assert.ok(!/Coming Soon|could not load|No collections have been published/i.test(text), route + ' shows an empty/error text without JS');
    assert.ok(wa > 0, route + ': no visible WhatsApp link without JS');
  }
});

test('design page: database AND snapshot fail — honest error with Try again, never "not found"', async () => {
  const o = await openPage('product.html?id=model-2002', { db: 'abort', snapshot: '404' });
  await o.page.waitForFunction(() => document.documentElement.getAttribute('data-catalog') === 'failed', null, { timeout: 15000 });
  const r = await o.page.evaluate(() => ({
    notFound: !document.getElementById('product-notfound').hidden,
    error: !document.getElementById('product-error').hidden,
    retry: !!document.getElementById('product-retry')
  }));
  await o.close();
  assert.deepEqual(r, { notFound: false, error: true, retry: true });
});

