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
    "styleguide.html":      ("styleguide.html",       "Style guide | LINDA FASHION", "Internal style guide (not indexed).", "", ""),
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

# Official WhatsApp glyph (speech bubble with the handset inside), one source for every
# button: pages write {{WA_ICON:<px>}} and the build expands it. Colour comes from the
# button (fill: currentColor). Path: Simple Icons "whatsapp" (CC0).
WA_ICON_PATH = ("M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164"
                "-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297"
                "-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52"
                "-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074"
                "-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487"
                ".709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248"
                "-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214"
                "-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122"
                " 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815"
                " 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882"
                " 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z")


def wa_icons(html: str) -> str:
    return re.sub(r"\{\{WA_ICON:(\d+)\}\}", lambda m: (
        '<svg class="wa-icon" viewBox="0 0 24 24" width="%s" height="%s" aria-hidden="true" focusable="false">'
        '<path fill="currentColor" d="%s"/></svg>' % (m.group(1), m.group(1), WA_ICON_PATH)), html)


WA_FLOAT = """<a class="wa-float" href="{wa_link}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp" data-i18n-aria="common.chatWhatsApp">
  {{{{WA_ICON:20}}}}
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
    html = re.sub(r'<\w+\b[^>]*\sdata-i18n-alt="[^"]+"[^>]*>', tag_attr("alt", "data-i18n-alt"), html)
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
                     .replace("{{ROBOTS}}", '<meta name="robots" content="noindex,nofollow">' if (is_admin or out_rel == "styleguide.html") else '<meta name="robots" content="index,follow">')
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
        # wholesale.html and contact.html are themselves the WhatsApp inquiry (own send button + number):
        # a float there only covers the form
        no_float = is_admin or out_rel in ("update-password.html", "wholesale.html", "contact.html")
        body = body.replace('{{WA_FLOAT}}', '' if no_float else WA_FLOAT.format(wa_link=WA_LINK))
        # Single-source the WhatsApp destination everywhere it appears verbatim
        body = body.replace('201012452636', WHATSAPP_NUMBER)
        body = bake_arabic(body, ar_dict)
        body = wa_icons(body)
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
