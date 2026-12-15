# Phase 1 — UX architecture (2026-12-14)

Development plan §8 + Phase 1 table. Documents only, except D-09 (owner asked to implement it now).
Status: **awaiting owner approval** (brief gate) before Phase 2.

Contents: 1 Journeys · 2 Information architecture · 3 Language and URLs (D-09) · 4 Page order (wireframes) ·
5 States inventory · 6 Decisions · 7 Owner facts still needed · 8 Task test.

Files: `content-audit.md` (every public sentence, AR + EN, with a verdict) · `wireframes.html` + `wireframes/*.png`
(mobile 390 and desktop 1440, Arabic labels, schematic: order and proportion only).

---

## 1. Journeys

**A. New buyer on a phone** (the main one): sees a WhatsApp link or a shared design link → lands on Home or a
design page → wants to know *what, which colours, what price, how to order* → sends one WhatsApp message.

| Step | Today | Proposed |
|---|---|---|
| First screen | AI brand image + disclaimer line; no design visible | One genuine photo + one action “View the Winter edit” (genuine design photo until a campaign photo exists) |
| Find designs | Menu → All Designs, or scroll past 4 sections | Two large featured designs right under the hero |
| Read a design | Name hidden under the sticky bar on first view; price in a spec list | Name + price directly under the gallery; colours named |
| Bundle | Styled as a discount (strike-through, “Save”) | Plain trade line: “4 pieces · 4,200 · 1,050 each” (D-07) |
| Ask | “Ask about this model” → WhatsApp with code + colour + language | Same (already built); also a guided inquiry for several designs |

**B. Returning trader — new season:** Home → season chapter (Winter / Summer) → designs of that season → ask.
Winter is reachable in ≤ 2 taps from Home; Summer is not shown until a Summer design is published.

**C. Trader with several designs** (wholesale page): pick designs + colours from photos → optional quantities as
free text → name, city, buyer type → review → open WhatsApp. Nothing is stored; works with the database down.

---

## 2. Information architecture

```
Home (the House Edit)
├── Collections ── Winter chapter ── (Summer chapter, hidden while empty)
├── All Designs ── Design page (?id=model-2001 …) ── Guided inquiry → WhatsApp
├── Wholesale (how to order + guided inquiry)
├── About (owner-confirmed facts only)
└── Contact (WhatsApp first)
Admin: bookmark only — no public link (D-10). No cart · no checkout · no visitor accounts.
```

Header (Arabic order, right to left): LF · المجموعات · كل التصاميم · الجملة · عن الدار · تواصل · العربية / English.
Today the header also has “Home” and a large EN | عربي pill; the logo already returns Home.

What changes vs today: “Collections” stops grouping by an empty `collection` field and becomes season chapters;
a season campaign photo and line come from `site_settings` keys the owner edits (no schema change).

---

## 3. Language and URLs — D-09

**Implemented now (commits `a67bbf2`, `472e859`, `50f0521`, `ada0c87`):**
- Arabic is the default for every first-time visitor; a visitor who presses English keeps English (saved choice).
- Western digits in both languages: “1,100 ج.م.”, “4 قطع”, “1 / 5”. Codes and prices read the same everywhere.
- The build writes the Arabic text into the HTML, so a slow phone no longer shows English for ~2 s before the
  translation (measured: first paint English until 5.3 s on a throttled run → Arabic from the first paint).
- `site_settings.default_language` (stored as `en`) is no longer applied: it flipped the page to English after the
  first paint. Its admin field was removed. **The database row was not changed.**
- Tests: `tests/e2e/language.test.js` (Arabic first visit with the DB down and up, saved English, switch saves),
  unit tests for Western digits. Full suite 29/29 + unit 7/7.

**Proposed for Phase 7 (pre-rendering), not now:** separate `/ar/` and `/en/` URLs with `hreflang` and
`x-default`, the language switch mapping page to page. It belongs with pre-rendered design pages because both
change `tools/build.py` output and every URL; doing it now would change the test-copy links twice.
Until then: one URL per page, Arabic by default. Side effect: a visitor who chose English sees Arabic text for a
moment on a slow connection before the switch (the mirror of the old problem, now for the minority).

---

## 4. Page order (see `wireframes/`)

| Page | Phone order | Desktop | Key acceptance (plan §8) |
|---|---|---|---|
| Home `home-m/d` | hero photo · title + 1 line + 1 action · house intro (owner text) · 2 large designs · Winter chapter · 3 steps · inquiry action · footer | split hero 40/60 · 2 designs + “why trade with Linda” (facts only) · chapters side by side | first view at 390×844 shows a genuine design and one action |
| Season chapter `chapter-m/d` | campaign photo · “Winter 2026” · 1 line · large cards · “All Winter designs” | photo 60 % + text · 2-up cards | Winter ≤ 2 taps from Home; empty Summer not rendered |
| All Designs `catalogue-m/d`, `sheet-m` | short header (no photo) · season chips · Filter (n) / Sort → bottom sheet · cards | 3 columns · URL keeps season + filters | search/filters only above 8 designs; CLS ≤ 0.05 |
| Design page `design-m/d` | back link + code · gallery (reserved 4:5) · thumbnails · name + price · named swatches · bundle line · confirmed details · detail photo · same-season designs · sticky ask bar | thumbnails · main image · sticky info column | name and price visible at 390×844 without scrolling |
| Guided inquiry `inquiry-m/d` | 4 steps on one page → open WhatsApp | steps + live message preview | message ≤ 1,000 chars, both languages, works with DB down |

About and Contact keep their structure; About shows only sections with owner-confirmed facts (D-05).

---

## 5. States inventory

✔ = built and tested (Phase 4A / D-09) · ◐ = built, wording or design changes later · ○ = to build (phase in brackets)

| State | Home | Collections | All Designs | Design page | Wholesale / Contact |
|---|---|---|---|---|---|
| Loading (nothing yet) | ✔ no empty boxes | ✔ no empty box | ✔ skeleton cards | ✔ name skeleton, photo space reserved | — (no data needed) |
| Snapshot shown, live pending | ✔ | ✔ | ✔ | ✔ | — |
| Live data arrives later | ✔ quiet refresh | ✔ | ✔ (CLS ≤ 0.05 tested) | ✔ refills if changed | — |
| Both sources fail | ✔ featured section hidden; no empty text | ✔ no “no collections” | ✔ error + Try again + WhatsApp | ✔ error (not “not found”) | ✔ WhatsApp still works (build number) |
| Catalogue truly empty | ◐ shows empty boxes → House Edit + WhatsApp invitation (Phase 3) | ◐ (Phase 3) | ✔ honest empty state | — | — |
| Season empty | ✔ Summer card hidden | ○ chapter hidden (Phase 3) | ✔ chip hidden; season-empty message if linked | — | — |
| No filter results | — | — | ✔ “No designs match” ○ + reset button (Phase 4) | — | — |
| Unknown design id | — | — | — | ✔ not found + back link | — |
| Page without `?id` | — | — | — | ◐ “live template” banner → send to All Designs (Phase 4) | — |
| Pending view (no real photo) | — | — | ✔ hidden | ✔ hidden ○ “Back view coming soon” tile (Phase 4, D-02) | — |
| Photo fails to load | ✔ “Photo unavailable” panel | ✔ | ✔ | ✔ | — |
| WhatsApp number emptied by owner | ✔ all WhatsApp hidden + note | ✔ | ✔ | ✔ | ✔ |
| No JavaScript | ✔ WhatsApp line, no false empty text | ✔ | ✔ | ◐ empty template (pre-rendered pages, Phase 7) | ✔ form needs JS; WhatsApp link works |
| Language | ✔ Arabic default, saved choice, Western digits | ✔ | ✔ | ✔ | ✔ |

---

## 6. Decisions (from `docs/owner-decisions-2026-12-14.md`)

| ID | Status after Phase 1 |
|---|---|
| D-05 About facts | Applied in the wireframes: sections without confirmed facts are omitted. Copy changes in Phase 3. |
| D-06 Descriptions / minimums | Site copy done (13 Dec). **Still in the database:** both descriptions name fabrics, and `minimum_order_note` says “flexible”. Proposal in §7. |
| D-09 Language / digits | **Done** (Arabic default, Western digits). `/ar/` + `/en/` URLs planned for Phase 7. |
| D-02 Back views | Wireframes show “Back view coming soon”; marking images pending is a live DB change (Phase 4, after approval). |
| D-07 Bundle | Wireframes use the plain line with per-piece price. |
| D-10 Admin link | Wireframes show the footer without it (Phase 6). |

---

## 7. Owner facts still needed (asked one at a time; defaults in brackets)

1. **Design descriptions (D-06).** Replace the stored text with a neutral line until the fabric is confirmed
   [default: EN “Floor-length A-line abaya.” / AR “عباية بقصة واسعة بطول كامل.”]; clear `minimum_order_note`
   [default: empty]. Either the owner edits both designs in the admin, or I do it after approval (CSV backup exists).
2. Arabic name for colour “Original” of Model 2001 [default: «الأصلي»].
3. About: two or three sentences in the owner's words — who, where, how you work with traders [default: section hidden].
4. Process claim “fabric, cut and finish are confirmed before publication” — true? [default: remove].
5. Season line for Winter 2026 (one sentence) and which photo leads the chapter [default: first design's photo].

---

## 8. Task test (plan: 3–5 traders, if the owner can arrange it)

Tasks: find Winter · find Model 2002 in Navy · send an inquiry. Record taps, hesitation, and the WhatsApp message
that arrived. **Not run** — it needs real traders; the wireframes are not user-tested.
