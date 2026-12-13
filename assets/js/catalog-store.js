/* ==========================================================================
   LINDA FASHION — Live catalog store (Phase 2/3)
   --------------------------------------------------------------------------
   Replaces the static products.js bootstrap. Fetches the published catalog
   from Supabase (row-level security applies server-side), applies the
   public site settings (WhatsApp destination, inquiry message) and fires
   'lf:catalog' when window.LINDA_CATALOG is ready.

   Public reads include ONLY published products, their variants and their
   APPROVED images — enforced again by Postgres RLS (never by this file).
   ========================================================================== */
(function () {
  'use strict';

  var ROOT = window.LF_ROOT || '';
  var READY = false;
  var PUBLIC_TIMEOUT_MS = 8000; /* public pages: give up on the live DB and use the snapshot */
  window.LF_CATALOG_READY = false;

  /* site-relative asset path -> absolute for the current page depth */
  function assetUrl(p) {
    var s = String(p || '');
    if (!s) return null;
    if (/^https?:\/\//i.test(s)) return s;
    if (s.indexOf('catalog-public/') === 0) return window.LINDA_SB.publicUrl(s);
    if (s.indexOf('catalog-private/') === 0) return { privatePath: s }; // resolved only in preview
    if (s.charAt(0) === '/') return s;
    return ROOT + s;
  }

  var CAMEL = { model_front: 'modelFront', model_back: 'modelBack', mannequin_front: 'mannequinFront', mannequin_back: 'mannequinBack', isolated: 'isolated' };

  function bySort(a, b) {
    return (a.sort_order || 0) - (b.sort_order || 0) || String(a.created_at || '').localeCompare(String(b.created_at || ''));
  }

  function shapeCatalog(rows, opts) {
    opts = opts || {};
    var models = [];
    (rows || []).forEach(function (p) {
      var variants = (p.product_variants || []).slice().sort(bySort);
      var colors = [];
      var imagesByColor = {};
      var imageMeta = {};
      var pendingSlots = {};
      variants.forEach(function (v) {
        var color = {
          id: v.color_slug,
          nameEn: v.color_name_en,
          nameAr: v.color_name_ar,
          hex: v.swatch_hex,
          sw: v.swatch_gradient || '',
          available: v.is_available !== false
        };
        colors.push(color);
        var slots = {};
        var meta = {};
        var pending = [];
        (v.variant_images || []).slice().sort(bySort).forEach(function (im) {
          var camel = CAMEL[im.slot] || im.slot;
          var isPending = im.review_status !== 'approved';
          if (isPending && !opts.includePending) { pending.push(camel); return; }
          var resolved = assetUrl(im.storage_path);
          /* A private-bucket path can only be shown via a signed URL in the owner
             preview. On public pages treat it as missing (never "[object Object]"). */
          if (!resolved || (typeof resolved === 'object' && !opts.includePending)) return;
          slots[camel] = resolved; /* string, or {privatePath} resolved in preview */
          meta[camel] = {
            id: im.id,
            status: im.review_status,
            sort: im.sort_order || 0,
            width: im.width || null,
            height: im.height || null,
            altEn: im.alt_en || '',
            altAr: im.alt_ar || '',
            path: im.storage_path
          };
        });
        imagesByColor[color.id] = slots;
        imageMeta[color.id] = meta;
        pendingSlots[color.id] = pending;
      });
      var primary = imagesByColor[colors.length ? colors[0].id : ''] || {};
      var available = variants.length === 0 || variants.some(function (v) { return v.is_available !== false; });
      var hasBundle = p.bundle_qty !== null && p.bundle_price_egp !== null && p.bundle_regular_price_egp !== null;
      models.push({
        id: p.slug,
        uuid: p.id,
        designCode: p.model_number,
        season: p.season,
        nameEn: p.name_en,
        nameAr: p.name_ar,
        descEn: p.description_en,
        descAr: p.description_ar,
        collection: '',
        collectionAr: '',
        salesType: 'wholesale',
        wholesaleOnly: true,
        currency: 'EGP',
        retailPriceEGP: null,
        wholesalePriceEGP: p.price_piece_egp,
        offer: hasBundle ? { qty: p.bundle_qty, priceEGP: p.bundle_price_egp, valueEGP: p.bundle_regular_price_egp, saveEGP: p.bundle_saving_egp } : null,
        minimumOrderNoteEn: p.minimum_order_note_en || null,
        minimumOrderNoteAr: p.minimum_order_note_ar || null,
        status: p.status,
        sortOrder: p.sort_order || 100,
        available: available,
        featured: true, /* no marketing flag in the data model — the homepage features the first published designs by sort_order */
        colors: colors,
        imagesByColor: imagesByColor,
        imageMeta: imageMeta,
        pendingSlots: pendingSlots,
        images: primary
      });
    });
    models.sort(bySortModels);
    return models;

    function bySortModels(a, b) { return (a.sortOrder || 100) - (b.sortOrder || 100); }
  }

  /* Preview-only: resolve {privatePath} placeholders to short-lived signed URLs */
  async function resolvePrivateImages(models) {
    var jobs = [];
    models.forEach(function (m) {
      Object.keys(m.imagesByColor || {}).forEach(function (colorId) {
        var slots = m.imagesByColor[colorId];
        Object.keys(slots).forEach(function (slot) {
          var v = slots[slot];
          if (v && v.privatePath) {
            jobs.push(window.LINDA_SB.signedUrl(v.privatePath, 180).then(function (url) {
              slots[slot] = url || '';
            }).catch(function () { slots[slot] = ''; }));
          }
        });
      });
      var prim = m.images || {};
      Object.keys(prim).forEach(function (slot) {
        var v = prim[slot];
        if (v && v.privatePath) {
          jobs.push(window.LINDA_SB.signedUrl(v.privatePath, 180).then(function (url) { prim[slot] = url || ''; }).catch(function () { prim[slot] = ''; }));
        }
      });
    });
    await Promise.all(jobs);
  }

  function applySettings(rows) {
    var kv = {};
    (rows || []).forEach(function (r) { kv[r.key] = r.value; });
    window.LF_SETTINGS = kv;
    var number = (kv.whatsapp_number || '').replace(/\D+/g, '');
    var link = (kv.whatsapp_link || '').trim();
    var base = link || (number ? 'https://wa.me/' + number : '');
    window.LF_WA_ENABLED = !!base;
    if (window.LF) {
      window.LF.WHATSAPP_NUMBER = number;
      window.LF.WA_LINK_FULL = base;
      window.LF.waLink = function (message) {
        if (!base) return null;
        var sep = base.indexOf('?') === -1 ? '?' : '&';
        return base + sep + 'text=' + encodeURIComponent(message || '');
      };
    }
    if (window.LF_I18N && window.LF_I18N.setDefaultLang && (kv.default_language === 'ar' || kv.default_language === 'en')) {
      window.LF_I18N.setDefaultLang(kv.default_language);
    }
    try {
      if (document.body) document.body.setAttribute('data-wa', base ? 'on' : 'off');
    } catch (e) { /* body not ready — CSS default shows nothing until set */ }
    return kv;
  }

  /* Static snapshot (tools/export_snapshot.py): published catalogue + public
     settings. Fetched at most once, only when the live database fails. */
  var snapshotPromise = null;
  function loadSnapshot() {
    if (!snapshotPromise) {
      snapshotPromise = fetch(ROOT + 'catalog-snapshot.json', { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .catch(function () { return null; });
    }
    return snapshotPromise;
  }

  /* WhatsApp must keep working when the database is unreachable — that is
     exactly when the showroom runs from the snapshot. Order of sources:
       1. live site_settings (an EMPTY number there means the owner chose to hide WhatsApp)
       2. settings saved in the snapshot
       3. the build-time number in catalog.js (window.LF.WHATSAPP_NUMBER)
     Only source 1 or 2 can switch WhatsApp off. */
  async function fetchSettings() {
    try {
      var rows = await window.LINDA_SB.rest('site_settings', 'select=key,value&order=key.asc', { timeout: PUBLIC_TIMEOUT_MS });
      return applySettings(rows);
    } catch (e) {
      if (window.console) console.warn('Settings fetch failed — using snapshot/build-time WhatsApp:', e);
    }
    var snap = await loadSnapshot();
    if (snap && snap.settings && typeof snap.settings === 'object') {
      return applySettings(Object.keys(snap.settings).map(function (k) { return { key: k, value: snap.settings[k] }; }));
    }
    var buildNumber = ((window.LF && window.LF.WHATSAPP_NUMBER) || '').replace(/\D+/g, '');
    return applySettings(buildNumber ? [{ key: 'whatsapp_number', value: buildNumber }] : []);
  }

  function fireCatalog() {
    READY = true;
    window.LF_CATALOG_READY = true;
    try { document.dispatchEvent(new CustomEvent('lf:catalog')); } catch (e) {
      var ev = document.createEvent('Event');
      ev.initEvent('lf:catalog', true, true);
      document.dispatchEvent(ev);
    }
  }

  /* Public pages: published products only; pending/drafts never resolved */
  async function loadPublic() {
    /* settings and catalogue load in parallel; a slow or paused database
       falls back to the snapshot after PUBLIC_TIMEOUT_MS instead of 15 s each */
    var settingsDone = fetchSettings();
    try {
      var rows = await window.LINDA_SB.rest('products',
        'select=*,product_variants(*,variant_images(*))&status=eq.published&order=sort_order.asc',
        { timeout: PUBLIC_TIMEOUT_MS });
      window.LINDA_CATALOG = shapeCatalog(rows, { includePending: false });
      window.LINDA_CATALOG_OK = true;
    } catch (e) {
      if (window.console) console.error('Catalog fetch failed — trying static snapshot:', e);
      /* Pause-resilience fallback (Phase 6): if the database is unavailable,
         fall back to the static published-catalogue snapshot so the showroom
         never blanks. Snapshot contains ONLY published products + approved
         images (generated by tools/export_snapshot.py). */
      try {
        var snap = await loadSnapshot();
        if (snap) {
          var snapRows = snap.products || [];
          window.LINDA_CATALOG = shapeCatalog(snapRows, { includePending: false });
          window.LINDA_CATALOG_OK = true;
          window.LINDA_CATALOG_SNAPSHOT = true;
          if (window.console) console.warn('Showing static catalogue snapshot (DB unavailable).');
        } else {
          window.LINDA_CATALOG = [];
          window.LINDA_CATALOG_OK = false;
        }
      } catch (e2) {
        if (window.console) console.error('Snapshot fallback failed:', e2);
        window.LINDA_CATALOG = [];
        window.LINDA_CATALOG_OK = false;
      }
    }
    await settingsDone;
    fireCatalog();
  }

  /* Owner preview: requires admin session; drafts + pending images included.
     Accepts a slug (preferred) or a product uuid. */
  async function loadPreview(slug) {
    await fetchSettings();
    var q = String(slug || '');
    var isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(q);
    var filter = isUuid ? 'id=eq.' + encodeURIComponent(q) : 'slug=eq.' + encodeURIComponent(q);
    try {
      var rows = await window.LINDA_SB.rest('products',
        'select=*,product_variants(*,variant_images(*))&' + filter);
      var models = shapeCatalog(rows, { includePending: true });
      await resolvePrivateImages(models);
      window.LINDA_CATALOG = models;
      window.LINDA_CATALOG_OK = true;
    } catch (e) {
      if (window.console) console.error('Preview fetch failed:', e);
      window.LINDA_CATALOG = [];
      window.LINDA_CATALOG_OK = false;
    }
    fireCatalog();
  }

  window.LINDA_STORE = { loadPublic: loadPublic, loadPreview: loadPreview, shapeCatalog: shapeCatalog };

  /* Auto-boot for public pages only — admin pages wake the store on demand
     (via LINDA_STORE.loadPublic/loadPreview) after sign-in. */
  if (!window.LF_PREVIEW && !/\/admin(\/|-|\.|$)/.test(location.pathname)) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', loadPublic);
    } else {
      loadPublic();
    }
  }
})();
