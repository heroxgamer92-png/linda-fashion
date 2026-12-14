/* LINDA FASHION — Admin dashboard (Phase 3): list / edit / preview / publish state / archive / delete. */
(function () {
  'use strict';
  if (!window.LINDA_SB || !window.LF_ADMIN) return;

  var escapeHtml = window.LF_ADMIN.escapeHtml;
  var SEASON_LABEL = { winter: 'admin.seasonWinter', summer: 'admin.seasonSummer' };
  var STATUS = {
    draft: { key: 'admin.statusDraftBadge', cls: 'chip chip-draft' },
    published: { key: 'admin.statusPublishedBadge', cls: 'chip chip-published' },
    archived: { key: 'admin.statusArchivedBadge', cls: 'chip chip-archived' }
  };

  var tbody = document.getElementById('designs-tbody');
  var statsBox = document.getElementById('dash-stats');
  var emptyEl = document.getElementById('dash-empty');
  var errorEl = document.getElementById('dash-error');
  var countEl = document.getElementById('designs-count');

  var cache = [];

  function t(key) { return window.lfT ? window.lfT(key) : key; }
  function nameOf(p) {
    var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
    return (lang === 'ar' ? (p.name_ar || p.name_en) : (p.name_en || p.name_ar)) || p.model_number || '';
  }
  function langName(v) {
    var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
    return (lang === 'ar' ? (v.color_name_ar || v.color_name_en) : (v.color_name_en || v.color_name_ar)) || v.color_slug;
  }

  function renderStats(rows) {
    var total = rows.length;
    var published = rows.filter(function (p) { return p.status === 'published'; }).length;
    var drafts = rows.filter(function (p) { return p.status === 'draft'; }).length;
    var archived = rows.filter(function (p) { return p.status === 'archived'; }).length;
    var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
    var label = function (en, ar) { return lang === 'ar' ? ar : en; };
    statsBox.innerHTML =
      '<div class="stat-card"><span class="stat-num">' + total + '</span><span class="stat-label">' + label('Designs', 'تصاميم') + '</span></div>' +
      '<div class="stat-card stat-good"><span class="stat-num">' + published + '</span><span class="stat-label">' + label('Published', 'منشورة') + '</span></div>' +
      '<div class="stat-card stat-warn"><span class="stat-num">' + drafts + '</span><span class="stat-label">' + label('Drafts', 'مسودات') + '</span></div>' +
      '<div class="stat-card"><span class="stat-num">' + archived + '</span><span class="stat-label">' + label('Archived', 'مؤرشفة') + '</span></div>';
  }

  function checklistBadge(p) {
    var c = window.LF_ADMIN.completeness(p);
    if (!c.perColor.length) return '<span class="chip chip-empty">0/5</span>';
    var totalApproved = 0, totalSlots = 0;
    c.perColor.forEach(function (pc) { totalApproved += pc.counts.approved; totalSlots += 5; });
    var cls = c.complete ? 'chip chip-published' : 'chip chip-warn';
    return '<span class="' + cls + '" title="' + escapeHtml(c.issues.join(' | ') || t('admin.checklistOk')) + '">' + totalApproved + '/' + totalSlots + '</span>';
  }

  function actionButtons(p) {
    var id = escapeHtml(p.id);
    var slug = escapeHtml(p.slug || p.id);
    var status = p.status;
    var html = '<div class="row-actions">';
    html += '<a class="icon-btn" href="product-editor.html?id=' + id + '" title="' + escapeHtml(t('admin.edit')) + '" aria-label="' + escapeHtml(t('admin.edit')) + '">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4Z"/></svg></a>';
    html += '<a class="icon-btn" href="../product.html?preview=' + slug + '&lf_preview=1" title="' + escapeHtml(t('admin.preview')) + '" aria-label="' + escapeHtml(t('admin.preview')) + '">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg></a>';
    if (status === 'published') {
      html += '<button type="button" class="icon-btn" data-action="unpublish" data-id="' + id + '" title="' + escapeHtml(t('admin.unpublish')) + '" aria-label="' + escapeHtml(t('admin.unpublish')) + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A9.8 9.8 0 0 1 23 12a17.4 17.4 0 0 1-3.5 4.6M6.6 6.6A16.9 16.9 0 0 0 1 12s4 8 11 8c1.8 0 3.4-.4 4.8-1.1"/></svg></button>';
    } else if (status === 'draft') {
      html += '<button type="button" class="icon-btn" data-action="publish" data-id="' + id + '" title="' + escapeHtml(t('admin.publish')) + '" aria-label="' + escapeHtml(t('admin.publish')) + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4Z"/></svg></button>';
    }
    if (status !== 'archived') {
      html += '<button type="button" class="icon-btn" data-action="archive" data-id="' + id + '" title="' + escapeHtml(t('admin.archive')) + '" aria-label="' + escapeHtml(t('admin.archive')) + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/></svg></button>';
    } else {
      html += '<button type="button" class="icon-btn" data-action="restore" data-id="' + id + '" title="' + escapeHtml(t('admin.restore') || 'Restore') + '" aria-label="' + escapeHtml(t('admin.restore') || 'Restore') + '">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>';
    }
    if (status !== 'published') html += '<button type="button" class="icon-btn icon-danger" data-action="delete" data-id="' + id + '" title="' + escapeHtml(t('admin.delete')) + '" aria-label="' + escapeHtml(t('admin.delete')) + '">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button>';
    html += '</div>';
    return html;
  }

  function render(rows) {
    renderStats(rows);
    countEl.textContent = rows.length ? window.LF.designCount(rows.length) : '';
    if (!rows.length) {
      tbody.innerHTML = '';
      emptyEl.hidden = false;
      return;
    }
    emptyEl.hidden = true;
    tbody.innerHTML = rows.map(function (p) {
      var meta = STATUS[p.status] || STATUS.draft;
      var seasonKey = SEASON_LABEL[p.season] || null;
      var season = seasonKey ? t(seasonKey) : '—';
      return '<tr data-id="' + escapeHtml(p.id) + '">' +
        '<td class="td-num">' + escapeHtml(String(p.sort_order == null ? '—' : p.sort_order)) + '</td>' +
        '<td class="td-model">' + escapeHtml(p.model_number || '—') + '</td>' +
        '<td><span class="season-pill season-' + escapeHtml(p.season || 'none') + '">' + escapeHtml(season) + '</span></td>' +
        '<td class="td-name">' + escapeHtml(nameOf(p)) + '</td>' +
        '<td><span class="' + meta.cls + '">' + escapeHtml(t(meta.key)) + '</span></td>' +
        '<td>' + checklistBadge(p) + '</td>' +
        '<td class="td-actions">' + actionButtons(p) + '</td>' +
      '</tr>';
    }).join('');
  }

  async function load() {
    errorEl.hidden = true;
    try {
      var rows = await window.LINDA_SB.rest('products',
        'select=*,product_variants(*,variant_images(*))&order=sort_order.asc');
      cache = Array.isArray(rows) ? rows : [];
      render(cache);
    } catch (e) {
      if (window.console) console.error('Dashboard load failed:', e);
      tbody.innerHTML = '';
      emptyEl.hidden = true;
      errorEl.hidden = false;
    }
  }

  /* labels, pills and the count are built in JS: redraw them in the new language */
  document.addEventListener('lf:langchange', function () { if (cache) render(cache); });

  function findProduct(id) {
    return cache.filter(function (p) { return p.id === id; })[0] || null;
  }

  async function setStatus(p, status, confirmOpts, successKey) {
    var ok = await window.LF_ADMIN.lfConfirm(confirmOpts);
    if (!ok) return;
    var res = status === 'published'
      ? await window.LF_ADMIN.publishProduct(p.id)
      : await window.LF_ADMIN.unpublishProduct(p.id, status);
    window.lfToast(t(res.ok && !res.warn ? (res.messageKey || successKey) : res.messageKey));
    try { await load(); } catch (e) { /* load() shows its own error */ }
  }

  async function onPublish(p) {
    var blocker = window.LF_ADMIN.publishBlocker(p);
    if (blocker) { window.lfToast(t(blocker)); return; }
    var c = window.LF_ADMIN.completeness(p);
    var body = '<p>' + escapeHtml(t('admin.publishConfirmBody')) + '</p>';
    if (c.issues.length) {
      body += '<div class="incomplete-box"><strong>' + escapeHtml(t('admin.publishConfirmMissing')) + '</strong>' +
        '<ul>' + c.issues.map(function (i) { return '<li>' + escapeHtml(i) + '</li>'; }).join('') + '</ul></div>';
    }
    await setStatus(p, 'published', {
      title: t('admin.publishConfirmTitle'),
      bodyHTML: body,
      confirmLabel: t('admin.publishConfirmCta'),
      focus: 'confirm'
    }, 'admin.published');
  }

  async function onUnpublish(p) {
    await setStatus(p, 'draft', {
      title: t('admin.unpublishConfirmTitle'),
      bodyHTML: '<p>' + escapeHtml(t('admin.unpublishConfirmBody').replace('{name}', nameOf(p))) + '</p>',
      confirmLabel: t('admin.unpublish'),
      focus: 'confirm'
    }, 'admin.unpublished');
  }

  async function onArchive(p) {
    await setStatus(p, 'archived', {
      title: t('admin.archiveConfirmTitle'),
      bodyHTML: '<p>' + escapeHtml(t('admin.archiveConfirmBody').replace('{name}', nameOf(p))) + '</p><p class="modal-note">' + escapeHtml(t('admin.archiveNote')) + '</p>',
      confirmLabel: t('admin.archive'),
      focus: 'cancel'
    }, 'admin.archived');
  }

  async function onRestore(p) {
    await setStatus(p, 'draft', {
      title: (t('admin.restoreTitle') || 'Restore this design?'),
      bodyHTML: '<p>“' + escapeHtml(nameOf(p)) + '” will return as a draft — hidden from the public until you publish it.</p>',
      confirmLabel: (t('admin.restore') || 'Restore'),
      focus: 'confirm'
    }, 'admin.saved');
  }

  async function onDelete(p) {
    if (p.status === 'published') { window.lfToast(t('admin.deleteBlockedPublished')); return; }
    var ok = await window.LF_ADMIN.lfTypeConfirm({
      title: t('admin.deleteConfirmTitle').replace('{name}', nameOf(p)),
      expected: String(p.model_number || ''),
      bodyHTML: '<p>' + escapeHtml(t('admin.deleteConfirmBody').replace('{name}', nameOf(p)).replace('{code}', p.model_number || '')) + '</p><p class="modal-note">' + escapeHtml(t('admin.deletePermanentNote')) + '</p>',
      confirmLabel: t('admin.deletePermanent')
    });
    if (!ok) return;
    try {
      /* collect storage paths, delete the row (variants + images cascade), then the files:
         if the row delete fails nothing is lost; a failed file delete only leaves a stray file */
      var variants = await window.LINDA_SB.rest('product_variants?product_id=eq.' + encodeURIComponent(p.id) + '&select=id');
      var variantIds = (variants || []).map(function (v) { return v.id; });
      var storagePaths = [];
      if (variantIds.length) {
        var images = await window.LINDA_SB.rest('variant_images?variant_id=in.(' + variantIds.join(',') + ')&select=storage_path');
        storagePaths = (images || []).map(function (im) { return im.storage_path; }).filter(Boolean);
      }
      var pubPaths = storagePaths.filter(function (s) { return s.indexOf('catalog-public/') === 0; }).map(function (s) { return s.replace(/^catalog-public\//, ''); });
      var privPaths = storagePaths.filter(function (s) { return s.indexOf('catalog-private/') === 0; }).map(function (s) { return s.replace(/^catalog-private\//, ''); });
      await window.LINDA_SB.rest('products?id=eq.' + encodeURIComponent(p.id), { method: 'DELETE', headers: { 'Prefer': 'return=minimal' } });
      try {
        await window.LINDA_SB.removeObjects('catalog-public', pubPaths);
        await window.LINDA_SB.removeObjects('catalog-private', privPaths);
      } catch (e) { if (window.console) console.warn('Design deleted; some files were left in Storage:', e); }
      window.lfToast(t('admin.deleted'));
      await load();
    } catch (e) {
      if (window.console) console.error('Delete failed:', e);
      window.lfToast((e && e.message) || t('admin.genericError'));
    }
  }

  document.getElementById('designs-tbody').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    var p = findProduct(btn.getAttribute('data-id'));
    if (!p) return;
    var action = btn.getAttribute('data-action');
    if (action === 'publish') onPublish(p);
    else if (action === 'unpublish') onUnpublish(p);
    else if (action === 'archive') onArchive(p);
    else if (action === 'restore') onRestore(p);
    else if (action === 'delete') onDelete(p);
  });

  window.LF_ADMIN.requireAdmin().then(function (session) {
    if (!session) return;
    window.LF_ADMIN.paintIdentity(session);
    window.LF_ADMIN.wireSignOutButtons();
    load();
  });
})();
