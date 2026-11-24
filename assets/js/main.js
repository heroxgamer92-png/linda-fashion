/* ==========================================================================
   LINDA FASHION — Main UI logic (no dependencies, no build step)
   ========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- Mobile navigation ---------- */
  var burger = $('#hamburger');
  var nav = $('#site-nav');
  if (burger && nav) {
    var setNav = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !burger.contains(e.target)) setNav(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }
  /* Fallback: never leave content invisible (e.g. IO quirks, embedded webviews) */
  window.setTimeout(function () { revealEls.forEach(function (el) { el.classList.add('in'); }); }, 700);

  /* ---------- Footer year ---------- */
  $$('.js-year').forEach(function (el) { el.textContent = String(new Date().getFullYear()); });

  /* ---------- Toast ---------- */
  var toastEl = null;
  window.lfToast = function (message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    // force reflow so consecutive toasts re-animate
    void toastEl.offsetWidth;
    toastEl.classList.add('show');
    window.clearTimeout(toastEl._t);
    toastEl._t = window.setTimeout(function () { toastEl.classList.remove('show'); }, 4200);
  };

  /* ==========================================================================
     CATALOG RENDERING (empty in Phase 1 — renders honest empty states)
     ========================================================================== */
  var IMAGE_ORDER = ['modelFront', 'modelBack', 'mannequinFront', 'mannequinBack', 'isolated'];
  var VIEW_KEY = {
    modelFront: 'view.modelFront',
    modelBack: 'view.modelBack',
    mannequinFront: 'view.mannequinFront',
    mannequinBack: 'view.mannequinBack',
    isolated: 'view.isolated'
  };
  var VIEW_SUB_KEY = {
    modelFront: 'view.modelFrontSub',
    modelBack: 'view.modelBackSub',
    mannequinFront: 'view.mannequinFrontSub',
    mannequinBack: 'view.mannequinBackSub',
    isolated: 'view.isolatedSub'
  };
  window.LF_SLOT_KEYS = { order: IMAGE_ORDER, label: VIEW_KEY, sub: VIEW_SUB_KEY };

  function slotHTML(labelKey, subKey, index) {
    var t = window.lfT;
    return '<div class="slot" role="img" aria-label="' + t(labelKey) + '">' +
      (index ? '<span class="slot-index">' + index + '</span>' : '') +
      '<svg class="slot-icon" width="54" height="54" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M25 9h14l5.6 11.2-3.3 3.5 4.6 27a3.6 3.6 0 0 1-3.6 4H21.7a3.6 3.6 0 0 1-3.6-4l4.6-27-3.3-3.5L25 9z"/>' +
        '<path d="M26.5 9a5.5 5.5 0 0 0 11 0"/>' +
        '<path d="M32 26v25"/>' +
      '</svg>' +
      '<span class="slot-label">' + t(labelKey) + '</span>' +
      '<span class="slot-sub">' + t('placeholder.empty') + '</span>' +
    '</div>';
  }

  function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function colorName(c) {
    var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
    return (lang === 'ar' ? (c.nameAr || c.nameEn) : (c.nameEn || c.nameAr)) || '';
  }
  var carouselScopes = [];

  function productCardHTML(p) {
    var LF = window.LF, t = window.lfT;
    var name = LF.name(p);
    var entries = [];
    (p.colors || []).forEach(function (c) {
      var imgs = (p.imagesByColor || {})[c.id] || p.images || {};
      IMAGE_ORDER.forEach(function (key) { if (imgs[key]) entries.push({ src: imgs[key], colorId: c.id, slotKey: key }); });
    });
    var slides = entries.map(function (e, i) {
      var c = (p.colors || []).filter(function (cc) { return cc.id === e.colorId; })[0] || {};
      var alt = name + ' — ' + t(VIEW_KEY[e.slotKey]) + ' — ' + colorName(c);
      return '<figure class="card-slide' + (i === 0 ? ' is-active' : '') + '" data-color="' + e.colorId + '" data-slot="' + e.slotKey + '" aria-hidden="' + (i === 0 ? 'false' : 'true') + '">' +
        '<img src="' + e.src + '" alt="' + escapeAttr(alt) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async">' +
      '</figure>';
    }).join('');
    var swatches = (p.colors || []).map(function (c, i) {
      return '<button type="button" class="card-swatch' + (i === 0 ? ' is-active' : '') + '" data-color="' + c.id + '" style="background:' + (c.sw || c.hex || '#ccc') + '" aria-label="' + escapeAttr(colorName(c)) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '"></button>';
    }).join('');
    var wholesaleBadge = p.wholesaleOnly ? '<span class="badge badge-wholesale card-badge">' + t('product.wholesaleOnly') + '</span>' : '';
    var retail = LF.formatPrice(p.retailPriceEGP);
    var wholesale = LF.formatPrice(p.wholesalePriceEGP);
    var priceBlock = wholesale
      ? '<span class="price">' + wholesale + '<small>' + t('product.perPiece') + '</small></span>'
      : (retail ? '<span class="price">' + retail + '<small>' + t('price.retail') + '</small></span>' : '');
    var offerChip = (p.offer && p.offer.qty && p.offer.priceEGP)
      ? '<span class="offer-chip" title="' + escapeAttr(t('product.offerLine').replace('{qty}', p.offer.qty).replace('{offer}', LF.formatPrice(p.offer.priceEGP) || p.offer.priceEGP).replace('{full}', LF.formatPrice(p.offer.valueEGP) || p.offer.valueEGP)) + '">' + p.offer.qty + ' × ' + (LF.formatPrice(p.offer.priceEGP) || p.offer.priceEGP) + '</span>'
      : '';
    var arrows = entries.length > 1
      ? '<button class="card-arrow prev" type="button" aria-label="' + t('card.prevImage') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>' +
        '<button class="card-arrow next" type="button" aria-label="' + t('card.nextImage') + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button>'
      : '';
    return '<article class="product-card">' +
        '<div class="card-gallery">' +
          '<div class="card-slides">' + slides + '</div>' +
          wholesaleBadge + arrows +
          '<div class="card-swatches" role="group" aria-label="' + t('product.colors') + '">' + swatches + '</div>' +
        '</div>' +
        '<a class="product-card-body" href="product.html?id=' + encodeURIComponent(p.id) + '" aria-label="' + escapeAttr(name) + '">' +
          '<span class="design-code">' + (p.designCode || '—') + '</span>' +
          '<h3>' + escapeAttr(name) + '</h3>' +
          '<span class="card-foot">' + priceBlock + offerChip + '</span>' +
        '</a>' +
      '</article>';
  }

  /* Card gallery: auto-rotates every 3.5s with elegant crossfade.
     Pauses on hover / focus / touch / reduced-motion / hidden tab. */
  function initCardGalleries(scope) {
    var root = scope || document;
    if (carouselScopes.indexOf(root) === -1) carouselScopes.push(root);
    (root._carousels || []).forEach(function (api) { api.stop(); });
    var carousels = [];
    root._carousels = carousels;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    $$('.product-card', root).forEach(function (card) {
      var slides = $$('.card-slide', card);
      if (!slides.length) return;
      var swatches = $$('.card-swatch', card);
      var idx = 0, interacted = false, timer = null;
      var auto = !(reduce && reduce.matches) && slides.length > 1;
      function setActive(i) {
        idx = (i + slides.length) % slides.length;
        slides.forEach(function (s, j) {
          s.classList.toggle('is-active', j === idx);
          s.setAttribute('aria-hidden', j === idx ? 'false' : 'true');
        });
        var cid = slides[idx].getAttribute('data-color');
        swatches.forEach(function (sw) {
          var on = sw.getAttribute('data-color') === cid;
          sw.classList.toggle('is-active', on);
          sw.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
      }
      function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
      function start() {
        stop();
        if (!auto || interacted || document.hidden) return;
        timer = window.setInterval(function () { idx = (idx + 1) % slides.length; setActive(idx); }, 3500);
      }
      function userShow(i) { interacted = true; stop(); setActive(i); }
      $$('.card-arrow.prev', card).forEach(function (b) { b.addEventListener('click', function () { userShow(idx - 1); }); });
      $$('.card-arrow.next', card).forEach(function (b) { b.addEventListener('click', function () { userShow(idx + 1); }); });
      swatches.forEach(function (sw) {
        sw.addEventListener('click', function () {
          var target = -1;
          slides.forEach(function (s, j) { if (target === -1 && s.getAttribute('data-color') === sw.getAttribute('data-color')) target = j; });
          if (target > -1) userShow(target);
        });
      });
      card.addEventListener('mouseenter', stop);
      card.addEventListener('mouseleave', function () { if (!interacted) start(); });
      card.addEventListener('focusin', stop);
      card.addEventListener('focusout', function () { if (!interacted) start(); });
      card.addEventListener('pointerdown', function () { interacted = true; stop(); }, { passive: true });
      card.addEventListener('touchstart', function () { interacted = true; stop(); }, { passive: true });
      setActive(0);
      start();
      carousels.push({ stop: stop, start: start });
    });
  }
  document.addEventListener('visibilitychange', function () {
    carouselScopes.forEach(function (root) {
      (root._carousels || []).forEach(function (api) { if (document.hidden) { api.stop(); } else { api.start(); } });
    });
  });

  function applyFilters(items, state) {
    var q = state.q.trim().toLowerCase();
    var out = items.filter(function (p) {
      if (state.availability === 'available' && !p.available) return false;
      if (state.availability === 'unavailable' && p.available) return false;
      if (state.availability === 'featured' && !p.featured) return false;
      if (state.collection !== 'all' && LF_getCollection(p) !== state.collection) return false;
      if (q) {
        var hay = [p.designCode, p.nameEn, p.nameAr, window.LF.collectionName(p)].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    out.sort(function (a, b) {
      if (state.sort === 'code') return String(a.designCode || '').localeCompare(String(b.designCode || ''));
      return (b.featured === true) - (a.featured === true);
    });
    return out;
  }
  function LF_getCollection(p) { return (p.collection || '') + '||' + (p.collectionAr || ''); }

  function initCatalogPage(config) {
    var grid = $(config.grid);
    if (!grid) return;
    var emptyEl = $(config.empty);
    var noneEl = $(config.none);
    var countEl = $(config.count);
    var search = $(config.search);
    var availability = $(config.availability);
    var collection = $(config.collection);
    var sort = $(config.sort);

    function render() {
      var items = window.LF.published();
      if (config.featuredOnly) items = items.filter(function (p) { return p.featured; }).slice(0, 4);
      // Populate the collection filter from real data only
      if (collection) {
        var seen = {}, current = collection.value;
        var extra = [];
        items.forEach(function (p) {
          var key = LF_getCollection(p);
          if (!seen[key]) { seen[key] = true; extra.push({ key: key, label: window.LF.collectionName(p) }); }
        });
        var keep = collection.firstElementChild ? collection.firstElementChild.cloneNode(true) : null;
        collection.innerHTML = '';
        if (keep) collection.appendChild(keep);
        extra.forEach(function (c) {
          var o = document.createElement('option'); o.value = c.key; o.textContent = c.label; collection.appendChild(o);
        });
        collection.value = (Array.prototype.some.call(collection.options, function (o) { return o.value === current; })) ? current : 'all';
      }
      var state = {
        q: search ? search.value : '',
        availability: availability ? availability.value : 'all',
        collection: collection ? collection.value : 'all',
        sort: sort ? sort.value : 'featured'
      };
      var list = applyFilters(items, state);
      grid.innerHTML = list.map(productCardHTML).join('');
      initCardGalleries(grid);
      if (countEl) countEl.textContent = window.lfT('catalog.count') + ': ' + list.length;
      var hasAny = items.length > 0;
      if (emptyEl) emptyEl.hidden = hasAny;
      grid.hidden = !hasAny;
      if (noneEl) noneEl.hidden = !(hasAny && list.length === 0);
    }

    [search, availability, collection, sort].forEach(function (el) {
      if (!el) return;
      el.addEventListener('input', render);
      el.addEventListener('change', render);
    });
    document.addEventListener('lf:langchange', render);
    render();
  }

  /* ==========================================================================
     COLLECTIONS PAGE — groups the published catalog by collection.
     With an empty catalog it renders the honest empty state.
     ========================================================================== */
  (function initCollectionsPage() {
    var grid = $('#collections-grid');
    if (!grid) return;
    var emptyEl = $('#collections-empty');

    function render() {
      var items = window.LF.published();
      var groups = {};
      items.forEach(function (p) {
        var key = window.LF.collectionName(p) || '—';
        if (!groups[key]) groups[key] = [];
        groups[key].push(p);
      });
      var names = Object.keys(groups).sort(function (a, b) { return a.localeCompare(b); });
      grid.innerHTML = names.map(function (name) {
        var list = groups[name];
        var withImg = list.find(function (p) { return p.images && p.images.modelFront; });
        var visual = withImg
          ? '<img src="' + withImg.images.modelFront + '" alt="' + name + '" loading="lazy" style="width:100%;height:100%;object-fit:cover">'
          : slotHTML('view.isolated', null, null);
        var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
        var countLabel = lang === 'ar' ? ' تصميم' : (list.length === 1 ? ' design' : ' designs');
        return '<a class="collection-card reveal in" href="designs.html">' +
          '<figure class="collection-visual">' + visual + '</figure>' +
          '<span class="collection-body"><h3>' + name + '</h3>' +
          '<span class="collection-count">' + list.length + countLabel + '</span></span></a>';
      }).join('');
      var hasAny = items.length > 0;
      if (emptyEl) emptyEl.hidden = hasAny;
      grid.hidden = !hasAny;
    }
    document.addEventListener('lf:langchange', render);
    render();
  })();

  // Homepage / gallery mounts
  initCatalogPage({ grid: '#featured-grid', empty: '#featured-empty', none: null, count: null, search: null, availability: null, collection: null, sort: null, featuredOnly: true });
  initCatalogPage({ grid: '#designs-grid', empty: '#designs-empty', none: '#designs-none', count: '#designs-count', search: '#designs-search', availability: '#designs-availability', collection: '#designs-collection', sort: '#designs-sort' });

  /* ---------- Product details page (Model 2001 & future variants) ---------- */
  (function initProductPage() {
    var root = $('#product-root');
    if (!root) return;
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id');
    var LF = window.LF, t = window.lfT;
    var product = (window.LINDA_CATALOG || []).find(function (p) { return p.id === id && p.status === 'published'; });
    var notFound = $('#product-notfound');
    var tpl = $('#product-template');

    var tabs = $$('.slot-tab', root);
    var mainSlot = $('#gallery-main-slot');
    var prevBtn = $('#gal-prev'), nextBtn = $('#gal-next');
    var state = { color: 'original', slot: 'modelFront' };

    var colors = product && product.colors ? product.colors : [];
    if (product) {
      var wanted = (params.get('color') || '').toLowerCase();
      var exists = colors.some(function (c) { return c.id === wanted; });
      state.color = exists ? wanted : (colors[0] ? colors[0].id : 'original');
    }

    function slotOf(key) {
      if (!product) return null;
      var byColor = (product.imagesByColor || {})[state.color] || product.images || {};
      return byColor[key] || null;
    }
    function inquiryMessage() {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      var c = colors.filter(function (cc) { return cc.id === state.color; })[0] || {};
      var cName = colorName(c) || state.color;
      var name = LF.name(product);
      var code = product.designCode || '';
      if (lang === 'ar') {
        var m = 'مرحبًا LINDA FASHION، أود الاستفسار عن "' + name + '" (كود ' + code + ') — اللون: ' + cName + ' — جملة فقط.';
        if (product.offer) m += ' مهتم بعرض الجملة: ' + product.offer.qty + ' قطع بـ ' + (LF.formatPrice(product.offer.priceEGP) || product.offer.priceEGP) + '.';
        return m;
      }
      var m2 = 'Hello LINDA FASHION, I would like to inquire about "' + name + '" (design code ' + code + ') — color: ' + cName + ' — wholesale only.';
      if (product.offer) m2 += ' Interested in the offer: ' + product.offer.qty + ' pieces for ' + (LF.formatPrice(product.offer.priceEGP) || product.offer.priceEGP) + '.';
      return m2;
    }
    function refreshInquiry() {
      var btn = $('#pd-inquiry');
      if (btn && product) btn.href = LF.waLink(inquiryMessage());
    }
    function showSlot(key) {
      state.slot = key;
      var label = VIEW_KEY[key];
      if (!product) {
        mainSlot.innerHTML = slotHTML(label, null, IMAGE_ORDER.indexOf(key) + 1);
      } else {
        var src = slotOf(key);
        var c0 = colors.filter(function (cc) { return cc.id === state.color; })[0] || {};
        var alt = escapeAttr(LF.name(product) + ' — ' + t(label) + ' — ' + colorName(c0));
        mainSlot.innerHTML = src
          ? '<img class="gallery-fade" src="' + src + '" alt="' + alt + '" style="width:100%;height:100%;object-fit:cover;border-radius:var(--r-md)">'
          : slotHTML(label, null, IMAGE_ORDER.indexOf(key) + 1);
      }
      tabs.forEach(function (tab) { tab.setAttribute('aria-selected', tab.getAttribute('data-slot') === key ? 'true' : 'false'); });
    }
    function renderSwatches() {
      var box = $('#pd-colors');
      if (!box || !product) return;
      box.innerHTML = colors.map(function (c) {
        var on = c.id === state.color;
        return '<button type="button" class="color-swatch' + (on ? ' is-active' : '') + '" data-color="' + c.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + escapeAttr(colorName(c)) + '">' +
          '<span class="swatch-fill" style="background:' + (c.sw || c.hex || '#ccc') + '"></span>' +
          '<span class="swatch-name">' + escapeAttr(colorName(c)) + '</span>' +
        '</button>';
      }).join('');
      $$('.color-swatch', box).forEach(function (btn) {
        btn.addEventListener('click', function () { setColor(btn.getAttribute('data-color'), true); });
      });
    }
    function setColor(colorId, push) {
      if (!product) return;
      var exists = colors.some(function (c) { return c.id === colorId; });
      if (!exists) return;
      state.color = colorId;
      var c = colors.filter(function (cc) { return cc.id === colorId; })[0];
      var nameEl = $('#pd-color-name'); if (nameEl) nameEl.textContent = colorName(c);
      $$('.color-swatch', $('#pd-colors')).forEach(function (btn) {
        var on = btn.getAttribute('data-color') === colorId;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      showSlot(state.slot);
      refreshInquiry();
      if (push) {
        try {
          var url = window.location.pathname + '?id=' + encodeURIComponent(product.id) + '&color=' + encodeURIComponent(colorId);
          window.history.replaceState(null, '', url);
        } catch (e) { /* file:// or sandboxed preview — ignore */ }
      }
    }

    tabs.forEach(function (tab) { tab.addEventListener('click', function () { showSlot(tab.getAttribute('data-slot')); }); });
    function step(delta) {
      var i = IMAGE_ORDER.indexOf(state.slot);
      if (i === -1) i = 0;
      showSlot(IMAGE_ORDER[(i + delta + IMAGE_ORDER.length) % IMAGE_ORDER.length]);
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

    if (id && !product && notFound) {
      notFound.hidden = false;
      if (tpl) tpl.hidden = true;
      root.hidden = true;
      return;
    }

    if (product) {
      $('#pd-name').textContent = LF.name(product);
      $('#pd-code').textContent = product.designCode || t('product.dash');
      var codeDd = $('#pd-code-dd'); if (codeDd) codeDd.textContent = product.designCode || t('product.dash');
      var colRow = $('#row-collection');
      var colName = LF.collectionName(product);
      if (colRow) { if (colName) { $('#pd-collection').textContent = colName; } else { colRow.hidden = true; } }
      var retail = LF.formatPrice(product.retailPriceEGP);
      var wholesale = LF.formatPrice(product.wholesalePriceEGP);
      var retailRow = $('#row-retail'), wholesaleRow = $('#row-wholesale');
      if (retail) { $('#pd-retail').textContent = retail; } else if (retailRow) { retailRow.hidden = true; }
      if (wholesale && wholesaleRow) { $('#pd-wholesale').innerHTML = escapeAttr(wholesale) + ' <span style="font-size:.72em;color:var(--gray)">/ ' + t('product.perPiece') + '</span>'; }
      if (!retail && !wholesale) { var note = $('#price-note'); if (note) note.hidden = false; }
      var availEl = $('#pd-availability'); if (availEl) availEl.textContent = product.available ? t('catalog.available') : t('catalog.unavailable');
      var desc = $('#pd-desc'); if (desc) desc.textContent = LF.desc(product);
      var wFlag = $('#pd-wholesale-only'); if (wFlag && product.wholesaleOnly) wFlag.hidden = false;
      var block = $('#pd-colors-block');
      if (block && colors.length) {
        block.hidden = false;
        renderSwatches();
        var nm = $('#pd-color-name');
        if (nm) { var cInit = colors.filter(function (cc) { return cc.id === state.color; })[0]; nm.textContent = colorName(cInit); }
      }
      var offer = product.offer;
      var offerBox = $('#pd-offer');
      if (offerBox && offer) {
        offerBox.hidden = false;
        var setText = function (sel, val) { var el = $(sel); if (el) el.textContent = val; };
        setText('#pd-offer-price', LF.formatPrice(offer.priceEGP) || offer.priceEGP);
        setText('#pd-offer-value', LF.formatPrice(offer.valueEGP) || offer.valueEGP);
        setText('#pd-offer-save', t('product.offerSave').replace('{save}', LF.formatPrice(offer.saveEGP) || offer.saveEGP));
      }
      var banner = $('#template-banner'); if (banner) banner.hidden = true;
      refreshInquiry();
    } else {
      var inquiryBtnTpl = $('#pd-inquiry');
      if (inquiryBtnTpl) inquiryBtnTpl.href = LF.waLink(LF.inquiryMessage(null));
    }
    showSlot('modelFront');
    document.addEventListener('lf:langchange', function () {
      if (product) {
        $('#pd-name').textContent = LF.name(product);
        var d = $('#pd-desc'); if (d) d.textContent = LF.desc(product);
        var nm2 = $('#pd-color-name');
        if (nm2) { var cL = colors.filter(function (cc) { return cc.id === state.color; })[0]; nm2.textContent = colorName(cL); }
        renderSwatches();
        var wholesaleRow2 = $('#row-wholesale');
        if (wholesaleRow2 && !wholesaleRow2.hidden) { var w = LF.formatPrice(product.wholesalePriceEGP); if (w) $('#pd-wholesale').innerHTML = escapeAttr(w) + ' <span style="font-size:.72em;color:var(--gray)">/ ' + t('product.perPiece') + '</span>'; }
        var offerBox2 = $('#pd-offer');
        if (offerBox2 && !offerBox2.hidden && product.offer) { var sv = $('#pd-offer-save'); if (sv) sv.textContent = t('product.offerSave').replace('{save}', LF.formatPrice(product.offer.saveEGP) || product.offer.saveEGP); }
        refreshInquiry();
      }
      var currentTab = root.querySelector('.slot-tab[aria-selected="true"]');
      showSlot(currentTab ? currentTab.getAttribute('data-slot') : 'modelFront');
    });
  })();

  /* ==========================================================================
     WHATSAPP INQUIRY FORMS (open wa.me with composed message; store nothing)
     ========================================================================== */
  $$('[data-wa-form]').forEach(function (form) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      var get = function (name) { var f = form.elements[name]; return f ? String(f.value || '').trim() : ''; };
      var name = get('name'), business = get('business'), city = get('city'), code = get('designCode'), message = get('message');
      var businessLabel = {
        wholesale: window.lfT('form.businessWholesale'),
        retail: window.lfT('form.businessRetail'),
        individual: window.lfT('form.businessIndividual')
      }[business] || business;
      var lines = lang === 'ar'
        ? ['مرحبًا LINDA FASHION،', 'الاسم: ' + (name || '—'), 'نوع التعامل: ' + (businessLabel || '—'), 'المدينة: ' + (city || '—')]
        : ['Hello LINDA FASHION,', 'Name: ' + (name || '—'), 'Buyer type: ' + (businessLabel || '—'), 'City: ' + (city || '—')];
      if (code) lines.push((lang === 'ar' ? 'كود التصميم: ' : 'Design code: ') + code);
      if (message) lines.push((lang === 'ar' ? 'الرسالة: ' : 'Message: ') + message);
      window.open(window.LF.waLink(lines.join('\n')), '_blank', 'noopener');
      window.lfToast(window.lfT('form.submit'));
    });
  });

  /* ==========================================================================
     ADMIN CONCEPT — local-only interactions (nothing is uploaded or saved)
     ========================================================================== */
  $$('[data-concept-action]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      window.lfToast(window.lfT('admin.conceptToast'));
    });
  });

  // Concept login: never authenticates
  $$('[data-concept-login]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      window.lfToast(window.lfT('admin.loginNote'));
    });
  });

  // Concept publish validation demo
  $$('[data-concept-publish]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var scope = btn.closest('form') || document;
      var nameEn = scope.querySelector('[name="nameEn"]');
      var nameAr = scope.querySelector('[name="nameAr"]');
      var code = scope.querySelector('[name="designCode"]');
      var hasImg = !!scope.querySelector('.dropzone img');
      var missing = [];
      if (!nameEn || !nameEn.value.trim()) missing.push('name EN');
      if (!nameAr || !nameAr.value.trim()) missing.push('الاسم AR');
      if (!code || !code.value.trim()) missing.push('code');
      if (!hasImg) missing.push('1 image');
      window.lfToast(missing.length ? window.lfT('admin.validationToast') : window.lfT('admin.conceptToast'));
    });
  });

  // Local image preview inside dropzones (never uploaded anywhere)
  $$('.dropzone input[type="file"]').forEach(function (input) {
    input.addEventListener('change', function () {
      var zone = input.closest('.dropzone');
      var file = input.files && input.files[0];
      if (!zone || !file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { window.lfToast('JPG, PNG or WebP only.'); return; }
      if (file.size > 8 * 1024 * 1024) { window.lfToast('Max 8 MB per image.'); return; }
      var url = URL.createObjectURL(file);
      var img = zone.querySelector('img');
      if (!img) { img = document.createElement('img'); img.alt = ''; zone.appendChild(img); }
      img.src = url;
      var placeholder = zone.querySelector('.dropzone-empty');
      if (placeholder) placeholder.style.visibility = 'hidden';
      var actions = zone.querySelector('.dropzone-actions');
      if (actions) actions.hidden = false;
    });
  });
  $$('[data-drop-remove]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var zone = btn.closest('.dropzone');
      var img = zone.querySelector('img'); if (img) img.remove();
      var input = zone.querySelector('input[type="file"]'); if (input) input.value = '';
      var placeholder = zone.querySelector('.dropzone-empty'); if (placeholder) placeholder.style.visibility = '';
      var actions = zone.querySelector('.dropzone-actions'); if (actions) actions.hidden = true;
    });
  });

  // Language change refreshes anything language-dependent
  window.lfOnLangChange = function () { /* re-rendered via lf:langchange listeners */ };
})();
