#!/usr/bin/env python3
"""
LINDA FASHION — Published-catalogue snapshot exporter (Phase 6, pause resilience).

Exports the PUBLISHED catalogue (published products, their variants and their
APPROVED images) from Supabase to a static JSON snapshot that the public site
can fall back to when the database is paused or unavailable.

Security:
  - Uses ONLY the publishable anon key. Row-level security on the server is the
    only thing that decides what an anonymous caller may read.
  - RLS guarantees that anon sees ONLY published products and approved images.
    No drafts, pending images, private paths, or admin data can appear here.

The snapshot mirrors the nested shape that catalog-store.js shapeCatalog()
consumes, so the fallback path is a straight pass-through.

Usage:
    python3 tools/export_snapshot.py [out_path]
    default out_path: dist/catalog-snapshot.json

Stdlib only — no dependencies.
"""
import json
import sys
import urllib.request
from datetime import datetime, timezone

SUPABASE_URL = "https://kwadbcyzpcmpkisophkg.supabase.co"
# Publishable anon key — public by design (it ships in every browser bundle).
ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3YWRiY3l6cGNtcGtpc29waGtnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NzEwMDQsImV4cCI6MjExMTA0NzAwNH0.NlZ8Eu_dYBn7S_mSQ6kNNOXkt_P9GCh2w79-qYaLjGw"

# Nested select exactly like catalog-store.js loadPublic(); RLS filters to
# published products and approved images for the anon role.
QUERY = (
    "products?select=*,product_variants(*,variant_images(*))"
    "&status=eq.published&order=sort_order.asc"
)


# Public settings the showroom needs when the database is unreachable
# (WhatsApp must keep working during a pause). Allowlist — never copy
# arbitrary keys into a public file.
PUBLIC_SETTING_KEYS = (
    "whatsapp_number",
    "whatsapp_link",
    "default_inquiry_message_en",
    "default_inquiry_message_ar",
    "default_language",
    "currency",
    "contact_email",
    # season chapters on Collections (CS-10): campaign photo + one line per language
    "season.winter.image", "season.winter.line_en", "season.winter.line_ar",
    "season.summer.image", "season.summer.line_en", "season.summer.line_ar",
)


def fetch(query: str = QUERY) -> list:
    url = SUPABASE_URL + "/rest/v1/" + query
    req = urllib.request.Request(
        url,
        headers={
            "apikey": ANON_KEY,
            "Accept": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "dist/catalog-snapshot.json"
    products = fetch()

    # Defence in depth: never let non-approved images or non-published rows in.
    clean = []
    for p in products:
        if p.get("status") != "published":
            continue
        variants = []
        for v in p.get("product_variants", []) or []:
            imgs = [
                im for im in (v.get("variant_images") or [])
                if im.get("review_status") == "approved"
            ]
            v = dict(v)
            v["variant_images"] = imgs
            variants.append(v)
        p = dict(p)
        p["product_variants"] = variants
        clean.append(p)

    settings_rows = fetch("site_settings?select=key,value")
    settings = {
        r["key"]: r["value"]
        for r in settings_rows
        if r.get("key") in PUBLIC_SETTING_KEYS
    }

    snapshot = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "generator": "tools/export_snapshot.py",
        "count": len(clean),
        "products": clean,
        "settings": settings,
    }

    with open(out, "w", encoding="utf-8") as f:
        json.dump(snapshot, f, ensure_ascii=False, separators=(",", ":"))

    print(f"Snapshot written: {out}")
    print(f"Published products: {len(clean)}")
    total_variants = sum(len(p["product_variants"]) for p in clean)
    total_images = sum(
        len(v["variant_images"]) for p in clean for v in p["product_variants"]
    )
    print(f"Variants: {total_variants} | Approved images: {total_images}")
    print(f"Public settings: {', '.join(sorted(settings)) or 'none'}")


if __name__ == "__main__":
    main()
