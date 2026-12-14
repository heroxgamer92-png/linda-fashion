/* LINDA FASHION — Admin sign-in. Email + password, then a MANDATORY TOTP step:
   challenge if an authenticator is enrolled, otherwise enrol one right here. */
(function () {
  'use strict';
  if (!window.LINDA_SB || !window.LF_ADMIN) return;

  var LOCK_KEY = 'linda.admin.lockout.v1';
  var MAX_ATTEMPTS = 5, LOCK_SECONDS = 30;

  function $(s, r) { return (r || document).querySelector(s); }

  function lockedFor() {
    try {
      var raw = JSON.parse(localStorage.getItem(LOCK_KEY) || 'null');
      if (!raw) return 0;
      var left = raw.until - Date.now();
      return left > 0 ? Math.ceil(left / 1000) : 0;
    } catch (e) { return 0; }
  }
  function recordFailure() {
    try {
      var raw = JSON.parse(localStorage.getItem(LOCK_KEY) || '{"count":0,"until":0}');
      raw.count = (raw.count || 0) + 1;
      if (raw.count >= MAX_ATTEMPTS) { raw.until = Date.now() + LOCK_SECONDS * 1000; raw.count = 0; }
      localStorage.setItem(LOCK_KEY, JSON.stringify(raw));
    } catch (e) { /* private mode */ }
  }
  function clearFailures() { try { localStorage.removeItem(LOCK_KEY); } catch (e) { /* ignore */ } }

  var form = document.getElementById('login-form');
  var mfaBox = document.getElementById('mfa-step');
  var msg = document.getElementById('login-msg');
  var submitBtn = document.getElementById('login-submit');
  var mfaSubmit = document.getElementById('mfa-submit');
  var forgotLink = document.getElementById('forgot-link');
  var notice = document.getElementById('login-notice');

  function showMsg(text, kind) {
    if (!msg) return;
    msg.textContent = text || '';
    msg.hidden = !text;
    msg.setAttribute('data-kind', kind || 'error');
  }
  function setNotice() {
    if (!notice) return;
    var params = new URLSearchParams(window.location.search);
    var reason = params.get('reason');
    var text = '';
    if (reason === 'session') text = window.lfT('admin.sessionExpired');
    else if (reason === 'forbidden') text = window.lfT('admin.notAuthorized');
    else if (reason === 'reset') text = window.lfT('admin.passwordChanged');
    notice.hidden = !text;
    notice.textContent = text;
  }

  var pendingFactorId = null, pendingChallengeId = null;

  function factorsOf(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.factors)) return data.factors;
    return [];
  }
  function verifiedTOTP(list) {
    return list.filter(function (f) {
      return (f.factor_type || f.type) === 'totp' && (f.status || 'verified') === 'verified';
    });
  }

  var enrollBox = document.getElementById('mfa-enroll-step');
  var enrollSubmit = document.getElementById('mfa-enroll-submit');
  var pendingEnrollId = null;

  function showOnly(box) {
    [form, mfaBox, enrollBox].forEach(function (el) { if (el) el.hidden = el !== box; });
  }

  /* Admin rights require a completed MFA session (is_admin() checks aal2),
     so two-step verification is MANDATORY here:
       verified TOTP factor  -> challenge step
       no verified factor    -> enrolment step (aal1 is enough to enrol)
     A failed factor lookup never falls through to an aal1 session. */
  async function proceedAfterPassword() {
    var factors;
    try {
      factors = factorsOf(await window.LINDA_SB.listFactors());
    } catch (e) {
      if (window.console) console.warn('Factor lookup failed:', e);
      try { await window.LINDA_SB.signOut(); } catch (e2) { /* ignore */ }
      showOnly(form);
      showMsg(window.lfT('admin.mfaLookupFailed'), 'error');
      return;
    }
    var totp = verifiedTOTP(factors);
    if (totp.length) {
      pendingFactorId = totp[0].id;
      var challenge = await window.LINDA_SB.challengeFactor(pendingFactorId);
      pendingChallengeId = challenge && challenge.id ? challenge.id : null;
      showOnly(mfaBox);
      var input = $('#mfa-code'); if (input) input.focus();
      return;
    }
    await startEnrollment(factors);
  }

  async function startEnrollment(factors) {
    /* Clear abandoned, never-verified TOTP factors first so enrolment can restart cleanly. */
    var stale = (factors || []).filter(function (f) {
      return (f.factor_type || f.type) === 'totp' && (f.status || '') !== 'verified';
    });
    for (var i = 0; i < stale.length; i++) {
      try { await window.LINDA_SB.unenrollFactor(stale[i].id); } catch (e) { /* best effort */ }
    }
    var enroll = await window.LINDA_SB.enrollTOTP();
    pendingEnrollId = enroll && enroll.id ? enroll.id : null;
    if (!pendingEnrollId) throw new Error(window.lfT('admin.genericError'));
    var totp = (enroll && enroll.totp) || {};
    var qr = $('#mfa-enroll-qr');
    if (qr) {
      if (totp.qr_code) { qr.src = totp.qr_code; qr.alt = window.lfT('admin.mfaQrAlt'); qr.hidden = false; }
      else { qr.hidden = true; }
    }
    /* on a phone the QR cannot be scanned by the same phone: offer the otpauth:// link instead */
    var link = $('#mfa-enroll-link');
    if (link) { link.hidden = !totp.uri; if (totp.uri) link.href = totp.uri; }
    var secret = $('#mfa-enroll-secret');
    if (secret) secret.textContent = totp.secret || '—';
    showMsg('');
    showOnly(enrollBox);
    var input = $('#mfa-enroll-code'); if (input) input.focus();
  }

  async function finishSignIn() {
    var who = await window.LF_ADMIN.whoami();
    if (!who.isAdmin) {
      try { await window.LINDA_SB.signOut(); } catch (e) { /* ignore */ }
      showMsg(window.lfT('admin.notAuthorized'), 'error');
      showOnly(form);
      return;
    }
    clearFailures();
    window.location.replace('dashboard.html');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var left = lockedFor();
      if (left) { showMsg('Too many attempts. Try again in ' + left + 's.', 'error'); return; }
      var email = ($('#adm-email') || {}).value || '';
      var password = ($('#adm-password') || {}).value || '';
      showMsg('');
      if (submitBtn) { submitBtn.disabled = true; }
      window.LINDA_SB.signInWithPassword(email, password).then(function () {
        return proceedAfterPassword();
      }).catch(function (err) {
        recordFailure();
        var status = err && err.status;
        var detail = (err && err.details && (err.details.msg || err.details.error_description)) || '';
        var text = status === 400 || status === 422
          ? 'Incorrect email or password.'
          : (err && err.status === 0 ? 'Network error — check your connection.' : 'Could not sign in. Please try again.');
        showMsg(text + (detail ? ' (' + detail + ')' : ''), 'error');
        showOnly(form);
      }).finally(function () {
        if (submitBtn) submitBtn.disabled = false;
      });
    });
  }

  if (mfaBox) {
    mfaBox.addEventListener('submit', function (e) {
      e.preventDefault();
      var codeInput = $('#mfa-code');
      var code = codeInput ? codeInput.value.replace(/\D+/g, '') : '';
      if (code.length !== 6) { showMsg('Enter the 6-digit code from your authenticator app.', 'error'); return; }
      if (mfaSubmit) mfaSubmit.disabled = true;
      window.LINDA_SB.verifyFactor(pendingFactorId, pendingChallengeId, code).then(function () {
        return finishSignIn();
      }).catch(function () {
        showMsg('That code did not match. Codes refresh every 30 seconds — try the newest one.', 'error');
        if (codeInput) { codeInput.value = ''; codeInput.focus(); }
      }).finally(function () {
        if (mfaSubmit) mfaSubmit.disabled = false;
      });
    });
  }

  if (enrollBox) {
    enrollBox.addEventListener('submit', function (e) {
      e.preventDefault();
      var codeInput = $('#mfa-enroll-code');
      var code = codeInput ? codeInput.value.replace(/\D+/g, '') : '';
      if (code.length !== 6) { showMsg(window.lfT('admin.mfaCodeLength'), 'error'); return; }
      if (!pendingEnrollId) { showMsg(window.lfT('admin.genericError'), 'error'); return; }
      if (enrollSubmit) enrollSubmit.disabled = true;
      window.LINDA_SB.challengeFactor(pendingEnrollId).then(function (ch) {
        return window.LINDA_SB.verifyFactor(pendingEnrollId, ch && ch.id ? ch.id : null, code);
      }).then(function () {
        return finishSignIn();
      }).catch(function () {
        showMsg(window.lfT('admin.mfaCodeWrong'), 'error');
        if (codeInput) { codeInput.value = ''; codeInput.focus(); }
      }).finally(function () {
        if (enrollSubmit) enrollSubmit.disabled = false;
      });
    });
  }

  if (forgotLink) {
    forgotLink.addEventListener('click', function (e) {
      e.preventDefault();
      var email = ($('#adm-email') || {}).value || '';
      if (!email.trim()) { showMsg('Type your email above, then tap "Forgot password" again.', 'info'); return; }
      window.LINDA_SB.resetPasswordForEmail(email).then(function () {
        showMsg('If that address is registered, a reset link is on its way. Check your inbox.', 'info');
      }).catch(function () {
        showMsg('Could not send the reset email right now. Please try again shortly.', 'error');
      });
    });
  }

  /* Already signed in? Go straight to the dashboard. */
  setNotice();
  window.LF_ADMIN.whoami().then(function (who) {
    if (who.session && who.isAdmin && !new URLSearchParams(window.location.search).get('reason')) {
      window.location.replace('dashboard.html');
    }
  });
})();
