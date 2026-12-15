// Admin settings: season chapter fields (CS-10). Session and database are mocked; nothing real is written.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, SNAPSHOT } = require('../lib/harness');

after(teardown);

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const FAKE_JWT = b64({ alg: 'none' }) + '.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, aal: 'aal2', email: 'owner@example.test' }) + '.x';

async function openSettings(stored) {
  const { browser, base } = await setup();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((tok) => {
    localStorage.setItem('linda.sb.session.v1', JSON.stringify({ access_token: tok, refresh_token: 'r', token_type: 'bearer', expires_in: 3600 }));
  }, FAKE_JWT);
  const page = await ctx.newPage();
  const errors = [], writes = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route('**/*.supabase.co/**', async (route) => {
    const req = route.request(), url = decodeURIComponent(req.url());
    let body = [];
    if (url.includes('/rpc/is_admin')) body = true;
    else if (url.includes('/auth/v1/user')) body = { id: 'u', email: 'owner@example.test', factors: [{ id: 'f', status: 'verified', factor_type: 'totp' }] };
    else if (url.includes('/rest/v1/site_settings')) {
      if (req.method() === 'POST') { writes.push(JSON.parse(req.postData())[0]); return route.fulfill({ status: 201, body: '' }); }
      body = Object.entries(stored).map(([key, value]) => ({ key, value }));
    }
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await page.goto(base + 'admin/settings.html');
  await page.waitForFunction(() => document.getElementById('s-wa').value !== '');
  return { page, ctx, errors, writes };
}

test('season fields load stored values and are saved with the other settings', async () => {
  const stored = Object.assign({}, SNAPSHOT.settings, { 'season.winter.line_ar': 'سطر تجريبي' });
  const o = await openSettings(stored);
  assert.equal(await o.page.inputValue('#s-winter-line-ar'), 'سطر تجريبي');
  await o.page.fill('#s-winter-image', 'assets/img/products/model-2001/black/model-front.jpg');
  await o.page.click('#settings-save');
  await o.page.waitForFunction(() => document.getElementById('settings-msg').getAttribute('data-kind') === 'info');
  const saved = Object.fromEntries(o.writes.map((w) => [w.key, w.value]));
  await o.ctx.close();
  assert.equal(saved['season.winter.image'], 'assets/img/products/model-2001/black/model-front.jpg');
  assert.equal(saved['season.winter.line_ar'], 'سطر تجريبي');
  assert.equal(saved['season.summer.image'], '');
  assert.deepEqual(o.errors, []);
});

test('an unsafe chapter photo is refused before anything is saved', async () => {
  const o = await openSettings(SNAPSHOT.settings);
  await o.page.fill('#s-summer-image', 'https://example.com/photo.jpg');
  await o.page.click('#settings-save');
  await o.page.waitForFunction(() => document.getElementById('settings-msg').getAttribute('data-kind') === 'error');
  const focused = await o.page.evaluate(() => document.activeElement.id);
  await o.ctx.close();
  assert.equal(o.writes.length, 0);
  assert.equal(focused, 's-summer-image');
});
