// CS-11: guided wholesale inquiry, from a design page to the final WhatsApp URL.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

const waText = (href) => decodeURIComponent(href.split('?text=')[1] || '');

for (const lang of ['ar', 'en']) {
  test(`design page → guided inquiry → WhatsApp message with code, colour and language (${lang}, database down)`, async () => {
    const o = await openPage('product.html?id=model-2002', { lang, db: 'abort' });
    await o.page.waitForFunction(() => /design=model-2002/.test(document.getElementById('pd-multi').getAttribute('href')));
    await o.page.click('#pd-colors .color-swatch:nth-child(3)');   /* navy */
    await o.page.click('#pd-multi');
    await o.page.waitForSelector('.inq-design.is-on');
    const url = o.page.url();
    await o.page.fill('#inq-name', lang === 'ar' ? 'سارة' : 'Sara');
    await o.page.fill('#inq-qty', '20');
    const href = await o.page.getAttribute('#inq-send', 'href');
    await o.close();
    const text = waText(href);
    assert.match(url, /sel=model-2002:navy/);
    assert.match(href, /^https:\/\/wa\.me\/\d+\?text=/);
    if (lang === 'ar') {
      assert.match(text, /^مرحبًا LINDA FASHION،/);
      assert.match(text, /موديل 2002 — الألوان: كحلي/);
      assert.match(text, /الكميات: 20\nالاسم: سارة/);
    } else {
      assert.match(text, /^Hello LINDA FASHION,/);
      assert.match(text, /Model 2002 — colours: Navy/);
      assert.match(text, /Quantities: 20\nName: Sara/);
    }
    assert.ok(text.length <= 1000);
  });
}

test('picking a colour picks the design; unticking clears it; the URL follows', async () => {
  const o = await openPage('wholesale.html', { lang: 'en', db: 'healthy' });
  await o.page.waitForSelector('.inq-design');
  await o.page.click('.inq-design[data-slug="model-2001"] .swatch[data-colour="black"]');
  let r = await o.page.evaluate(() => ({ on: document.querySelector('.inq-design[data-slug="model-2001"] input').checked, url: location.search, text: document.getElementById('inq-preview').textContent }));
  assert.equal(r.on, true);
  assert.match(r.url, /sel=model-2001:black/);
  assert.match(r.text, /Model 2001 — colours: Black/);
  await o.page.click('.inq-design[data-slug="model-2001"] input');
  r = await o.page.evaluate(() => ({ url: location.search, text: document.getElementById('inq-preview').textContent, pressed: document.querySelectorAll('.inq-design[data-slug="model-2001"] .swatch[aria-pressed="true"]').length }));
  await o.close();
  assert.equal(r.url, '');
  assert.equal(r.pressed, 0);
  assert.match(r.text, /about your designs\./);
});

test('without a name WhatsApp does not open; the field explains why', async () => {
  const o = await openPage('wholesale.html', { lang: 'ar', db: 'healthy' });
  await o.page.waitForSelector('.inq-design');
  let popup = false;
  o.page.context().on('page', () => { popup = true; });
  await o.page.click('#inq-send');
  await o.page.waitForTimeout(300);
  const r = await o.page.evaluate(() => ({ err: !document.getElementById('inq-name-err').hidden, focus: document.activeElement.id, invalid: document.getElementById('inq-name').getAttribute('aria-invalid') }));
  await o.close();
  assert.equal(popup, false);
  assert.deepEqual(r, { err: true, focus: 'inq-name', invalid: 'true' });
});

test('snapshot and database both down: a design-code field replaces the picker, the message still works', async () => {
  const o = await openPage('wholesale.html?design=2002', { lang: 'en', db: 'abort', snapshot: '404' });
  await o.page.waitForSelector('#inq-code-fallback:not([hidden])');
  await o.page.fill('#inq-code', '2002');
  await o.page.fill('#inq-name', 'Sara');
  const text = waText(await o.page.getAttribute('#inq-send', 'href'));
  await o.close();
  assert.match(text, /• 2002 — all colours\nName: Sara/);
});

test('no shop vocabulary on public pages (no add to cart, checkout or buy now)', async () => {
  const bad = [];
  for (const route of ['index.html', 'collections.html', 'designs.html', 'product.html?id=model-2002', 'wholesale.html', 'about.html', 'contact.html']) {
    for (const lang of ['ar', 'en']) {
      const o = await openPage(route, { lang, db: 'healthy' });
      await o.page.waitForTimeout(300);
      const t = await o.page.evaluate(() => document.body.innerText);
      await o.close();
      const m = t.match(/add to (cart|bag)|checkout|buy now|basket|أضف إلى السلة|اشتر(ي)? الآن|إتمام الشراء|عربة التسوق/i);
      if (m) bad.push(route + ' ' + lang + ': ' + m[0]);
    }
  }
  assert.deepEqual(bad, []);
});

test('Contact form: name required, then WhatsApp opens with code, message and details (Arabic)', async () => {
  const o = await openPage('contact.html', { lang: 'ar', db: 'healthy' });
  const urls = [];
  await o.page.exposeFunction('__open', (u) => urls.push(u));
  await o.page.evaluate(() => { window.open = (u) => { window.__open(u); return null; }; });
  await o.page.click('.contact-form button[type="submit"]');
  const err = await o.page.evaluate(() => !document.getElementById('ct-name-err').hidden && document.activeElement.id);
  await o.page.fill('#ct-name', 'سارة');
  await o.page.fill('#ct-code', '2001');
  await o.page.fill('#ct-message', 'هل يتوفر اللون البيج؟');
  await o.page.click('.contact-form button[type="submit"]');
  await o.page.waitForTimeout(200);
  await o.close();
  assert.equal(err, 'ct-name');
  assert.equal(urls.length, 1);
  assert.equal(waText(urls[0]), 'مرحبًا LINDA FASHION،\nأود الاستفسار بالجملة عن:\n• 2001 — كل الألوان\nالرسالة: هل يتوفر اللون البيج؟\nالاسم: سارة\nنوع التعامل: تاجر جملة');
});
