// Owner decision D-09: Arabic is the default language; digits are Western in both languages.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

for (const db of ['abort', 'healthy']) {
  test(`first visit opens in Arabic and stays Arabic (database ${db})`, async () => {
    const o = await openPage('product.html?id=model-2002', { lang: 'none', db });
    await o.page.waitForFunction(() => /\d/.test(document.getElementById('pd-name').textContent));
    await o.page.waitForTimeout(600); /* live settings (default_language 'en' in the DB) must not flip it */
    const r = await o.page.evaluate(() => ({
      lang: document.documentElement.lang, dir: document.documentElement.dir,
      text: document.body.innerText
    }));
    await o.close();
    assert.equal(r.lang, 'ar');
    assert.equal(r.dir, 'rtl');
    assert.match(r.text, /1,100/, 'price in Western digits');
    assert.doesNotMatch(r.text, /[٠-٩]/, 'no Arabic-Indic digits on the page');
  });
}

test('a visitor who chose English keeps English', async () => {
  const o = await openPage('index.html', { lang: 'en', db: 'healthy' });
  await o.page.waitForTimeout(600);
  const lang = await o.page.evaluate(() => document.documentElement.lang);
  await o.close();
  assert.equal(lang, 'en');
});

test('the language switch saves the choice', async () => {
  const o = await openPage('designs.html', { lang: 'none', db: 'abort' });
  await o.page.click('[data-lang-btn="en"]');
  await o.page.reload();
  const r = await o.page.evaluate(() => [document.documentElement.lang, localStorage.getItem('lf-lang')]);
  await o.close();
  assert.deepEqual(r, ['en', 'en']);
});
