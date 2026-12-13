/* ==========================================================================
   LINDA FASHION — Shared admin helpers (Phase 3)
   Auth guard, confirm modal, small utilities. Requires supabase-client.js.
   ========================================================================== */
(function () {
  'use strict';

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* Root-relative path back to the admin area & the site root */
  function adminBase() {
    return /\/admin\//.test(window.location.pathname) ? '' : 'admin/';
  }
  function loginUrl() {
    return adminBase() + 'index.html';
  }
  function rootPrefix() {
    return /\/admin\//.test(window.location.pathname) ? '../' : '';
  }

  /* Resolve the current session + admin flag.
     Returns { session, isAdmin } — never throws. */
  async function whoami() {
    var session = null, ok = false;
    try { session = await window.LINDA_SB.getSession(); } catch (e) { session = null; }
    if (!session) return { session: null, isAdmin: false };
    try { ok = await window.LINDA_SB.isAdmin(); } catch (e) { ok = false; }
    return { session: session, isAdmin: !!ok };
  }

  /* Guard for every admin page. Sends anonymous visitors to the login page
     and signed-in-but-not-authorized visitors to a clear dead end. */
  async function requireAdmin() {
    var who = await whoami();
    if (!who.session) { window.location.replace(loginUrl() + '?reason=session'); return null; }
    if (!who.isAdmin) { window.location.replace(loginUrl() + '?reason=forbidden'); return null; }
    return who.session;
  }

  async function signOutAndGo() {
    try { await window.LINDA_SB.signOut(); } catch (e) { /* local drop is enough */ }
    window.location.replace(loginUrl());
  }

  /* ---------- accessibile confirm modal ---------- */
  function lfConfirm(options) {
    options = options || {};
    return new Promise(function (resolve) {
      var backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop' + (options.danger ? ' modal-danger' : '');
      backdrop.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="lf-modal-title">' +
          '<h2 class="modal-title" id="lf-modal-title">' + escapeHtml(options.title || '') + '</h2>' +
          '<div class="modal-body">' + (options.bodyHTML || '') + '</div>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-outline modal-cancel">' + escapeHtml(options.cancelLabel || (window.lfT ? window.lfT('admin.cancel') : 'Cancel')) + '</button>' +
            '<button type="button" class="btn ' + (options.danger ? 'btn-danger' : 'btn-plum') + ' modal-confirm">' + escapeHtml(options.confirmLabel || (window.lfT ? window.lfT('admin.confirm') : 'Confirm')) + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);
      document.body.style.overflow = 'hidden';
      var prevFocus = document.activeElement;
      function onKey(e) { if (e.key === 'Escape') done(false); }
      function done(answer) {
        document.removeEventListener('keydown', onKey);
        document.body.removeChild(backdrop);
        document.body.style.overflow = '';
        if (prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { /* ignore */ }
        resolve(answer);
      }
      backdrop.querySelector('.modal-confirm').addEventListener('click', function () { done(true); });
      backdrop.querySelector('.modal-cancel').addEventListener('click', function () { done(false); });
      backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) done(false); });
      document.addEventListener('keydown', onKey);
      var target = options.danger ? backdrop.querySelector('.modal-cancel') : backdrop.querySelector('.modal-confirm');
      if (options.focus === 'confirm') target = backdrop.querySelector('.modal-confirm');
      if (target && target.focus) target.focus();
    });
  }

  /* ---------- type-to-confirm destructive modal ---------- */
  function lfTypeConfirm(options) {
    options = options || {};
    var expected = String(options.expected || '');
    return new Promise(function (resolve) {
      var backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop modal-danger';
      backdrop.innerHTML =
        '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="lf-type-title">' +
          '<h2 class="modal-title" id="lf-type-title">' + escapeHtml(options.title || '') + '</h2>' +
          '<div class="modal-body">' + (options.bodyHTML || '') +
            '<label class="field" style="margin-top:.8rem;display:block"><span class="field-label">' + escapeHtml(options.inputLabel || expected) + '</span>' +
            '<input type="text" class="type-confirm-input" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="' + escapeHtml(options.expected || '') + '"></label>' +
          '</div>' +
          '<div class="modal-actions">' +
            '<button type="button" class="btn btn-outline modal-cancel">' + escapeHtml(window.lfT ? window.lfT('admin.cancel') : 'Cancel') + '</button>' +
            '<button type="button" class="btn btn-danger modal-confirm" disabled>' + escapeHtml(options.confirmLabel || 'Delete') + '</button>' +
          '</div>' +
        '</div>';
      document.body.appendChild(backdrop);
      document.body.style.overflow = 'hidden';
      var input = backdrop.querySelector('.type-confirm-input');
      var confirmBtn = backdrop.querySelector('.modal-confirm');
      function onKey(e) { if (e.key === 'Escape') done(false); }
      function done(answer) {
        document.removeEventListener('keydown', onKey);
        document.body.removeChild(backdrop);
        document.body.style.overflow = '';
        resolve(answer);
      }
      input.addEventListener('input', function () {
        confirmBtn.disabled = input.value.trim() !== expected;
      });
      confirmBtn.addEventListener('click', function () { if (!confirmBtn.disabled) done(true); });
      backdrop.querySelector('.modal-cancel').addEventListener('click', function () { done(false); });
      backdrop.addEventListener('mousedown', function (e) { if (e.target === backdrop) done(false); });
      document.addEventListener('keydown', onKey);
      if (input && input.focus) input.focus();
    });
  }

  /* ---------- bucket sync: keep catalog-public == approved AND published ----------
     toPublic=true  : move approved images private→public (on publish)
     toPublic=false : move approved images public→private (on unpublish)
     Rows still on bundled /assets/... static paths are untouched.
     Returns { moved, failed } — never throws mid-loop. */
  async function syncBuckets(productId, toPublic) {
    var FROM = toPublic ? 'catalog-private/' : 'catalog-public/';
    var TO   = toPublic ? 'catalog-public/'  : 'catalog-private/';
    var UB   = toPublic ? 'catalog-public'   : 'catalog-private';
    var SB   = toPublic ? 'catalog-private'  : 'catalog-public';
    var moved = 0, failed = 0;
    try {
      var variants = await window.LINDA_SB.rest('product_variants?product_id=eq.' + encodeURIComponent(productId) + '&select=id,variant_images(id,storage_path,review_status)');
      var images = [];
      (variants || []).forEach(function (v) { (v.variant_images || []).forEach(function (im) { images.push(im); }); });
      for (var i = 0; i < images.length; i++) {
        var im = images[i];
        if (im.review_status !== 'approved') continue;
        var src = String(im.storage_path || '');
        if (src.indexOf(FROM) !== 0) continue;
        var rel = src.slice(FROM.length);
        var dst = TO + rel;
        try {
          var blob = await window.LINDA_SB.fetchObjectBlob(src);
          await window.LINDA_SB.uploadWithProgress(dst, blob, null, false);
          await window.LINDA_SB.rest('variant_images?id=eq.' + encodeURIComponent(im.id), {
            method: 'PATCH',
            body: JSON.stringify({ storage_path: dst }),
            headers: { 'Prefer': 'return=minimal' }
          });
          try { await window.LINDA_SB.removeObjects(SB, [rel]); } catch (e) { /* leftover file is harmless */ }
          moved++;
        } catch (e) {
          failed++;
          if (window.console) console.warn('Bucket sync failed for', src, e);
        }
      }
    } catch (e) {
      if (window.console) console.error('Bucket sync listing failed:', e);
      failed++;
    }
    return { moved: moved, failed: failed };
  }

  /* ---------- publish / unpublish (shared by dashboard + editor) ----------
     Publish order (brief Addendum F3): validate -> move approved files to the
     public bucket -> flip status. If any file move or the status change fails,
     files are moved back and the design stays a draft.
     Unpublish order: flip status first (hidden at once), then move files back.
     Both resolve to { ok, messageKey } and never throw. */
  async function fetchProductTree(productId) {
    var rows = await window.LINDA_SB.rest('products',
      'id=eq.' + encodeURIComponent(productId) + '&select=id,status,product_variants(id,variant_images(id,review_status))');
    return (rows && rows[0]) || null;
  }

  function publishBlocker(product) {
    var variants = (product && product.product_variants) || [];
    if (!variants.length) return 'admin.publishBlockedNoColor';
    var approved = 0;
    variants.forEach(function (v) {
      (v.variant_images || []).forEach(function (im) { if (im.review_status === 'approved') approved++; });
    });
    if (!approved) return 'admin.publishBlockedNoImage';
    return null;
  }

  async function setProductStatus(productId, status) {
    await window.LINDA_SB.rest('products?id=eq.' + encodeURIComponent(productId), {
      method: 'PATCH',
      body: JSON.stringify({ status: status }),
      headers: { 'Prefer': 'return=minimal' }
    });
  }

  async function publishProduct(productId) {
    var product;
    try { product = await fetchProductTree(productId); } catch (e) { return { ok: false, messageKey: 'admin.genericError' }; }
    if (!product) return { ok: false, messageKey: 'admin.genericError' };
    var blocker = publishBlocker(product);
    if (blocker) return { ok: false, messageKey: blocker };
    var sync = await syncBuckets(productId, true);
    if (sync.failed) {
      await syncBuckets(productId, false); /* undo partial moves; design stays draft */
      return { ok: false, messageKey: 'admin.publishFilesFailed' };
    }
    try {
      await setProductStatus(productId, 'published');
    } catch (e) {
      await syncBuckets(productId, false);
      return { ok: false, messageKey: 'admin.genericError' };
    }
    return { ok: true, messageKey: 'admin.published' };
  }

  /* status: 'draft' (unpublish / restore) or 'archived' */
  async function unpublishProduct(productId, status) {
    try {
      await setProductStatus(productId, status || 'draft');
    } catch (e) {
      return { ok: false, messageKey: 'admin.genericError' };
    }
    var sync = await syncBuckets(productId, false);
    if (sync.failed) return { ok: true, warn: true, messageKey: 'admin.unpublishFilesWarn' };
    return { ok: true, messageKey: null };
  }

  /* ---------- completeness model shared by dashboard + editor ----------
     5 views per color. "Complete" = at least 3 APPROVED views (blueprint
     threshold) — used as a warning, never as a hard publish block. */
  var SLOT_ORDER = ['model_front', 'model_back', 'mannequin_front', 'mannequin_back', 'isolated'];
  var SLOT_KEY = {
    model_front: 'admin.slotModelFront',
    model_back: 'admin.slotModelBack',
    mannequin_front: 'admin.slotMannequinFront',
    mannequin_back: 'admin.slotMannequinBack',
    isolated: 'admin.slotIsolated'
  };
  function completeness(productRow) {
    var variants = (productRow && productRow.product_variants) || [];
    var perColor = [];
    var issues = [];
    variants.forEach(function (v) {
      var images = v.variant_images || [];
      var counts = { approved: 0, pending: 0, empty: 0 };
      var approvedSlots = {};
      images.forEach(function (im) {
        if (im.review_status === 'approved') { counts.approved++; approvedSlots[im.slot] = true; }
        else if (im.review_status === 'pending') counts.pending++;
      });
      counts.empty = SLOT_ORDER.length - counts.approved - counts.pending;
      var name = v.color_name_en || v.color_slug || 'Color';
      perColor.push({ variantId: v.id, colorSlug: v.color_slug, name: name, nameAr: v.color_name_ar || name, counts: counts, approvedSlots: approvedSlots });
      if (counts.approved < 3) {
        var missing = SLOT_ORDER.filter(function (s) { return !approvedSlots[s]; })
          .map(function (s) { return window.lfT ? window.lfT(SLOT_KEY[s]) : s; });
        issues.push(name + ' — ' + counts.approved + '/5 (' + missing.join(', ') + ')');
      }
    });
    return { perColor: perColor, issues: issues, complete: issues.length === 0 && variants.length > 0 };
  }

  /* ---------- signed-in header strip shared by admin pages ---------- */
  function paintIdentity(session) {
    var email = session && session.user && session.user.email ? session.user.email : '';
    document.querySelectorAll('[data-admin-email]').forEach(function (el) { el.textContent = email; });
  }

  function wireSignOutButtons() {
    document.querySelectorAll('[data-admin-signout]').forEach(function (btn) {
      btn.addEventListener('click', function (e) { e.preventDefault(); signOutAndGo(); });
    });
  }

  window.LF_ADMIN = {
    escapeHtml: escapeHtml,
    adminBase: adminBase,
    rootPrefix: rootPrefix,
    whoami: whoami,
    requireAdmin: requireAdmin,
    signOutAndGo: signOutAndGo,
    lfConfirm: lfConfirm,
    lfTypeConfirm: lfTypeConfirm,
    completeness: completeness,
    syncBuckets: syncBuckets,
    publishBlocker: publishBlocker,
    publishProduct: publishProduct,
    unpublishProduct: unpublishProduct,
    SLOT_ORDER: SLOT_ORDER,
    SLOT_KEY: SLOT_KEY,
    paintIdentity: paintIdentity,
    wireSignOutButtons: wireSignOutButtons
  };
})();
