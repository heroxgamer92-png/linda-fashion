// Unit tests for the catalogue helpers (node:test, no packages).
// Loads the real browser files into a small fake `window`.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../..');
const SNAPSHOT = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/catalog-snapshot.json'), 'utf8'));

function load(lang) {
  const window = { LF_PREVIEW: true, LF_ROOT: '', LF_I18N: { getLang: () => lang, dict: { en: {}, ar: {} } }, console };
  window.window = window;
  const ctx = vm.createContext({ window, document: { readyState: 'complete', addEventListener() {} }, location: { pathname: '/admin/' }, Intl, console });
  for (const f of ['catalog.js', 'catalog-store.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js', f), 'utf8'), ctx, { filename: f });
  return window;
}

test('prices: never shown when empty, zero, negative or not a number', () => {
  const { LF } = load('en');
  for (const v of [null, undefined, 0, -5, '', 'abc', NaN, Infinity]) assert.equal(LF.formatPrice(v), null, String(v));
});

test('prices: EGP, no decimals, Western digits in both languages (D-09)', () => {
  assert.match(load('en').LF.formatPrice(1200), /^EGP\s?1,200$/);
  const ar = load('ar').LF.formatPrice(1200);
  assert.match(ar, /1,200/);
  assert.match(ar, /ج\.م/, 'Arabic keeps its currency label');
  assert.doesNotMatch(ar + load('ar').LF.formatNum(4500), /[٠-٩]/, 'no Arabic-Indic digits');
  assert.match(load('en').LF.formatPrice(4499.6), /4,500/);
});

test('design counts follow Arabic number agreement', () => {
  const ar = load('ar').LF, en = load('en').LF;
  assert.equal(en.designCount(1), '1 design');
  assert.equal(en.designCount(2), '2 designs');
  assert.equal(ar.designCount(1), 'تصميم واحد');
  assert.equal(ar.designCount(2), 'تصميمان');
  assert.equal(ar.designCount(5), '5 تصاميم');
  assert.equal(ar.designCount(11), '11 تصميمًا');
});

test('bundle offer: qty, price, regular value and saving come through from the data', () => {
  const w = load('en');
  const models = w.LINDA_STORE.shapeCatalog(SNAPSHOT.products, { includePending: false });
  for (const m of models) {
    const raw = SNAPSHOT.products.find((p) => p.slug === m.id);
    assert.deepEqual({ ...m.offer }, { qty: raw.bundle_qty, priceEGP: raw.bundle_price_egp, valueEGP: raw.bundle_regular_price_egp, saveEGP: raw.bundle_saving_egp });
    assert.equal(m.offer.valueEGP - m.offer.priceEGP, m.offer.saveEGP, m.id + ' saving = regular − bundle');
    assert.ok(m.offer.priceEGP <= m.offer.valueEGP, m.id + ' bundle never above its regular price');
  }
});

test('slots: pending photos are hidden publicly and listed as pending; private-bucket paths never public', () => {
  const w = load('en');
  const raw = JSON.parse(JSON.stringify(SNAPSHOT.products.slice(0, 1)));
  const imgs = raw[0].product_variants[0].variant_images;
  const back = imgs.find((i) => i.slot === 'model_back');
  back.review_status = 'pending';
  const front = imgs.find((i) => i.slot === 'model_front');
  front.storage_path = 'catalog-private/x/front.webp';
  const [m] = w.LINDA_STORE.shapeCatalog(raw, { includePending: false });
  const colour = raw[0].product_variants[0].color_slug;
  assert.equal(m.imagesByColor[colour].modelBack, undefined, 'pending back view is public');
  assert.deepEqual([...m.pendingSlots[colour]], ['modelBack']);
  assert.equal(m.imagesByColor[colour].modelFront, undefined, 'private-bucket path is public');
});

test('only published designs are listed', () => {
  const w = load('en');
  w.LINDA_CATALOG = [{ id: 'a', status: 'published' }, { id: 'b', status: 'draft' }, { id: 'c', status: 'archived' }];
  assert.deepEqual(w.LF.published().map((p) => p.id), ['a']);
});

test('inquiry message names the design code in both languages; falls back to the settings text', () => {
  const p = { designCode: '2002', nameEn: 'Model 2002', nameAr: 'موديل 2002' };
  assert.match(load('en').LF.inquiryMessage(p), /Model 2002.*2002/);
  assert.match(load('ar').LF.inquiryMessage(p), /موديل 2002.*2002/);
  const w = load('en');
  w.LF_SETTINGS = { default_inquiry_message_en: 'Hi from settings' };
  assert.equal(w.LF.inquiryMessage(null), 'Hi from settings');
  assert.ok(w.LF.waLink('a b').endsWith('?text=a%20b'));
});

test('D-07 bundle line: plain, per-piece value only when whole, nothing for an invalid bundle', () => {
  const en = load('en').LF, ar = load('ar').LF;
  assert.match(en.bundleLine({ qty: 4, priceEGP: 4200 }), /^4 pieces · EGP\s?4,200 \(EGP\s?1,050 each\)$/);
  assert.match(en.bundleLine({ qty: 4, priceEGP: 4500 }), /^4 pieces · EGP\s?4,500 \(EGP\s?1,125 each\)$/);
  assert.match(en.bundleLine({ qty: 3, priceEGP: 1000 }), /^3 pieces · EGP\s?1,000$/);
  const a = ar.bundleLine({ qty: 4, priceEGP: 4200 });
  assert.ok(a.startsWith('4 قطع · ') && /4,200/.test(a) && /1,050/.test(a) && /للقطعة/.test(a), a);
  for (const o of [null, {}, { qty: 1, priceEGP: 900 }, { qty: 4, priceEGP: 0 }, { qty: 2.5, priceEGP: 100 }]) assert.equal(en.bundleLine(o), null, JSON.stringify(o));
  assert.doesNotMatch(en.bundleLine({ qty: 4, priceEGP: 4200, valueEGP: 4800 }), /4,800|instead|save/i, 'no strike-through price or saving');
});

test('CS-13 srcset: repository photos get 480/768 WebP + master; every snapshot photo has its derivatives on disk', () => {
  const { LF } = load('en');
  assert.equal(LF.srcset('assets/img/products/model-2001/black/model-front.jpg'),
    'assets/img/products/model-2001/black/model-front-480.webp 480w, assets/img/products/model-2001/black/model-front-768.webp 768w, assets/img/products/model-2001/black/model-front.jpg 928w');
  assert.match(LF.srcset('../assets/img/products/model-2002/navy/isolated.jpg'), /^\.\.\/assets\/img\/products\/model-2002\/navy\/isolated-480\.webp 480w/);
  for (const s of ['', null, 'https://x.supabase.co/storage/v1/object/public/catalog-public/a.jpg', 'assets/img/arches.jpg', 'assets/img/products/a/../../x.jpg']) assert.equal(LF.srcset(s), '', String(s));
  const missing = [];
  for (const p of SNAPSHOT.products) for (const v of p.product_variants) for (const im of v.variant_images) {
    if (!/^assets\/img\/products\/.*\.jpg$/.test(im.storage_path)) continue;
    for (const w of [480, 768]) {
      const d = im.storage_path.replace(/\.jpg$/, '-' + w + '.webp');
      if (!fs.existsSync(path.join(ROOT, d)) || !fs.existsSync(path.join(ROOT, 'dist', d))) missing.push(d);
    }
  }
  assert.deepEqual(missing, []);
});
