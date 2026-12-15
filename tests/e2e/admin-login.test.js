// Admin sign-in: the code label is translated (owner report: "DIGIT CODE-6" in Arabic).
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { openPage, teardown } = require('../lib/harness');

after(teardown);

for (const [lang, want] of [['ar', 'شفرة التحقق (6 أرقام)'], ['en', '6-digit code']]) {
  test(`sign-in code label reads correctly in ${lang}`, async () => {
    const o = await openPage('admin/index.html', { lang, db: 'abort' });
    const r = await o.page.evaluate(() => {
      const l = document.querySelector('label[for="mfa-code"]');
      return { text: l.textContent.trim(), arabicDigits: /[٠-٩]/.test(document.body.innerHTML) };
    });
    await o.close();
    assert.equal(r.text, want);
    assert.equal(r.arabicDigits, false, 'Western digits only (D-09)');
  });
}
