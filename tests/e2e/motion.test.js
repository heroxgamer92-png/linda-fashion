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
