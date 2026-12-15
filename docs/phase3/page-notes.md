# Phase 3 — Page notes (2026-12-15)

Plan: `docs/Linda_Fashion_Development_Plan_v1.0_2026-12-14.pdf` §8, §13–14. One commit per page (rollback = revert it).
The owner approves each page on a phone and a computer.

| Commit | Item | What changed |
|---|---|---|
| `ac0a8aa` | Buttons (owner decision) | Primary = solid plum; `.btn-light` (ivory) on plum bands; gold only for details. `btn-gold` removed. |
| `e64bbed` | CS-17 | Header: 5 links, no Home link, text language switch "العربية / English" (44 px), condenses on scroll without changing height. Footer: no admin link (owner bookmarks `/admin/`, see owner guide). WhatsApp float: tucks away over the footer; never covers a control (tested 6 pages × 360/390/430 × AR/EN). Language switch keeps the reader's place. |
| `bdc279b` | CS-09 Home | Photo hero (Model 2001) with caption link, one plum CTA to the season chapter (follows Summer when Winter is empty), House Edit text, 2 featured designs + "why trade with us" facts, season cards, 3 steps, CTA band. Feature strip, teaser, scroll cue removed. |
| `2ba4e6e` | CS-10 Collections | Winter / Summer chapters with anchors (`#winter`, `#summer`), count, line, photo, designs, "all winter designs" link. Empty season hidden. Optional owner settings `season.<s>.title_ar/_en`, `line_ar/_en`, `image` in Admin → Settings (image restricted to site files or the public bucket). |
| `a06308f` | CS-11 Wholesale | Guided inquiry: pick designs and colours → quantities → name (required), city, buyer type → live message preview → WhatsApp. State in the URL (`?sel=`). Message ≤ 1000 characters (`LF.buildInquiry`, unit-tested). Design page links "several designs?" here with the design and colour. No float on this page. |
| `f7f0e11` | About + Contact | About: recorded facts only (category, audience, prices, languages) + how we work. Contact: WhatsApp card, link to the guided inquiry, short form (name required) through the same builder. No float on this page. |

## Owner copy checklist (needs sign-off, nothing invented but wording is mine)
- `hero.line`, `house.text` (House Edit), `why.1–4`, About facts (`about.fact*V`) and `about.story1`.
- Source of every fact: brief + owner decisions (Egyptian maker, Gulf abayas, wholesale traders/shop owners, EGP piece
  and bundle prices, AR/EN, WhatsApp only, no online payment).

## Still open
- Colour "Original" (Model 2001) has no Arabic name.
- DB descriptions still name fabrics; `minimum_order_note` still in the DB (D-06 question unanswered; DB not touched).
- The 6 season settings reach the snapshot only after a build with network access to Supabase.
- Old hero particles/parallax JS and `.hero`/`.feature-strip` CSS are now unused — clean up in Phase 5.

## Tests (run 2026-12-15, Supabase mocked)
- Unit 36/36. Browser 72/72 (`node --test --test-concurrency=1 tests/e2e/*.test.js`).
- Screenshots of every page at 390 and 1440, AR + EN: no sideways overflow.
- Real phone: not run.
