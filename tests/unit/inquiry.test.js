// CS-11: the guided wholesale inquiry message (LF.buildInquiry).
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
function LF() {
  const window = { LF_I18N: { getLang: () => 'en', dict: { en: {}, ar: {} } }, console };
  window.window = window;
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/catalog.js'), 'utf8'), vm.createContext({ window, Intl, console }));
  return window.LF;
}
const lf = LF();
const ITEMS = [{ name: 'Model 2002', code: '2002', colours: ['Navy', 'Black'] }, { name: 'Model 2001', code: '2001', colours: [] }];

test('English: designs with colours, quantities, details; empty fields left out', () => {
  const m = lf.buildInquiry({ lang: 'en', items: ITEMS, quantities: '2002 navy 20 pcs', name: 'Sara', city: '', buyer: 'Shop owner' });
  assert.equal(m, [
    'Hello LINDA FASHION,', 'I would like a wholesale inquiry about:',
    '• Model 2002 — colours: Navy, Black', '• Model 2001 — all colours',
    'Quantities: 2002 navy 20 pcs', 'Name: Sara', 'Buyer type: Shop owner'
  ].join('\n'));
});

test('Arabic: Arabic labels, Arabic comma, Western digits kept as typed', () => {
  const m = lf.buildInquiry({ lang: 'ar', items: [{ name: 'موديل 2002', code: '2002', colours: ['كحلي', 'أسود'] }], name: 'سارة', city: 'القاهرة', buyer: 'صاحب محل' });
  assert.equal(m, ['مرحبًا LINDA FASHION،', 'أود الاستفسار بالجملة عن:', '• موديل 2002 — الألوان: كحلي، أسود', 'الاسم: سارة', 'المدينة: القاهرة', 'نوع التعامل: صاحب محل'].join('\n'));
  assert.doesNotMatch(m, /[٠-٩]/);
});

test('no design chosen: a general inquiry line', () => {
  assert.match(lf.buildInquiry({ lang: 'en', items: [], name: 'A' }), /^Hello LINDA FASHION,\nI would like a wholesale inquiry about your designs\.\nName: A$/);
});

test('the code is added when the name does not contain it', () => {
  assert.match(lf.buildInquiry({ lang: 'en', items: [{ name: 'Classic', code: '3001', colours: [] }] }), /• Classic \(3001\) — all colours/);
});

test('long selections stay under 1,000 characters, details are never cut, the rest is summarised', () => {
  const many = Array.from({ length: 60 }, (_, i) => ({ name: 'Model ' + (3000 + i), code: String(3000 + i), colours: ['Navy', 'Black', 'Olive', 'Burgundy'] }));
  const m = lf.buildInquiry({ lang: 'en', items: many, quantities: 'x'.repeat(2000), name: 'Sara', city: 'Cairo', buyer: 'Wholesale trader' });
  assert.ok(m.length <= 1000, 'length ' + m.length);
  assert.match(m, /\+ \d+ more designs/);
  assert.match(m, /Name: Sara\nCity: Cairo\nBuyer type: Wholesale trader$/);
  const q = lf.buildInquiry({ lang: 'ar', items: ITEMS, quantities: 'ك'.repeat(3000), name: 'سارة' });
  assert.ok(q.length <= 1000);
  assert.match(q, /…\nالاسم: سارة$/);
});

test('whitespace and line breaks in typed text cannot inject extra lines', () => {
  const m = lf.buildInquiry({ lang: 'en', items: [], name: 'Sara\n\nCity: fake', quantities: '  10 \n pcs ' });
  assert.equal(m.split('\n').length, 4);
  assert.match(m, /Quantities: 10 pcs/);
});

test('the WhatsApp link encodes the message safely (RTL text, line breaks, symbols)', () => {
  lf.WHATSAPP_NUMBER = '201012452636';
  const url = lf.waLink('مرحبًا & أهلًا\n#2002 ?');
  assert.match(url, /^https:\/\/wa\.me\/201012452636\?text=/);
  assert.equal(decodeURIComponent(url.split('?text=')[1]), 'مرحبًا & أهلًا\n#2002 ?');
  assert.doesNotMatch(url.split('?text=')[1], /[\s&#?]/);
});

test('Contact: a free message line after quantities, before the details; long messages are shortened', () => {
  const m = lf.buildInquiry({ lang: 'en', items: [{ name: '', code: '2002', colours: [] }], note: 'Do you ship to Riyadh?', name: 'Sara' });
  assert.equal(m, 'Hello LINDA FASHION,\nI would like a wholesale inquiry about:\n• 2002 — all colours\nMessage: Do you ship to Riyadh?\nName: Sara');
  const long = lf.buildInquiry({ lang: 'ar', items: [], note: 'س'.repeat(900), name: 'سارة' });
  assert.ok(long.length <= 1000);
  assert.match(long, /الرسالة: س+…\nالاسم: سارة$/);
});
