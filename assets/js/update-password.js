/* LINDA FASHION — Landing page for the emailed password-reset link. */
(function () {
  'use strict';
  var form = document.getElementById('reset-form');
  var msg = document.getElementById('reset-msg');
  var foot = document.getElementById('reset-foot');
  var submitBtn = document.getElementById('reset-submit');
  var t = function (k) { return window.lfT ? window.lfT(k) : k; };

  function show(text, kind) {
    if (!msg) return;
    msg.textContent = text || '';
    msg.setAttribute('data-kind', kind || 'error');
    msg.hidden = !text;
  }

  window.LINDA_SB.establishSessionFromHash().then(function (session) {
    if (!session) {
      show(t('admin.resetInvalid') || 'This reset link is invalid or has expired. Request a new one from the sign-in page.', 'error');
      if (foot) foot.hidden = false;
      return;
    }
    if (form) form.hidden = false;
    var pw = document.getElementById('rp-password');
    if (pw) pw.focus();
  });

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var pw1 = document.getElementById('rp-password').value;
      var pw2 = document.getElementById('rp-confirm').value;
      if (pw1.length < 8) { show(t('admin.passwordTooShort'), 'error'); return; }
      if (pw1 !== pw2) { show(t('admin.passwordMismatch'), 'error'); return; }
      if (submitBtn) submitBtn.disabled = true;
      window.LINDA_SB.updatePassword(pw1).then(function () {
        return window.LINDA_SB.signOut();
      }).then(function () {
        window.location.replace('admin/index.html?reason=reset');
      }).catch(function (err) {
        show((err && err.message) || t('admin.genericError'), 'error');
        if (submitBtn) submitBtn.disabled = false;
      });
    });
  }
})();
