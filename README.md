# LINDA FASHION — GULF ABAYAS · Website (Phase 1)

**Timeless Elegance** · More Than Fashion, It's a Lifestyle.

An Egyptian manufacturer of modest Gulf-style abayas. Primary audience: wholesale traders and
retail shops. Secondary audience: individual customers. This is **not** an online store — there is
no cart, no checkout and no online payment by design. All inquiries go to WhatsApp.

Phase 1 delivers the **complete visual frontend** only: all public pages, Arabic + English (RTL/LTR),
responsive layouts, and five elegant **empty** image placeholders per design. **No backend, no
database, no authentication, no paid service is connected or activated.**

---

## Quick start (no build tools required)

The site is plain HTML + CSS + vanilla JavaScript. Nothing to install.

```bash
# Any static server works. Example with Python 3 (preinstalled on most machines):
cd dist
python3 -m http.server 8080
# then open http://localhost:8080
```

You can also open `dist/index.html` directly in a browser.

## Rebuilding the site after editing

`dist/` is generated from `pages/` + `partials/` + `assets/` by a stdlib-only Python script:

```bash
python3 tools/build.py
```

Re-run it after editing any file in `pages/`, `partials/` or `assets/`.

## Export / handover

The project is fully portable — nothing locks you to any platform:

```bash
# from the project root
zip -r linda-fashion-site.zip dist/        # the deployable static site
zip -r linda-fashion-source.zip . -x "dist/*"   # the source (pages, partials, assets, tools)
```

Upload `dist/` to any static host (e.g. Cloudflare Pages free tier, GitHub Pages free tier) or
serve it from your own machine. No domain is purchased and none is assumed anywhere.

## Project structure

```
linda-fashion/
├── pages/                  # page content (source of truth for page markup)
│   ├── home.html               collections.html        designs.html
│   ├── product.html            wholesale.html          about.html
│   ├── contact.html            404.html
│   └── admin-login.html        admin-dashboard.html    admin-product-editor.html   (concepts)
├── partials/               # shared chrome: head, header, footer, admin sidebar
├── assets/
│   ├── css/style.css       # design system (ivory/gold/plum · Alexandria + Cormorant Garamond, self-hosted)
│   ├── js/i18n.js          # EN/AR dictionaries + language switching (persisted in localStorage)
│   ├── js/catalog.js       # catalog data layer — INTENTIONALLY EMPTY in Phase 1
│   ├── js/main.js          # nav, filters, slot switcher, WhatsApp inquiry forms, admin concepts
│   ├── fonts/              # self-hosted variable fonts (OFL — no CDN dependency)
│   └── img/                # official logo assets (recreated from the owner's reference) + brand artwork (hero/arches — AI-generated, NOT product photos)
├── tools/build.py          # stdlib-only static site builder
├── dist/                   # generated static site — deploy this folder
└── README.md               # this file
```

## Brand identity & logo assets

The LINDA FASHION logo is recreated from the owner's official reference design (`IMG-20261121-WA0040.jpg`).
The reference image itself is **never** embedded in the site. Only the LF monogram and the
LINDA FASHION — GULF ABAYAS wordmark are used:

| Asset | File | Used for |
|---|---|---|
| Horizontal lockup (on ivory) | `assets/img/logo-horizontal-light.png` | Header (all breakpoints, replaces text wordmark) |
| Horizontal lockup (on deep plum) | `assets/img/logo-horizontal-dark.png` | Footer |
| LF monogram icon | `assets/img/logo-mark.png` | Mobile header, 404 / admin concept marks |
| Favicons (LF monogram on plum tile) | `assets/img/favicon-32.png` · `-180.png` · `-192.png` · `-512.png` | Browser tab / touch icons |

The logo is a small branding element in the chrome (header/footer) only — it never appears as a
page section or banner. Palette is unchanged: ivory · champagne gold · deep plum.

## Changing the WhatsApp destination

Until the owner confirms the final WhatsApp Business link, everything points at
`wa.me/201012452636` (the number supplied in the brief). To change it, edit **one** constant:

```python
# tools/build.py
WHATSAPP_NUMBER = "201012452636"   # ← edit here only
```

`python3 tools/build.py` then rewrites every wa.me link in the built site (floating button,
header, footer, contact/wholesale cards, inquiry CTA) and syncs the client-side number used by
the inquiry forms (`assets/js/catalog.js`). Nothing else needs to be edited.

## What Phase 1 includes

- **11 pages**: Home · Collections · All Designs (Gallery) · Product Details (live template) ·
  Wholesale · About Us · Contact Us · 404 · and the Admin concept (login / dashboard / design editor).
- **Bilingual EN + AR** with true RTL/LTR: layout direction, navigation, forms, typography
  (Alexandria for Arabic, Cormorant Garamond for English headings), persisted language choice.
- **Responsive**: mobile-first, fluid grids, hamburger navigation, stacked hero on small screens.
- **Five empty image slots per design** (Model Front · Model Back · Mannequin Front ·
  Mannequin Back · Isolated Product) — rendered as ivory gallery frames with subtle gold inner
  borders and refined line icons (no cart/shopping imagery), both on the Product Details page
  and inside the Admin design editor.
- **Honest empty states everywhere**: the catalog is empty until the factory publishes designs.
  No products, prices, codes, collections, reviews, certifications or contact details were invented.
  Marketing copy contains no unconfirmed quality or manufacturing claims.
- **WhatsApp inquiry flow** (+20 101 245 2636, the number supplied in the brief): buttons and the
  inquiry forms open `wa.me` with a pre-filled message (including the design code when available).
  Nothing is stored, no order is placed, no QR code is generated yet.
- **Admin concept** (clearly banner-labeled): login screen, dashboard with stat cards and empty
  designs table, and the design editor with all required fields (EN/AR names & descriptions,
  design code, collection, retail/wholesale EGP, availability, featured, Draft/Published) and the
  five upload slots (local preview only — nothing is uploaded or saved).

## What Phase 1 deliberately does NOT include

Backend · database · authentication · uploads · order submission · cart · checkout · payments ·
QR code · domain configuration · any paid service. The Supabase project connected to this
conversation was **not touched** — Phase 1 requires no connection.

## Data rules already enforced in the frontend

- A design is rendered publicly only when `status === 'published'`.
- A price is rendered only when it is a number **> 0**. Empty or zero prices are never shown.
- Missing images render the elegant empty slot — never stock photos, never generated garments.
- The admin concept pages are `noindex`, not linked from the public nav (footer "Factory Admin"
  link exists for the owner), and carry no credentials or secrets.

---

## External services — free-tier evaluation (nothing activated)

Phase 1 uses **zero** external services. Before any service is selected in Phase 3, this table
must be reviewed and approved. Limits are summarized from public documentation (November 2026)
and are **not** permanent guarantees — always verify before activating.

| Service | Purpose (Phase 3+) | Free-tier limits (typical) | What can trigger charges | Can it be avoided? |
|---|---|---|---|---|
| **Supabase (Free)** | Postgres database, Auth, Storage for the five product images | ~500 MB database · ~1 GB storage · ~5 GB egress/month · 50k monthly active users (auth) · **project pauses after ~1 week of inactivity** | Exceeding storage/egress; upgrading to Pro if the free tier is outgrown; paid add-ons | Yes — upgrade only with explicit approval; keep catalog small (compressed 4:5 images); consider reactivation schedule |
| **Cloudflare Pages (Free)** | Static hosting of `dist/` | Unlimited static requests/bandwidth · 500 builds/month · 100 custom domains | None for static sites in practice; paid plan only for advanced features/SLA | Yes — GitHub Pages (free) is an equally valid alternative |
| **GitHub (Free)** | Source control | Unlimited public/private repos; free Actions minutes (2,000 min/month) | Paid for larger runners/org features | Yes — not required to operate the site |
| **Google Fonts (OFL)** | — | Not used at runtime; fonts are **self-hosted** in `assets/fonts/` | — | n/a |
| **WhatsApp `wa.me` link** | Inquiry deep-links | Free; no API, no message fees | WhatsApp Business **API** (paid per conversation) if ever adopted | Yes — stay on `wa.me`; revisit only in Phase 5 with owner approval |
| **QR code** | To be generated in Phase 5 | Free to generate locally | Paid QR SaaS — unnecessary | Yes — generate locally after final domain + link confirmed |
| **Domain (e.g. lindafashion.com)** | Not purchased | — | Annual registration fee (~US$10–15/yr) — **requires owner approval; not assumed anywhere** | Yes — deploy first to free subdomains; buy domain only when instructed |
| **Email service** | Notifications (optional, Phase 3+) | e.g. Resend free tier ~3,000 emails/month | Exceeding free quota | Yes — skip email; WhatsApp covers inquiries |

**No payment card is required for any of the above on the free tiers.** If a limit is reached,
the correct action is to stop and ask the owner — never to auto-upgrade.

---

## Security & privacy notes

- No secrets, keys or passwords exist in this codebase.
- Admin authorization will be enforced at the database level (Row Level Security) in Phase 3 —
  never merely by hiding admin buttons.
- Uploads (Phase 3) must be restricted to JPEG/PNG/WebP, reasonable size limits, and validated
  server-side. The Phase 1 dropzones only preview files locally in the browser.
- Admin concept pages ship `noindex, nofollow`.

## Confirmed facts used (and nothing else)

Brand: LINDA FASHION — GULF ABAYAS · "Timeless Elegance" · "More Than Fashion, It's a Lifestyle."
Business: Egyptian manufacturer, modest Gulf-style abayas · Wholesale + retail · Languages: AR + EN ·
Currency: EGP · WhatsApp: **+20 101 245 2636** (as supplied in the brief; the *final official*
WhatsApp Business link and the domain are pending owner confirmation — see Phase 5).

Intentionally absent until confirmed by the owner: address, email, founding year/story,
certifications, export markets, capacity, reviews/testimonials/ratings — and the QR code.

## Known placeholders awaiting the owner

1. Official WhatsApp Business link (final) — Phase 5.
2. Domain purchase & configuration — Phase 5 (not purchased, not assumed).
3. Product catalog content (names, codes, photos, prices, publication) — Phase 4.
4. Factory address / email / legal details — when confirmed.
5. Backend + authentication + storage (Supabase Free evaluation) — Phase 3, after approval.

## License

Site code: © LINDA FASHION — all rights reserved. Fonts: Alexandria & Cormorant Garamond — SIL Open
Font License. Generated brand artwork (hero/arches): commissioned for this project; all garment
photography must come from the owner's original photographs — AI-generated garment imagery is
never used as product photography.
