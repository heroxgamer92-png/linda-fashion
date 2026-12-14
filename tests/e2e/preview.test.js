// Owner preview (admin "Preview" button): product.html?preview=<slug>&lf_preview=1.
// The admin session and the database are mocked; nothing real is contacted.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const FAKE_JWT = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, aal: 'aal2', email: 'owner@example.test' }) + '.x';

/* A draft built from Model 2002: its own slug, draft status, one pending private image */
function draftRow() {
  const d = JSON.parse(JSON.stringify(SNAPSHOT.products.find((p) => p.slug === 'model-2002')));
  d.slug = 'model-2099'; d.model_number = '2099'; d.name_en = 'Model 2099'; d.name_ar = 'موديل 2099'; d.status = 'draft';
  const img = d.product_variants[0].variant_images.find((i) => i.slot === 'model_back');
  img.review_status = 'pending'; img.storage_path = 'catalog-private/model-2099/back.webp';
  return d;
}

async function openPreview(slug, { admin = true } = {}) {
  const { browser, base } = await setup();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((tok) => {
    localStorage.setItem('linda.sb.session.v1', JSON.stringify({ access_token: tok, refresh_token: 'r', token_type: 'bearer', expires_in: 3600 }));
  }, FAKE_JWT);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const rows = [...SNAPSHOT.products, draftRow()];
  await page.route('**/*.supabase.co/**', async (route) => {
    const url = decodeURIComponent(route.request().url());
    let body;
    if (url.includes('/rpc/is_admin')) body = admin;
    else if (url.includes('/object/sign/')) body = { signedURL: '/object/sign/fake.webp?token=t' };
    else if (url.includes('/rest/v1/site_settings')) body = Object.entries(SNAPSHOT.settings).map(([key, value]) => ({ key, value }));
    else if (url.includes('/rest/v1/products')) {
      const m = url.match(/slug=eq\.([^&]+)/);
      body = m ? rows.filter((r) => r.slug === m[1]) : rows.filter((r) => r.status === 'published');
    } else return route.abort('connectionrefused');
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await page.goto(base + 'product.html?preview=' + slug + '&lf_preview=1');
  return { page, ctx, errors };
}

const state = (page) => page.evaluate(() => ({
  name: document.getElementById('pd-name').textContent.trim(),
  code: document.getElementById('pd-code').textContent.trim(),
  templateBanner: !document.getElementById('template-banner').hidden,
  previewBanner: !document.getElementById('preview-banner').hidden,
  notFound: !document.getElementById('product-notfound').hidden,
  image: !!document.querySelector('#gallery-main-slot img'),
  pendingChip: !!document.querySelector('.pending-chip'),
  swatches: document.querySelectorAll('#pd-colors .color-swatch').length
}));

test('preview of a published design shows that design, not the empty template', async () => {
  const o = await openPreview('model-2002');
  await o.page.waitForFunction(() => /2002/.test(document.getElementById('pd-name').textContent), null, { timeout: 10000 });
  const s = await state(o.page);
  await o.page.click('#pd-colors .color-swatch:nth-child(3)');
  const url = o.page.url();
  await o.ctx.close();
  assert.deepEqual(o.errors, []);
  assert.equal(s.code, '2002');
  assert.equal(s.templateBanner, false);
  assert.equal(s.previewBanner, true);
  assert.equal(s.notFound, false);
  assert.equal(s.image, true);
  assert.equal(s.swatches, 5);
  assert.match(url, /lf_preview=1/, 'changing colour keeps the preview link');
  assert.match(url, /preview=model-2002/);
});

test('preview of a draft shows the draft and its pending photo with a chip', async () => {
  const o = await openPreview('model-2099');
  await o.page.waitForFunction(() => /2099/.test(document.getElementById('pd-name').textContent), null, { timeout: 10000 });
  await o.page.click('.slot-tab[data-slot="modelBack"]');
  await o.page.waitForTimeout(400);
  const s = await state(o.page);
  await o.ctx.close();
  assert.deepEqual(o.errors, []);
  assert.equal(s.code, '2099');
  assert.equal(s.templateBanner, false);
  assert.equal(s.pendingChip, true, 'pending view visible to the owner, marked as pending');
});

test('a visitor who is not the owner is sent to sign-in', async () => {
  const o = await openPreview('model-2099', { admin: false });
  await o.page.waitForURL(/admin\/index\.html\?reason=forbidden/, { timeout: 8000 });
  const draftShown = await o.page.evaluate(() => /2099/.test(document.body.innerText));
  await o.ctx.close();
  assert.equal(draftShown, false);
});
