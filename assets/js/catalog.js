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
  /* Arabic text, Western digits: "1,200 ج.م." (owner decision D-09) */
  var AR_LATN = 'ar-EG-u-nu-latn';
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
        return new Intl.NumberFormat(lang === 'ar' ? AR_LATN : 'en-EG', {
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

    /** D-07 trade bundle as a plain line: "4 pieces · EGP 4,200 (EGP 1,050 each)".
        The per-piece part only when it is a whole number; null when there is no valid bundle. */
    bundleLine: function (offer) {
      if (!offer) return null;
      var qty = Number(offer.qty), total = this.formatPrice(offer.priceEGP);
      if (!(qty >= 2) || Math.floor(qty) !== qty || !total) return null;
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      var each = Number(offer.priceEGP) / qty;
      var eachTxt = Math.floor(each) === each ? this.formatPrice(each) : null;
      var pieces = lang === 'ar' ? (qty <= 10 ? qty + ' قطع' : qty + ' قطعة') : qty + ' pieces';
      return pieces + ' · ' + total + (eachTxt ? (lang === 'ar' ? ' (' + eachTxt + ' للقطعة)' : ' (' + eachTxt + ' each)') : '');
    },

    /** CS-13: responsive candidates for a repository photo (tools/make_derivatives.py writes
        <view>-480.webp and <view>-768.webp next to every master). Other paths (uploads) get none. */
    srcset: function (src) {
      var m = /^((?:\.\.\/)*assets\/img\/products\/[a-z0-9\/-]+)\.jpg$/.exec(String(src || ''));
      return m ? m[1] + '-480.webp 480w, ' + m[1] + '-768.webp 768w, ' + src + ' 928w' : '';
    },

    /** A plain count; Western digits in both languages (D-09). */
    formatNum: function (n) {
      try { return new Intl.NumberFormat('en-EG').format(n); } catch (e) { return String(n); }
    },

    /** "3 designs" / "3 تصاميم" — Arabic number agreement, Western digits (D-09). */
    designCount: function (n) {
      var lang = (window.LF_I18N && window.LF_I18N.getLang()) || 'en';
      if (lang !== 'ar') return n + (n === 1 ? ' design' : ' designs');
      if (n === 1) return 'تصميم واحد';
      if (n === 2) return 'تصميمان';
      var d = String(n);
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

    /** Guided wholesale inquiry (CS-11). Pure: everything comes in `o`, nothing is stored.
        o = { lang, items: [{ name, code, colours: [names] }], quantities, name, city, buyer }
        Empty fields are left out. The text never exceeds `max` characters (default 1000):
        the greeting and buyer details always stay; designs beyond the limit are summarised
        as "+N more"; the free quantities text is shortened last. */
    buildInquiry: function (o) {
      o = o || {};
      var ar = o.lang === 'ar';
      var max = o.max || 1000;
      var clean = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
      var L = ar
        ? { hi: 'مرحبًا LINDA FASHION،', ask: 'أود الاستفسار بالجملة عن:', general: 'أود الاستفسار بالجملة عن تصاميمكم.',
            all: 'كل الألوان', colours: 'الألوان: ', qty: 'الكميات: ', note: 'الرسالة: ', name: 'الاسم: ', city: 'المدينة: ', buyer: 'نوع التعامل: ',
            more: function (n) { return '+ ' + n + (n === 1 ? ' تصميم آخر' : ' تصاميم أخرى'); }, sep: '، ' }
        : { hi: 'Hello LINDA FASHION,', ask: 'I would like a wholesale inquiry about:', general: 'I would like a wholesale inquiry about your designs.',
            all: 'all colours', colours: 'colours: ', qty: 'Quantities: ', note: 'Message: ', name: 'Name: ', city: 'City: ', buyer: 'Buyer type: ',
            more: function (n) { return '+ ' + n + (n === 1 ? ' more design' : ' more designs'); }, sep: ', ' };
      var items = (o.items || []).filter(function (it) { return it && (clean(it.name) || clean(it.code)); });
      var itemLines = items.map(function (it) {
        var name = clean(it.name), code = clean(it.code);
        var label = name && code && name.indexOf(code) === -1 ? name + ' (' + code + ')' : (name || code);
        var cs = (it.colours || []).map(clean).filter(Boolean);
        return '• ' + label + ' — ' + (cs.length ? L.colours + cs.join(L.sep) : L.all);
      });
      var tail = [];
      if (clean(o.name)) tail.push(L.name + clean(o.name));
      if (clean(o.city)) tail.push(L.city + clean(o.city));
      if (clean(o.buyer)) tail.push(L.buyer + clean(o.buyer));
      var qty = clean(o.quantities);
      var note = clean(o.note);
      if (note.length > 400) note = note.slice(0, 399) + '…';
      var join = function (head, list, q) {
        var lines = [L.hi].concat(head, list);
        if (q) lines.push(L.qty + q);
        if (note) lines.push(L.note + note);
        return lines.concat(tail).join('\n');
      };
      if (!itemLines.length) {
        var g = join([L.general], [], qty);
        if (g.length <= max) return g;
        var room0 = max - join([L.general], [], ' ').length;
        return join([L.general], [], room0 > 1 ? qty.slice(0, room0 - 1) + '…' : '').slice(0, max);
      }
      var full = join([L.ask], itemLines, qty);
      if (full.length <= max) return full;
      /* keep as many designs as fit next to a "+N more" line, then shorten the quantities */
      var kept = itemLines.slice();
      var list = function () { return kept.length < itemLines.length ? kept.concat(L.more(itemLines.length - kept.length)) : kept; };
      while (kept.length > 1 && join([L.ask], list(), '').length > max) kept.pop();
      var base = join([L.ask], list(), '');
      if (!qty) return base.slice(0, max);
      var room = max - join([L.ask], list(), ' ').length;
      return room > 1 ? join([L.ask], list(), qty.length > room ? qty.slice(0, room - 1) + '…' : qty) : base.slice(0, max);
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
