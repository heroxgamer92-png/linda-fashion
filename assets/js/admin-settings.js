/* LINDA FASHION — Admin settings (Phase 3): WhatsApp + inquiry message,
   two-step verification (TOTP), password change. */
(function () {
  'use strict';
  if (!window.LINDA_SB || !window.LF_ADMIN) return;

  var t = function (k) { return window.lfT ? window.lfT(k) : k; };
  var escapeHtml = window.LF_ADMIN.escapeHtml;

  var form = document.getElementById('settings-form');
  var msg = document.getElementById('settings-msg');
  var waInput = document.getElementById('s-wa');
  var waEmptyNote = document.getElementById('wa-empty-note');

  function showMsg(text, kind) {
    if (!msg) return;
    msg.textContent = text || '';
    msg.hidden = !text;
    msg.setAttribute('data-kind', kind || 'error');
  }
  function digits(s) { return String(s || '').replace(/\D+/g, ''); }
  function isValidWa(raw) {
    var s = String(raw || '').trim();
    if (!s) return true; /* empty hides buttons — valid */
    if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(s)) return true;
    var d = digits(s);
    return d.length >= 10 && d.length <= 15;
  }
  function normalizeWa(raw) {
    var s = String(raw || '').trim();
    if (!s) return { number: '', link: '' };
    if (/^https?:\/\//i.test(s)) {
      var m = s.match(/(\d{10,15})/);
      return { number: m ? m[1] : '', link: s };
    }
    var d = digits(s);
    return { number: d, link: 'https://wa.me/' + d };
  }

  async function upsert(key, value) {
    return window.LINDA_SB.rest('site_settings?on_conflict=key', {
      method: 'POST',
      body: JSON.stringify([{ key: key, value: value }]),
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' }
    });
  }

  async function loadSettings() {
    var rows = await window.LINDA_SB.rest('site_settings', 'select=key,value');
    var kv = {};
    (rows || []).forEach(function (r) { kv[r.key] = r.value; });
    waInput.value = kv.whatsapp_link || (kv.whatsapp_number ? kv.whatsapp_number : '');
    document.getElementById('s-msg-en').value = kv.default_inquiry_message_en || '';
    document.getElementById('s-msg-ar').value = kv.default_inquiry_message_ar || '';
    document.getElementById('s-lang').value = kv.default_language === 'ar' ? 'ar' : 'en';
    document.getElementById('s-domain').value = kv.domain || '';
    document.getElementById('s-email').value = kv.contact_email || '';
    updateWaHint();
  }

  function updateWaHint() {
    if (waEmptyNote) waEmptyNote.hidden = !!waInput.value.trim();
  }

  waInput.addEventListener('input', updateWaHint);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    showMsg('');
    if (!isValidWa(waInput.value)) { showMsg(t('admin.waValid'), 'error'); return; }
    var wa = normalizeWa(waInput.value);
    var btn = document.getElementById('settings-save');
    if (btn) btn.disabled = true;
    var pairs = [
      ['whatsapp_number', wa.number],
      ['whatsapp_link', wa.link],
      ['default_inquiry_message_en', document.getElementById('s-msg-en').value.trim()],
      ['default_inquiry_message_ar', document.getElementById('s-msg-ar').value.trim()],
      ['default_language', document.getElementById('s-lang').value],
      ['domain', document.getElementById('s-domain').value.trim()],
      ['contact_email', document.getElementById('s-email').value.trim()]
    ];
    (async function () {
      for (var i = 0; i < pairs.length; i++) {
        await upsert(pairs[i][0], pairs[i][1]);
      }
    })().then(function () {
      showMsg(t('admin.savedSettings'), 'info');
    }).catch(function (err) {
      showMsg((err && err.message) || t('admin.genericError'), 'error');
    }).finally(function () {
      if (btn) btn.disabled = false;
    });
  });

  /* ---------- two-step verification ---------- */
  var twofaStatus = document.getElementById('twofa-status');
  var enrollBox = document.getElementById('twofa-enroll-box');
  var toggleBtn = document.getElementById('twofa-toggle-btn');
  var secretBox = document.getElementById('twofa-secret');
  var uriBox = document.getElementById('twofa-uri');
  var verifyForm = document.getElementById('twofa-verify-form');
  var pendingFactor = null, pendingChallenge = null;

  function factorsOf(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.factors)) return data.factors;
    return [];
  }
  function totpFactors(list) {
    return list.filter(function (f) { return (f.factor_type || f.type) === 'totp'; });
  }

  async function refreshTwofa() {
    try {
      var list = totpFactors(factorsOf(await window.LINDA_SB.listFactors()));
      var verified = list.filter(function (f) { return (f.status || 'unverified') === 'verified'; });
      if (verified.length) {
        twofaStatus.innerHTML = '<p class="twofa-on"><span class="chip chip-published">' + escapeHtml(t('admin.twoFactorOn')) + '</span></p>';
        toggleBtn.textContent = t('admin.twoFactorRemove');
        toggleBtn.setAttribute('data-mode', 'remove');
        toggleBtn.setAttribute('data-factor', verified[0].id);
      } else {
        twofaStatus.innerHTML = '<p class="twofa-off"><span class="chip chip-empty">' + escapeHtml(t('admin.twoFactorOff')) + '</span></p>';
        toggleBtn.textContent = t('admin.twoFactorEnable');
        toggleBtn.removeAttribute('data-mode');
        toggleBtn.removeAttribute('data-factor');
      }
    } catch (e) {
      twofaStatus.innerHTML = '<p class="field-hint">' + escapeHtml((e && e.message) || t('admin.genericError')) + '</p>';
    }
  }

  toggleBtn.addEventListener('click', async function () {
    var mode = toggleBtn.getAttribute('data-mode');
    if (mode === 'remove') {
      var factorId = toggleBtn.getAttribute('data-factor');
      var ok = await window.LF_ADMIN.lfConfirm({
        title: t('admin.twoFactorRemove'),
        bodyHTML: '<p>' + escapeHtml(t('admin.twoFactorSub')) + '</p>',
        confirmLabel: t('admin.twoFactorRemove'),
        danger: true
      });
      if (!ok) return;
      try {
        await window.LINDA_SB.unenrollFactor(factorId);
        window.lfToast(t('admin.twoFactorOff'));
        await refreshTwofa();
      } catch (e) { window.lfToast((e && e.message) || t('admin.genericError')); }
      return;
    }
    /* begin enrollment */
    toggleBtn.disabled = true;
    try {
      var enroll = await window.LINDA_SB.enrollTOTP();
      pendingFactor = enroll && enroll.id ? enroll.id : null;
      var totp = enroll && enroll.totp ? enroll.totp : {};
      secretBox.textContent = totp.secret || '—';
      uriBox.textContent = totp.uri || totp.otpauth_url || '';
      enrollBox.hidden = false;
    } catch (e) {
      window.lfToast((e && e.message) || t('admin.genericError'));
    } finally {
      toggleBtn.disabled = false;
    }
  });

  verifyForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    var input = document.getElementById('twofa-code');
    var code = (input.value || '').replace(/\D+/g, '');
    if (code.length !== 6 || !pendingFactor) return;
    var btn = document.getElementById('twofa-verify-btn');
    if (btn) btn.disabled = true;
    try {
      var ch = await window.LINDA_SB.challengeFactor(pendingFactor);
      pendingChallenge = ch && ch.id ? ch.id : null;
      await window.LINDA_SB.verifyFactor(pendingFactor, pendingChallenge, code);
      enrollBox.hidden = true;
      input.value = '';
      window.lfToast(t('admin.twoFactorOn'));
      await refreshTwofa();
    } catch (err) {
      window.lfToast('That code did not match. Try the newest one from your authenticator app.');
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  /* ---------- password change ---------- */
  var passwordForm = document.getElementById('password-form');
  var passwordMsg = document.getElementById('password-msg');
  passwordForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var pw1 = document.getElementById('p-new').value;
    var pw2 = document.getElementById('p-confirm').value;
    passwordMsg.hidden = true;
    if (pw1.length < 8) {
      passwordMsg.textContent = t('admin.passwordTooShort'); passwordMsg.hidden = false; return;
    }
    if (pw1 !== pw2) {
      passwordMsg.textContent = t('admin.passwordMismatch'); passwordMsg.hidden = false; return;
    }
    var btn = document.getElementById('password-save');
    if (btn) btn.disabled = true;
    window.LINDA_SB.updatePassword(pw1).then(function () {
      passwordMsg.textContent = t('admin.passwordChanged');
      passwordMsg.setAttribute('data-kind', 'info');
      passwordMsg.hidden = false;
      passwordForm.reset();
    }).catch(function (err) {
      passwordMsg.textContent = (err && err.message) || t('admin.genericError');
      passwordMsg.setAttribute('data-kind', 'error');
      passwordMsg.hidden = false;
    }).finally(function () {
      if (btn) btn.disabled = false;
    });
  });

  window.LF_ADMIN.requireAdmin().then(function (session) {
    if (!session) return;
    window.LF_ADMIN.paintIdentity(session);
    window.LF_ADMIN.wireSignOutButtons();
    loadSettings().catch(function (e) {
      if (window.console) console.error(e);
      showMsg(t('admin.dashboardError'), 'error');
    });
    refreshTwofa();
  });
})();
