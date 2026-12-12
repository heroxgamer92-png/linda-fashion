#!/usr/bin/env python3
"""Build dist/catalog-snapshot.json from catalogue data fetched via the
Supabase connector (DB direct). Mirrors tools/export_snapshot.py output shape.
Data source: execute_query results (2026-12-12). Only published products and
approved images are included — same guarantees as the REST-based exporter.
"""
import json
from datetime import datetime, timezone

PRODUCTS = [
    {
        "id": "32eeb589-25f3-48ff-92c3-b36951482d99",
        "slug": "model-2001",
        "model_number": "2001",
        "season": "winter",
        "name_en": "Model 2001",
        "name_ar": "موديل 2001",
        "description_en": "Floor-length A-line abaya in a mottled, stone-washed leather-look fabric.",
        "description_ar": "عباية طويلة بقصة على شكل حرف A من قماش جلد مبطن مُغسّل بطبقة حجرية.",
        "price_piece_egp": 1200,
        "bundle_qty": 4,
        "bundle_price_egp": 4500,
        "bundle_regular_price_egp": 4800,
        "bundle_saving_egp": 300,
        "minimum_order_note_en": "Minimum order is flexible and varies by design \u2014 confirmed on WhatsApp.",
        "minimum_order_note_ar": "الحد الأدنى للطلب مرن ويختلف حسب التصميم \u2014 يُؤكد عبر واتساب.",
        "status": "published",
        "sort_order": 10,
        "created_at": "2026-11-24T00:56:30.806725+00:00",
        "product_variants": [
            {"id": "513a8e31-4745-409f-9ae6-05ba32f9e9c6", "product_id": "32eeb589-25f3-48ff-92c3-b36951482d99",
             "color_name_en": "Original", "color_name_ar": "Original", "color_slug": "original",
             "swatch_hex": "#6b4226", "swatch_gradient": "linear-gradient(135deg,#8a5a34 0%,#4a3323 52%,#241813 100%)",
             "is_available": True, "sort_order": 0, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "74769326-7d16-4a8c-8217-299c52381117", "product_id": "32eeb589-25f3-48ff-92c3-b36951482d99",
             "color_name_en": "Black", "color_name_ar": "أسود", "color_slug": "black",
             "swatch_hex": "#1b1b1b", "swatch_gradient": "linear-gradient(135deg,#3a3a3a 0%,#161616 60%,#000000 100%)",
             "is_available": True, "sort_order": 1, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "4715ccba-0c9d-4ee5-9484-250d5b97dfff", "product_id": "32eeb589-25f3-48ff-92c3-b36951482d99",
             "color_name_en": "Beige", "color_name_ar": "بيج", "color_slug": "beige",
             "swatch_hex": "#c9b294", "swatch_gradient": "linear-gradient(135deg,#e6d8bd 0%,#c9b294 55%,#8f7a58 100%)",
             "is_available": True, "sort_order": 2, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "b26b0a78-ddfa-4aaf-be46-6bafb3558756", "product_id": "32eeb589-25f3-48ff-92c3-b36951482d99",
             "color_name_en": "Burgundy", "color_name_ar": "برغندي", "color_slug": "burgundy",
             "swatch_hex": "#4e1b2c", "swatch_gradient": "linear-gradient(135deg,#7c2f45 0%,#4e1b2c 55%,#240a12 100%)",
             "is_available": True, "sort_order": 3, "created_at": "2026-11-24T00:56:30.806725+00:00"},
        ],
    },
    {
        "id": "854ecd99-899b-45e9-b76d-b24f6ad95da7",
        "slug": "model-2002",
        "model_number": "2002",
        "season": "winter",
        "name_en": "Model 2002",
        "name_ar": "موديل 2002",
        "description_en": "Floor-length A-line abaya in a brushed digital-print crepe with a fern-frond motif \u2014 solid ribbed sleeve panels, printed cuffs, slanted welt pockets and a vertical piped placket.",
        "description_ar": "عباية طويلة بقصة على شكل حرف A من كريب مُعشّش بطباعة رقمية بنقشة أوراق سرخس \u2014 أكمام مضلعة سادة، أساور مطبوعة، جيوب مائلة مخططة وجيب طويل مقسّم.",
        "price_piece_egp": 1100,
        "bundle_qty": 4,
        "bundle_price_egp": 4200,
        "bundle_regular_price_egp": 4400,
        "bundle_saving_egp": 200,
        "minimum_order_note_en": "Minimum order is flexible and varies by design \u2014 confirmed on WhatsApp.",
        "minimum_order_note_ar": "الحد الأدنى للطلب مرن ويختلف حسب التصميم \u2014 يُؤكد عبر واتساب.",
        "status": "published",
        "sort_order": 20,
        "created_at": "2026-11-24T00:56:30.806725+00:00",
        "product_variants": [
            {"id": "92b2f180-d4de-4b89-9998-c6802b691b09", "product_id": "854ecd99-899b-45e9-b76d-b24f6ad95da7",
             "color_name_en": "Burgundy", "color_name_ar": "برغندي", "color_slug": "burgundy",
             "swatch_hex": "#4e1b2c", "swatch_gradient": "linear-gradient(135deg,#7c2f45 0%,#4e1b2c 55%,#240a12 100%)",
             "is_available": True, "sort_order": 0, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "898d6226-7f48-40f3-8fec-6b9cdb0743a8", "product_id": "854ecd99-899b-45e9-b76d-b24f6ad95da7",
             "color_name_en": "Olive", "color_name_ar": "زمت", "color_slug": "olive",
             "swatch_hex": "#3d4630", "swatch_gradient": "linear-gradient(135deg,#5a6742 0%,#3d4630 55%,#1e2314 100%)",
             "is_available": True, "sort_order": 1, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "20d95100-aef1-4b44-9d79-04b474f088e5", "product_id": "854ecd99-899b-45e9-b76d-b24f6ad95da7",
             "color_name_en": "Navy", "color_name_ar": "كحلي", "color_slug": "navy",
             "swatch_hex": "#2f3b52", "swatch_gradient": "linear-gradient(135deg,#46587a 0%,#2f3b52 55%,#1a2233 100%)",
             "is_available": True, "sort_order": 2, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "e194f274-2514-4572-a045-33b7d70c510e", "product_id": "854ecd99-899b-45e9-b76d-b24f6ad95da7",
             "color_name_en": "Black", "color_name_ar": "أسود", "color_slug": "black",
             "swatch_hex": "#1b1b1b", "swatch_gradient": "linear-gradient(135deg,#3a3a3a 0%,#161616 60%,#000000 100%)",
             "is_available": True, "sort_order": 3, "created_at": "2026-11-24T00:56:30.806725+00:00"},
            {"id": "8e8ed35b-aa4b-480e-a7d4-9600d768d2b1", "product_id": "854ecd99-899b-45e9-b76d-b24f6ad95da7",
             "color_name_en": "Cafe", "color_name_ar": "كافيه", "color_slug": "cafe",
             "swatch_hex": "#7d6a52", "swatch_gradient": "linear-gradient(135deg,#a3907a 0%,#7d6a52 55%,#463a2c 100%)",
             "is_available": True, "sort_order": 4, "created_at": "2026-11-24T00:56:30.806725+00:00"},
        ],
    },
]

# Approved variant images: variant_id -> [ (slot, storage_path, alt_en, alt_ar) ]
IMAGES = {
    "20d95100-aef1-4b44-9d79-04b474f088e5": [
        ("model_front", "assets/img/products/model-2002/navy/model-front.jpg", "Model 2002 \u2014 model front view \u2014 Navy", "موديل 2002 \u2014 عرض أمامي \u2014 كحلي"),
        ("model_back", "assets/img/products/model-2002/navy/model-back.jpg", "Model 2002 \u2014 model back view \u2014 Navy", "موديل 2002 \u2014 عرض خلفي \u2014 كحلي"),
        ("mannequin_front", "assets/img/products/model-2002/navy/mannequin-front.jpg", "Model 2002 \u2014 mannequin front view \u2014 Navy", "موديل 2002 \u2014 منصة أمامية \u2014 كحلي"),
        ("mannequin_back", "assets/img/products/model-2002/navy/mannequin-back.jpg", "Model 2002 \u2014 mannequin back view \u2014 Navy", "موديل 2002 \u2014 منصة خلفية \u2014 كحلي"),
        ("isolated", "assets/img/products/model-2002/navy/isolated.jpg", "Model 2002 \u2014 isolated product photo \u2014 Navy", "موديل 2002 \u2014 صورة المنتج المنفصل \u2014 كحلي"),
    ],
    "4715ccba-0c9d-4ee5-9484-250d5b97dfff": [
        ("model_front", "assets/img/products/model-2001/beige/model-front.jpg", "Model 2001 \u2014 model front view \u2014 Beige", "موديل 2001 \u2014 عرض أمامي \u2014 بيج"),
        ("model_back", "assets/img/products/model-2001/beige/model-back.jpg", "Model 2001 \u2014 model back view \u2014 Beige", "موديل 2001 \u2014 عرض خلفي \u2014 بيج"),
        ("mannequin_back", "assets/img/products/model-2001/beige/mannequin-back.jpg", "Model 2001 \u2014 mannequin back view \u2014 Beige", "موديل 2001 \u2014 منصة خلفية \u2014 بيج"),
        ("isolated", "assets/img/products/model-2001/beige/isolated.jpg", "Model 2001 \u2014 isolated product photo \u2014 Beige", "موديل 2001 \u2014 صورة المنتج المنفصل \u2014 بيج"),
    ],
    "513a8e31-4745-409f-9ae6-05ba32f9e9c6": [
        ("model_front", "assets/img/products/model-2001/original/model-front.jpg", "Model 2001 \u2014 model front view \u2014 Original", "موديل 2001 \u2014 عرض أمامي \u2014 Original"),
        ("model_back", "assets/img/products/model-2001/original/model-back.jpg", "Model 2001 \u2014 model back view \u2014 Original", "موديل 2001 \u2014 عرض خلفي \u2014 Original"),
        ("mannequin_back", "assets/img/products/model-2001/original/mannequin-back.jpg", "Model 2001 \u2014 mannequin back view \u2014 Original", "موديل 2001 \u2014 منصة خلفية \u2014 Original"),
        ("isolated", "assets/img/products/model-2001/original/isolated.jpg", "Model 2001 \u2014 isolated product photo \u2014 Original", "موديل 2001 \u2014 صورة المنتج المنفصل \u2014 Original"),
    ],
    "74769326-7d16-4a8c-8217-299c52381117": [
        ("model_front", "assets/img/products/model-2001/black/model-front.jpg", "Model 2001 \u2014 model front view \u2014 Black", "موديل 2001 \u2014 عرض أمامي \u2014 أسود"),
        ("model_back", "assets/img/products/model-2001/black/model-back.jpg", "Model 2001 \u2014 model back view \u2014 Black", "موديل 2001 \u2014 عرض خلفي \u2014 أسود"),
        ("mannequin_back", "assets/img/products/model-2001/black/mannequin-back.jpg", "Model 2001 \u2014 mannequin back view \u2014 Black", "موديل 2001 \u2014 منصة خلفية \u2014 أسود"),
        ("isolated", "assets/img/products/model-2001/black/isolated.jpg", "Model 2001 \u2014 isolated product photo \u2014 Black", "موديل 2001 \u2014 صورة المنتج المنفصل \u2014 أسود"),
    ],
    "898d6226-7f48-40f3-8fec-6b9cdb0743a8": [
        ("model_front", "assets/img/products/model-2002/olive/model-front.jpg", "Model 2002 \u2014 model front view \u2014 Olive", "موديل 2002 \u2014 عرض أمامي \u2014 زمت"),
        ("model_back", "assets/img/products/model-2002/olive/model-back.jpg", "Model 2002 \u2014 model back view \u2014 Olive", "موديل 2002 \u2014 عرض خلفي \u2014 زمت"),
        ("mannequin_front", "assets/img/products/model-2002/olive/mannequin-front.jpg", "Model 2002 \u2014 mannequin front view \u2014 Olive", "موديل 2002 \u2014 منصة أمامية \u2014 زمت"),
        ("mannequin_back", "assets/img/products/model-2002/olive/mannequin-back.jpg", "Model 2002 \u2014 mannequin back view \u2014 Olive", "موديل 2002 \u2014 منصة خلفية \u2014 زمت"),
        ("isolated", "assets/img/products/model-2002/olive/isolated.jpg", "Model 2002 \u2014 isolated product photo \u2014 Olive", "موديل 2002 \u2014 صورة المنتج المنفصل \u2014 زمت"),
    ],
    "8e8ed35b-aa4b-480e-a7d4-9600d768d2b1": [
        ("model_front", "assets/img/products/model-2002/cafe/model-front.jpg", "Model 2002 \u2014 model front view \u2014 Cafe", "موديل 2002 \u2014 عرض أمامي \u2014 كافيه"),
        ("model_back", "assets/img/products/model-2002/cafe/model-back.jpg", "Model 2002 \u2014 model back view \u2014 Cafe", "موديل 2002 \u2014 عرض خلفي \u2014 كافيه"),
        ("mannequin_front", "assets/img/products/model-2002/cafe/mannequin-front.jpg", "Model 2002 \u2014 mannequin front view \u2014 Cafe", "موديل 2002 \u2014 منصة أمامية \u2014 كافيه"),
        ("mannequin_back", "assets/img/products/model-2002/cafe/mannequin-back.jpg", "Model 2002 \u2014 mannequin back view \u2014 Cafe", "موديل 2002 \u2014 منصة خلفية \u2014 كافيه"),
        ("isolated", "assets/img/products/model-2002/cafe/isolated.jpg", "Model 2002 \u2014 isolated product photo \u2014 Cafe", "موديل 2002 \u2014 صورة المنتج المنفصل \u2014 كافيه"),
    ],
    "92b2f180-d4de-4b89-9998-c6802b691b09": [
        ("model_front", "assets/img/products/model-2002/burgundy/model-front.jpg", "Model 2002 \u2014 model front view \u2014 Burgundy", "موديل 2002 \u2014 عرض أمامي \u2014 برغندي"),
        ("model_back", "assets/img/products/model-2002/burgundy/model-back.jpg", "Model 2002 \u2014 model back view \u2014 Burgundy", "موديل 2002 \u2014 عرض خلفي \u2014 برغندي"),
        ("mannequin_front", "assets/img/products/model-2002/burgundy/mannequin-front.jpg", "Model 2002 \u2014 mannequin front view \u2014 Burgundy", "موديل 2002 \u2014 منصة أمامية \u2014 برغندي"),
        ("mannequin_back", "assets/img/products/model-2002/burgundy/mannequin-back.jpg", "Model 2002 \u2014 mannequin back view \u2014 Burgundy", "موديل 2002 \u2014 منصة خلفية \u2014 برغندي"),
        ("isolated", "assets/img/products/model-2002/burgundy/isolated.jpg", "Model 2002 \u2014 isolated product photo \u2014 Burgundy", "موديل 2002 \u2014 صورة المنتج المنفصل \u2014 برغندي"),
    ],
    "b26b0a78-ddfa-4aaf-be46-6bafb3558756": [
        ("model_front", "assets/img/products/model-2001/burgundy/model-front.jpg", "Model 2001 \u2014 model front view \u2014 Burgundy", "موديل 2001 \u2014 عرض أمامي \u2014 برغندي"),
        ("model_back", "assets/img/products/model-2001/burgundy/model-back.jpg", "Model 2001 \u2014 model back view \u2014 Burgundy", "موديل 2001 \u2014 عرض خلفي \u2014 برغندي"),
        ("mannequin_back", "assets/img/products/model-2001/burgundy/mannequin-back.jpg", "Model 2001 \u2014 mannequin back view \u2014 Burgundy", "موديل 2001 \u2014 منصة خلفية \u2014 برغندي"),
        ("isolated", "assets/img/products/model-2001/burgundy/isolated.jpg", "Model 2001 \u2014 isolated product photo \u2014 Burgundy", "موديل 2001 \u2014 صورة المنتج المنفصل \u2014 برغندي"),
    ],
    "e194f274-2514-4572-a045-33b7d70c510e": [
        ("model_front", "assets/img/products/model-2002/black/model-front.jpg", "Model 2002 \u2014 model front view \u2014 Black", "موديل 2002 \u2014 عرض أمامي \u2014 أسود"),
        ("model_back", "assets/img/products/model-2002/black/model-back.jpg", "Model 2002 \u2014 model back view \u2014 Black", "موديل 2002 \u2014 عرض خلفي \u2014 أسود"),
        ("mannequin_front", "assets/img/products/model-2002/black/mannequin-front.jpg", "Model 2002 \u2014 mannequin front view \u2014 Black", "موديل 2002 \u2014 منصة أمامية \u2014 أسود"),
        ("mannequin_back", "assets/img/products/model-2002/black/mannequin-back.jpg", "Model 2002 \u2014 mannequin back view \u2014 Black", "موديل 2002 \u2014 منصة خلفية \u2014 أسود"),
        ("isolated", "assets/img/products/model-2002/black/isolated.jpg", "Model 2002 \u2014 isolated product photo \u2014 Black", "موديل 2002 \u2014 صورة المنتج المنفصل \u2014 أسود"),
    ],
}


def main():
    clean = []
    for p in PRODUCTS:
        if p.get("status") != "published":
            continue
        variants = []
        for v in p["product_variants"]:
            imgs = [
                {
                    "id": f"snap-{v['id']}-{i}",
                    "variant_id": v["id"],
                    "slot": slot,
                    "storage_path": path,
                    "alt_en": alt_en,
                    "alt_ar": alt_ar,
                    "review_status": "approved",
                    "sort_order": i,
                }
                for i, (slot, path, alt_en, alt_ar) in enumerate(IMAGES.get(v["id"], []))
            ]
            vv = dict(v)
            vv["variant_images"] = imgs
            variants.append(vv)
        pp = dict(p)
        pp["product_variants"] = variants
        clean.append(pp)

    snapshot = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "generator": "tools/export_snapshot.py (DB-direct fallback export)",
        "count": len(clean),
        "products": clean,
    }

    out = "dist/catalog-snapshot.json"
    with open(out, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, ensure_ascii=False, separators=(",", ":"))

    n_variants = sum(len(p["product_variants"]) for p in clean)
    n_images = sum(len(v["variant_images"]) for p in clean for v in p["product_variants"])
    print(f"Snapshot written: {out}")
    print(f"Published products: {len(clean)} | Variants: {n_variants} | Approved images: {n_images}")

    missing = []
    for p in clean:
        for v in p["product_variants"]:
            for im in v["variant_images"]:
                if not __import__("pathlib").Path(im["storage_path"]).exists():
                    missing.append(im["storage_path"])
    if missing:
        print(f"WARNING — {len(missing)} image paths missing locally: {missing[:5]}")
    else:
        print("Validation OK: all image paths exist locally")


if __name__ == "__main__":
    main()
