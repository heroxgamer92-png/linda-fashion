/* LINDA FASHION — Owner preview boot (Phase 3). Self-guards: does nothing
   unless the page was opened with ?lf_preview=1. Requires an admin session;
   otherwise redirects to the sign-in screen. No data is exposed — pending
   and draft content stays behind Row Level Security either way. */
(function () {
  'use strict';
  if (!window.LF_PREVIEW) return;
  if (!window.LINDA_SB || !window.LINDA_STORE) return;

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(async function () {
    var banner = document.getElementById('preview-banner');
    var denial = null;
    var session = null, ok = false;
    try { session = await window.LINDA_SB.getSession(); } catch (e) { session = null; }
    if (session) { try { ok = await window.LINDA_SB.isAdmin(); } catch (e) { ok = false; } }
    if (!ok) {
      if (banner) {
        denial = document.createElement('p');
        denial.className = 'preview-denied';
        denial.textContent = window.lfT ? window.lfT('preview.denied') : 'This preview is for the owner only.';
        banner.parentNode.insertBefore(denial, banner.nextSibling);
        banner.hidden = true;
      }
      window.setTimeout(function () { window.location.replace('admin/index.html?reason=forbidden'); }, 1600);
      return;
    }
    if (banner) banner.hidden = false;
    var slug = new URLSearchParams(window.location.search).get('preview') || '';
    if (!slug) return;
    await window.LINDA_STORE.loadPreview(slug);
  });
})();
