/* ==========================================================================
   LINDA FASHION — Product catalog data (the ONLY real catalog for now)
   --------------------------------------------------------------------------
   ONE product record: Model 2001, FOUR color variants, five image slots
   per variant. mannequinFront is intentionally null in every color —
   the factory has not supplied mannequin photographs, and AI attempts were
   rejected by the owner for garment accuracy. The UI renders an elegant
   empty slot there, never a stock or invented image.

   Season (owner-confirmed 2026-11-23): BOTH published designs are Winter.
   Each product carries exactly one `season`: 'winter' | 'summer'.

   Pricing (approved by the owner):
   · Reference wholesale unit price: 1,200 EGP per piece.
   · Wholesale offer: 4 pieces for 4,500 EGP (instead of 4,800 EGP).
   · Saving: 300 EGP. NO other discounts, NO other minimums — never invented.
   · Wholesale ONLY. No retail price is offered for this model.

   The WhatsApp destination lives in window.LF.WHATSAPP_NUMBER (catalog.js)
   and stays configurable until the owner provides the final approved
   WhatsApp Business link.

   When the database phase is approved, this file is replaced by live reads;
   the record shape matches the planned schema 1:1:
   products → color variants → 5 image slots each.
   ========================================================================== */
(function () {
  'use strict';

  var BASE = 'assets/img/products/model-2001/';
  var img = function (color, slot) { return BASE + color + '/' + slot + '.jpg'; };
  var slots = function (color) {
    return {
      modelFront: img(color, 'model-front'),
      modelBack: img(color, 'model-back'),
      mannequinFront: null, // فاخرة فارغة حتى تصوير مانكان حقيقي من المصنع
      mannequinBack: img(color, 'mannequin-back'),
      isolated: img(color, 'isolated')
    };
  };

  var COLORS = [
    { id: 'original', nameEn: 'Original', nameAr: 'Original', hex: '#6b4226', sw: 'linear-gradient(135deg,#8a5a34 0%,#4a3323 52%,#241813 100%)' },
    { id: 'black',    nameEn: 'Black',    nameAr: 'أسود',     hex: '#1b1b1b', sw: 'linear-gradient(135deg,#3a3a3a 0%,#161616 60%,#000000 100%)' },
    { id: 'beige',    nameEn: 'Beige',    nameAr: 'بيج',     hex: '#c9b294', sw: 'linear-gradient(135deg,#e6d8bd 0%,#c9b294 55%,#8f7a58 100%)' },
    { id: 'burgundy', nameEn: 'Burgundy', nameAr: 'برغندي',  hex: '#4e1b2c', sw: 'linear-gradient(135deg,#7c2f45 0%,#4e1b2c 55%,#240a12 100%)' }
  ];

  var imagesByColor = {};
  COLORS.forEach(function (c) { imagesByColor[c.id] = slots(c.id); });

  window.LINDA_CATALOG = [
    {
      id: 'model-2001',
      designCode: '2001',
      season: 'winter',
      nameEn: 'Model 2001',
      nameAr: 'موديل 2001',
      descEn: 'Floor-length A-line abaya in a mottled, stone-washed leather-look fabric.',
      descAr: 'عباية بقصة A-line بطول أرضي بقماش موتتيل مطفي بمظهر جلد معالج.',
      collection: '',
      collectionAr: '',
      salesType: 'wholesale',
      wholesaleOnly: true,
      currency: 'EGP',
      retailPriceEGP: null,                 // غير متاحة — بيع جملة فقط
      wholesalePriceEGP: 1200,              // السعر المرجعي للقطعة
      offer: { qty: 4, priceEGP: 4500, valueEGP: 4800, saveEGP: 300 },
      available: true,
      featured: true,
      status: 'published',
      colors: COLORS,
      imagesByColor: imagesByColor,
      images: imagesByColor.original        // للتوافق مع العارضات القديمة
    },
    {
      id: 'model-2002',
      designCode: '2002',
      season: 'winter',
      nameEn: 'Model 2002',
      nameAr: 'موديل 2002',
      descEn: 'Floor-length A-line abaya in a brushed digital-print cr\u00eape with a fern-frond motif — solid ribbed sleeve panels, printed cuffs, slanted welt pockets and a vertical piped placket.',
      descAr: 'عباية بقصة A-line بطول أرضي بقماش كريب بطباعة رقمية مبروشة بنقشة «فرند» — أكمام صلبة بكبس أضلاع، كفّات مطبوعة، جيوب مائلة برفرف وترجمة (بيبه) طولية.',
      collection: '',
      collectionAr: '',
      salesType: 'wholesale',
      wholesaleOnly: true,
      currency: 'EGP',
      retailPriceEGP: null,                 // غير متاحة — بيع جملة فقط
      wholesalePriceEGP: 1100,              // السعر المرجعي للقطعة (معتمد من المالك)
      offer: { qty: 4, priceEGP: 4200, valueEGP: 4400, saveEGP: 200 },
      available: true,
      featured: true,
      status: 'published',
      colors: [
        { id: 'burgundy', nameEn: 'Burgundy', nameAr: 'برغندي', hex: '#4e1b2c', sw: 'linear-gradient(135deg,#7c2f45 0%,#4e1b2c 55%,#240a12 100%)' },
        { id: 'olive',    nameEn: 'Olive',    nameAr: 'زيتوني', hex: '#3d4630', sw: 'linear-gradient(135deg,#5a6742 0%,#3d4630 55%,#1e2314 100%)' },
        { id: 'navy',     nameEn: 'Navy',     nameAr: 'كحلي',   hex: '#2f3b52', sw: 'linear-gradient(135deg,#46587a 0%,#2f3b52 55%,#1a2233 100%)' },
        { id: 'black',    nameEn: 'Black',    nameAr: 'أسود',   hex: '#1b1b1b', sw: 'linear-gradient(135deg,#3a3a3a 0%,#161616 60%,#000000 100%)' },
        { id: 'cafe',     nameEn: 'Cafe',     nameAr: 'كافيه',  hex: '#7d6a52', sw: 'linear-gradient(135deg,#a3907a 0%,#7d6a52 55%,#463a2c 100%)' }
      ],
      imagesByColor: (function () {
        var BASE = 'assets/img/products/model-2002/';
        var img = function (color, slot) { return BASE + color + '/' + slot + '.jpg'; };
        var out = {};
        ['burgundy', 'olive', 'navy', 'black', 'cafe'].forEach(function (c) {
          out[c] = {
            modelFront: img(c, 'model-front'),
            modelBack: img(c, 'model-back'),
            mannequinFront: img(c, 'mannequin-front'),
            mannequinBack: img(c, 'mannequin-back'),
            isolated: img(c, 'isolated')
          };
        });
        return out;
      })(),
      images: null                        // يُملأ بالأسطر التالية (التوافق مع القراء القدامى)
    }
  ];

  // التوافق مع القرّاء القدامى الذين يتوقعون p.images:
  window.LINDA_CATALOG.forEach(function (p) { if (!p.images && p.imagesByColor) p.images = p.imagesByColor[(p.colors && p.colors[0] && p.colors[0].id) || 'original']; });
})();

/* Success marker — only set when this file executed fully. The designs
   page uses it to distinguish "empty catalog" from "catalog failed to
   load" and to show the graceful error state. */
window.LINDA_CATALOG_OK = true;

