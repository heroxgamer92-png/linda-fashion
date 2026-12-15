// Admin editor on a PUBLISHED design (owner report 2026-12-15). Session and database are mocked; nothing real is written.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const FAKE_JWT = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, aal: 'aal2', email: 'owner@example.test' }) + '.x';
const P2001 = SNAPSHOT.products.find((p) => p.slug === 'model-2001');

async function openEditor(lang) {
  const { browser, base } = await setup();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(([tok, l]) => {
    localStorage.setItem('linda.sb.session.v1', JSON.stringify({ access_token: tok, refresh_token: 'r', token_type: 'bearer', expires_in: 3600 }));
    localStorage.setItem('lf-lang', l);
  }, [FAKE_JWT, lang]);
  const page = await ctx.newPage();
  const errors = [], writes = [], broken = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (/assets\/img\//.test(r.url()) && r.status() >= 400) broken.push(r.url()); });
  await page.route('**/*.supabase.co/**', async (route) => {
    const req = route.request(), url = decodeURIComponent(req.url());
    let body = [];
    if (req.method() !== 'GET') { writes.push({ method: req.method(), url, body: req.postData() ? JSON.parse(req.postData()) : null }); }
    if (url.includes('/rpc/is_admin')) body = true;
    else if (url.includes('/auth/v1/user')) body = { id: 'u', email: 'owner@example.test', factors: [{ id: 'f', status: 'verified', factor_type: 'totp' }] };
    else if (req.method() === 'GET' && url.includes('/rest/v1/products?id=eq.')) body = [P2001];
    else if (req.method() === 'GET' && url.includes('/rest/v1/product_variants')) body = P2001.product_variants;
    else if (req.method() !== 'GET') return route.fulfill({ status: 204, body: '' });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await page.goto(base + 'admin/product-editor.html?id=' + P2001.id);
  await page.waitForFunction(() => document.querySelectorAll('.color-name-input').length > 0);
  return { page, ctx, errors, writes, broken };
}

for (const lang of ['ar', 'en']) {
  test(`published design (${lang}): the button reads "Save changes" and saving never touches the status`, async () => {
    const o = await openEditor(lang);
    assert.equal((await o.page.textContent('#save-btn-label')).trim(), lang === 'ar' ? 'حفظ التغييرات' : 'Save changes');
    await o.page.fill('input[data-field="color_name_ar"][data-i="0"]', 'جملي');
    await o.page.click('#save-btn');
    await o.page.waitForFunction(() => document.querySelector('#editor-msg, .editor-msg, [data-kind]') !== null && /حفظ|Saved/.test(document.body.innerText));
    await o.page.waitForTimeout(300);
    await o.ctx.close();
    const variantWrite = o.writes.find((w) => w.method === 'PATCH' && /product_variants\?id=eq\./.test(w.url) && w.body.color_name_ar === 'جملي');
    assert.ok(variantWrite, 'the colour name is saved');
    assert.equal(o.writes.filter((w) => w.body && 'status' in w.body).length, 0, 'no write changes the publish status');
    assert.deepEqual(o.errors, []);
  });
}

test('slot photos in the editor load from the admin folder (no broken images)', async () => {
  const o = await openEditor('ar');
  await o.page.waitForSelector('.slot-img');
  await o.page.waitForFunction(() => Array.from(document.querySelectorAll('.slot-img')).every((i) => i.complete && i.getAttribute('src')));
  const r = await o.page.evaluate(() => Array.from(document.querySelectorAll('.slot-img')).map((i) => i.naturalWidth));
  await o.ctx.close();
  assert.ok(r.length >= 4, 'photos rendered: ' + r.length);
  assert.ok(r.every((w) => w > 0), 'every photo decoded: ' + r.join(','));
  assert.deepEqual(o.broken, []);
});
