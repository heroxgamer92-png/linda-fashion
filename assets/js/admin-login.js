/* LINDA FASHION — Admin sign-in (Phase 3). Email + password, then optional
   TOTP challenge if the owner enrolled an authenticator. */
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

  async function proceedAfterPassword() {
    try {
      var factors = factorsOf(await window.LINDA_SB.listFactors());
      var totp = verifiedTOTP(factors);
      if (totp.length) {
        pendingFactorId = totp[0].id;
        var challenge = await window.LINDA_SB.challengeFactor(pendingFactorId);
        pendingChallengeId = challenge && challenge.id ? challenge.id : null;
        if (form) form.hidden = true;
        if (mfaBox) { mfaBox.hidden = false; var input = $('#mfa-code'); if (input) input.focus(); }
        return;
      }
    } catch (e) {
      /* Factor lookup failed — do not lock the owner out; continue, but note it. */
      if (window.console) console.warn('Factor lookup failed:', e);
    }
    await finishSignIn();
  }

  async function finishSignIn() {
    var who = await window.LF_ADMIN.whoami();
    if (!who.isAdmin) {
      try { await window.LINDA_SB.signOut(); } catch (e) { /* ignore */ }
      showMsg(window.lfT('admin.notAuthorized'), 'error');
      if (form) form.hidden = false;
      if (mfaBox) mfaBox.hidden = true;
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
