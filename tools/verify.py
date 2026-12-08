#!/usr/bin/env python3
"""LINDA FASHION — end-to-end verification (Phase 3).

Usage:
  python3 tools/verify.py [base_url]     # default http://localhost:8080

Runs headless Chromium against the local static server. Uses the real
Supabase project for read-only public checks; never signs in with any
credentials and never writes data.
"""
import sys
import time
from playwright.sync_api import sync_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080").rstrip("/")
FAIL = []
OK = []

def check(name, cond, extra=""):
    (OK if cond else FAIL).append(name)
    print(("  PASS " if cond else "  FAIL ") + name + ((" — " + extra) if extra else ""))

def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch()

        def new_page(reduced=False):
            ctx = browser.new_context(reduced_motion="reduce" if reduced else "no-preference",
                                      locale="en", viewport={"width": 1280, "height": 900})
            page = ctx.new_page()
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            return ctx, page, errors

        # ---------- public home ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/index.html", wait_until="load")
        page.wait_for_selector("#featured-grid .product-card", timeout=15000)
        cards = page.locator("#featured-grid .product-card")
        check("home renders published designs", cards.count() == 2, str(cards.count()))
        wa_links = page.locator('a[href^="https://wa.me/201012452636"]').count()
        check("whatsapp links present and settings-driven", wa_links >= 1, str(wa_links) + " links")
        check("no console/page errors on home", not errors, "; ".join(errors[:3]))
        ctx.close()

        # ---------- designs page: rotation, dots, swatches ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/designs.html", wait_until="load")
        page.wait_for_selector("#designs-grid .product-card", timeout=15000)
        check("designs renders both models", page.locator("#designs-grid .product-card").count() == 2)
        first_card = page.locator("#designs-grid .product-card").first
        dots = first_card.locator(".card-dot")
        check("dots match slides (2001: 4 colors)", dots.count() == 4, str(dots.count()))
        active_before = first_card.locator(".card-slide.is-active").get_attribute("data-color")
        time.sleep(4.2)
        active_after = first_card.locator(".card-slide.is-active").get_attribute("data-color")
        check("auto-rotation advances (3–4 s)", active_before != active_after, f"{active_before} -> {active_after}")
        # clicking a dot pauses + jumps
        dots.nth(0).click()
        active_clicked = first_card.locator(".card-slide.is-active").get_attribute("data-color")
        check("dot jumps to slide", active_clicked == first_card.locator(".card-slide").nth(0).get_attribute("data-color"))
        # swatch state
        sw = first_card.locator(".card-swatch").nth(1)
        sw.click()
        check("swatch select works", sw.get_attribute("aria-pressed") == "true")
        check("no console/page errors on designs", not errors, "; ".join(errors[:3]))
        ctx.close()

        # ---------- reduced motion ----------
        ctx, page, errors = new_page(reduced=True)
        page.goto(BASE + "/designs.html", wait_until="load")
        page.wait_for_selector("#designs-grid .product-card", timeout=15000)
        fc = page.locator("#designs-grid .product-card").first
        before = fc.locator(".card-slide.is-active").get_attribute("data-color")
        time.sleep(4.2)
        after = fc.locator(".card-slide.is-active").get_attribute("data-color")
        check("reduced motion disables rotation", before == after)
        ctx.close()

        # ---------- product page (2001) ----------
        ctx, page, errors = new_page()
        resp = page.goto(BASE + "/product.html?id=model-2001", wait_until="load")
        page.wait_for_timeout(1500)
        check("product page loads", resp.ok)
        check("not-found hidden for published design", page.locator("#product-notfound").is_hidden())
        inquiry = page.locator("#pd-inquiry")
        href = inquiry.get_attribute("href") or ""
        check("inquiry link is settings-driven wa.me with prefill", href.startswith("https://wa.me/201012452636?text="), href[:60])
        check("inquiry href is URL-encoded", "%20" in href or "+" in href)
        check("no console/page errors on product", not errors, "; ".join(errors[:3]))
        ctx.close()

        # ---------- unknown design id ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/product.html?id=model-9999", wait_until="load")
        page.wait_for_timeout(1500)
        check("unknown id shows not-found panel", page.locator("#product-notfound").is_visible())
        ctx.close()

        # ---------- admin guard ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/admin/dashboard.html", wait_until="load")
        page.wait_for_url("**/admin/index.html**", timeout=10000)
        check("unauthenticated dashboard redirects to sign-in", "admin/index.html" in page.url)
        ctx.close()

        # ---------- admin sign-in: wrong credentials (real API) ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/admin/index.html", wait_until="load")
        page.fill("#adm-email", "nobody@example.com")
        page.fill("#adm-password", "wrong-password-123")
        page.click("#login-submit")
        msg = page.locator("#login-msg")
        page.wait_for_selector("#login-msg:not([hidden])", timeout=15000)
        check("wrong password shows error", "incorrect" in (msg.inner_text() or "").lower() or "could not" in (msg.inner_text() or "").lower(), (msg.inner_text() or "")[:60])
        check("sign-up form does not exist", page.locator("#signup-form, [data-signup]").count() == 0)
        ctx.close()

        # ---------- update-password without token ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/update-password.html", wait_until="load")
        page.wait_for_selector("#reset-msg:not([hidden])", timeout=15000)
        check("reset link without token explains invalid link", page.locator("#reset-form").is_hidden())
        ctx.close()

        # ---------- robots + noindex ----------
        ctx, page, errors = new_page()
        resp = page.goto(BASE + "/robots.txt", wait_until="load")
        body = page.inner_text("body")
        check("robots.txt served and disallows /admin/", "Disallow: /admin/" in body)
        page.goto(BASE + "/admin/index.html", wait_until="load")
        robots_meta = page.locator('meta[name="robots"]').get_attribute("content")
        check("admin pages noindex", robots_meta == "noindex,nofollow", str(robots_meta))
        page.goto(BASE + "/index.html", wait_until="load")
        robots_meta = page.locator('meta[name="robots"]').get_attribute("content")
        check("public pages indexable", robots_meta == "index,follow", str(robots_meta))
        ctx.close()


        # ---------- WhatsApp hidden when settings empty (mocked GET only) ----------
        ctx, page, errors = new_page()
        def mock_empty_settings(route):
            url = route.request.url
            if "site_settings" in url:
                route.fulfill(status=200, content_type="application/json",
                              body='[{"key":"whatsapp_number","value":""},{"key":"whatsapp_link","value":""}]')
            else:
                route.continue_()
        page.route("**/rest/v1/site_settings**", mock_empty_settings)
        page.goto(BASE + "/contact.html", wait_until="load")
        page.wait_for_timeout(1200)
        visible_wa = page.locator('[data-wa-hide]:visible').count()
        absent = page.locator('.wa-absent:visible').count()
        check("empty settings hide every WhatsApp button", visible_wa == 0, str(visible_wa))
        check("empty settings show the neutral note", absent >= 1, str(absent))
        ctx.close()


        # ---------- other admin pages also bounce anonymous visitors ----------
        for path in ["/admin/product-editor.html", "/admin/settings.html"]:
            ctx, page, errors = new_page()
            page.goto(BASE + path, wait_until="load")
            page.wait_for_url("**/admin/index.html**", timeout=10000)
            check(f"anonymous {path.split('/')[-1]} redirects to sign-in", "admin/index.html" in page.url)
            ctx.close()

        # ---------- preview URL without a session bounces too ----------
        ctx, page, errors = new_page()
        page.goto(BASE + "/product.html?preview=model-2001&lf_preview=1", wait_until="load")
        page.wait_for_url("**/admin/index.html**", timeout=15000)
        check("preview without admin bounces to sign-in", "admin/index.html" in page.url)
        ctx.close()

        browser.close()

    print()
    print(f"PASSED {len(OK)} · FAILED {len(FAIL)}")
    if FAIL:
        print("Failing:", ", ".join(FAIL))
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
