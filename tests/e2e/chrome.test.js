// CS-17: header, footer and the WhatsApp safe zone.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

const PAGES = ['index.html', 'collections.html', 'designs.html', 'wholesale.html', 'about.html', 'contact.html'];

/* Returns the interactive elements the floating WhatsApp button covers: first at the top of the page,
   then after bringing each element into view the way the browser does for keyboard focus. */
const FIND_OVERLAPS = async () => {
  const fl = document.querySelector('.wa-float');
  if (!fl) return [];
  const shown = () => { const cs = getComputedStyle(fl); return cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05; };
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const els = Array.from(document.querySelectorAll('main a, main button, main input, main select, main textarea, main [tabindex]'))
    .filter((el) => el.getClientRects().length && !el.closest('[hidden]') && getComputedStyle(el).visibility !== 'hidden');
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const out = [];
  const check = (el, when) => {
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.top >= innerHeight) return;
    const f = fl.getBoundingClientRect();
    if (!shown() || !hit(r, f)) return;
    /* covered = its centre is under the button, or more than 10 % of it is hidden
       (a large photo card whose corner passes under the button stays fully usable) */
    const cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2;
    const inter = Math.max(0, Math.min(r.right, f.right) - Math.max(r.left, f.left)) * Math.max(0, Math.min(r.bottom, f.bottom) - Math.max(r.top, f.top));
    const centre = cx >= f.left && cx <= f.right && cy >= f.top && cy <= f.bottom;
    if (centre || inter / (r.width * r.height) > 0.1) out.push(`${when}: ${el.tagName} "${(el.textContent || el.name || '').trim().slice(0, 30)}"`);
  };
  window.scrollTo(0, 0); await frame();
  els.forEach((el) => check(el, 'top'));
  for (const el of els) { el.scrollIntoView({ block: 'nearest' }); await frame(); check(el, 'in view'); }
  return out;
};

for (const lang of ['ar', 'en']) {
  for (const width of [360, 390, 430]) {
    test(`WhatsApp float covers nothing interactive (${lang}, ${width}px)`, async () => {
      const bad = [];
      for (const route of PAGES) {
        const o = await openPage(route, { lang, db: 'healthy', reducedMotion: true, viewport: { width, height: 800 } });
        await o.page.waitForTimeout(400);
        const found = await o.page.evaluate(`(${FIND_OVERLAPS})()`);
        await o.close();
        found.forEach((f) => bad.push(`${route} ${f}`));
      }
      assert.deepEqual(bad, []);
    });
  }
}

test('the float steps aside when the footer is on screen, and the footer has no admin link', async () => {
  const o = await openPage('about.html', { lang: 'ar', db: 'abort', reducedMotion: true });
  const r = await o.page.evaluate(async () => {
    const fl = document.querySelector('.wa-float');
    const wait = () => new Promise((res) => setTimeout(res, 300));
    window.scrollTo(0, 0); await wait();
    const atTop = getComputedStyle(fl).visibility;
    window.scrollTo(0, document.body.scrollHeight); await wait();
    return { atTop, atFooter: getComputedStyle(fl).visibility, admin: !!document.querySelector('.site-footer a[href*="admin"]') };
  });
  await o.close();
  assert.deepEqual(r, { atTop: 'visible', atFooter: 'hidden', admin: false });
});

test('header: five links, condenses after 80 px without moving the page', async () => {
  const o = await openPage('about.html', { lang: 'en', db: 'abort', viewport: { width: 1280, height: 800 } });
  const r = await o.page.evaluate(async () => {
    const h = document.querySelector('.site-header');
    const wait = () => new Promise((res) => setTimeout(res, 300));
    const before = h.getBoundingClientRect().height;
    window.scrollTo(0, 200); await wait();
    return { links: document.querySelectorAll('#site-nav a').length, condensed: h.classList.contains('is-condensed'),
      sameHeight: h.getBoundingClientRect().height === before };
  });
  await o.close();
  assert.deepEqual(r, { links: 5, condensed: true, sameHeight: true });
});

test('language switch keeps the page and the scroll position; targets are 44 px', async () => {
  const o = await openPage('about.html', { lang: 'ar', db: 'abort', viewport: { width: 390, height: 800 } });
  await o.page.evaluate(() => window.scrollTo(0, 600));
  await o.page.waitForTimeout(200);
  const sizes = await o.page.$$eval('[data-lang-btn]', (b) => b.map((x) => { const r = x.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  await o.page.click('[data-lang-btn="en"]');
  await o.page.waitForTimeout(200);
  const r = await o.page.evaluate(() => ({ lang: document.documentElement.lang, path: location.pathname, y: Math.round(scrollY) }));
  await o.close();
  assert.ok(sizes.every((s) => s >= 44), 'tap targets ' + sizes);
  assert.equal(r.lang, 'en');
  assert.match(r.path, /about\.html$/);
  assert.ok(Math.abs(r.y - 600) < 5, 'scroll kept, got ' + r.y);
});

test('tabbing through the header does not move the page', async () => {
  const o = await openPage('about.html', { lang: 'ar', db: 'abort', viewport: { width: 1280, height: 800 } });
  await o.page.evaluate(() => window.scrollTo(0, 700));
  await o.page.waitForTimeout(150);
  await o.page.focus('.brand');
  const ys = [];
  for (let i = 0; i < 7; i++) { await o.page.keyboard.press('Tab'); ys.push(await o.page.evaluate(() => Math.round(scrollY))); }
  await o.close();
  assert.ok(ys.every((y) => Math.abs(y - 700) < 3), 'scroll positions ' + ys);
});

for (const w of [360, 390, 430]) {
  test(`phone header at ${w} px shows LINDA FASHION beside the mark, in one row, no sideways scroll`, async () => {
    for (const lang of ['ar', 'en']) {
      const o = await openPage('index.html', { lang, db: 'abort', viewport: { width: w, height: 800 } });
      const r = await o.page.evaluate(() => {
        const n = document.querySelector('.brand-name').getBoundingClientRect();
        const a = document.querySelector('.header-actions').getBoundingClientRect();
        const h = document.querySelector('.hamburger').getBoundingClientRect();
        const apart = (x, y) => x.right <= y.left || y.right <= x.left;
        return { text: document.querySelector('.brand-name').textContent, shown: n.width > 0,
          clear: apart(n, a) && apart(n, h), oneRow: Math.abs(n.top + n.height / 2 - (a.top + a.height / 2)) < 12,
          sideways: document.documentElement.scrollWidth > innerWidth };
      });
      await o.close();
      assert.deepEqual(r, { text: 'LINDA FASHION', shown: true, clear: true, oneRow: true, sideways: false }, lang);
    }
  });
}
