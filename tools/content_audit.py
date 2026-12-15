#!/usr/bin/env python3
"""Phase 1 content audit: every public sentence (EN + AR) with a verdict.

    python3 tools/content_audit.py > docs/phase1/content-audit.md

Verdicts: keep · rewrite · remove · owner-fact (needs a fact only the owner can confirm).
Keys not listed in VERDICTS are interface labels judged "keep".
"""
import glob
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent

# key -> (verdict, note). Phase = where the change lands in the development plan.
VERDICTS = {
    "about.categoryLine": ("remove", "Reads like internal metadata. Phase 3."),
    "about.story2": ("keep", "True of the site as built."),
    "about.value1": ("rewrite", "Slogan used as a 'value'; replace with an owner fact (D-05). Phase 3."),
    "about.value1Sub": ("owner-fact", "Claims fabric, cut and finish are checked before publication. Is that the owner's process?"),
    "about.value2": ("keep", ""),
    "about.value2Sub": ("keep", "Style description, not a fact claim."),
    "about.value3Sub": ("keep", ""),
    "about.value4": ("remove", "Language is not a value of the house. Phase 3 (D-05: hide sections without facts)."),
    "about.value4Sub": ("remove", "As above."),
    "about.valuesTitle": ("rewrite", "Becomes 'How we work with traders' once the owner describes it (D-05). Phase 3."),
    "audience.shopsSub": ("keep", "Asks, does not promise minimums."),
    "collections.lead": ("keep", ""),
    "contact.lead": ("keep", ""),
    "cta.bandText": ("keep", ""),
    "cta.point3": ("remove", "Not a trade benefit. Phase 3."),
    "designs.html": ("remove", "Not a translation key (an href picked up by the scan)."),
    "empty.collectionsText": ("rewrite", "Collections become season chapters; text for 'no season published'. Phase 3."),
    "empty.collectionsTitle": ("rewrite", "As above."),
    "empty.designsText": ("rewrite", "Defensive ('never before'); one calm line + WhatsApp. Phase 4."),
    "empty.designsTitle": ("keep", "Only shown when the catalogue really is empty (4A)."),
    "features.langs": ("remove", "Not a trade benefit. Phase 3."),
    "features.langsSub": ("remove", ""),
    "features.quality": ("keep", "'Made in Egypt' — recorded in the brief."),
    "features.qualitySub": ("keep", "Recorded in the brief."),
    "footer.admin": ("remove", "D-10: no public admin link. Phase 6."),
    "footer.langs": ("remove", "Not needed in the footer."),
    "footer.slogan2": ("keep", "Owner's slogan (brief)."),
    "form.note": ("keep", "True and useful."),
    "hero.imageNote": ("remove", "Disappears once a genuine campaign photo exists (D-04). Phase 3."),
    "hero.scroll": ("remove", "Scroll cue not needed on phones. Phase 3."),
    "hero.sub": ("keep", "Owner's slogan + recorded facts."),
    "hero.title": ("keep", "Owner's slogan (brief)."),
    "home.collectionsText": ("rewrite", "Talks about 'collections' that do not exist; season chapters instead. Phase 3."),
    "home.collectionsTitle": ("rewrite", "As above."),
    "home.featuredKicker": ("rewrite", "'Curated selection' with two designs; plain 'Designs'. Phase 3."),
    "home.seasonTitle": ("keep", ""),
    "price.retail": ("remove", "Wholesale only; no retail price exists. Phase 4."),
    "product.retail": ("remove", "As above."),
    "product.collection": ("remove", "No collection data; season replaces it. Phase 4."),
    "catalog.collection": ("remove", "No collection data. Phase 4 (filters only above 8 designs)."),
    "catalog.allCollections": ("remove", "As above."),
    "catalog.featured": ("remove", "No 'featured' flag in the data. Phase 4."),
    "catalog.sortFeatured": ("rewrite", "'Featured first' → 'Newest first' / owner order. Phase 4."),
    "product.offerInstead": ("remove", "D-07: plain bundle line, no strike-through. Phase 4."),
    "product.offerSave": ("remove", "D-07. Phase 4."),
    "product.offerLine": ("rewrite", "D-07: '4 pieces · EGP 4,200 · EGP 1,050 each'. Phase 4."),
    "product.offerTitle": ("rewrite", "D-07: 'Trade bundle'. Phase 4."),
    "product.offerNote": ("keep", ""),
    "product.templateText": ("remove", "Internal wording. A design page without ?id should send visitors to All Designs. Phase 4."),
    "product.templateTitle": ("remove", "As above."),
    "product.notFoundText": ("keep", ""),
    "season.summerEmptyText": ("rewrite", "Says 'Both published designs' — wrong as soon as a third design exists. Phase 3."),
    "season.winterEmptyText": ("keep", ""),
    "season.summerText": ("rewrite", "A palette note, not a sales line; owner line per season (site_settings). Phase 3."),
    "season.winterText": ("rewrite", "As above. Arabic uses 'تاوبي' (taupe) — unusual word."),
    "step3Sub": ("keep", "Promises nothing invented."),
    "wa.absentNote": ("keep", "Only shown if the owner empties the WhatsApp number."),
    "wholesale.lead": ("keep", ""),
    "wholesale.notText": ("rewrite", "Defensive box → one calm line. Phase 3."),
    "wholesale.notTitle": ("remove", "As above."),
    "wholesale.title": ("keep", ""),
    "preview.banner": ("keep", "Owner-only screen."),
}


def parse(block):
    return {m.group(1): re.sub(r"\\(.)", r"\1", m.group(2))
            for m in re.finditer(r"^\s*'([^']+)':\s*'((?:[^'\\]|\\.)*)',?\s*$", block, re.M)}


def main():
    src = (ROOT / "assets/js/i18n.js").read_text(encoding="utf-8")
    en_b = src[src.index("\n    en: {"):]
    en = parse(en_b[:en_b.index("\n    },")])
    ar_b = src[src.index("\n    ar: {"):]
    ar = parse(ar_b[:ar_b.index("\n  };")])

    used = set()
    public = [f for f in glob.glob(str(ROOT / "pages/*.html")) if "admin" not in f]
    public += [str(ROOT / "partials/header.html"), str(ROOT / "partials/footer.html")]
    for f in public:
        used |= set(re.findall(r'data-i18n(?:-html|-placeholder|-aria)?="([^"]+)"', open(f, encoding="utf-8").read()))
    for f in ["main.js", "catalog.js", "preview.js"]:
        t = (ROOT / "assets/js" / f).read_text(encoding="utf-8")
        used |= {k for k in re.findall(r"'([a-z0-9]+(?:\.[A-Za-z0-9]+)+)'", t) if k in en}
    keys = sorted(k for k in used if k in en and not k.startswith("admin."))

    counts = {}
    rows = []
    for k in keys:
        verdict, note = VERDICTS.get(k, ("keep", ""))
        counts[verdict] = counts.get(verdict, 0) + 1
        cell = lambda s: s.replace("|", "\\|").replace("\n", " ")
        rows.append("| `%s` | %s | %s | **%s** | %s |" % (k, cell(en[k]), cell(ar.get(k, "—")), verdict, cell(note)))

    print("# Content audit — public site (Phase 1)\n")
    print("Generated by `tools/content_audit.py` from `assets/js/i18n.js` (keys used on public pages only).")
    print("Verdicts: **keep** · **rewrite** · **remove** · **owner-fact** (only the owner can confirm). "
          "The phase named in a note is where the change lands; Phase 1 changes no copy.\n")
    print("Totals: " + " · ".join("%s %d" % (v, counts.get(v, 0)) for v in ["keep", "rewrite", "remove", "owner-fact"]) + "\n")

    snap = json.loads((ROOT / "dist/catalog-snapshot.json").read_text(encoding="utf-8"))
    print("## Text stored in the database (shown on design pages)\n")
    print("| Design | Field | EN | AR | Verdict | Note |\n|---|---|---|---|---|---|")
    for p in snap["products"]:
        d = p["model_number"]
        print("| %s | description | %s | %s | **owner-fact** | D-06: fabric names (\"%s\") not confirmed → replace with a neutral line until confirmed. Arabic reads machine-translated. Needs a live DB edit. |"
              % (d, p["description_en"], p["description_ar"], "leather-look" if d == "2001" else "digital-print crêpe"))
        print("| %s | minimum_order_note | %s | %s | **remove** | D-06: 'flexible minimum' not confirmed; no public page shows it since 2026-12-13, but it is still stored. |"
              % (d, p["minimum_order_note_en"], p["minimum_order_note_ar"]))
        for v in p["product_variants"]:
            if v["color_name_ar"] == v["color_name_en"]:
                print("| %s | colour name | %s | %s | **owner-fact** | No Arabic name. Which name does the owner use? |" % (d, v["color_name_en"], v["color_name_ar"]))
    print("| — | default_language | en | — | **superseded** | D-09: Arabic default is now in code; the stored value is ignored (row unchanged). |\n")

    print("## Interface text (i18n.js)\n")
    print("| Key | EN | AR | Verdict | Note |\n|---|---|---|---|---|")
    print("\n".join(rows))


if __name__ == "__main__":
    main()
