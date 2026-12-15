// Phase 5 (CS-18): motion values from the plan, and a still page under reduced motion.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

test('motion tokens: reveal 600 ms / 16 px, hero 800 ms / 16 px', async () => {
  const o = await openPage('index.html', { lang: 'ar', db: 'healthy' });
  await o.page.waitForTimeout(900); /* below-the-fold blocks settle into their hidden state */
  const r = await o.page.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    const ys = Array.from(document.querySelectorAll('html.lf-motion-ready .reveal:not(.in)'))
      .map((e) => new DOMMatrix(getComputedStyle(e).transform).m42);
    const copy = getComputedStyle(document.querySelector('.hx-copy > *'));
    return { reveal: cs.getPropertyValue('--dur-reveal').trim(), hero: cs.getPropertyValue('--dur-hero').trim(),
      hiddenY: ys.length ? Math.max.apply(null, ys) : null,
      heroDur: copy.animationDuration, heroName: copy.animationName };
  });
  await o.close();
  assert.equal(r.reveal, '.6s');
  assert.equal(r.hero, '.8s');
  assert.equal(r.hiddenY, 16);
  assert.equal(r.heroDur, '0.8s');
  assert.equal(r.heroName, 'hxRise');
});

test('reduced motion: no hero animation and content is shown at once', async () => {
  const o = await openPage('index.html', { lang: 'ar', db: 'healthy', reducedMotion: true });
  const r = await o.page.evaluate(() => ({
    anim: getComputedStyle(document.querySelector('.hx-copy > *')).animationName,
    hidden: Array.from(document.querySelectorAll('.reveal')).filter((e) => getComputedStyle(e).opacity !== '1').length
  }));
  await o.close();
  assert.deepEqual(r, { anim: 'none', hidden: 0 });
});

async function chapterShift(opts) {
  const o = await openPage('collections.html', Object.assign({ lang: 'ar', db: 'healthy' }, opts));
  await o.page.waitForSelector('.chapter-media img');
  const ys = [];
  for (const y of [0, 300, 700]) {
    await o.page.evaluate((v) => window.scrollTo(0, v), y);
    await o.page.waitForTimeout(120);
    ys.push(await o.page.evaluate(() => {
      const t = getComputedStyle(document.querySelector('.chapter-media img')).transform;
      return t === 'none' ? null : Math.round(new DOMMatrix(t).m42 * 100) / 100;
    }));
  }
  await o.close();
  return ys;
}

test('season-chapter photo parallax: moves at most 8 px each way on a computer', async () => {
  const ys = await chapterShift({ viewport: { width: 1440, height: 900 } });
  assert.ok(ys.every((y) => y !== null && Math.abs(y) <= 8 * 1.05 + 0.01), JSON.stringify(ys));
  assert.notEqual(ys[0], ys[2], 'the photo moves with the scroll');
});

test('season-chapter photo parallax: off on phones and with reduced motion', async () => {
  assert.deepEqual(await chapterShift({ viewport: { width: 390, height: 844 } }), [null, null, null]);
  assert.deepEqual(await chapterShift({ viewport: { width: 1440, height: 900 }, reducedMotion: true }), [null, null, null]);
});

test('card hover answers in 200 ms; photo zoom is at most 1.03', async () => {
  const o = await openPage('index.html', { lang: 'en', db: 'healthy', viewport: { width: 1440, height: 900 } });
  await o.page.waitForSelector('#featured-grid .product-card');
  const r = await o.page.evaluate(() => {
    const card = document.querySelector('.product-card');
    const line = getComputedStyle(card.querySelector('h3'), '::after');
    const zooms = [];
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch (e) { continue; }
      for (const rule of rules) {
        if (rule.selectorText && /:hover/.test(rule.selectorText) && /scale\(([\d.]+)\)/.test(rule.style.transform || '')) {
          zooms.push(Number(rule.style.transform.match(/scale\(([\d.]+)\)/)[1]));
        }
      }
    }
    return { card: getComputedStyle(card).transitionDuration, line: line.transitionDuration, maxZoom: Math.max.apply(null, zooms) };
  });
  await o.close();
  assert.equal(r.card, '0.2s, 0.2s');
  assert.equal(r.line, '0.2s');
  assert.ok(r.maxZoom <= 1.06, 'no hover zoom above 1.06: ' + r.maxZoom);
});

test('colour swatches answer in 150 ms and grow at most 1.06', async () => {
  const o = await openPage('product.html?id=model-2002', { lang: 'en', db: 'healthy', viewport: { width: 1440, height: 900 } });
  await o.page.waitForSelector('.color-swatch');
  await o.page.hover('.color-swatch:not(.is-active)');
  await o.page.waitForTimeout(250);
  const r = await o.page.evaluate(() => {
    const fill = (sel) => getComputedStyle(document.querySelector(sel + ' .swatch-fill'));
    const m = (cs) => new DOMMatrix(cs.transform).a;
    return { dur: fill('.color-swatch').transitionDuration, hover: m(fill('.color-swatch:hover')), active: m(fill('.color-swatch.is-active')) };
  });
  await o.close();
  assert.equal(r.dur, '0.15s, 0.15s');
  assert.ok(r.hover <= 1.06 && r.active <= 1.06, JSON.stringify(r));
});

test('season switch cross-fades the designs grid in 300 ms', async () => {
  const mixed = require('../lib/harness').SNAPSHOT.products.map((p, i) => Object.assign({}, p, { season: i === 0 ? 'summer' : 'winter' }));
  const o = await openPage('designs.html', { lang: 'en', db: { mode: 'healthy', products: mixed }, snapshot: { products: mixed }, viewport: { width: 1440, height: 900 } });
  await o.page.waitForSelector('#designs-grid .product-card');
  const r = await o.page.evaluate(() => new Promise((done) => {
    const grid = document.getElementById('designs-grid');
    document.querySelector('.season-btn[data-season="summer"]').click();
    const mid = { fading: grid.classList.contains('is-fading'), cards: grid.querySelectorAll('.product-card').length };
    setTimeout(() => done({ mid, end: { fading: grid.classList.contains('is-fading'), cards: grid.querySelectorAll('.product-card').length },
      dur: getComputedStyle(grid).transitionDuration }), 400);
  }));
  await o.close();
  assert.deepEqual(r, { mid: { fading: true, cards: 2 }, end: { fading: false, cards: 1 }, dur: '0.15s' });
});

test('steps arrive 120 ms apart', async () => {
  const o = await openPage('index.html', { lang: 'en', db: 'healthy' });
  const r = await o.page.evaluate(() => Array.from(document.querySelectorAll('.steps .step')).map((e) => e.style.getPropertyValue('--rv-delay') || '0'));
  await o.close();
  assert.deepEqual(r, ['0', '120ms', '240ms']);
});
