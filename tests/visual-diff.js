// Screenshot diff: 10 pages × AR/EN × 390/1440, database mocked (snapshot path), motion off.
//   node tests/visual-diff.js record  <dir>          # save reference screenshots
//   node tests/visual-diff.js compare <dir> [out]    # compare the current dist/ against them
// Pixels are compared inside Chromium (canvas), so no image package is needed.
// A page "changed" when more than 0.1 % of its pixels differ by more than a small tolerance;
// a diff image (changed pixels in magenta) is written for every changed page.
'use strict';
const fs = require('fs');
const path = require('path');
const { openPage, setup, teardown } = require('./lib/harness');

const PAGES = ['index.html', 'collections.html', 'designs.html', 'product.html?id=model-2001', 'product.html?id=model-2002',
  'wholesale.html', 'about.html', 'contact.html', '404.html', 'product.html?id=no-such-design'];
const SIZES = [[390, 844], [1440, 900]];
const name = (route, lang, w) => route.replace(/[^a-z0-9]+/gi, '_') + `-${lang}-${w}.png`;

async function shoot(dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const route of PAGES) for (const lang of ['ar', 'en']) for (const [w, h] of SIZES) {
    const o = await openPage(route, { lang, viewport: { width: w, height: h }, db: 'abort', reducedMotion: true });
    await o.page.evaluate(() => document.fonts.ready);
    await o.page.addStyleTag({ content: '*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}' });
    await o.page.evaluate(() => { document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')); });
    await o.page.waitForFunction(() => document.documentElement.getAttribute('data-catalog') !== 'loading', null, { timeout: 10000 }).catch(() => {});
    for (let round = 0; round < 3; round++) { /* lazy and script-added photos must be in every shot */
      await o.page.evaluate(async () => {
        const imgs = [...document.images];
        imgs.forEach((i) => { i.loading = 'eager'; });
        await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((ok) => { i.onload = i.onerror = ok; setTimeout(ok, 4000); }))));
        await Promise.all(imgs.map((i) => (i.decode ? i.decode().catch(() => {}) : null)));
      });
      await o.page.waitForTimeout(300);
    }
    await o.page.waitForTimeout(900);
    await o.page.screenshot({ path: path.join(dir, name(route, lang, w)), fullPage: true });
    await o.close();
  }
}

async function compare(refDir, outDir) {
  const tmp = path.join(outDir, 'current');
  await shoot(tmp);
  const { browser } = await setup();
  const page = await browser.newPage();
  const rows = [];
  for (const f of fs.readdirSync(tmp).filter((x) => x.endsWith('.png')).sort()) {
    const a = path.join(refDir, f);
    if (!fs.existsSync(a)) { rows.push({ page: f, changed: 'new', pct: '' }); continue; }
    const res = await page.evaluate(async ([ra, rb]) => {
      const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
      const [ia, ib] = await Promise.all([load(ra), load(rb)]);
      const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
      const ctx = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0); return x; };
      const xa = ctx(ia), xb = ctx(ib);
      const da = xa.getImageData(0, 0, w, h), db = xb.getImageData(0, 0, w, h);
      let diff = 0;
      for (let i = 0; i < da.data.length; i += 4) {
        const d = Math.abs(da.data[i] - db.data[i]) + Math.abs(da.data[i + 1] - db.data[i + 1]) + Math.abs(da.data[i + 2] - db.data[i + 2]);
        if (d > 48) { diff++; db.data[i] = 255; db.data[i + 1] = 0; db.data[i + 2] = 255; }
      }
      xb.putImageData(db, 0, 0);
      return { diff, total: w * h, sizeChanged: ia.width !== ib.width || ia.height !== ib.height, png: xb.canvas.toDataURL('image/png') };
    }, ['data:image/png;base64,' + fs.readFileSync(a).toString('base64'), 'data:image/png;base64,' + fs.readFileSync(path.join(tmp, f)).toString('base64')]);
    const pct = (100 * res.diff / res.total);
    const changed = pct > 0.1 || res.sizeChanged;
    if (changed) fs.writeFileSync(path.join(outDir, 'diff-' + f), Buffer.from(res.png.split(',')[1], 'base64'));
    rows.push({ page: f, changed: changed ? 'CHANGED' : 'same', pct: pct.toFixed(2) + ' %' + (res.sizeChanged ? ' (height changed)' : '') });
  }
  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(rows, null, 2));
  console.table(rows);
}

(async () => {
  const [mode, dir, out] = process.argv.slice(2);
  if (mode === 'record') await shoot(path.resolve(dir));
  else if (mode === 'compare') await compare(path.resolve(dir), path.resolve(out || 'tests/output/visual-diff'));
  else { console.error('usage: record <dir> | compare <dir> [out]'); process.exitCode = 2; }
  await teardown();
})().catch((e) => { console.error(e); process.exit(1); });
