#!/usr/bin/env python3
"""
LINDA FASHION — static site builder (Phase 1).
Single source of truth: pages/ (content) + partials/ (shared chrome).
Output: dist/ — a fully static, deployable site. Stdlib only, no dependencies.
Usage: python3 tools/build.py
"""
import base64
import hashlib
import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PARTIALS = ROOT / "partials"
PAGES = ROOT / "pages"
DIST = ROOT / "dist"

# key -> (output_path_relative_to_dist, <title>, <meta description>, nav key or "")
PAGES_META = {
    "home.html":            ("index.html",            "LINDA FASHION | Gulf Abayas — Timeless Elegance",
                              "LINDA FASHION is an Egyptian manufacturer of modest Gulf-style abayas. Wholesale only. Timeless Elegance — more than fashion, it's a lifestyle.", "home", ""),
    "collections.html":     ("collections.html",      "Collections | LINDA FASHION — Gulf Abayas",
                              "Explore the LINDA FASHION abaya collections. Wholesale, in Arabic and English.", "collections", ""),
    "designs.html":         ("designs.html",          "All Designs & Gallery | LINDA FASHION — Gulf Abayas",
                              "Browse the published LINDA FASHION design gallery. Wholesale inquiries via WhatsApp.", "designs", ""),
    "product.html":         ("product.html",          "Design Details | LINDA FASHION — Gulf Abayas",
                              "Published LINDA FASHION abaya designs — five photographic views, color variants, wholesale pricing and WhatsApp inquiry. Model 2001.", "designs", ""),
    "wholesale.html":       ("wholesale.html",        "Wholesale | LINDA FASHION — Gulf Abayas",
                              "LINDA FASHION serves wholesale traders with modest Gulf-style abayas. Manufactured in Egypt. Inquiries via WhatsApp.", "wholesale", ""),
    "about.html":           ("about.html",            "About Us | LINDA FASHION — Gulf Abayas",
                              "LINDA FASHION is an Egyptian manufacturer specializing in modest Gulf-style abayas. Timeless Elegance.", "about", ""),
    "contact.html":         ("contact.html",          "Contact Us | LINDA FASHION — Gulf Abayas",
                              "Contact LINDA FASHION via WhatsApp for wholesale inquiries. Egyptian manufacturer of modest Gulf-style abayas.", "contact", ""),
    "404.html":             ("404.html",              "Page Not Found | LINDA FASHION", "The page you requested could not be found.", "", ""),
    "admin-login.html":     ("admin/index.html",     "Factory Admin | LINDA FASHION", "Restricted factory administration area. Authorized personnel only.", "", "login"),
    "admin-dashboard.html": ("admin/dashboard.html", "Admin Dashboard | LINDA FASHION", "Restricted factory dashboard.", "", "dashboard"),
    "admin-product-editor.html": ("admin/product-editor.html", "Design Editor — Factory Admin | LINDA FASHION", "Restricted factory design editor.", "", "designs"),
    "admin-settings.html":  ("admin/settings.html",  "Settings — Factory Admin | LINDA FASHION", "Restricted factory settings.", "", "settings"),
    "update-password.html": ("update-password.html", "Set New Password | LINDA FASHION", "Set a new password for the factory admin account.", "", ""),
}


# ─────────────────────────────────────────────────────────────
# WhatsApp inquiry destination — single source of truth.
# Until the owner provides the confirmed WhatsApp Business link,
# everything points at wa.me/<WHATSAPP_NUMBER>. To change it, edit
# ONLY this constant — every wa.me link in the built site (float,
# header, footer, contact/wholesale buttons, inquiry CTA) and the
# number used by the inquiry-form JS are generated/patched from it.
# ─────────────────────────────────────────────────────────────
WHATSAPP_NUMBER = "201012452636"
WA_LINK = "https://wa.me/" + WHATSAPP_NUMBER

# Phase 6 — SEO canonical + structured data base URL.
# Left EMPTY until a real domain exists. Never hardcode a purchased domain
# here; set it at deploy time (or edit this one constant). When empty, no
# absolute canonical / url is emitted (avoids pointing at a fake host).
SITE_URL = ""

WA_FLOAT = """<a class="wa-float" href="{wa_link}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp" data-i18n-aria="common.chatWhatsApp">
  <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M19.11 17.205c-.372 0-1.088 1.39-1.518 1.9-.23.272-.53.43-.832.43a.89.89 0 0 1-.633-.311c-.453-.468-1.9-1.949-2.9-3.033-.567-.615-1.06-1.578-.6-2.53.263-.545 1.017-1.177 1.39-1.645.219-.274.28-.67.168-1.035-.373-1.266-1.037-2.596-2.087-3.274a1.18 1.18 0 0 0-.98-.173 1.95 1.95 0 0 0-.926.586c-.68.797-1.05 1.927-.868 3.02.135.82.556 1.975 2.49 4.153 1.486 1.675 3.337 3.087 5.6 4.147a7.2 7.2 0 0 0 2.63.805c1.196.109 2.408-.452 3.19-1.42a2.13 2.13 0 0 0 .266-1.294c-.302-.605-.92-1.512-1.137-1.898-.263-.464-.75-.437-1.132-.437M16.02 3C9.4 3 4 8.4 4 15.02c0 2.393.716 4.642 1.97 6.54L4.2 27.1a1 1 0 0 0 1.22 1.24l5.75-1.7a11.94 11.94 0 0 0 4.85 1.03C22.14 27.67 28 22.27 28 15.65S22.64 3 16.02 3m0 21.9c-1.6 0-3.14-.4-4.5-1.17l-.32-.19-3.32.98.99-3.24-.21-.34a10.13 10.13 0 0 1-1.6-5.38c0-5.59 4.55-10.14 10.16-10.14S26.2 10.02 26.2 15.6 21.63 24.9 16.02 24.9"/></svg>
</a>
"""

def csp_meta(html: str) -> str:
    """Content-Security-Policy: only this site's scripts (plus the exact inline ones, by hash)
    and the Supabase project may run or be contacted. Styles stay 'unsafe-inline' (style attributes)."""
    supabase = re.search(r"SUPABASE_URL = '([^']+)'", read(ROOT / "assets/js/supabase-client.js")).group(1)
    hashes = ["'sha256-%s'" % base64.b64encode(hashlib.sha256(m.encode("utf-8")).digest()).decode()
              for m in re.findall(r"<script>(.*?)</script>", html, re.S)]
    policy = ("default-src 'self'; script-src 'self' %s; style-src 'self' 'unsafe-inline'; "
              "img-src 'self' data: blob: %s; connect-src 'self' %s; font-src 'self'; "
              "object-src 'none'; base-uri 'self'; form-action 'self'") % (" ".join(hashes), supabase, supabase)
    return '<meta http-equiv="Content-Security-Policy" content="%s">' % policy


def read(p: pathlib.Path) -> str:
    return p.read_text(encoding="utf-8")


# ─────────────────────────────────────────────────────────────
# Arabic is the default language (owner decision D-09). The page
# sources are written in English and i18n.js swaps the text at
# DOMContentLoaded — on a slow phone that showed English for
# seconds. So the build writes the Arabic text into the HTML;
# i18n.js still switches to English for visitors who chose it.
# ─────────────────────────────────────────────────────────────
def load_ar_dict() -> dict:
    src = read(ROOT / "assets/js/i18n.js")
    block = src[src.index("\n    ar: {"):]
    block = block[:block.index("\n  };")]
    out = {}
    for m in re.finditer(r"^\s*'([^']+)':\s*'((?:[^'\\]|\\.)*)',?\s*$", block, re.M):
        out[m.group(1)] = re.sub(r"\\(.)", lambda e: {"n": "\n"}.get(e.group(1), e.group(1)), m.group(2))
    return out


def bake_arabic(html: str, ar: dict) -> str:
    esc = lambda v: v.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    attr = lambda v: esc(v).replace('"', "&quot;")

    def text(m):  # data-i18n elements hold plain text only (i18n.js sets textContent)
        key = m.group(3)
        return m.group(1) + esc(ar[key]) + m.group(5) if key in ar else m.group(0)
    html = re.sub(r'(<(\w+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>)([^<]*)(</\2>)', text, html)

    def rich(m):
        key = m.group(3)
        return m.group(1) + ar[key] + m.group(5) if key in ar else m.group(0)
    html = re.sub(r'(<(\w+)\b[^>]*?\sdata-i18n-html="([^"]+)"[^>]*>)(.*?)(</\2>)', rich, html, flags=re.S)

    def tag_attr(name, data):
        def fix(m):
            t = m.group(0)
            key = re.search(r'\s%s="([^"]+)"' % data, t).group(1)
            if key not in ar:
                return t
            if re.search(r'\s%s="[^"]*"' % name, t):
                return re.sub(r'(\s%s=")[^"]*(")' % name, lambda x: x.group(1) + attr(ar[key]) + x.group(2), t, count=1)
            return t[:-1].rstrip("/") + ' %s="%s">' % (name, attr(ar[key]))
        return fix
    html = re.sub(r'<\w+\b[^>]*\sdata-i18n-placeholder="[^"]+"[^>]*>', tag_attr("placeholder", "data-i18n-placeholder"), html)
    html = re.sub(r'<\w+\b[^>]*\sdata-i18n-aria="[^"]+"[^>]*>', tag_attr("aria-label", "data-i18n-aria"), html)
    return html

def main() -> int:
    # Keep the last good catalogue snapshot: dist/ is wiped below, and the
    # export at the end can fail offline (or while the database is paused).
    snapshot_path = DIST / "catalog-snapshot.json"
    previous_snapshot = snapshot_path.read_bytes() if snapshot_path.exists() else None

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    import hashlib
    def asset_v(rel):
        return hashlib.md5((ROOT / rel).read_bytes()).hexdigest()[:10]
    css_v = asset_v("assets/css/style.css")
    js_v = {n: asset_v("assets/js/%s" % n) for n in (
        "i18n.js", "catalog.js", "supabase-client.js", "catalog-store.js", "main.js",
        "admin-common.js", "admin-login.js", "admin-dashboard.js", "admin-editor.js",
        "admin-settings.js", "update-password.js", "preview.js")}

    head = read(PARTIALS / "head.html").replace("{{CSS_V}}", css_v)
    header = read(PARTIALS / "header.html")
    footer = read(PARTIALS / "footer.html")
    admin_side = read(PARTIALS / "admin-side.html")

    # Copy static assets verbatim — original TTFs stay in the repo as source;
    # the subset .woff2 files are what the site serves (see assets/css/style.css).
    shutil.copytree(ROOT / "assets", DIST / "assets",
                    ignore=shutil.ignore_patterns("*.ttf"))

    # Keep the client-side catalog JS in sync with the configured number
    if WHATSAPP_NUMBER != "201012452636":
        catalog_dist = DIST / "assets" / "js" / "catalog.js"
        catalog_dist.write_text(
            catalog_dist.read_text(encoding="utf-8").replace("201012452636", WHATSAPP_NUMBER),
            encoding="utf-8")

    def script_block(out_rel, prefix, js_v):
        def tag(n):
            return f'<script src="{prefix}assets/js/{n}?v={js_v[n]}"></script>\n'
        if out_rel == "update-password.html":
            return tag("i18n.js") + tag("supabase-client.js") + tag("update-password.js")
        if out_rel.startswith("admin/"):
            per_page = {
                "admin/index.html": "admin-login.js",
                "admin/dashboard.html": "admin-dashboard.js",
                "admin/product-editor.html": "admin-editor.js",
                "admin/settings.html": "admin-settings.js",
            }[out_rel]
            return (tag("i18n.js") + tag("catalog.js") + tag("supabase-client.js")
                    + tag("admin-common.js") + tag(per_page) + tag("main.js"))
        block = tag("i18n.js") + tag("catalog.js") + tag("supabase-client.js") + tag("catalog-store.js")
        if out_rel == "product.html":
            block += tag("preview.js")
        block += tag("main.js")
        return block

    shutil.copy(ROOT / "robots.txt", DIST / "robots.txt")
    ar_dict = load_ar_dict()

    for src_name, (out_rel, title, desc, nav_key, admin_key) in PAGES_META.items():
        content = read(PAGES / src_name)
        is_admin = out_rel.startswith("admin/")
        root_prefix = "../" if is_admin else ""
        out_path = DIST / out_rel
        out_path.parent.mkdir(parents=True, exist_ok=True)

        # Canonical + Organization structured data (only when a real URL exists).
        if SITE_URL and not is_admin:
            canon = SITE_URL.rstrip("/") + "/" + out_rel
            canon = canon.replace("/index.html", "/")
            canonical_tag = '<link rel="canonical" href="%s">' % canon
            org_jsonld = (
                '<script type="application/ld+json">'
                '{"@context":"https://schema.org","@type":"Organization",'
                '"name":"LINDA FASHION","url":"%s"}'
                '</script>' % SITE_URL.rstrip("/")
            )
        else:
            canonical_tag = ""
            org_jsonld = ""

        page_head = (head
                     .replace("{{TITLE}}", title)
                     .replace("{{DESC}}", desc)
                     .replace("{{ROOT}}", root_prefix)
                     .replace("{{ROBOTS}}", '<meta name="robots" content="noindex,nofollow">' if is_admin else '<meta name="robots" content="index,follow">')
                     .replace("{{CANONICAL}}", canonical_tag)
                     .replace("{{ORG_JSONLD}}", org_jsonld))
        content = content.replace("{{ROOT}}", root_prefix)

        # Inject shared admin sidebar with active state
        side = admin_side.replace("{{ROOT}}", root_prefix)
        for key in ["dashboard", "designs", "collections", "settings"]:
            side = side.replace("{{ACTIVE:%s}}" % key, "active" if key == admin_key else "")
        content = content.replace("{{ADMIN_SIDE}}", side)

        nav = header.replace("{{ROOT}}", root_prefix)
        for key in ["home", "collections", "designs", "wholesale", "about", "contact"]:
            nav = nav.replace("{{NAV:%s}}" % key,
                              'class="active" aria-current="page"' if key == nav_key else "")

        body = (page_head
                + '<body class="page-%s%s">\n' % (out_rel.replace("/", "-").replace(".html", ""), " admin" if is_admin else "")
                + nav
                + content
                + footer.replace("{{ROOT}}", root_prefix)
                + script_block(out_rel, root_prefix, js_v)
                  + '</body>\n</html>\n')
        no_float = is_admin or out_rel == "update-password.html"
        body = body.replace('{{WA_FLOAT}}', '' if no_float else WA_FLOAT.format(wa_link=WA_LINK))
        # Single-source the WhatsApp destination everywhere it appears verbatim
        body = body.replace('201012452636', WHATSAPP_NUMBER)
        body = bake_arabic(body, ar_dict)
        body = body.replace("{{CSP}}", csp_meta(body))
        out_path.write_text(body, encoding="utf-8")
        print("built", out_path.relative_to(DIST))

    print("\nDone. Static site written to", DIST)

    # Pause resilience: export the published catalogue (+ public settings) to a
    # static JSON snapshot the public site falls back to when the database is
    # unavailable. Export to a temp file and only replace the snapshot on
    # success; otherwise restore the previous one so an offline build never
    # ships without a snapshot.
    import subprocess
    tmp_snapshot = DIST / "catalog-snapshot.json.tmp"
    ok = False
    try:
        result = subprocess.run(
            [sys.executable, str(ROOT / "tools" / "export_snapshot.py"), str(tmp_snapshot)],
            cwd=str(ROOT), check=False, capture_output=True, text=True, timeout=90,
        )
        ok = result.returncode == 0 and tmp_snapshot.exists()
        if ok:
            tmp_snapshot.replace(snapshot_path)
            print(result.stdout.strip())
        else:
            last = (result.stderr.strip().splitlines() or ["unknown error"])[-1]
            print("note: snapshot export failed (%s)" % last)
    except Exception as exc:
        print("note: snapshot export failed (%s)" % exc)
    if tmp_snapshot.exists():
        tmp_snapshot.unlink()
    if not ok:
        if previous_snapshot is not None:
            snapshot_path.write_bytes(previous_snapshot)
            print("note: kept the previous catalog-snapshot.json")
        else:
            print("WARNING: no catalog-snapshot.json — the site has no fallback if the database is down")

    return 0

if __name__ == "__main__":
    sys.exit(main())
