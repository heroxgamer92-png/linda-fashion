// CS-10: Winter and Summer chapters on Collections.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

const chapters = (page) => page.evaluate(() => Array.from(document.querySelectorAll('#chapters .chapter')).map((c) => ({
  id: c.id, cards: c.querySelectorAll('.product-card').length,
  img: (c.querySelector('.chapter-media img') || {}).getAttribute ? c.querySelector('.chapter-media img').getAttribute('src') : '',
  line: c.querySelector('.chapter-line').textContent
})));

test('today: a Winter chapter with both designs, no Summer chapter, no empty-state text', async () => {
  const o = await openPage('collections.html', { lang: 'ar', db: 'healthy' });
  await o.page.waitForSelector('#chapters .chapter');
  const r = await chapters(o.page);
  const empty = await o.page.evaluate(() => Array.from(document.querySelectorAll('.empty-state')).some((e) => e.getClientRects().length));
  await o.close();
  assert.deepEqual(r.map((c) => [c.id, c.cards]), [['winter', 2]]);
  assert.equal(empty, false);
});

test('a Summer design makes the Summer chapter appear', async () => {
  const mixed = SNAPSHOT.products.map((p, i) => Object.assign({}, p, { season: i === 0 ? 'summer' : 'winter' }));
  const o = await openPage('collections.html', { lang: 'en', db: { mode: 'healthy', products: mixed }, snapshot: { products: mixed } });
  await o.page.waitForFunction(() => document.querySelectorAll('#chapters .chapter').length === 2);
  const r = await chapters(o.page);
  await o.close();
  assert.deepEqual(r.map((c) => [c.id, c.cards]), [['winter', 1], ['summer', 1]]);
});

test('owner settings: a safe chapter photo and line are used, an unsafe photo is ignored', async () => {
  const settings = Object.assign({}, SNAPSHOT.settings, {
    'season.winter.image': 'assets/img/products/model-2002/navy/model-front.jpg',
    'season.winter.line_en': 'Deep colours for the cold months.'
  });
  let o = await openPage('collections.html', { lang: 'en', db: { mode: 'healthy', settings }, snapshot: { settings } });
  await o.page.waitForSelector('#chapters .chapter');
  let r = await chapters(o.page);
  await o.close();
  assert.equal(r[0].img, 'assets/img/products/model-2002/navy/model-front.jpg');
  assert.equal(r[0].line, 'Deep colours for the cold months.');

  const bad = Object.assign({}, SNAPSHOT.settings, { 'season.winter.image': 'https://evil.example/x.jpg"><script>alert(1)</script>' });
  o = await openPage('collections.html', { lang: 'en', db: { mode: 'healthy', settings: bad }, snapshot: { settings: bad } });
  await o.page.waitForSelector('#chapters .chapter');
  r = await chapters(o.page);
  const scripts = await o.page.evaluate(() => document.querySelectorAll('#chapters script').length);
  await o.close();
  assert.match(r[0].img, /^assets\/img\/products\//);
  assert.equal(scripts, 0);
});

test('Home → Winter reaches the chapter in two taps or fewer (hero action lands on #winter)', async () => {
  const o = await openPage('index.html', { lang: 'ar', db: 'healthy', viewport: { width: 390, height: 844 } });
  await o.page.click('#hero-cta');
  await o.page.waitForSelector('#winter');
  await o.page.waitForTimeout(300);
  const r = await o.page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('winter').getBoundingClientRect().top) }));
  await o.close();
  assert.equal(r.hash, '#winter');
  assert.ok(r.top >= 0 && r.top < 200, 'chapter at the top of the screen, got ' + r.top);
});

test('both sources down: an honest error with retry, not an empty state', async () => {
  const o = await openPage('collections.html', { lang: 'ar', db: 'abort', snapshot: '404' });
  await o.page.waitForSelector('#collections-error:not([hidden])');
  const r = await o.page.evaluate(() => ({ empty: !document.getElementById('collections-empty').hidden,
    chapters: !document.getElementById('chapters').hidden, loading: document.getElementById('chapters-loading').getClientRects().length > 0 }));
  await o.close();
  assert.deepEqual(r, { empty: false, chapters: false, loading: false });
});
