/* ==========================================================================
   LINDA FASHION — Catalog data layer (Phase 1)
   --------------------------------------------------------------------------
   The catalog is INTENTIONALLY EMPTY in Phase 1. No product names, codes,
   prices, specs or photographs are invented — ever.

   In Phase 3 this array will be replaced by live reads from the database
   (Supabase Free is being evaluated — see README.md). The rendering helpers
   below are written against the product record shape defined in the
   blueprint, so the UI will not need to change when real data arrives:

   {
     id: 'uuid',
     designCode: '…',
     season: 'winter' | 'summer',   // exactly one per product
     nameEn: '…', nameAr: '…',
     descEn: '…', descAr: '…',
     collection: 'Collection name (EN)', collectionAr: 'اسم المجموعة',
     retailPriceEGP: number | null,
     wholesalePriceEGP: number | null,
     available: boolean,
     featured: boolean,
     status: 'draft' | 'published',
     images: { modelFront, modelBack, mannequinFront, mannequinBack, isolated }
   }

   Rules enforced in the UI helpers:
   • status !== 'published'  → never rendered publicly
   • price null/0/undefined  → price is never displayed
   • missing images          → elegant EMPTY slots, never stock imagery
   ========================================================================== */
(function () {
  'use strict';

  /** Phase 1: always empty. Phase 3: hydrated from the database. */
  window.LINDA_CATALOG = [];

  window.LF = {
    WHATSAPP_NUMBER: '201012452636',

    /** Only published products are ever shown publicly. */
    published: function () {
      return (window.LINDA_CATALOG || []).filter(function (p) { return p.status === 'published'; });
    },

    /** Empty, zero or invalid prices are NEVER displayed. */
    formatPrice: function (value) {
      var n = Number(value);
      if (!isFinite(n) || n <= 0) return null;
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      try {
        return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
          style: 'currency', currency: 'EGP', maximumFractionDigits: 0
        }).format(n);
      } catch (e) {
        return n.toLocaleString('en-EG') + ' EGP';
      }
    },

    name: function (p) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      return (lang === 'ar' ? p.nameAr || p.nameEn : p.nameEn || p.nameAr) || '';
    },

    desc: function (p) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      return (lang === 'ar' ? p.descAr || p.descEn : p.descEn || p.descAr) || '';
    },

    /** A plain count in the same digits as the prices of the current language (4 / ٤). */
    formatNum: function (n) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      try { return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG').format(n); } catch (e) { return String(n); }
    },

    /** "3 designs" / "٣ تصاميم" — Arabic number agreement, digits as in prices. */
    designCount: function (n) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      if (lang !== 'ar') return n + (n === 1 ? ' design' : ' designs');
      if (n === 1) return 'تصميم واحد';
      if (n === 2) return 'تصميمان';
      var d = new Intl.NumberFormat('ar-EG').format(n);
      return d + (n % 100 >= 3 && n % 100 <= 10 ? ' تصاميم' : ' تصميمًا');
    },

    /** Up to `max` cover photos across designs (first colour of each design first). */
    coverImages: function (list, max) {
      var rounds = [], out = [];
      (list || []).forEach(function (p) {
        (p.colors || []).forEach(function (c, i) {
          var imgs = (p.imagesByColor || {})[c.id] || {};
          var src = imgs.modelFront || imgs.mannequinFront || imgs.isolated || imgs.modelBack;
          if (typeof src === 'string' && src) (rounds[i] = rounds[i] || []).push(src);
        });
      });
      rounds.forEach(function (r) { r.forEach(function (s) { if (out.length < max) out.push(s); }); });
      return out;
    },

    /** Season of a record — 'winter' | 'summer' | '' when absent. */
    seasonOf: function (p) {
      var s = (p && p.season) || '';
      return (s === 'winter' || s === 'summer') ? s : '';
    },

    seasonName: function (p) {
      var s = window.LF.seasonOf(p);
      if (!s) return '';
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      var dict = (window.LF_I18N && window.LF_I18N.dict && window.LF_I18N.dict[lang]) || {};
      return dict['season.' + s] || (lang === 'ar' ? (s === 'winter' ? 'شتوي' : 'صيفي') : (s === 'winter' ? 'Winter' : 'Summer'));
    },

    collectionName: function (p) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      return (lang === 'ar' ? p.collectionAr || p.collection : p.collection || p.collectionAr) || '';
    },

    /** Build a wa.me link with a pre-filled inquiry message. */
    waLink: function (message) {
      return 'https://wa.me/' + window.LF.WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message);
    },

    inquiryMessage: function (p) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      if (p && p.designCode) {
        var n = window.LF.name(p);
        return lang === 'ar'
          ? 'مرحبًا LINDA FASHION، أود الاستفسار عن التصميم "' + n + '" بكود ' + p.designCode + '.'
          : 'Hello LINDA FASHION, I would like to inquire about "' + n + '" — design code ' + p.designCode + '.';
      }
      var fromSettings = (window.LF_SETTINGS || {})['default_inquiry_message_' + lang];
      if (fromSettings && String(fromSettings).trim()) return String(fromSettings).trim();
      return lang === 'ar'
        ? 'مرحبًا LINDA FASHION، أود الاستفسار عن تصاميمكم.'
        : 'Hello LINDA FASHION, I would like to inquire about your designs.';
    }
  };
})();
