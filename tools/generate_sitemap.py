#!/usr/bin/env python3
"""
LINDA FASHION — sitemap generator (Phase 6, SEO).

Generates dist/sitemap.xml from the public page set plus the PUBLISHED models
found in the catalog snapshot. Only published content is included (G2): admin
routes and any non-published models are excluded.

The sitemap contains English URLs only. Arabic alternates (/ar/ prefix) are
added once localised routes exist; this script does not invent them.

Usage:
    python3 tools/generate_sitemap.py <domain>
    example:  python3 tools/generate_sitemap.py example.com
              -> writes dist/sitemap.xml and dist/robots.txt (with Sitemap line)

The domain is a runtime argument — never hardcoded in source (F7).
Stdlib only.
"""
import pathlib
import sys
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
SNAPSHOT = DIST / "catalog-snapshot.json"

# Public, indexable pages (admin routes are excluded — they are noindex).
PUBLIC_PAGES = [
    ("index.html", "0.8", "daily"),
    ("collections.html", "0.7", "weekly"),
    ("designs.html", "0.7", "weekly"),
    ("wholesale.html", "0.6", "monthly"),
    ("about.html", "0.5", "monthly"),
    ("contact.html", "0.5", "monthly"),
]


def xml_escape(s: str) -> str:
    return (s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;"))


from urllib.parse import quote


def read_snapshot() -> list:
    if not SNAPSHOT.exists():
        return []
    import json
    try:
        data = json.loads(SNAPSHOT.read_text(encoding="utf-8"))
        return [p for p in data.get("products", []) if p.get("status") == "published"]
    except Exception:
        return []


def build_sitemap(domain: str) -> str:
    base = "https://" + domain.rstrip("/")
    lastmod = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    urls = []
    for path, priority, changefreq in PUBLIC_PAGES:
        urls.append(
            f"  <url>\n"
            f"    <loc>{xml_escape(base + '/' + path)}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>{changefreq}</changefreq>\n"
            f"    <priority>{priority}</priority>\n"
            f"  </url>"
        )
    # Published product detail pages from the snapshot.
    for p in read_snapshot():
        slug = p.get("slug")
        if not slug:
            continue
        # The product page reads ?id=<slug> (see main.js initProductPage).
        loc = base + "/product.html?id=" + quote(slug, safe="")
        urls.append(
            f"  <url>\n"
            f"    <loc>{xml_escape(loc)}</loc>\n"
            f"    <lastmod>{lastmod}</lastmod>\n"
            f"    <changefreq>weekly</changefreq>\n"
            f"    <priority>0.8</priority>\n"
            f"  </url>"
        )
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls) + "\n</urlset>\n"
    )


def update_robots(domain: str) -> None:
    robots = ROOT / "robots.txt"
    text = robots.read_text(encoding="utf-8")
    sitemap_line = "Sitemap: https://" + domain.rstrip("/") + "/sitemap.xml"
    # Replace any previous Sitemap line, or append.
    lines = [ln for ln in text.splitlines() if not ln.startswith("Sitemap:")]
    lines.append(sitemap_line)
    robots.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main():
    if len(sys.argv) < 2 or not sys.argv[1]:
        print("Usage: python3 tools/generate_sitemap.py <domain>")
        return 1
    domain = sys.argv[1]
    DIST.mkdir(exist_ok=True)
    (DIST / "sitemap.xml").write_text(build_sitemap(domain), encoding="utf-8")
    update_robots(domain)
    print("sitemap.xml written to", DIST / "sitemap.xml")
    print("robots.txt updated with Sitemap line for", domain)
    return 0


if __name__ == "__main__":
    sys.exit(main())
