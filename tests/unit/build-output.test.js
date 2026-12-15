// Checks on the committed build output (dist/), no browser needed.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const DIST = path.resolve(__dirname, '../../dist');
const pages = [];
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p); else if (f.endsWith('.html')) pages.push(p);
  }
})(DIST);

test('no unexpanded build token is left in any page', () => {
  for (const p of pages) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), /\{\{?[A-Z_]+(:\d+)?\}?\}/, path.relative(DIST, p));
});

test('every WhatsApp icon is the official glyph (bubble + handset)', () => {
  let n = 0;
  for (const p of pages) {
    const html = fs.readFileSync(p, 'utf8');
    assert.doesNotMatch(html, /M19\.11 17\.205/, 'old icon in ' + path.relative(DIST, p));
    n += (html.match(/class="wa-icon"/g) || []).length;
  }
  assert.ok(n >= 8, 'expected the icon on the public pages, found ' + n);
});
