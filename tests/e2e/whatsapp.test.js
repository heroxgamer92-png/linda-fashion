// WhatsApp entry points — the only way a trader can order (plan §15.2).
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

const NUMBER = SNAPSHOT.settings.whatsapp_number;
const text = (href) => decodeURIComponent((href.split('text=')[1] || '').replace(/\+/g, ' '));

for (const [lang, db] of [['en', 'abort'], ['ar', 'abort'], ['en', 'healthy']]) {
  test(`design page inquiry (${lang}, database ${db}) names the design, colour and language`, { timeout: 60000 }, async () => {
    const p = await openPage('product.html?id=model-2002&color=navy', { lang, db });
    await p.page.waitForSelector('#pd-inquiry[href*="text="]', { timeout: 10000 });
    const href = await p.page.getAttribute('#pd-inquiry', 'href');
    const colour = await p.page.textContent('#pd-color-name');
    await p.close();
    assert.ok(href.startsWith('https://wa.me/' + NUMBER + '?'), href);
    const msg = text(href);
    assert.match(msg, /2002/);
    assert.ok(msg.includes(colour.trim()), `colour "${colour}" missing from: ${msg}`);
    assert.match(msg, lang === 'ar' ? /مرحب/ : /Hello/);
  });
}

test('contact card and contact form use the number when the database is down', { timeout: 60000 }, async () => {
  const p = await openPage('contact.html', { db: 'abort', stubWindowOpen: true });
  await p.page.waitForTimeout(1500);
  // contact.html has no float (it is itself the WhatsApp page): check its contact card
  const float = await p.page.getAttribute('a.contact-card', 'href');
  await p.page.fill('form[data-wa-form] [name="name"]', 'Test Trader');
  await p.page.click('form[data-wa-form] [type="submit"]');
  const opened = await p.page.evaluate(() => window.__opened);
  await p.close();
  assert.ok(float.startsWith('https://wa.me/' + NUMBER), float);
  assert.equal(opened.length, 1);
  assert.ok(opened[0].startsWith('https://wa.me/' + NUMBER) && /Test Trader/.test(text(opened[0])), opened[0]);
});

test('an empty WhatsApp number in the live settings hides WhatsApp (owner choice)', { timeout: 60000 }, async () => {
  const settings = Object.assign({}, SNAPSHOT.settings, { whatsapp_number: '', whatsapp_link: '' });
  const p = await openPage('product.html?id=model-2001', { db: { mode: 'healthy', settings } });
  await p.page.waitForTimeout(2500);
  const shown = await p.page.$$eval('a[href*="wa.me/"]', (as) => as.filter((a) => a.getClientRects().length).length);
  await p.close();
  assert.equal(shown, 0);
});
