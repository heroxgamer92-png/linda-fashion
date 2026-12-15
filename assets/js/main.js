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
    var lastFocused = null;
    var setNav = function (open) {
      nav.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) {
        lastFocused = document.activeElement;
        var first = nav.querySelector('a, button');
        if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
      } else if (lastFocused && typeof lastFocused.focus === 'function') {
        try { lastFocused.focus({ preventScroll: true }); } catch (e) { lastFocused.focus(); }
        lastFocused = null;
      }
    };
    burger.addEventListener('click', function () { setNav(!nav.classList.contains('open')); });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('open') && !nav.contains(e.target) && !burger.contains(e.target)) setNav(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); return; }
      /* focus trap: keep Tab within the open panel */
      if (e.key === 'Tab' && nav.classList.contains('open')) {
        var items = $$('a, button', nav).filter(function (el) { return !el.disabled && el.offsetParent !== null; });
        if (!items.length) return;
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
  }

  /* ---------- Header condenses after 80 px; WhatsApp float steps aside over the footer ---------- */
  var header = $('.site-header');
  if (header) {
    var condensed = false, ticking = false;
    var onScroll = function () {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      /* hysteresis: condense past 80 px, expand again above 40 px — no flicker at the edge */
      var next = condensed ? y > 40 : y > 80;
      if (next !== condensed) { condensed = next; header.classList.toggle('is-condensed', condensed); }
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();
  }
  var waFloat = $('.wa-float');
  var footerEl = $('.site-footer');
  if (waFloat && footerEl && 'IntersectionObserver' in window) {
    /* the footer carries the WhatsApp number itself, so the float would only cover its links */
    new IntersectionObserver(function (entries) {
      waFloat.classList.toggle('is-tucked', entries[0].isIntersecting);
    }).observe(footerEl);
  }

  /* ---------- Reveal on scroll ---------- */
  var revealEls = $$('.reveal');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && revealEls.length && !reduceMotion) {
    try {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var t = entry.target; t.classList.add('in'); io.unobserve(t);
            /* drop the stagger once shown, so later hover transitions start at once */
            window.setTimeout(function () { t.style.removeProperty('--rv-delay'); }, 1000);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(function (el) {
        /* siblings that appear together arrive one after another (80 ms apart, at most 4 steps) */
        var sibs = el.parentNode ? Array.prototype.filter.call(el.parentNode.children, function (c) { return c.classList.contains('reveal'); }) : [];
        var i = sibs.indexOf(el);
        if (i > 0) el.style.setProperty('--rv-delay', (Math.min(i, 4) * 80) + 'ms');
        io.observe(el);
      });
      document.documentElement.classList.add('lf-motion-ready'); /* only now may content start hidden */
      /* Safety net for IO quirks (embedded webviews): reveal whatever is already
         on screen or above it. Below-the-fold content still reveals on scroll. */
      window.setTimeout(function () {
        var vh = window.innerHeight || 0;
        revealEls.forEach(function (el) { if (el.getBoundingClientRect().top < vh) el.classList.add('in'); });
      }, 1500);
    } catch (e) {
      document.documentElement.classList.remove('lf-motion-ready');
      revealEls.forEach(function (el) { el.classList.add('in'); });
    }
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- Phase 7: hero gold particles (E2) ----------
     12-24 tiny drifting gold dots. Paused off-screen / hidden tab.
     Skipped for reduced-motion and save-data. aria-hidden + pointer-events:none. */
  (function initHeroParticles() {
    var hero = document.querySelector('.hero');
    if (!hero) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = (navigator.connection && navigator.connection.saveData);
    if (reduce || saveData) return;
    var wrap = document.createElement('div');
    wrap.className = 'hero-particles';
    wrap.setAttribute('aria-hidden', 'true');
    var count = window.matchMedia && window.matchMedia('(max-width: 768px)').matches ? 4 : 10;
    for (var i = 0; i < count; i++) {
      var dot = document.createElement('span');
      var size = 2 + (i % 3) * 2; // 2-6px — fine flecks, not heavy dots
      dot.style.width = size + 'px';
      dot.style.height = size + 'px';
      dot.style.left = (Math.random() * 100).toFixed(2) + '%';
      dot.style.top = (45 + Math.random() * 55).toFixed(2) + '%';
      var dur = (9 + Math.random() * 5).toFixed(1); // slow, 9-14s
      dot.style.animationDuration = dur + 's';
      dot.style.setProperty('--lf-dot-dur', dur + 's');
      dot.style.animationDelay = (Math.random() * 8).toFixed(1) + 's';
      wrap.appendChild(dot);
    }
    hero.appendChild(wrap);
    /* Paused when the hero is off-screen OR the tab is hidden; runs only when both are fine. */
    var heroVisible = true;
    var sync = function () { wrap.classList.toggle('is-paused', !heroVisible || document.hidden); };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { heroVisible = e.isIntersecting; });
        sync();
      }, { threshold: 0 }).observe(hero);
    }
    document.addEventListener('visibilitychange', sync);
  })();

  /* ---------- Phase 7: gentle hero parallax (E2) ----------
     0.9x scroll drift, capped at 24px, one passive rAF. Disabled under
     768px, for coarse pointers, and for reduced-motion. */
  (function initHeroParallax() {
    var media = document.querySelector('.hero-media');
    if (!media || !media.querySelector('img')) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    var narrow = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;
    if (reduce || coarse || narrow) return;
    var img = media.querySelector('img');
    media.classList.add('is-parallax');
    var ticking = false;
    var update = function () {
      ticking = false;
      var rect = media.getBoundingClientRect();
      var vh = window.innerHeight || 1;
      // progress 0 (top) .. 1 (scrolled past)
      var progress = Math.min(1, Math.max(0, -rect.top / vh));
      var y = (progress * 24) * 0.9; // 0.9x, capped 24px
      img.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0)';
    };
    var onScroll = function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    update();
  })();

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

  var MISSING_PHOTO_SVG = '<svg class="slot-icon" width="54" height="54" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M25 9h14l5.6 11.2-3.3 3.5 4.6 27a3.6 3.6 0 0 1-3.6 4H21.7a3.6 3.6 0 0 1-3.6-4l4.6-27-3.3-3.5L25 9z"/>' +
    '<path d="M26.5 9a5.5 5.5 0 0 0 11 0"/><path d="M32 26v25"/>' +
  '</svg>';

  function missingPhotoHTML() {
    return '<div class="card-img-missing" role="img" aria-label="' + escapeAttr(window.lfT('photo.unavailable')) + '">' +
      MISSING_PHOTO_SVG +
      '<span class="card-img-missing-label">' + escapeAttr(window.lfT('photo.unavailable')) + '</span>' +
    '</div>';
  }

  /* Image failed to load (network/cache/moved file) — degrade to the
     intentional missing-photo panel, never a broken-image glyph. */
  window.lfImgError = function (img) {
    var host = img.closest('figure') || img.parentNode;
    var wasGalleryFade = /\bgallery-fade\b/.test(img.className || '');
    if (host && host.querySelector && host.querySelector('.card-img-missing')) { if (img.parentNode) img.parentNode.removeChild(img); return; }
    if (img.parentNode) img.parentNode.removeChild(img);
    var d = document.createElement('div');
    d.innerHTML = missingPhotoHTML();
    var node = d.firstChild;
    if (wasGalleryFade && node.classList) node.classList.add('card-img-missing-gallery');
    if (host && host.appendChild) host.appendChild(node);
  };
  /* error events do not bubble, so catch them on the way down (no inline onerror: CSP) */
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (img && img.tagName === 'IMG' && (img.closest('.card-slide') || /\bgallery-fade\b/.test(img.className))) window.lfImgError(img);
  }, true);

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

  /* CS-13: ' srcset=… sizes=…' for repository photos, '' otherwise */
  var SIZES = {
    card: '(max-width: 600px) 92vw, (max-width: 1023px) 46vw, 340px',
    gallery: '(max-width: 900px) 100vw, 560px',
    thumb: '80px',
    chapter: '(max-width: 1023px) 100vw, 50vw'
  };
  function srcsetAttr(src, kind) {
    var set = window.LF && window.LF.srcset ? window.LF.srcset(src) : '';
    return set ? ' srcset="' + escapeAttr(set) + '" sizes="' + SIZES[kind] + '"' : '';
  }
  function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  /* Swatch background from the DB: allow only colour/gradient characters, so a
     stored value can never break out of the style attribute. */
  function swatchCss(c) {
    var v = String((c && (c.sw || c.hex)) || '#ccc');
    return /^[#a-zA-Z0-9(),.%\s-]+$/.test(v) ? v : '#ccc';
  }
  function colorName(c) {
    var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
    return (lang === 'ar' ? (c.nameAr || c.nameEn) : (c.nameEn || c.nameAr)) || '';
  }
  var carouselScopes = [];
  /* Renderers that run again when live data replaces the snapshot ('lf:catalog-refresh') */
  var refreshers = [];
  function onRefresh(fn) { refreshers.push(fn); }

  /* WhatsApp visibility — driven by editable settings (hidden when empty) */
  function applyWaVisibility() {
    var on = window.LF_WA_ENABLED !== false; /* default: visible unless settings say otherwise */
    var base = (window.LF && window.LF.WA_LINK_FULL) || '';
    if (on && base) {
      /* point every non-prefilled WhatsApp link at the editable settings value */
      var generic = window.LF.waLink ? window.LF.waLink(window.LF.inquiryMessage(null)) : base;
      $$('a[href*="wa.me/"]').forEach(function (a) {
        if (a.id === 'pd-inquiry' || a.id === 'pd-sticky' || a.classList.contains('pd-back-ask')) return; /* keep their product + colour message */
        a.setAttribute('href', generic || base);
      });
    }
    $$('[data-wa-hide]').forEach(function (el) { el.hidden = !on; });
    $$('.wa-float').forEach(function (el) { el.style.display = on ? '' : 'none'; });
    $$('.wa-absent').forEach(function (el) { el.hidden = on; });
  }
  /* Used by the public phone-friendly pages and after every catalog boot */
  document.addEventListener('DOMContentLoaded', applyWaVisibility);
  document.addEventListener('lf:catalog', applyWaVisibility);
  document.addEventListener('lf:langchange', applyWaVisibility);

  function productCardHTML(p) {
    var LF = window.LF, t = window.lfT;
    var name = LF.name(p);
    /* One slide per color — the first approved view available for it,
       in a fixed, predictable order. Rotation stays calm and legible. */
    var SLOT_PREFERENCE = ['modelFront', 'modelBack', 'mannequinFront', 'mannequinBack', 'isolated'];
    var entries = [];
    (p.colors || []).forEach(function (c) {
      var imgs = (p.imagesByColor || {})[c.id] || {};
      for (var i = 0; i < SLOT_PREFERENCE.length; i++) {
        var key = SLOT_PREFERENCE[i];
        if (imgs[key]) { entries.push({ src: imgs[key], colorId: c.id, slotKey: key }); break; }
      }
    });
    var slides = entries.map(function (e, i) {
      var c = (p.colors || []).filter(function (cc) { return cc.id === e.colorId; })[0] || {};
      var alt = name + ' — ' + t(VIEW_KEY[e.slotKey]) + ' — ' + colorName(c);
      var imgs = (p.imagesByColor || {})[e.colorId] || {};
      var back = (e.slotKey === 'modelFront' && imgs.modelBack) ? imgs.modelBack : '';
      return '<figure class="card-slide' + (i === 0 ? ' is-active' : '') + '" data-color="' + escapeAttr(e.colorId) + '" data-slot="' + e.slotKey + '"' + (back ? ' data-back="' + escapeAttr(back) + '"' : '') + ' aria-hidden="' + (i === 0 ? 'false' : 'true') + '">' +
        '<img src="' + escapeAttr(e.src) + '"' + srcsetAttr(e.src, 'card') + ' width="928" height="1152" alt="' + escapeAttr(alt) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async">' +
      '</figure>';
    }).join('');
    if (!slides) {
      slides = '<figure class="card-slide is-active card-slide-missing">' + missingPhotoHTML() + '</figure>';
    }
    /* CS-07: nothing on the photo. Below it: 24 px named swatches (44 px targets), the colour name, a visible pause. */
    var swatches = (p.colors || []).map(function (c, i) {
      return '<button type="button" class="card-swatch' + (i === 0 ? ' is-active' : '') + '" data-color="' + escapeAttr(c.id) + '" data-name="' + escapeAttr(colorName(c)) + '" aria-label="' + escapeAttr(colorName(c)) + '" aria-pressed="' + (i === 0 ? 'true' : 'false') + '"><span class="card-swatch-dot" style="background:' + swatchCss(c) + '"></span></button>';
    }).join('');
    var firstColour = (p.colors || [])[0];
    var seasonTxt = window.LF.seasonOf(p) ? escapeAttr(window.LF.seasonName(p)) : '';
    var retail = LF.formatPrice(p.retailPriceEGP);
    var wholesale = LF.formatPrice(p.wholesalePriceEGP);
    var priceBlock = wholesale
      ? '<span class="price">' + wholesale + '<small>' + t('product.perPiece') + '</small></span>'
      : (retail ? '<span class="price">' + retail + '<small>' + t('price.retail') + '</small></span>' : '');
    var bundle = LF.bundleLine ? LF.bundleLine(p.offer) : null;
    var href = 'product.html?id=' + encodeURIComponent(p.id);
    var controls = (p.colors || []).length
      ? '<div class="card-controls">' +
          '<div class="card-swatches" role="group" aria-label="' + t('product.colors') + '">' + swatches + '</div>' +
          '<span class="card-colour-name" aria-hidden="true">' + escapeAttr(firstColour ? colorName(firstColour) : '') + '</span>' +
          (entries.length > 1 ? '<button type="button" class="card-pause" aria-pressed="false" aria-label="' + t('card.pause') + '">' +
            '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>' +
            '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l10.5-6.5z"/></svg></button>' : '') +
        '</div>'
      : '';
    return '<article class="product-card">' +
        '<div class="card-gallery">' +
          '<a class="card-photo" href="' + href + '" tabindex="-1" aria-hidden="true"><div class="card-slides">' + slides + '</div></a>' +
        '</div>' +
        controls +
        '<a class="product-card-body" href="' + href + '" aria-label="' + escapeAttr(name) + '">' +
          '<span class="card-meta"><span class="design-code">' + escapeAttr(p.designCode || '—') + '</span>' +
            (seasonTxt ? '<span class="card-season">' + seasonTxt + '</span>' : '') + '</span>' +
          '<h3>' + escapeAttr(name) + '</h3>' +
          '<span class="card-foot">' + priceBlock + '</span>' +
          (bundle ? '<span class="card-bundle">' + escapeAttr(bundle) + '</span>' : '') +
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
      var idx = 0, interacted = false, timer = null, onScreen = false, paused = false;
      var pauseBtn = $('.card-pause', card);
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
        var nameEl = $('.card-colour-name', card), activeSw = swatches.filter(function (sw) { return sw.getAttribute('data-color') === cid; })[0];
        if (nameEl && activeSw) nameEl.textContent = activeSw.getAttribute('data-name') || '';
      }
      function stop() { if (timer) { window.clearInterval(timer); timer = null; } }
      function start() {
        stop();
        if (!auto || interacted || paused || !onScreen || document.hidden) return;
        timer = window.setInterval(function () { idx = (idx + 1) % slides.length; setActive(idx); }, 3500);
      }
      function userShow(i) { interacted = true; stop(); setActive(i); }
      swatches.forEach(function (sw) {
        sw.addEventListener('click', function () {
          var target = -1;
          slides.forEach(function (s, j) { if (target === -1 && s.getAttribute('data-color') === sw.getAttribute('data-color')) target = j; });
          if (target > -1) userShow(target);
        });
      });
      if (pauseBtn) {
        if (!auto) pauseBtn.hidden = true;
        pauseBtn.addEventListener('click', function (e) {
          e.stopPropagation();
          paused = !paused; interacted = false;
          pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
          pauseBtn.setAttribute('aria-label', window.lfT(paused ? 'card.play' : 'card.pause'));
          if (paused) stop(); else start();
        });
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (en) { onScreen = en.isIntersecting; if (onScreen) start(); else stop(); });
        }, { threshold: 0.35 }).observe(card);
      } else { onScreen = true; }
      /* desktop: the back view of the same colour fades in on hover; fetched on first hover only */
      card.addEventListener('mouseenter', function () {
        $$('.card-slide[data-back]', card).forEach(function (fig) {
          var b = document.createElement('img');
          b.className = 'card-back'; b.alt = ''; b.decoding = 'async'; b.setAttribute('aria-hidden', 'true');
          var bs = window.LF.srcset(fig.getAttribute('data-back')); if (bs) { b.sizes = SIZES.card; b.srcset = bs; }
          b.src = fig.getAttribute('data-back'); fig.removeAttribute('data-back'); fig.appendChild(b);
        });
      });
      card.addEventListener('mouseenter', stop);
      card.addEventListener('mouseleave', function () { if (!interacted) start(); });
      card.addEventListener('focusin', stop);
      card.addEventListener('focusout', function () { if (!interacted) start(); });
      card.addEventListener('pointerdown', function (e) { if (e.target.closest('.card-pause')) return; interacted = true; stop(); }, { passive: true });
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
      if (state.season && state.season !== 'all' && window.LF.seasonOf(p) !== state.season) return false;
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
    if (search && search.form) search.form.addEventListener('submit', function (e) { e.preventDefault(); });
    var availability = $(config.availability);
    var collection = $(config.collection);
    var sort = $(config.sort);
    var seasonBar = null, seasonButtons = [], catalogLayout = null;
    if (config.seasonBar) {
      catalogLayout = $('.catalog-layout');
      seasonBar = $('.season-bar');
      seasonButtons = $$('.season-btn', seasonBar);
    }
    function readSeasonFromURL() {
      if (!config.seasonBar) return 'all';
      try {
        var v = new URLSearchParams(window.location.search).get('season') || 'all';
        return (v === 'winter' || v === 'summer') ? v : 'all';
      } catch (e) { return 'all'; }
    }
    var currentSeason = readSeasonFromURL();
    function writeSeasonToURL(season) {
      if (!config.seasonBar) return;
      try {
        var url = new URL(window.location.href);
        if (season === 'all') { url.searchParams.delete('season'); } else { url.searchParams.set('season', season); }
        window.history.replaceState(null, '', url.pathname + (url.search ? url.search : '') + url.hash);
      } catch (e) { /* file:// — ignore */ }
    }
    function applySeason(season) {
      currentSeason = (season === 'winter' || season === 'summer') ? season : 'all';
      seasonButtons.forEach(function (btn) {
        var on = btn.getAttribute('data-season') === currentSeason;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (catalogLayout) catalogLayout.setAttribute('data-season-current', currentSeason);
      writeSeasonToURL(currentSeason);
      render();
    }
    seasonButtons.forEach(function (btn) {
      btn.addEventListener('click', function () { applySeason(btn.getAttribute('data-season')); });
    });

    var skeletonEl = $('#designs-skeleton');
    var errorEl = $('#designs-error');
    var seasonEmptyEl = $('#designs-season-empty');
    var retryBtn = $('#designs-retry');
    var seasonCtaBtn = $('#designs-season-cta');
    if (retryBtn) retryBtn.addEventListener('click', function () { window.location.reload(); });
    if (seasonCtaBtn) seasonCtaBtn.addEventListener('click', function () {
      applySeason(seasonCtaBtn.getAttribute('data-target') || 'all');
    });

    /* CS-12: the toolbar appears only above FILTER_MIN designs; filters live in the URL;
       phones open them in a native modal dialog (focus kept inside, Escape closes). */
    var FILTER_MIN = 8;
    var toolbar = $('#designs-toolbar'), phonebar = $('#catalog-phonebar'), sheet = $('#filter-sheet');
    var phoneCount = $('#designs-count-phone'), activeEl = $('#filter-active');
    var applyBtn = $('#filter-apply'), resetBtn = $('#filter-reset');
    var filtersOn = false;
    var FIELDS = [['q', search, ''], ['availability', availability, 'all'], ['collection', collection, 'all'], ['sort', sort, 'featured']];
    function readFiltersFromURL() {
      try {
        var q = new URLSearchParams(window.location.search);
        FIELDS.forEach(function (f) { if (f[1] && q.get(f[0]) !== null) f[1].value = q.get(f[0]); });
      } catch (e) { /* ignore */ }
    }
    function writeFiltersToURL() {
      if (!toolbar) return;
      try {
        var url = new URL(window.location.href);
        FIELDS.forEach(function (f) {
          var v = f[1] ? String(f[1].value || '').trim() : f[2];
          if (!filtersOn || v === f[2] || v === '') url.searchParams.delete(f[0]); else url.searchParams.set(f[0], v);
        });
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      } catch (e) { /* file:// — ignore */ }
    }
    function activeFilterCount() {
      return FIELDS.filter(function (f) { return f[0] !== 'sort' && f[1] && String(f[1].value || '').trim() !== '' && f[1].value !== f[2]; }).length;
    }
    if (toolbar) readFiltersFromURL();
    var sheetSaved = null;
    function sheetCount() {
      var items = window.LF.published();
      return applyFilters(items, { q: search ? search.value : '', availability: availability ? availability.value : 'all',
        collection: collection ? collection.value : 'all', sort: 'featured', season: currentSeason }).length;
    }
    function refreshApply() {
      if (applyBtn) applyBtn.textContent = window.lfT('catalog.showN').replace('{n}', window.LF.designCount(sheetCount()));
    }
    function openSheet(focusSort) {
      if (!sheet || !toolbar || typeof sheet.showModal !== 'function') return;
      sheetSaved = FIELDS.map(function (f) { return f[1] ? f[1].value : null; });
      $('#filter-sheet-body').appendChild(toolbar);
      sheet.showModal();
      refreshApply();
      var target = focusSort ? sort : (search || availability);
      if (target) target.focus();
    }
    function closeSheet(apply) {
      if (!sheet || !sheet.open) return;
      if (!apply && sheetSaved) FIELDS.forEach(function (f, i) { if (f[1]) f[1].value = sheetSaved[i]; });
      sheetSaved = null;
      sheet.close();
    }
    if (sheet) {
      sheet.addEventListener('close', function () {
        if (sheetSaved) FIELDS.forEach(function (f, i) { if (f[1]) f[1].value = sheetSaved[i]; }); /* Escape = cancel */
        sheetSaved = null;
        if (phonebar && toolbar) phonebar.parentNode.insertBefore(toolbar, phonebar.nextSibling);
        render();
        var opener = $('#open-filters'); if (opener) opener.focus();
      });
      sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(false); }); /* tap on the backdrop */
      if (applyBtn) applyBtn.addEventListener('click', function () { sheetSaved = null; closeSheet(true); });
      if (resetBtn) resetBtn.addEventListener('click', function () { FIELDS.forEach(function (f) { if (f[1]) f[1].value = f[2]; }); refreshApply(); });
      var of = $('#open-filters'), os = $('#open-sort');
      if (of) of.addEventListener('click', function () { openSheet(false); });
      if (os) os.addEventListener('click', function () { openSheet(true); });
    }

    var homeSection = config.featuredOnly ? grid.closest('section') : null;
    function showError() {
      /* Home has no error block: hide the featured section rather than show an empty one */
      if (homeSection) homeSection.hidden = true;
      if (skeletonEl) skeletonEl.hidden = true;
      if (errorEl) errorEl.hidden = false;
      if (seasonEmptyEl) seasonEmptyEl.hidden = true;
      if (noneEl) noneEl.hidden = true;
      if (emptyEl) emptyEl.hidden = true;
      grid.hidden = true;
    }

    function render() {
      try {
      if (!window.LF || !Array.isArray(window.LINDA_CATALOG) || window.LINDA_CATALOG_OK !== true) throw new Error('catalog data failed to load');
      var items = window.LF.published();
      if (config.featuredOnly) items = items.filter(function (p) { return p.featured; }).slice(0, config.limit || 4);
      /* a season with no published designs gets no filter button (unless a link asked for it) */
      seasonButtons.forEach(function (btn) {
        var s = btn.getAttribute('data-season');
        if (s === 'all') return;
        btn.hidden = items.length > 0 && !btn.classList.contains('is-active') &&
          !items.some(function (p) { return window.LF.seasonOf(p) === s; });
      });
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
        var field = collection.closest('.toolbar-field');
        if (field) field.hidden = !items.some(function (p) { return window.LF.collectionName(p); });
      }
      filtersOn = !!toolbar && items.length > FILTER_MIN;
      if (toolbar) {
        toolbar.hidden = !filtersOn;
        if (phonebar) phonebar.hidden = !filtersOn;
        if (!filtersOn) FIELDS.forEach(function (f) { if (f[1]) f[1].value = f[2]; }); /* a small range is shown whole */
        /* with designs in one season only, the season bar has nothing to choose */
        if (seasonBar) seasonBar.hidden = currentSeason === 'all' && items.length > 0 &&
          ['winter', 'summer'].filter(function (s) { return items.some(function (p) { return window.LF.seasonOf(p) === s; }); }).length < 2;
      }
      var state = {
        q: search ? search.value : '',
        availability: availability ? availability.value : 'all',
        collection: collection ? collection.value : 'all',
        sort: sort ? sort.value : 'featured',
        season: currentSeason
      };
      var list = applyFilters(items, state);
      var hasAny = items.length > 0;
      var withoutSeason = (config.seasonBar && currentSeason !== 'all')
        ? applyFilters(items, { q: state.q, availability: state.availability, collection: state.collection, sort: state.sort, season: 'all' }).length
        : list.length;
      var seasonOnlyEmpty = config.seasonBar && currentSeason !== 'all' && withoutSeason > 0 && list.length === 0;

      if (homeSection) homeSection.hidden = false;
      grid.innerHTML = list.map(productCardHTML).join('');
      initCardGalleries(grid);
      if (countEl) countEl.textContent = seasonOnlyEmpty ? '' : (window.lfT('catalog.count') + ': ' + list.length);
      if (phoneCount) phoneCount.textContent = countEl ? countEl.textContent : '';
      if (activeEl) { var nAct = activeFilterCount(); activeEl.textContent = nAct ? ' (' + window.LF.formatNum(nAct) + ')' : ''; }
      if (sheet && sheet.open) refreshApply();
      writeFiltersToURL();
      if (skeletonEl) skeletonEl.hidden = true;
      if (errorEl) errorEl.hidden = true;

      if (seasonEmptyEl) {
        if (seasonOnlyEmpty) {
          var kicker = $('#designs-season-empty-kicker');
          var title = $('#designs-season-empty-title');
          var text = $('#designs-season-empty-text');
          kicker.textContent = window.lfT('season.' + currentSeason);
          if (currentSeason === 'summer') {
            title.textContent = window.lfT('season.summerEmptyTitle');
            text.textContent = window.lfT('season.summerEmptyText');
            seasonCtaBtn.textContent = window.lfT('season.summerEmptyCta');
            seasonCtaBtn.setAttribute('data-target', 'winter');
          } else {
            title.textContent = window.lfT('season.winterEmptyTitle');
            text.textContent = window.lfT('season.winterEmptyText');
            seasonCtaBtn.textContent = window.lfT('season.emptyCtaAll');
            seasonCtaBtn.setAttribute('data-target', 'all');
          }
          seasonEmptyEl.hidden = false;
        } else {
          seasonEmptyEl.hidden = true;
        }
      }

      if (emptyEl) emptyEl.hidden = hasAny;
      grid.hidden = !(hasAny && list.length > 0);
      if (noneEl) noneEl.hidden = !(hasAny && list.length === 0 && !seasonOnlyEmpty);
      } catch (err) {
        if (window.console && console.error) console.error('Catalog render failed:', err);
        showError();
      }
    }

    [search, availability, collection, sort].forEach(function (el) {
      if (!el) return;
      /* inside the phone sheet nothing changes until Apply; only the count follows */
      var onChange = function () { if (sheet && sheet.open) refreshApply(); else render(); };
      el.addEventListener('input', onChange);
      el.addEventListener('change', onChange);
    });
    document.addEventListener('lf:langchange', render);
    onRefresh(function (changed) { if (changed) render(); });
    /* Sync buttons with the season from the URL before first paint. */
    if (config.seasonBar) {
      seasonButtons.forEach(function (btn) {
        var on = btn.getAttribute('data-season') === currentSeason;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (catalogLayout) catalogLayout.setAttribute('data-season-current', currentSeason);
    }
    render();
  }

  /* ==========================================================================
     COLLECTIONS PAGE — one chapter per season that has published designs (CS-10).
     Campaign photo and line come from site settings when the owner sets them
     (season.<s>.image / season.<s>.line_en / line_ar); otherwise the first design's
     own photo and the season's default line. An empty season is never rendered.
     ========================================================================== */
  var SEASONS = ['winter', 'summer'];
  /* only the site's own images or this project's public bucket — never an arbitrary URL */
  function safeCampaignImage(v) {
    v = String(v || '').trim();
    if (/^assets\/img\/[\w\-\/]+\.(jpe?g|png|webp)$/i.test(v) && v.indexOf('..') === -1) return v;
    if (/^https:\/\/kwadbcyzpcmpkisophkg\.supabase\.co\/storage\/v1\/object\/public\/catalog-public\/[\w\-\/.]+\.(jpe?g|png|webp)$/i.test(v) && v.indexOf('..') === -1) return v;
    return '';
  }
  function seasonSetting(season, field) {
    var kv = window.LF_SETTINGS || {};
    var v = kv['season.' + season + '.' + field];
    return typeof v === 'string' ? v.trim() : '';
  }

  /* Until the owner sets a chapter photo: a colour the cards do not open on (cards show the first colour) */
  function chapterFallbackImage(list) {
    for (var i = 0; i < list.length; i++) {
      var p = list[i], colors = p.colors || [];
      for (var k = 1; k < colors.length; k++) {
        var imgs = (p.imagesByColor || {})[colors[k].id] || {};
        if (typeof imgs.modelFront === 'string' && imgs.modelFront) return imgs.modelFront;
      }
    }
    return window.LF.coverImages(list, 1)[0] || '';
  }

  function initCollectionsPage() {
    var host = $('#chapters');
    if (!host) return;
    var loadingEl = $('#chapters-loading');
    var emptyEl = $('#collections-empty');
    var errorEl = $('#collections-error');
    var retry = $('#collections-retry');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
    var scrolledToHash = false;

    function render() {
      if (loadingEl) loadingEl.hidden = true;
      var ok = window.LINDA_CATALOG_OK === true && Array.isArray(window.LINDA_CATALOG);
      if (errorEl) errorEl.hidden = ok;
      if (!ok) { host.hidden = true; if (emptyEl) emptyEl.hidden = true; return; }
      var items = window.LF.published();
      var lang = window.LF_I18N ? window.LF_I18N.getLang() : 'en';
      var html = SEASONS.map(function (season) {
        var list = items.filter(function (p) { return window.LF.seasonOf(p) === season; });
        if (!list.length) return '';
        var img = safeCampaignImage(seasonSetting(season, 'image')) || chapterFallbackImage(list);
        var line = seasonSetting(season, lang === 'ar' ? 'line_ar' : 'line_en') || window.lfT('season.' + season + 'Text');
        var name = window.lfT('season.' + season);
        return '<section class="chapter" id="' + season + '" aria-labelledby="chapter-' + season + '-title">' +
          '<div class="chapter-head">' +
            '<figure class="chapter-media">' + (img ? '<img src="' + escapeAttr(img) + '"' + srcsetAttr(img, 'chapter') + ' alt="" loading="lazy" decoding="async">' : '') + '</figure>' +
            '<div class="chapter-copy">' +
              '<span class="kicker">' + escapeAttr(window.LF.designCount(list.length)) + '</span>' +
              '<h2 class="t-h1" id="chapter-' + season + '-title">' + escapeAttr(name) + '</h2>' +
              '<p class="chapter-line">' + escapeAttr(line) + '</p>' +
              '<a class="btn btn-secondary" href="designs.html?season=' + season + '">' +
                escapeAttr(window.lfT(season === 'winter' ? 'chapter.allWinter' : 'chapter.allSummer')) + '</a>' +
            '</div>' +
          '</div>' +
          '<div class="product-grid chapter-grid">' + list.map(productCardHTML).join('') + '</div>' +
        '</section>';
      }).join('');
      host.innerHTML = html;
      host.hidden = !html;
      if (emptyEl) emptyEl.hidden = !!html;
      initCardGalleries(host);
      /* arriving from Home with #winter / #summer: the chapter exists only now */
      if (!scrolledToHash && html && /^#(winter|summer)$/.test(window.location.hash)) {
        scrolledToHash = true;
        var target = document.getElementById(window.location.hash.slice(1));
        if (target) target.scrollIntoView({ block: 'start' });
      }
    }
    document.addEventListener('lf:langchange', render);
    onRefresh(function (changed) { if (changed) render(); });
    render();
  }

  /* ==========================================================================
     WHOLESALE — guided inquiry (CS-11). Pick designs and colours from photos,
     optional quantities, buyer details, review, open WhatsApp. The selection
     lives in the page and in the URL (?sel=model-2002:navy+black,model-2001),
     never anywhere else.
     ========================================================================== */
  function initInquiry() {
    var form = $('#inq');
    if (!form) return;
    var host = $('#inq-designs');
    var fallback = $('#inq-code-fallback');
    var preview = $('#inq-preview');
    var send = $('#inq-send');
    var nameInput = $('#inq-name');
    var nameErr = $('#inq-name-err');
    var order = [], sel = {};           /* slug order, slug -> [colour ids] */
    var catalogueOk = false;

    function readUrl() {
      var q = new URLSearchParams(window.location.search);
      var raw = q.get('sel');
      if (raw) {
        raw.split(',').forEach(function (part) {
          var bits = part.split(':'), slug = bits[0];
          if (!slug || sel[slug]) return;
          order.push(slug); sel[slug] = bits[1] ? bits[1].split(/[+ ]/).filter(Boolean) : [];
        });
      } else if (q.get('design')) {     /* link from a design page: ?design=2002&colour=navy */
        var d = q.get('design');
        order.push(d); sel[d] = q.get('colour') ? [q.get('colour')] : [];
      }
    }
    function writeUrl() {
      var q = new URLSearchParams(window.location.search);
      q.delete('design'); q.delete('colour'); q.delete('sel');
      var v = order.map(function (slug) { return slug + (sel[slug].length ? ':' + sel[slug].join('+') : ''); }).join(',');
      var qs = q.toString();
      if (v) qs = (qs ? qs + '&' : '') + 'sel=' + encodeURIComponent(v).replace(/%3A/gi, ':').replace(/%2C/gi, ',').replace(/%2B/gi, '+');
      try { history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : '') + window.location.hash); } catch (e) { /* file:// */ }
    }
    function findProduct(key) {
      return window.LF.published().filter(function (p) { return p.id === key || p.designCode === key; })[0] || null;
    }
    /* a design code from the URL (?design=2002) becomes the design's slug once the catalogue is known */
    function normalise() {
      var next = [], nextSel = {};
      order.forEach(function (key) {
        var p = findProduct(key);
        if (!p || nextSel[p.id]) return;
        var ids = (p.colors || []).map(function (c) { return c.id; });
        next.push(p.id);
        nextSel[p.id] = sel[key].filter(function (c) { return ids.indexOf(c) !== -1; });
      });
      order = next; sel = nextSel;
    }
    function thumbFor(p) {
      var picked = sel[p.id] && sel[p.id][0];
      var imgs = (p.imagesByColor || {})[picked] || {};
      return imgs.modelFront || imgs.mannequinFront || imgs.isolated || window.LF.coverImages([p], 1)[0] || '';
    }

    function renderDesigns() {
      host.removeAttribute('aria-busy');
      catalogueOk = window.LINDA_CATALOG_OK === true;
      var items = catalogueOk ? window.LF.published() : [];
      fallback.hidden = items.length > 0;
      if (!items.length) { host.hidden = true; update(); return; }
      host.hidden = false;
      normalise();
      host.innerHTML = items.map(function (p) {
        var on = !!sel[p.id];
        var name = window.LF.name(p);
        var img = thumbFor(p);
        var sw = (p.colors || []).map(function (c) {
          var picked = on && sel[p.id].indexOf(c.id) !== -1;
          return '<button type="button" class="swatch' + (picked ? ' is-selected' : '') + '" aria-pressed="' + picked + '" data-colour="' + escapeAttr(c.id) + '">' +
            '<span class="swatch-dot" style="background:' + escapeAttr(swatchCss(c)) + '"></span>' + escapeAttr(colorName(c)) + '</button>';
        }).join('');
        return '<fieldset class="inq-design' + (on ? ' is-on' : '') + '" data-slug="' + escapeAttr(p.id) + '">' +
          '<legend class="sr-only">' + escapeAttr(name) + '</legend>' +
          '<label class="inq-pick">' +
            '<input type="checkbox"' + (on ? ' checked' : '') + '>' +
            (img ? '<img src="' + escapeAttr(img) + '"' + srcsetAttr(img, 'thumb') + ' alt="" width="64" height="80" loading="lazy" decoding="async">' : '<span class="inq-noimg"></span>') +
            '<span class="inq-pick-text"><strong>' + escapeAttr(name) + '</strong>' +
              (p.designCode ? '<small>' + escapeAttr(window.lfT('product.code')) + ' ' + escapeAttr(p.designCode) + '</small>' : '') + '</span>' +
          '</label>' +
          (sw ? '<div class="swatch-row" role="group" aria-label="' + escapeAttr(window.lfT('inq.coloursOf') + ' ' + name) + '">' + sw + '</div>' : '') +
        '</fieldset>';
      }).join('');
      writeUrl();
      update();
    }

    function setDesign(slug, on) {
      if (on && !sel[slug]) { order.push(slug); sel[slug] = []; }
      if (!on && sel[slug]) { order = order.filter(function (s) { return s !== slug; }); sel[slug] = undefined; }
    }
    host.addEventListener('change', function (e) {
      var box = e.target.closest('input[type="checkbox"]');
      if (!box) return;
      var fs = box.closest('.inq-design');
      setDesign(fs.getAttribute('data-slug'), box.checked);
      fs.classList.toggle('is-on', box.checked);
      if (!box.checked) $$('.swatch', fs).forEach(function (b) { b.classList.remove('is-selected'); b.setAttribute('aria-pressed', 'false'); });
      writeUrl(); update();
    });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('.swatch');
      if (!b) return;
      var fs = b.closest('.inq-design'), slug = fs.getAttribute('data-slug'), c = b.getAttribute('data-colour');
      setDesign(slug, true);                     /* picking a colour picks the design */
      var list = sel[slug], at = list.indexOf(c);
      if (at === -1) list.push(c); else list.splice(at, 1);
      b.classList.toggle('is-selected', at === -1);
      b.setAttribute('aria-pressed', String(at === -1));
      fs.classList.add('is-on');
      fs.querySelector('input[type="checkbox"]').checked = true;
      var p = findProduct(slug), img = fs.querySelector('.inq-pick img');
      if (p && img) { var src = thumbFor(p); if (src && img.getAttribute('src') !== src) img.setAttribute('src', src); }
      writeUrl(); update();
    });

    function message() {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      var get = function (n) { var f = form.elements[n]; return f ? String(f.value || '') : ''; };
      var items = [];
      if (catalogueOk && window.LF.published().length) {
        items = order.map(function (slug) {
          var p = findProduct(slug);
          if (!p) return null;
          return { name: window.LF.name(p), code: p.designCode || '',
            colours: sel[slug].map(function (id) { var c = (p.colors || []).filter(function (cc) { return cc.id === id; })[0]; return c ? colorName(c) : ''; }) };
        }).filter(Boolean);
      } else if (get('designCode').trim()) {
        items = [{ name: '', code: get('designCode'), colours: [] }];
      }
      var buyerSel = form.elements.buyer;
      var buyer = buyerSel && buyerSel.selectedIndex >= 0 ? buyerSel.options[buyerSel.selectedIndex].textContent : '';
      return window.LF.buildInquiry({ lang: lang, items: items, quantities: get('quantities'), name: get('name'), city: get('city'), buyer: buyer });
    }
    function update() {
      var text = message();
      preview.textContent = text;
      var href = window.LF.waLink ? window.LF.waLink(text) : null;
      if (href) send.setAttribute('href', href);
    }
    form.addEventListener('input', function (e) {
      if (e.target === nameInput && nameInput.value.trim()) { nameErr.hidden = true; nameInput.closest('.field-v2').classList.remove('is-invalid'); nameInput.removeAttribute('aria-invalid'); }
      update();
    });
    form.addEventListener('change', update);
    form.addEventListener('submit', function (e) { e.preventDefault(); send.click(); });
    send.addEventListener('click', function (e) {
      if (!nameInput.value.trim()) {
        e.preventDefault();
        nameErr.hidden = false;
        nameInput.closest('.field-v2').classList.add('is-invalid');
        nameInput.setAttribute('aria-invalid', 'true');
        nameInput.focus();
        return;
      }
      update();
    });

    readUrl();
    document.addEventListener('lf:langchange', renderDesigns);
    onRefresh(function () { renderDesigns(); });
    renderDesigns();
  }

  /* ---------- Home: season cards (photos + count; a season with no designs is hidden) ---------- */
  function initSeasonCards() {
    var grid = $('.season-grid');
    if (!grid) return;
    var cards = $$('.season-card[data-season]', grid);
    function render() {
      var items = window.LF.published();
      var shown = 0;
      cards.forEach(function (card) {
        var list = items.filter(function (p) { return window.LF.seasonOf(p) === card.getAttribute('data-season'); });
        /* only hide when the catalogue really loaded: with no data, keep both doors open */
        card.hidden = items.length > 0 && list.length === 0;
        if (!card.hidden) shown++;
        var count = card.querySelector('.season-count');
        if (count) { count.hidden = !list.length; count.textContent = list.length ? window.LF.designCount(list.length) : ''; }
        var media = card.querySelector('.season-media');
        var srcs = window.LF.coverImages(list, 3);
        var key = srcs.join('|');
        if (media && media.getAttribute('data-srcs') !== key) {
          media.setAttribute('data-srcs', key);
          media.innerHTML = srcs.map(function (s) {
            return '<img src="' + escapeAttr(s) + '"' + srcsetAttr(s, 'chapter') + ' alt="" loading="lazy" decoding="async">';
          }).join('');
        }
        card.classList.toggle('has-media', srcs.length > 0);
      });
      grid.classList.toggle('is-single', shown === 1);
      /* the hero's main action opens a season that has designs (Winter today; Summer if only Summer has any) */
      var heroCta = $('#hero-cta');
      if (heroCta && items.length) {
        var hasWinter = items.some(function (p) { return window.LF.seasonOf(p) === 'winter'; });
        var season = hasWinter ? 'winter' : 'summer';
        heroCta.setAttribute('href', heroCta.getAttribute('href').replace(/#\w+$/, '#' + season));
        var label = heroCta.querySelector('[data-i18n]');
        if (label) { label.setAttribute('data-i18n', season === 'winter' ? 'hero.ctaWinter' : 'hero.ctaSummer'); label.textContent = window.lfT(label.getAttribute('data-i18n')); }
      }
    }
    document.addEventListener('lf:langchange', render);
    onRefresh(function (changed) { if (changed) render(); });
    render();
  }

  /* ---------- Product details page (Model 2001 & future variants) ---------- */
  function initProductPage() {
    var root = $('#product-root');
    if (!root) return;
    var params = new URLSearchParams(window.location.search);
    /* ?slug= kept for links from older sitemaps; the owner preview links with ?preview=<slug> */
    var id = params.get('id') || params.get('slug') || (window.LF_PREVIEW ? params.get('preview') : null);
    var LF = window.LF, t = window.lfT;
    function findProduct() {
      return (window.LINDA_CATALOG || []).find(function (p) { return (p.id === id || p.uuid === id) && (p.status === 'published' || window.LF_PREVIEW); });
    }
    var product = findProduct();
    var notFound = $('#product-notfound');
    var tpl = $('#product-template');

    var tabs = [];
    var thumbsBox = $('#pd-thumbs');
    var mainSlot = $('#gallery-main-slot');
    var prevBtn = $('#gal-prev'), nextBtn = $('#gal-next');
    var galleryEl = $('#gallery-main'), countEl = $('#gal-count');
    var swapToken = 0;
    var reduceGal = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var isRtl = function () { return document.documentElement.dir === 'rtl'; };
    /* Swap the main photo only once the new one is decoded, then cross-fade over 300 ms.
       First paint, preview chips and reduced motion use a plain replace. */
    function swapImage(src, alt, chip) {
      var frame = mainSlot.querySelector('.gallery-frame');
      var old = frame && frame.querySelector('img');
      var token = ++swapToken;
      if (!old || chip || reduceGal) {
        mainSlot.innerHTML = '<span class="gallery-frame"><img class="gallery-fade" src="' + escapeAttr(src) + '"' + srcsetAttr(src, 'gallery') + ' width="928" height="1152"' + (old ? '' : ' fetchpriority="high"') + ' alt="' + alt + '" style=""width:100%;height:100%;object-fit:cover;border-radius:var(--r-md)">' + chip + '</span>';
        return;
      }
      if (old.getAttribute('src') === src) return;
      var img = new Image();
      img.className = 'gallery-fade is-swap';
      img.setAttribute('alt', alt.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
      img.setAttribute('style', old.getAttribute('style'));
      var gs = window.LF.srcset(src); if (gs) { img.sizes = SIZES.gallery; img.srcset = gs; }
      img.src = src;
      var ready = img.decode ? img.decode() : Promise.resolve();
      ready.catch(function () {}).then(function () {
        if (token !== swapToken) return; /* a newer view was asked for meanwhile */
        frame.appendChild(img);
        window.requestAnimationFrame(function () { img.classList.add('is-in'); });
        window.setTimeout(function () {
          $$('img', frame).forEach(function (el) { if (el !== img) el.remove(); });
          img.classList.remove('is-swap', 'is-in');
        }, 340);
      });
    }
    function updateCount() {
      if (!countEl) return;
      var vis = shownSlots();
      var i = vis.indexOf(state.slot);
      countEl.hidden = !product || vis.length < 2 || i === -1;
      if (!countEl.hidden) countEl.textContent = LF.formatNum(i + 1) + ' / ' + LF.formatNum(vis.length);
    }
    function preloadNext() {
      var vis = shownSlots();
      var i = vis.indexOf(state.slot);
      var next = slotOf(vis[(i + 1) % vis.length]);
      if (next && typeof next === 'string') { var pre = new Image(); pre.decoding = 'async'; var ps = window.LF.srcset(next); if (ps) { pre.sizes = SIZES.gallery; pre.srcset = ps; } pre.src = next; }
    }
    var state = { color: 'original', slot: 'modelFront' };

    var colors = product && product.colors ? product.colors : [];
    /* Pending (unreviewed) slots are HIDDEN on the public site; the owner
       sees them — with a "pending" chip — only inside the preview page. */
    function pendingFor(colorId) {
      if (window.LF_PREVIEW) return [];
      return (product && product.pendingSlots && product.pendingSlots[colorId]) || [];
    }
    function visibleSlots(colorId) {
      var p = pendingFor(colorId);
      return IMAGE_ORDER.filter(function (s) { return p.indexOf(s) === -1; });
    }
    function hasImg(k) { var v = slotOf(k); return !!v && typeof v === 'string'; }
    /* The views actually shown: approved photos only (no empty technical slots). When a colour has no
       back view at all, a calm "back view on request" tile takes its place (CS-05). */
    function shownSlots() {
      if (!product) return IMAGE_ORDER.slice();
      var v = visibleSlots(state.color).filter(hasImg);
      if (v.length && v.indexOf('modelBack') === -1 && v.indexOf('mannequinBack') === -1) v.push('backRequest');
      return v;
    }
    var BACK_ICON = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 3h5l2 4-1.2 1.3L17 20H7l1.7-11.7L7.5 7z"/><path d="M12 8v12"/></svg>';
    function thumbLabel(k) { return k === 'backRequest' ? t('product.backRequest') : t(VIEW_KEY[k]); }
    function renderThumbs() {
      var list = shownSlots();
      if (list.indexOf(state.slot) === -1) state.slot = list[0] || 'modelFront';
      if (!thumbsBox) return;
      thumbsBox.innerHTML = list.map(function (k) {
        var inner = k === 'backRequest' ? '<span class="pd-thumb-req">' + BACK_ICON + '</span>'
          : (product ? '<img src="' + escapeAttr(slotOf(k)) + '"' + srcsetAttr(slotOf(k), 'thumb') + ' alt="" loading="lazy" decoding="async">' : '<span class="pd-thumb-label">' + thumbLabel(k) + '</span>');
        return '<button type="button" class="slot-tab pd-thumb" role="tab" data-slot="' + k + '" aria-selected="' + (k === state.slot ? 'true' : 'false') + '" aria-label="' + escapeAttr(thumbLabel(k)) + '">' + inner + '</button>';
      }).join('');
      tabs = $$('.slot-tab', thumbsBox);
      tabs.forEach(function (tab) { tab.addEventListener('click', function () { showSlot(tab.getAttribute('data-slot')); }); });
      thumbsBox.hidden = list.length < 2;
    }
    function backRequestHTML() {
      var link = (window.LF_WA_ENABLED !== false && LF.waLink) ? LF.waLink(inquiryMessage() + ' ' + t('product.backAsk')) : '';
      return '<div class="back-request">' + BACK_ICON +
        '<p class="back-request-title">' + t('product.backRequest') + '</p>' +
        '<p class="back-request-text">' + t('product.backRequestText') + '</p>' +
        (link ? '<a class="btn btn-primary pd-back-ask" href="' + escapeAttr(link) + '" target="_blank" rel="noopener">' + t('product.backAskCta') + '</a>' : '') +
      '</div>';
    }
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
        if (product.offer) m += ' مهتم بعرض الجملة: ' + LF.formatNum(product.offer.qty) + ' قطع بـ ' + (LF.formatPrice(product.offer.priceEGP) || product.offer.priceEGP) + '.';
        return m;
      }
      var m2 = 'Hello LINDA FASHION, I would like to inquire about "' + name + '" (design code ' + code + ') — color: ' + cName + ' — wholesale only.';
      if (product.offer) m2 += ' Interested in the offer: ' + product.offer.qty + ' pieces for ' + (LF.formatPrice(product.offer.priceEGP) || product.offer.priceEGP) + '.';
      return m2;
    }
    function refreshInquiry() {
      /* the guided wholesale inquiry opens with this design and colour already chosen */
      var multi = $('#pd-multi');
      if (multi && product) multi.setAttribute('href', 'wholesale.html?design=' + encodeURIComponent(product.id) + (state.color ? '&colour=' + encodeURIComponent(state.color) : ''));
      var btn = $('#pd-inquiry');
      if (!btn) return;
      var sticky = $('#pd-sticky');
      if (window.LF_WA_ENABLED === false) { btn.hidden = true; if (sticky) sticky.hidden = true; return; }
      btn.hidden = false;
      if (product) {
        var href = LF.waLink(inquiryMessage());
        if (href) btn.href = href; else btn.hidden = true;
      }
      /* phones: the same message in a bar fixed to the bottom, shown while the
         main inquiry button is off screen (CSS limits it to narrow screens) */
      if (sticky) {
        sticky.hidden = btn.hidden || !product;
        sticky.href = btn.href;
        if (!sticky._watch && 'IntersectionObserver' in window) {
          var priceEl = $('#pd-price') || btn, seen = { price: true, btn: true }, priceAbove = false;
          sticky._watch = new IntersectionObserver(function (es) {
            es.forEach(function (en) {
              if (en.target === btn) seen.btn = en.isIntersecting;
              if (en.target === priceEl) { seen.price = en.isIntersecting; priceAbove = !en.isIntersecting && en.boundingClientRect.top < 0; }
            });
            sticky.classList.toggle('is-on', !seen.price && priceAbove && !seen.btn);
          });
          sticky._watch.observe(btn);
          if (priceEl !== btn) sticky._watch.observe(priceEl);
        } else if (!('IntersectionObserver' in window)) { sticky.classList.add('is-on'); }
      }
    }
    function showSlot(key) {
      state.slot = key;
      var label = VIEW_KEY[key];
      if (!product) {
        mainSlot.innerHTML = slotHTML(label, null, IMAGE_ORDER.indexOf(key) + 1);
      } else if (key === 'backRequest') {
        swapToken++;
        mainSlot.innerHTML = backRequestHTML();
        updateCount();
      } else {
        var src = slotOf(key);
        if (src && typeof src === 'object') src = null; /* unresolved signed URL */
        var c0 = colors.filter(function (cc) { return cc.id === state.color; })[0] || {};
        var alt = escapeAttr(LF.name(product) + ' — ' + t(label) + ' — ' + colorName(c0));
        var meta = (product.imageMeta && product.imageMeta[state.color] || {})[key];
        var chip = (window.LF_PREVIEW && meta && meta.status === 'pending')
          ? '<span class="pending-chip">' + t('admin.pendingChip') + '</span>' : '';
        if (src) { swapImage(src, alt, chip); } else { swapToken++; mainSlot.innerHTML = slotHTML(label, null, IMAGE_ORDER.indexOf(key) + 1); }
        updateCount();
        if (src) preloadNext();
      }
      tabs.forEach(function (tab) { tab.setAttribute('aria-selected', tab.getAttribute('data-slot') === key ? 'true' : 'false'); });
    }
    function renderSwatches() {
      var box = $('#pd-colors');
      if (!box || !product) return;
      box.innerHTML = colors.map(function (c) {
        var on = c.id === state.color;
        return '<button type="button" class="color-swatch' + (on ? ' is-active' : '') + '" data-color="' + escapeAttr(c.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + escapeAttr(colorName(c)) + '">' +
          '<span class="swatch-fill" style="background:' + swatchCss(c) + '"></span>' +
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
      renderThumbs();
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
          var q = new URLSearchParams(window.location.search); /* keeps lf_preview/preview in the owner preview */
          if (!window.LF_PREVIEW) { q.delete('slug'); q.set('id', product.id); }
          q.set('color', colorId);
          var url = window.location.pathname + '?' + q.toString();
          window.history.replaceState(null, '', url);
        } catch (e) { /* file:// or sandboxed preview — ignore */ }
      }
    }

    function step(delta) {
      var vis = shownSlots();
      var i = vis.indexOf(state.slot);
      if (i === -1) i = 0;
      showSlot(vis[(i + delta + vis.length) % vis.length]);
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });
    /* Swipe on the photo (vertical scrolling is left to the browser) and arrow keys
       anywhere in the gallery. In Arabic "next" is towards the left. */
    if (galleryEl) {
      var sx = null, sy = 0;
      galleryEl.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
      galleryEl.addEventListener('pointercancel', function () { sx = null; });
      galleryEl.addEventListener('pointerup', function (e) {
        if (sx === null) return;
        var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
        if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        var forward = dx < 0; if (isRtl()) forward = !forward;
        step(forward ? 1 : -1);
      });
      var galleryBox = galleryEl.parentNode;
      galleryBox.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        var forward = e.key === 'ArrowRight'; if (isRtl()) forward = !forward;
        e.preventDefault();
        step(forward ? 1 : -1);
        var sel = galleryBox.querySelector('.slot-tab[aria-selected="true"]');
        if (sel && e.target.classList.contains('slot-tab')) sel.focus();
      });
    }

    var errorBox = $('#product-error');
    var retry = $('#product-retry');
    if (retry) retry.addEventListener('click', function () { window.location.reload(); });
    /* "not found" only when the catalogue really loaded; when it failed, say so honestly */
    function showNotFound(on) {
      if (!notFound) return;
      var failed = on && window.LINDA_CATALOG_OK !== true && !!errorBox;
      notFound.hidden = !on || failed;
      if (errorBox) errorBox.hidden = !failed;
      if (tpl) tpl.hidden = on;
      root.hidden = on;
    }
    /* Live data replaced the snapshot: refill only if this design changed
       (or appeared / was unpublished). WhatsApp settings may have changed too. */
    onRefresh(function (changed) {
      if (changed) {
        var next = findProduct();
        if (next && (!product || JSON.stringify(next) !== JSON.stringify(product))) {
          product = next;
          colors = product.colors || [];
          if (!colors.some(function (c) { return c.id === state.color; })) state.color = colors[0] ? colors[0].id : 'original';
          showNotFound(false);
          fill();
          renderThumbs();
          showSlot(state.slot);
        } else if (!next && product && id) {
          product = null;
          showNotFound(true);
        }
      }
      if (product) refreshInquiry();
    });

    if (id && !product && notFound) { showNotFound(true); return; }

    function fillText() {
      $('#pd-name').textContent = LF.name(product);
      var crumb = $('#pd-crumb'); if (crumb) crumb.textContent = LF.name(product);
      var seasonEl = $('#pd-season'), seasonName = window.LF.seasonName(product);
      if (seasonEl) { seasonEl.textContent = seasonName || ''; seasonEl.hidden = !seasonName; }
      var wholesale = LF.formatPrice(product.wholesalePriceEGP), retail = LF.formatPrice(product.retailPriceEGP);
      var priceEl = $('#pd-price'); if (priceEl) { priceEl.hidden = !wholesale; if (wholesale) $('#pd-wholesale').textContent = wholesale; }
      var retailRow = $('#row-retail'); if (retailRow) { retailRow.hidden = !retail; if (retail) $('#pd-retail').textContent = retail; }
      var bundle = LF.bundleLine ? LF.bundleLine(product.offer) : null;
      var bundleEl = $('#pd-bundle'); if (bundleEl) { bundleEl.hidden = !bundle; bundleEl.textContent = bundle || ''; }
      var availEl = $('#pd-availability'); if (availEl) availEl.textContent = product.available ? t('catalog.available') : t('catalog.unavailable');
      var desc = $('#pd-desc'); if (desc) { desc.textContent = LF.desc(product); desc.hidden = !desc.textContent; }
      var colRow = $('#row-collection'), colName = LF.collectionName(product);
      if (colRow) { colRow.hidden = !colName; if (colName) $('#pd-collection').textContent = colName; }
      var nm = $('#pd-color-name');
      if (nm) { var cInit = colors.filter(function (cc) { return cc.id === state.color; })[0]; nm.textContent = cInit ? colorName(cInit) : ''; }
    }
    function fill() {
      $('#pd-code').textContent = product.designCode || t('product.dash');
      var wFlag = $('#pd-wholesale-only'); if (wFlag) wFlag.hidden = !product.wholesaleOnly;
      fillText();
      var block = $('#pd-colors-block');
      if (block && colors.length) { block.hidden = false; renderSwatches(); }
      var banner = $('#template-banner'); if (banner) banner.hidden = true;
      refreshInquiry();
    }
    if (product) {
      fill();
    } else {
      /* no ?id at all: the bare template, labelled as such */
      var tplBanner = $('#template-banner'); if (tplBanner && !id) tplBanner.hidden = false;
      var inquiryBtnTpl = $('#pd-inquiry');
      if (inquiryBtnTpl) {
        var href = window.LF.waLink ? window.LF.waLink(window.LF.inquiryMessage(null)) : null;
        if (href) inquiryBtnTpl.href = href; else inquiryBtnTpl.hidden = true;
      }
    }
    renderThumbs();
    showSlot(state.slot);
    document.addEventListener('lf:langchange', function () {
      if (product) {
        fillText();
        renderSwatches();
        refreshInquiry();
      }
      var currentTab = root.querySelector('.slot-tab[aria-selected="true"]');
      renderThumbs();
      var wanted = currentTab ? currentTab.getAttribute('data-slot') : state.slot;
      var vis = shownSlots();
      showSlot(vis.indexOf(wanted) !== -1 ? wanted : (vis[0] || 'modelFront'));
    });
  }

  /* ==========================================================================
     WHATSAPP INQUIRY FORMS (open wa.me with composed message; store nothing)
     ========================================================================== */
  $$('[data-wa-form]').forEach(function (form) {
    var nameInput = form.elements.name;
    var nameErr = nameInput ? document.getElementById(nameInput.getAttribute('aria-describedby') || '') : null;
    var clearErr = function () {
      if (!nameInput || !nameInput.value.trim()) return;
      if (nameErr) nameErr.hidden = true;
      var f = nameInput.closest('.field-v2'); if (f) f.classList.remove('is-invalid');
      nameInput.removeAttribute('aria-invalid');
    };
    if (nameInput) nameInput.addEventListener('input', clearErr);
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (window.LF_WA_ENABLED === false) { window.lfToast(window.lfT('wa.absentNote')); return; }
      var get = function (name) { var f = form.elements[name]; return f ? String(f.value || '').trim() : ''; };
      if (nameInput && !get('name')) {
        if (nameErr) nameErr.hidden = false;
        var f = nameInput.closest('.field-v2'); if (f) f.classList.add('is-invalid');
        nameInput.setAttribute('aria-invalid', 'true');
        nameInput.focus();
        return;
      }
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      var sel = form.elements.business;
      var buyer = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].textContent : '';
      var code = get('designCode');
      var text = window.LF.buildInquiry({ lang: lang, items: code ? [{ name: '', code: code, colours: [] }] : [],
        note: get('message'), name: get('name'), city: get('city'), buyer: buyer });
      var href = window.LF.waLink(text);
      if (href) window.open(href, '_blank', 'noopener');
    });
  });

  /* ==========================================================================
     DATA BOOT — render the catalog only once the live store has settled
     (success or failure). Fired by catalog-store.js via 'lf:catalog'.
     ========================================================================== */
  var dataBooted = false;
  function bootDataPages() {
    if (dataBooted) return;
    dataBooted = true;
    applyWaVisibility();
    initCollectionsPage();
    initSeasonCards();
    initCatalogPage({ grid: '#featured-grid', empty: '#featured-empty', none: null, count: null, search: null, availability: null, collection: null, sort: null, featuredOnly: true, limit: 2 });
    initCatalogPage({ grid: '#designs-grid', empty: '#designs-empty', none: '#designs-none', count: '#designs-count', search: '#designs-search', availability: '#designs-availability', collection: '#designs-collection', sort: '#designs-sort', seasonBar: true });
    initProductPage();
    initInquiry();
  }
  document.addEventListener('lf:catalog', bootDataPages);
  if (window.LF_CATALOG_READY) bootDataPages();
  /* The store decides when the catalogue has failed (both the snapshot and the
     live database). No separate clock here: it used to show the error while
     data was still on its way. Later live data re-renders in place. */
  document.addEventListener('lf:catalog-refresh', function (e) {
    var changed = !!(e.detail && e.detail.changed);
    if (!dataBooted) return;
    applyWaVisibility();
    refreshers.forEach(function (fn) {
      try { fn(changed); } catch (err) { if (window.console) console.error('Refresh failed:', err); }
    });
  });
  /* Hard stop: if the store never reports (script blocked), boot with what exists. */
  window.setTimeout(function () {
    if (!dataBooted) {
      if (window.LINDA_CATALOG_OK !== true) window.LINDA_CATALOG_OK = false;
      bootDataPages();
    }
  }, 20000);

  // Language change refreshes anything language-dependent
  window.lfOnLangChange = function () { /* re-rendered via lf:langchange listeners */ };
})();
