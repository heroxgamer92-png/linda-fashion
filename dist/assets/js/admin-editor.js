/* LINDA FASHION — Design editor (Phase 3). Phone-first, guided, honest.
   Uploads always start as pending in catalog-private; approval marks them;
   publish moves approved files to catalog-public (and back on unpublish). */
(function () {
  'use strict';
  if (!window.LINDA_SB || !window.LF_ADMIN) return;

  var escapeHtml = window.LF_ADMIN.escapeHtml;
  var t = function (k) { return window.lfT ? window.lfT(k) : k; };
  var SLOT_ORDER = window.LF_ADMIN.SLOT_ORDER; /* model_front..isolated */
  var SLOT_KEY = window.LF_ADMIN.SLOT_KEY;
  var MAX_BYTES = 5 * 1024 * 1024;
  var MAX_DIM = 1600;         /* downscale longest side to keep pages fast */
  var WEBP_QUALITY = 0.82;
  var RATIO_TARGET = 0.8;     /* 4:5 */
  var RATIO_TOL = 0.06;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function lang() { return (window.LF_I18N && window.LF_I18N.getLang()) || 'en'; }
  function fmtEGP(n) {
    if (n === null || n === undefined || isNaN(n)) return '—';
    if (window.LF && window.LF.formatPrice) return window.LF.formatPrice(Math.abs(n)).replace(/^-/, '');
    return String(n) + ' EGP';
  }
  function asciiSlug(str) {
    var s = String(str || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || ('color-' + Math.random().toString(36).slice(2, 8));
  }

  var state = {
    uuid: null,           /* products.id once saved */
    slug: null,
    status: 'draft',
    dbVariants: [],       /* fetched rows for the product */
    colors: [],           /* working copies: {id?, color_slug, color_name_en, color_name_ar, swatch_hex, is_available} */
    images: {},           /* color_slug -> slot -> row */
    dirty: false,
    saving: false
  };

  var form = $('#editor-form');
  var msgEl = $('#editor-msg');
  var saveBtn = $('#save-btn');
  var previewBtn = $('#preview-btn');
  var publishBtn = $('#publish-btn');
  var publishLabel = $('#publish-btn-label');
  var photosNote = $('#photos-note');
  var photosLocked = $('#photos-locked');
  var photosContainer = $('#photos-container');
  var colorsList = $('#colors-list');
  var checklistEl = $('#review-checklist');
  var approvedSummary = $('#photos-approved-summary');

  function showMsg(text, kind) {
    if (!msgEl) return;
    msgEl.textContent = text || '';
    msgEl.hidden = !text;
    msgEl.setAttribute('data-kind', kind || 'error');
  }
  function setDirty(v) {
    state.dirty = v;
    var note = $('#autosave-note');
    if (note && state.uuid) note.hidden = !v || state.status === 'published';
  }

  /* ---------------- colors UI ---------------- */
  function renderColors() {
    colorsList.innerHTML = '';
    state.colors.forEach(function (c, i) {
      var card = document.createElement('div');
      card.className = 'color-card';
      card.innerHTML =
        '<div class="color-card-head">' +
          '<input type="color" class="swatch-input" value="' + escapeHtml(c.swatch_hex || '#4a3a4a') + '" aria-label="' + escapeHtml(t('admin.swatch')) + '" data-i="' + i + '" data-field="swatch_hex">' +
          '<div class="color-card-names">' +
            '<input type="text" class="color-name-input" value="' + escapeHtml(c.color_name_en) + '" placeholder="' + escapeHtml(t('admin.colorNameEn')) + '" maxlength="60" data-i="' + i + '" data-field="color_name_en" aria-label="' + escapeHtml(t('admin.colorNameEn')) + '">' +
            '<input type="text" class="color-name-input" dir="rtl" value="' + escapeHtml(c.color_name_ar) + '" placeholder="' + escapeHtml(t('admin.colorNameAr')) + '" maxlength="60" data-i="' + i + '" data-field="color_name_ar" aria-label="' + escapeHtml(t('admin.colorNameAr')) + '">' +
          '</div>' +
          '<label class="availability-toggle" title="' + escapeHtml(t('admin.available')) + '">' +
            '<input type="checkbox" data-i="' + i + '" data-field="is_available" ' + (c.is_available !== false ? 'checked' : '') + '>' +
            '<span class="availability-track"><span class="availability-thumb"></span></span>' +
          '</label>' +
          '<button type="button" class="icon-btn icon-danger color-remove" data-i="' + i + '" title="' + escapeHtml(t('admin.removeColor')) + '" aria-label="' + escapeHtml(t('admin.removeColor')) + '">' +
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>' +
          '</button>' +
        '</div>' +
        '<p class="color-slug">' + escapeHtml(c.color_slug) + '</p>';
      colorsList.appendChild(card);
    });
    bindColorCards();
  }

  function bindColorCards() {
    $$('input[data-field]', colorsList).forEach(function (input) {
      var i = parseInt(input.getAttribute('data-i'), 10);
      var field = input.getAttribute('data-field');
      var evt = input.type === 'checkbox' ? 'change' : 'input';
      input.addEventListener(evt, function () {
        var c = state.colors[i];
        if (!c) return;
        if (field === 'is_available') c.is_available = input.checked;
        else c[field] = input.value;
        if (field === 'color_name_en' && !c.id) c.color_slug = asciiSlug(input.value);
        setDirty(true);
        if (field === 'color_slug' || field === 'color_name_en') {
          var slugEl = input.closest('.color-card').querySelector('.color-slug');
          if (slugEl) slugEl.textContent = c.color_slug;
        }
        if (field === 'swatch_hex') { /* live swatch already updates via input type=color */ }
        scheduleAutosave();
      });
    });
    $$('.color-remove', colorsList).forEach(function (btn) {
      btn.addEventListener('click', function () { removeColor(parseInt(btn.getAttribute('data-i'), 10)); });
    });
  }

  async function removeColor(i) {
    var c = state.colors[i];
    if (!c) return;
    var imgs = (state.images[c.color_slug] || {});
    var count = Object.keys(imgs).length;
    var ok;
    if (count) {
      ok = await window.LF_ADMIN.lfConfirm({
        title: t('admin.removeColor'),
        bodyHTML: '<p>“' + escapeHtml(c.color_name_en || c.color_slug) + '” has ' + count + ' photo(s). Removing the color deletes those photos permanently.</p>',
        confirmLabel: t('admin.removeColor'),
        danger: true
      });
    } else {
      ok = await window.LF_ADMIN.lfConfirm({
        title: t('admin.removeColor'),
        bodyHTML: '<p>“' + escapeHtml(c.color_name_en || c.color_slug) + '” will be removed.</p>',
        confirmLabel: t('admin.removeColor'),
        danger: true
      });
    }
    if (!ok) return;
    if (c._pendingDelete) state.dbVariants = state.dbVariants.filter(function (v) { return v.id !== c.id; });
    c._delete = true;
    state.colors.splice(i, 1);
    delete state.images[c.color_slug];
    setDirty(true);
    renderColors();
    renderPhotos();
    renderChecklist();
  }

  $('#add-color-btn').addEventListener('click', function () {
    state.colors.push({
      id: null,
      color_slug: asciiSlug('color-' + (state.colors.length + 1)) + '-' + Math.random().toString(36).slice(2, 5),
      color_name_en: '',
      color_name_ar: '',
      swatch_hex: '#3d2b3d',
      is_available: true
    });
    setDirty(true);
    renderColors();
    renderPhotos();
    renderChecklist();
  });

  /* ---------------- photos UI ---------------- */
  function imageDisplayUrl(row) {
    var p = String((row && row.storage_path) || '');
    if (p.indexOf('catalog-public/') === 0) return Promise.resolve(window.LINDA_SB.publicUrl(p));
    if (p.indexOf('catalog-private/') === 0) return window.LINDA_SB.signedUrl(p, 180);
    return Promise.resolve((window.LF_ROOT || '') + p); /* bundled static path e.g. assets/img/… */
  }

  function renderPhotos() {
    photosContainer.innerHTML = '';
    var locked = !state.uuid;
    photosLocked.hidden = !locked;
    state.colors.forEach(function (c) {
      var section = document.createElement('div');
      section.className = 'photo-color-block';
      var perSlot = state.images[c.color_slug] || {};
      var slotsHTML = SLOT_ORDER.map(function (slot) {
        return '<div class="photo-slot" data-color="' + escapeHtml(c.color_slug) + '" data-slot="' + slot + '"></div>';
      }).join('');
      section.innerHTML =
        '<div class="photo-color-head"><span class="photo-color-dot" style="background:' + escapeHtml(c.swatch_hex) + '"></span>' +
          '<h3>' + escapeHtml(c.color_name_en || c.color_slug) + '</h3>' +
          '<span class="photo-color-name-ar" dir="rtl">' + escapeHtml(c.color_name_ar || '') + '</span>' +
        '</div>' +
        '<div class="photo-grid">' + slotsHTML + '</div>';
      photosContainer.appendChild(section);
      $$('.photo-slot', section).forEach(function (tile) {
        var slot = tile.getAttribute('data-slot');
        var row = perSlot[slot];
        renderSlot(tile, c, slot, row, locked);
      });
    });
  }

  function renderSlot(tile, color, slot, row, locked) {
    var label = t(SLOT_KEY[slot]);
    var inputId = 'upload-' + color.color_slug + '-' + slot;
    var inner = '';
    if (row) {
      var pending = row.review_status !== 'approved';
      inner += '<div class="slot-frame">' +
        '<img class="slot-img" alt="' + escapeHtml(row.alt_en || (label + ' — ' + color.color_name_en)) + '" data-path="' + escapeHtml(row.storage_path) + '">' +
        '<span class="state-chip ' + (pending ? 'chip chip-warn' : 'chip chip-published') + '">' + escapeHtml(pending ? t('admin.slotPending') : t('admin.slotApproved')) + '</span>' +
      '</div>';
      inner += '<div class="slot-actions">';
      if (pending) inner += '<button type="button" class="btn btn-mini btn-plum" data-act="approve">' + escapeHtml(t('admin.approve')) + '</button>';
      inner += '<label class="btn btn-mini btn-outline slot-upload-label" for="' + escapeHtml(inputId) + '">' + escapeHtml(t('admin.replace')) + '</label>';
      inner += '<button type="button" class="btn btn-mini btn-ghost-danger" data-act="remove">' + escapeHtml(t('admin.remove')) + '</button>';
      inner += '</div>';
      inner += '<div class="slot-progress" hidden><div class="slot-progress-bar"></div></div>';
      inner += '<input type="text" class="slot-alt" maxlength="160" placeholder="' + escapeHtml(t('admin.editImageAlt')) + '" value="' + escapeHtml(row.alt_en || '') + '" aria-label="' + escapeHtml(t('admin.editImageAlt')) + '">';
    } else {
      inner += '<label class="slot-empty' + (locked ? ' is-locked' : '') + '" for="' + escapeHtml(inputId) + '">' +
        '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M21 15l-5-5L5 19"/></svg>' +
        '<span class="slot-empty-title">' + escapeHtml(label) + '</span>' +
        '<span class="slot-empty-sub">' + escapeHtml(t('admin.slotEmpty')) + '</span>' +
      '</label>';
      inner += '<div class="slot-progress" hidden><div class="slot-progress-bar"></div></div>';
    }
    inner += '<input type="file" class="slot-file" id="' + escapeHtml(inputId) + '" accept="image/jpeg,image/png,image/webp" ' + (locked ? 'disabled' : '') + ' hidden>';
    inner += '<div class="slot-error" hidden role="alert"></div>';
    tile.innerHTML = inner;

    var imgEl = tile.querySelector('img.slot-img');
    if (imgEl) {
      imageDisplayUrl(row).then(function (url) { if (url) imgEl.src = url; else imgEl.alt = 'Unavailable'; });
    }
    var fileInput = tile.querySelector('input.slot-file');
    fileInput.addEventListener('change', async function () {
      var file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      /* replacing a live photo hides the slot until the new one is approved: ask first */
      if (row && row.review_status === 'approved' && state.status === 'published') {
        var ok = await window.LF_ADMIN.lfConfirm({
          title: t('admin.replaceConfirmTitle'),
          bodyHTML: '<p>' + escapeHtml(t('admin.replaceLiveBody')) + '</p>',
          confirmLabel: t('admin.replace'),
          danger: true
        });
        if (!ok) return;
      }
      handleUpload(color, slot, file, tile);
    });
    var altInput = tile.querySelector('.slot-alt');
    if (altInput) {
      var altTimer = null;
      altInput.addEventListener('input', function () {
        window.clearTimeout(altTimer);
        altTimer = window.setTimeout(async function () {
          try {
            await window.LINDA_SB.rest('variant_images?id=eq.' + encodeURIComponent(row.id), {
              method: 'PATCH', body: JSON.stringify({ alt_en: altInput.value.trim() }), headers: { 'Prefer': 'return=minimal' }
            });
            row.alt_en = altInput.value.trim();
          } catch (e) { /* silent — next edit retries */ }
        }, 700);
      });
    }
    $$('.slot-actions [data-act]', tile).forEach(function (btn) {
      var act = btn.getAttribute('data-act');
      if (act === 'remove') btn.addEventListener('click', function () { removeImage(color, slot, row); });
      else if (act === 'approve') btn.addEventListener('click', function () { approveImage(color, slot, row); });
    });
  }

  function slotError(tile, text, isHTML) {
    var el = tile.querySelector('.slot-error');
    if (!el) return;
    if (isHTML) el.innerHTML = text; else el.textContent = text;
    el.hidden = !text;
  }
  function slotProgress(tile, pct) {
    var wrap = tile.querySelector('.slot-progress');
    var bar = tile.querySelector('.slot-progress-bar');
    if (wrap && bar) { wrap.hidden = pct === null; bar.style.width = (pct || 0) + '%'; }
  }

  function processImageFile(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { reject(new Error(t('admin.wrongType'))); return; }
      if (file.size > MAX_BYTES) { reject(new Error(t('admin.tooLarge'))); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight;
        var ratioOk = h > 0 && Math.abs((w / h) - RATIO_TARGET) <= RATIO_TOL;
        var scale = Math.min(1, MAX_DIM / Math.max(w, h));
        var tw = Math.max(1, Math.round(w * scale)), th = Math.max(1, Math.round(h * scale));
        if (scale < 1 || file.type !== 'image/webp') {
          var canvas = document.createElement('canvas');
          canvas.width = tw; canvas.height = th;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, tw, th);
          URL.revokeObjectURL(url);
          canvas.toBlob(function (blob) {
            if (!blob) { reject(new Error(t('admin.genericError'))); return; }
            resolve({ blob: blob, width: tw, height: th, ratioOk: ratioOk });
          }, 'image/webp', WEBP_QUALITY);
        } else {
          URL.revokeObjectURL(url);
          resolve({ blob: file, width: w, height: h, ratioOk: ratioOk });
        }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error(t('admin.wrongType'))); };
      img.src = url;
    });
  }

  async function handleUpload(color, slot, file, tile) {
    slotError(tile, '');
    slotProgress(tile, 0);
    try {
      var processed = await processImageFile(file);
      if (!processed.ratioOk) slotError(tile, t('admin.notPortrait'));
      var ts = Date.now();
      var rel = state.uuid + '/' + color.color_slug + '/' + slot + '-' + ts + '.webp';
      var path = 'catalog-private/' + rel;
      await window.LINDA_SB.uploadWithProgress(path, processed.blob, function (pct) { slotProgress(tile, pct); }, false);
      var variantRow = await ensureVariantSaved(color);
      var existing = (state.images[color.color_slug] || {})[slot];
      var body = {
        variant_id: variantRow.id,
        slot: slot,
        storage_path: path,
        review_status: 'pending',
        width: processed.width,
        height: processed.height,
        alt_en: (color.color_name_en || '') + ' — ' + slot.replace(/_/g, ' ')
      };
      if (existing) {
        await window.LINDA_SB.rest('variant_images?id=eq.' + encodeURIComponent(existing.id), {
          method: 'PATCH', body: JSON.stringify(body), headers: { 'Prefer': 'return=representation' }
        });
        await removeStorageIfBucket(existing.storage_path);
      } else {
        var inserted = await window.LINDA_SB.rest('variant_images', {
          method: 'POST', body: JSON.stringify(body), headers: { 'Prefer': 'return=representation' }
        });
        if (Array.isArray(inserted)) inserted = inserted[0];
        state.images[color.color_slug] = state.images[color.color_slug] || {};
        state.images[color.color_slug][slot] = inserted;
      }
      slotProgress(tile, null);
      await reloadImages();
      renderPhotos();
      renderChecklist();
      showMsg('');
      setDirty(true);
    } catch (e) {
      slotProgress(tile, null);
      var text = (e && e.message) || t('admin.uploadFailed');
      slotError(tile, escapeHtml(text) + ' — <button type="button" class="link-inline" data-retry="1">' + escapeHtml(t('admin.retry')) + '</button>', true);
      var retry = tile.querySelector('[data-retry]');
      if (retry) retry.addEventListener('click', function () { handleUpload(color, slot, file, tile); });
    }
  }

  async function ensureVariantSaved(color) {
    if (color.id) return { id: color.id };
    /* product saved but variant not yet — create it now */
    var body = {
      product_id: state.uuid,
      color_slug: color.color_slug,
      color_name_en: color.color_name_en || color.color_slug,
      color_name_ar: color.color_name_ar || color.color_name_en || color.color_slug,
      swatch_hex: color.swatch_hex || '#3d2b3d',
      is_available: color.is_available !== false,
      sort_order: state.colors.indexOf(color)
    };
    var inserted = await window.LINDA_SB.rest('product_variants', {
      method: 'POST', body: JSON.stringify(body), headers: { 'Prefer': 'return=representation' }
    });
    if (Array.isArray(inserted)) inserted = inserted[0];
    color.id = inserted.id;
    return inserted;
  }

  async function removeStorageIfBucket(storagePath) {
    var p = String(storagePath || '');
    if (p.indexOf('catalog-private/') === 0) {
      try { await window.LINDA_SB.removeObjects('catalog-private', [p.slice('catalog-private/'.length)]); } catch (e) { /* file may not exist */ }
    } else if (p.indexOf('catalog-public/') === 0) {
      try { await window.LINDA_SB.removeObjects('catalog-public', [p.slice('catalog-public/'.length)]); } catch (e) { /* file may not exist */ }
    }
  }

  async function removeImage(color, slot, row) {
    var ok = await window.LF_ADMIN.lfConfirm({
      title: t('admin.replaceConfirmTitle').replace('{slot}', t(SLOT_KEY[slot])).replace('{color}', color.color_name_en || color.color_slug),
      bodyHTML: '<p>' + escapeHtml(t('admin.removeImageBody') || 'The photo will be permanently deleted.') + '</p>',
      confirmLabel: t('admin.remove'),
      danger: true
    });
    if (!ok) return;
    try {
      await window.LINDA_SB.rest('variant_images?id=eq.' + encodeURIComponent(row.id), { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
      await removeStorageIfBucket(row.storage_path);
      delete state.images[color.color_slug][slot];
      setDirty(true);
      renderPhotos();
      renderChecklist();
    } catch (e) {
      window.lfToast((e && e.message) || t('admin.genericError'));
    }
  }

  async function approveImage(color, slot, row) {
    var ok = await window.LF_ADMIN.lfConfirm({
      title: t('admin.approveConfirmTitle'),
      bodyHTML: '<p>' + escapeHtml(t('admin.approveConfirmBody').replace('{slot}', t(SLOT_KEY[slot])).replace('{color}', color.color_name_en || color.color_slug)) + '</p>',
      confirmLabel: t('admin.approve'),
      focus: 'confirm'
    });
    if (!ok) return;
    try {
      await window.LINDA_SB.rest('variant_images?id=eq.' + encodeURIComponent(row.id), {
        method: 'PATCH', body: JSON.stringify({ review_status: 'approved' }), headers: { 'Prefer': 'return=minimal' }
      });
      row.review_status = 'approved';
      /* keep storage placement as-is: publish moves approved files to public */
      if (state.status === 'published') await window.LF_ADMIN.syncBuckets(state.uuid, true);
      renderPhotos();
      renderChecklist();
      window.lfToast(t('admin.slotApproved'));
    } catch (e) {
      window.lfToast((e && e.message) || t('admin.approveFailed'));
    }
  }

  /* ---------------- checklist ---------------- */
  function collectRows() {
    var rows = [];
    state.colors.forEach(function (c) {
      var perSlot = state.images[c.color_slug] || {};
      SLOT_ORDER.forEach(function (slot) { if (perSlot[slot]) rows.push(perSlot[slot]); });
    });
    return rows;
  }

  function renderChecklist() {
    var totalApproved = 0, total = 0;
    var issues = [];
    var html = '';
    state.colors.forEach(function (c) {
      var perSlot = state.images[c.color_slug] || {};
      var approved = 0, pending = 0;
      SLOT_ORDER.forEach(function (slot) {
        var row = perSlot[slot];
        if (row && row.review_status === 'approved') approved++;
        else if (row) pending++;
      });
      totalApproved += approved;
      total += SLOT_ORDER.length;
      var cls = approved >= 3 ? 'checklist-ok' : 'checklist-warn';
      html += '<li class="' + cls + '"><span class="checklist-dot"></span><span>' + escapeHtml(c.color_name_en || c.color_slug) + ' — ' + approved + '/5' +
        (pending ? ' <em>(+' + pending + ' ' + escapeHtml(t('admin.slotPending')) + ')</em>' : '') + '</span></li>';
      if (approved < 3) issues.push((c.color_name_en || c.color_slug) + ' — ' + approved + '/5');
    });
    checklistEl.innerHTML = html || '<li class="checklist-empty">' + escapeHtml(t('admin.checklistEmpty')) + '</li>';
    approvedSummary.textContent = t('admin.photosApproved').replace('{approved}', String(totalApproved)).replace('{total}', String(total));
    return issues;
  }

  /* ---------------- save / bundle math ---------------- */
  /* Text fields (not type=number, which phones draw in the device language, e.g. "١٠٠"):
     accept Arabic-Indic / Persian digits and thousands separators, store plain integers. */
  function intOrNull(v) {
    var s = String(v == null ? '' : v).trim()
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); })
      .replace(/[,\u066C\s]/g, '');
    if (!s) return null;
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    var n = Math.round(Number(s));
    return isFinite(n) ? n : null;
  }

  function bundleState() {
    var piece = intOrNull($('#f-piece').value);
    var qty = intOrNull($('#f-qty').value);
    var price = intOrNull($('#f-bundle').value);
    var regular = qty != null && piece != null ? qty * piece : null;
    var saving = regular != null && price != null ? regular - price : null;
    return { piece: piece, qty: qty, price: price, regular: regular, saving: saving };
  }

  function renderBundle() {
    var b = bundleState();
    $('#bundle-regular').textContent = b.regular != null ? fmtEGP(b.regular) : '—';
    var savingEl = $('#bundle-saving');
    if (b.saving == null) savingEl.textContent = '—';
    else if (b.saving < 0) savingEl.textContent = '−' + fmtEGP(-b.saving) + '!';
    else savingEl.textContent = fmtEGP(b.saving);
    savingEl.classList.toggle('saving-negative', b.saving != null && b.saving < 0);
  }

  function collectPayload() {
    var b = bundleState();
    var model = $('#f-model').value.trim().toUpperCase();
    var nameEn = $('#f-name-en').value.trim();
    var nameAr = $('#f-name-ar').value.trim();
    var season = (form.querySelector('input[name="season"]:checked') || {}).value || null;
    var slug = state.slug || ('model-' + model.toLowerCase().replace(/[^a-z0-9-]+/g, '-'));
    var payload = {
      slug: slug,
      model_number: model,
      season: season,
      name_en: nameEn,
      name_ar: nameAr,
      description_en: $('#f-desc-en').value.trim(),
      description_ar: $('#f-desc-ar').value.trim(),
      price_piece_egp: b.piece,
      bundle_qty: null,
      bundle_price_egp: null,
      bundle_regular_price_egp: null,
      minimum_order_note_en: $('#f-min-en').value.trim() || null,
      minimum_order_note_ar: $('#f-min-ar').value.trim() || null,
      sort_order: intOrNull($('#f-sort').value) || 100
    };
    var bundleFields = [b.qty, b.price];
    if (bundleFields.some(function (v) { return v != null; })) {
      payload.bundle_qty = b.qty;
      payload.bundle_price_egp = b.price;
      payload.bundle_regular_price_egp = b.regular;
    }
    return { payload: payload, bundle: b, season: season };
  }

  function validate(cp) {
    var errs = [];
    var seasonGroup = $('#season-group');
    var seasonError = $('#season-error');
    var seasonOk = !!cp.season;
    if (seasonError) seasonError.hidden = seasonOk;
    if (seasonGroup) seasonGroup.classList.toggle('has-error', !seasonOk);
    if (!seasonOk) errs.push(t('admin.seasonRequired'));
    if (!cp.payload.model_number || !/^[A-Za-z0-9-]{1,32}$/.test(cp.payload.model_number)) errs.push(t('admin.modelNumber'));
    if (!cp.payload.name_en) errs.push(t('admin.fieldNameEn'));
    if (!cp.payload.name_ar) errs.push(t('admin.fieldNameAr'));
    if (cp.payload.price_piece_egp == null || cp.payload.price_piece_egp < 0) errs.push(t('admin.piecePrice'));
    var bf = [cp.bundle.qty, cp.bundle.price].filter(function (v) { return v != null; });
    if (bf.length === 1) errs.push(t('admin.bundleQty') + ' + ' + t('admin.bundlePrice'));
    if (cp.bundle.qty != null && cp.bundle.qty < 2) errs.push(t('admin.bundleQty'));
    if (cp.bundle.regular != null && cp.bundle.price != null && cp.bundle.price > cp.bundle.regular) {
      errs.push(t('admin.bundleSaving') + ' — bundle price is above the regular total');
    }
    state.colors.forEach(function (c) {
      if (!c.color_name_en || !c.color_name_ar) errs.push(t('admin.colorNameEn') + ' / ' + t('admin.colorNameAr'));
      if (!/^#[0-9A-Fa-f]{6}$/.test(c.swatch_hex || '')) errs.push(t('admin.swatch'));
    });
    return errs;
  }

  var autosaveTimer = null;
  function scheduleAutosave() {
    /* published designs are live: save only on the Save button, never mid-typing */
    if (!state.uuid || state.status === 'published') return;
    window.clearTimeout(autosaveTimer);
    autosaveTimer = window.setTimeout(function () { save({ quiet: true }); }, 1500);
  }

  async function save(opts) {
    opts = opts || {};
    if (state.saving) return false;
    var cp = collectPayload();
    var errs = validate(cp);
    if (errs.length) {
      if (!opts.quiet) showMsg(errs.join(' · '), 'error');
      return false;
    }
    state.saving = true;
    if (saveBtn) saveBtn.disabled = true;
    try {
      if (state.uuid) {
        await window.LINDA_SB.rest('products?id=eq.' + encodeURIComponent(state.uuid), {
          method: 'PATCH', body: JSON.stringify(cp.payload), headers: { 'Prefer': 'return=minimal' }
        });
      } else {
        var inserted = await window.LINDA_SB.rest('products', {
          method: 'POST', body: JSON.stringify(cp.payload), headers: { 'Prefer': 'return=representation' }
        });
        if (Array.isArray(inserted)) inserted = inserted[0];
        state.uuid = inserted.id;
        state.slug = inserted.slug;
      }
      /* variants sync */
      var dbBySlug = {};
      state.dbVariants.forEach(function (v) { dbBySlug[v.color_slug] = v; });
      var seen = {};
      for (var i = 0; i < state.colors.length; i++) {
        var c = state.colors[i];
        var body = {
          product_id: state.uuid,
          color_slug: c.color_slug,
          color_name_en: c.color_name_en.trim(),
          color_name_ar: c.color_name_ar.trim(),
          swatch_hex: c.swatch_hex,
          is_available: c.is_available !== false,
          sort_order: i
        };
        seen[c.color_slug] = true;
        if (c.id) {
          await window.LINDA_SB.rest('product_variants?id=eq.' + encodeURIComponent(c.id), {
            method: 'PATCH', body: JSON.stringify(body), headers: { 'Prefer': 'return=minimal' }
          });
        } else {
          var ins = await window.LINDA_SB.rest('product_variants', {
            method: 'POST', body: JSON.stringify(body), headers: { 'Prefer': 'return=representation' }
          });
          if (Array.isArray(ins)) ins = ins[0];
          c.id = ins.id;
        }
      }
      /* removed colors — delete their rows + files */
      for (var j = 0; j < state.dbVariants.length; j++) {
        var dv = state.dbVariants[j];
        if (seen[dv.color_slug]) continue;
        var imgRows = await window.LINDA_SB.rest('variant_images?variant_id=eq.' + encodeURIComponent(dv.id) + '&select=storage_path');
        await window.LINDA_SB.rest('product_variants?id=eq.' + encodeURIComponent(dv.id), { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
        for (var k = 0; k < (imgRows || []).length; k++) await removeStorageIfBucket(imgRows[k].storage_path);
      }
      /* refresh db variants snapshot */
      state.dbVariants = await window.LINDA_SB.rest('product_variants?product_id=eq.' + encodeURIComponent(state.uuid) + '&select=id,color_slug');
      if (!opts.quiet) showMsg(t(state.status === 'published' ? 'admin.savedLive' : 'admin.saved'), 'info');
      setDirty(false);
      refreshButtons();
      renderPhotos();
      return true;
    } catch (e) {
      if (window.console) console.error('Save failed:', e);
      if (!opts.quiet) showMsg((e && e.message) || t('admin.genericError'), 'error');
      return false;
    } finally {
      state.saving = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  }

  function refreshButtons() {
    var saved = !!state.uuid;
    previewBtn.disabled = !saved;
    publishBtn.disabled = !saved;
    publishLabel.textContent = state.status === 'published' ? t('admin.unpublish') : t('admin.publish');
    /* Saving never changes the publish status. On a published design the button says so: changes go live. */
    var saveLabel = $('#save-btn-label');
    if (saveLabel) {
      var key = state.status === 'published' ? 'admin.saveChanges' : 'admin.saveDraft';
      saveLabel.setAttribute('data-i18n', key);
      saveLabel.textContent = t(key);
    }
    publishBtn.classList.toggle('btn-warn', state.status === 'published');
  }

  async function reloadImages() {
    state.images = {};
    if (!state.uuid) return;
    var variants = await window.LINDA_SB.rest('product_variants?product_id=eq.' + encodeURIComponent(state.uuid) + '&select=id,variant_images(*)');
    (variants || []).forEach(function (v) {
      var color = state.colors.filter(function (c) { return c.id === v.id; })[0];
      var slug = color ? color.color_slug : null;
      if (!slug) return;
      state.images[slug] = {};
      (v.variant_images || []).forEach(function (im) { state.images[slug][im.slot] = im; });
    });
  }

  /* ---------------- load existing ---------------- */
  async function loadExisting(id) {
    var rows = await window.LINDA_SB.rest('products?id=eq.' + encodeURIComponent(id) + '&select=*,product_variants(*,variant_images(*))');
    if (!Array.isArray(rows) || !rows.length) { showMsg(t('admin.dashboardError'), 'error'); return; }
    var p = rows[0];
    state.uuid = p.id;
    state.slug = p.slug;
    state.status = p.status;
    $('#f-model').value = p.model_number || '';
    $('#f-sort').value = p.sort_order == null ? 100 : p.sort_order;
    $('#f-name-en').value = p.name_en || '';
    $('#f-name-ar').value = p.name_ar || '';
    $('#f-desc-en').value = p.description_en || '';
    $('#f-desc-ar').value = p.description_ar || '';
    $('#f-piece').value = p.price_piece_egp == null ? '' : p.price_piece_egp;
    $('#f-qty').value = p.bundle_qty == null ? '' : p.bundle_qty;
    $('#f-bundle').value = p.bundle_price_egp == null ? '' : p.bundle_price_egp;
    $('#f-min-en').value = p.minimum_order_note_en || '';
    $('#f-min-ar').value = p.minimum_order_note_ar || '';
    var seasonInput = form.querySelector('input[name="season"][value="' + p.season + '"]');
    if (seasonInput) seasonInput.checked = true;
    state.dbVariants = (p.product_variants || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); })
      .map(function (v) { return { id: v.id, color_slug: v.color_slug }; });
    state.colors = (p.product_variants || []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); })
      .map(function (v) {
        return {
          id: v.id,
          color_slug: v.color_slug,
          color_name_en: v.color_name_en,
          color_name_ar: v.color_name_ar,
          swatch_hex: v.swatch_hex,
          is_available: v.is_available !== false
        };
      });
    await reloadImages();
    renderColors();
    renderPhotos();
    renderBundle();
    renderChecklist();
    refreshButtons();
    setDirty(false);
  }

  /* ---------------- publish / unpublish ---------------- */
  async function onPublishClick() {
    if (!state.uuid) return;
    var savedFirst = await save({ quiet: true });
    if (!savedFirst) { showMsg(t('admin.genericError'), 'error'); return; }
    if (state.status === 'published') {
      var okU = await window.LF_ADMIN.lfConfirm({
        title: t('admin.unpublishConfirmTitle'),
        bodyHTML: '<p>' + escapeHtml(t('admin.unpublishConfirmBody').replace('{name}', $('#f-name-en').value.trim())) + '</p>',
        confirmLabel: t('admin.unpublish'),
        focus: 'confirm'
      });
      if (!okU) return;
      var resU = await window.LF_ADMIN.unpublishProduct(state.uuid, 'draft');
      if (!resU.ok) { window.lfToast(t(resU.messageKey)); return; }
      state.status = 'draft';
      refreshButtons();
      window.lfToast(t(resU.warn ? resU.messageKey : 'admin.unpublished'));
      return;
    }
    if (!state.colors.length) { showMsg(t('admin.publishBlockedNoColor'), 'error'); return; }
    if (!collectRows().some(function (r) { return r.review_status === 'approved'; })) {
      showMsg(t('admin.publishBlockedNoImage'), 'error'); return;
    }
    var issues = renderChecklist();
    var body = '<p>' + escapeHtml(t('admin.publishConfirmBody')) + '</p>';
    if (issues.length) {
      body += '<div class="incomplete-box"><strong>' + escapeHtml(t('admin.publishConfirmMissing')) + '</strong><ul>' +
        issues.map(function (i) { return '<li>' + escapeHtml(i) + '</li>'; }).join('') + '</ul></div>';
    }
    var okP = await window.LF_ADMIN.lfConfirm({
      title: t('admin.publishConfirmTitle'),
      bodyHTML: body,
      confirmLabel: t('admin.publishConfirmCta'),
      focus: 'confirm'
    });
    if (!okP) return;
    var resP = await window.LF_ADMIN.publishProduct(state.uuid);
    if (!resP.ok) { showMsg(t(resP.messageKey), 'error'); window.lfToast(t(resP.messageKey)); return; }
    state.status = 'published';
    refreshButtons();
    try { await reloadImages(); renderPhotos(); } catch (e) { /* storage paths changed; a reload also fixes the view */ }
    window.lfToast(t('admin.published'));
  }

  /* ---------------- wire up ---------------- */
  ['#f-piece', '#f-qty', '#f-bundle'].forEach(function (sel) {
    $(sel).addEventListener('input', function () { renderBundle(); scheduleAutosave(); setDirty(true); });
  });
  $$('input, textarea', form).forEach(function (el) {
    if (['#f-piece', '#f-qty', '#f-bundle'].indexOf('#' + el.id) !== -1) return;
    el.addEventListener('input', function () { setDirty(true); scheduleAutosave(); });
    el.addEventListener('change', function () { setDirty(true); scheduleAutosave(); });
  });

  saveBtn.addEventListener('click', function () { save({ quiet: false }); });
  publishBtn.addEventListener('click', onPublishClick);
  previewBtn.addEventListener('click', function () {
    if (state.slug) window.location.href = '../product.html?preview=' + encodeURIComponent(state.slug) + '&lf_preview=1';
  });

  window.addEventListener('beforeunload', function (e) {
    if (state.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  window.LF_ADMIN.requireAdmin().then(function (session) {
    if (!session) return;
    window.LF_ADMIN.paintIdentity(session);
    window.LF_ADMIN.wireSignOutButtons();
    renderColors();
    renderPhotos();
    renderBundle();
    renderChecklist();
    refreshButtons();
    var id = new URLSearchParams(window.location.search).get('id');
    if (id) {
      loadExisting(id).catch(function (e) {
        if (window.console) console.error(e);
        showMsg(t('admin.dashboardError'), 'error');
      });
    }
  });
})();
