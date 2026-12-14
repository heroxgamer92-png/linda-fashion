// WCAG contrast for every text / background pair the visual system uses (plan §7.1).
// Reads the tokens straight from assets/css/style.css.
'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const css = fs.readFileSync(path.resolve(__dirname, '../../assets/css/style.css'), 'utf8');
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')));
const raw = {};
for (const m of root.matchAll(/--([\w-]+):\s*([^;]+);/g)) raw[m[1]] = m[2].trim();
function hex(name) {
  let v = raw[name];
  for (let i = 0; i < 5 && v && v.startsWith('var('); i++) v = raw[v.slice(6, -1)];
  assert.match(String(v), /^#[0-9a-f]{6}$/i, '--' + name + ' is not a plain hex colour');
  return v;
}
function lum(h) {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(hex(a)), lum(hex(b))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [foreground, background, minimum, where it is used]
const PAIRS = [
  ['plum', 'ivory', 4.5, 'headings, secondary button'],
  ['lf-ink', 'ivory', 4.5, 'body text'],
  ['gray', 'ivory', 4.5, 'captions (never below 14px)'],
  ['gray', 'cream', 4.5, 'captions on cards / sheet'],
  ['lf-gold-text', 'ivory', 4.5, 'kickers, accented prices'],
  ['lf-gold-text', 'cream', 4.5, 'kickers on cards'],
  ['plum', 'lf-ivory-deep', 4.5, 'text on alternate sections'],
  ['lf-ink', 'lf-ivory-deep', 4.5, 'body on alternate sections'],
  ['ivory', 'plum', 4.5, 'primary button label'],
  ['ivory', 'plum-2', 4.5, 'primary button hover'],
  ['champagne', 'plum', 4.5, 'display text on plum'],
  ['champagne-2', 'plum-deep', 4.5, 'kickers on plum'],
  ['sand-ink', 'sand-tint', 4.5, 'notices'],
  ['ok-ink', 'ok-bg', 4.5, 'success message'],
  ['bad-ink', 'bad-bg', 4.5, 'inline error on an invalid field'],
  ['on-gold', 'gold', 4.5, 'label on today\'s gold buttons'],
  ['gold-deep', 'ivory', 3, 'selected-swatch ring, thumbnail border (non-text)'],
  ['plum', 'ivory', 3, 'focus ring (non-text)'],
];

for (const [fg, bg, min, use] of PAIRS) {
  test(`--${fg} on --${bg} ≥ ${min}:1 (${use})`, () => {
    const r = ratio(fg, bg);
    assert.ok(r >= min, `${r.toFixed(2)}:1`);
  });
}

test('gold is decoration only: it fails as text on ivory, so no text rule may use it', () => {
  assert.ok(ratio('gold', 'ivory') < 3);
});
