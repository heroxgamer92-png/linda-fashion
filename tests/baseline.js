// Records a dated baseline: screenshots + lab numbers. Not part of CI.
//   node tests/baseline.js docs/baseline-2026-12
// Lab numbers only (throttled Chromium on one machine), never field data.
'use strict';
const fs = require('fs');
const path = require('path');
const { openPage, setup, teardown } = require('./lib/harness');

const outDir = path.resolve(process.argv[2] || 'tests/output/baseline');
const shotDir = path.join(outDir, 'screenshots');
fs.mkdirSync(shotDir, { recursive: true });

const PAGES = [['home', 'index.html'], ['designs', 'designs.html'], ['product-2002', 'product.html?id=model-2002']];
const WIDTHS = [360, 390, 430, 768, 1440];

async function shots() {
  for (const [name, route] of PAGES) for (const lang of ['ar', 'en']) for (const w of WIDTHS) {
    const o = await openPage(route, { lang, viewport: { width: w, height: w < 700 ? 844 : 900 }, db: 'abort', reducedMotion: true });
    await o.page.waitForTimeout(1200);
    await o.page.screenshot({ path: path.join(shotDir, `${name}-${lang}-${w}.jpg`), type: 'jpeg', quality: 60 });
    await o.close();
  }
}

// "Slow 4G"-like: 150 ms RTT, 1.6 Mbit/s down, 4x CPU slowdown.
async function lab(route, db) {
  const { browser, base } = await setup();
  const o = await openPage('404.html', { viewport: { width: 390, height: 844 }, isMobile: true, db, lang: 'ar' });
  const cdp = await o.ctx.newCDPSession(o.page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  let bytes = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  await o.page.goto(base + route, { waitUntil: 'load', timeout: 60000 });
  await o.page.waitForTimeout(db === 'hang' ? 10000 : 4000);
  const m = await o.page.evaluate(() => new Promise((res) => {
    let lcp = 0, cls = 0;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { lcp = e.startTime; })).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) cls += e.value; })).observe({ type: 'layout-shift', buffered: true });
    setTimeout(() => res({ lcp: Math.round(lcp), cls: +cls.toFixed(3), cardsAt: window.__lfSeen && window.__lfSeen.cards ? Math.round(window.__lfSeen.cards) : null }), 300);
  }));
  await o.close();
  return { route, db, ...m, transferKB: Math.round(bytes / 1024) };
}

(async () => {
  await shots();
  const rows = [];
  for (const route of ['index.html', 'designs.html', 'product.html?id=model-2002']) for (const db of ['abort', 'hang']) rows.push(await lab(route, db));
  fs.writeFileSync(path.join(outDir, 'lab.json'), JSON.stringify({ date: new Date().toISOString(), profile: '390x844 mobile, 150 ms RTT, 1.6 Mbit/s, CPU x4, cache off, Arabic', rows }, null, 2));
  console.table(rows);
  await teardown();
})().catch((e) => { console.error(e); process.exit(1); });
