#!/usr/bin/env python3
"""Generate dist/sitemap.xml for LINDA FASHION.

Usage: python3 tools/generate_sitemap.py <domain>
Example: python3 tools/generate_sitemap.py lindafashion.com

The domain is an owner decision (Phase 5) — this tool never invents one.
"""
import pathlib
import sys
import datetime

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"

PAGES = [
    ("/",            "weekly", "1.0"),
    ("/collections.html", "weekly", "0.8"),
    ("/designs.html",     "daily",  "0.9"),
    ("/wholesale.html",   "monthly","0.7"),
    ("/about.html",       "monthly","0.5"),
    ("/contact.html",     "monthly","0.5"),
]

def main():
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    domain = sys.argv[1].strip().lower().removeprefix("https://").removeprefix("http://").rstrip("/")
    if not domain or " " in domain or "." not in domain:
        print("Pass a bare domain like lindafashion.com", file=sys.stderr)
        return 2
    today = datetime.date.today().isoformat()
    urls = "\n".join(
        f"  <url>\n    <loc>https://{domain}{path}</loc>\n    <lastmod>{today}</lastmod>\n    <changefreq>{freq}</changefreq>\n    <priority>{prio}</priority>\n  </url>"
        for path, freq, prio in PAGES
    )
    xml = f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n'
    out = DIST / "sitemap.xml"
    out.write_text(xml, encoding="utf-8")
    print("Wrote", out, "for https://" + domain)
    return 0

if __name__ == "__main__":
    sys.exit(main())
