// Browser helpers for the e2e tests. Needs the `playwright` package (dev/CI only —
// the site itself has no npm dependency). Supabase is never contacted: every
// *.supabase.co request is answered here according to the chosen mode.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { start, ROOT } = require('./server');

const SNAPSHOT = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist/catalog-snapshot.json'), 'utf8'));
const OUT = path.join(ROOT, 'tests/output');

/* db modes
   'abort'   — every request fails at once (blocked host, offline)
   'hang'    — requests never get an answer (paused project, captive network)
   'healthy' — answers from the committed snapshot, like the live database would
   { mode:'healthy', delay, products, settings } — healthy with a delay and/or other data
   snapshot modes: 'real' | '404' | 'empty' | { products, settings } */
async function routeSupabase(page, db) {
  const cfg = typeof db === 'string' ? { mode: db } : db;
  await page.route('**/*.supabase.co/**', async (route) => {
    const url = route.request().url();
    if (cfg.mode === 'abort') return route.abort('connectionrefused');
    if (cfg.mode === 'hang') return; /* never answered */
    if (cfg.delay) await new Promise((r) => setTimeout(r, cfg.delay));
    let body = null;
    if (url.includes('/rest/v1/site_settings')) {
      const s = cfg.settings || SNAPSHOT.settings;
      body = Object.keys(s).map((k) => ({ key: k, value: s[k] }));
    } else if (url.includes('/rest/v1/products')) {
      body = cfg.products || SNAPSHOT.products;
    }
    if (body === null) return route.abort('connectionrefused');
    try {
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    } catch (e) { /* page already closed */ }
  });
}

async function routeSnapshot(page, snapshot) {
  if (!snapshot || snapshot === 'real') return;
  await page.route('**/catalog-snapshot.json', (route) => {
    if (snapshot === '404') return route.fulfill({ status: 404, body: 'not found' });
    const data = snapshot === 'empty'
      ? Object.assign({}, SNAPSHOT, { count: 0, products: [] })
      : Object.assign({}, SNAPSHOT, snapshot);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
  });
}

/* Records, from the first paint on, when each catalogue state became visible.
   Visible = in the layout (not hidden / display:none), whatever its opacity —
   text readers and crawlers see it either way. */
const MONITOR = `(() => {
  const seen = {};
  const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const probes = {
    cards: () => document.querySelectorAll('#designs-grid .product-card, #featured-grid .product-card').length > 0 &&
                 (vis(document.getElementById('designs-grid')) || vis(document.getElementById('featured-grid'))),
    error: () => vis(document.getElementById('designs-error')),
    empty: () => ['designs-empty', 'featured-empty', 'collections-empty'].some((id) => vis(document.getElementById(id))),
    skeleton: () => vis(document.getElementById('designs-skeleton')),
    productName: () => { const h = document.getElementById('pd-name'); return !!h && vis(h) && /\\d/.test(h.textContent); },
    placeholderTitle: () => { const h = document.getElementById('pd-name'); return !!h && vis(h) && h.textContent.trim() === 'LINDA FASHION'; }
  };
  const tick = () => {
    const t = performance.now();
    for (const k in probes) { try { if (probes[k]()) { if (!(k in seen)) seen[k] = t; } } catch (e) {} }
  };
  window.__lfSeen = seen;
  window.__lfShifts = [];
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__lfShifts.push({ t: e.startTime, v: e.value }); }))
      .observe({ type: 'layout-shift', buffered: true });
  } catch (e) {}
  document.addEventListener('DOMContentLoaded', tick);
  setInterval(tick, 40);
})();`;

let shared = null;
async function setup() {
  if (shared) return shared;
  const srv = await start();
  const browser = await chromium.launch();
  shared = { srv, browser, base: srv.base };
  return shared;
}
async function teardown() {
  if (!shared) return;
  await shared.browser.close();
  await shared.srv.close();
  shared = null;
}

async function openPage(route, opts = {}) {
  const { browser, base } = await setup();
  const ctx = await browser.newContext({
    viewport: opts.viewport || { width: 390, height: 844 },
    javaScriptEnabled: opts.js !== false,
    reducedMotion: opts.reducedMotion ? 'reduce' : 'no-preference',
    isMobile: !!opts.isMobile, hasTouch: !!opts.isMobile
  });
  /* lang 'none' = a first-time visitor with no saved choice */
  if (opts.lang !== 'none') await ctx.addInitScript((l) => { try { localStorage.setItem('lf-lang', l); } catch (e) {} }, opts.lang || 'en');
  await ctx.addInitScript(MONITOR);
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => {
    const u = r.url();
    if (u.startsWith(base.replace(/dist\/$/, '')) && r.status() >= 400 && !/catalog-snapshot\.json/.test(u)) failed.push(r.status() + ' ' + u);
  });
  await routeSupabase(page, opts.db || 'abort');
  await routeSnapshot(page, opts.snapshot || 'real');
  if (opts.stubWindowOpen) await page.addInitScript(() => { window.__opened = []; window.open = (u) => { window.__opened.push(String(u)); return null; }; });
  const response = await page.goto(base + route, { waitUntil: opts.waitUntil || 'load' });
  return { page, ctx, errors, failed, response, close: () => ctx.close() };
}

function saveShot(page, name) {
  fs.mkdirSync(OUT, { recursive: true });
  return page.screenshot({ path: path.join(OUT, name + '.png') });
}

module.exports = { setup, teardown, openPage, saveShot, SNAPSHOT, OUT };
