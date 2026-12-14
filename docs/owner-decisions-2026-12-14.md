# Owner decisions — 2026-12-14

Answers to the decision table in `docs/Linda_Fashion_Development_Plan_v1.0_2026-12-14.pdf` (§ "Decisions").
"Owner" = the owner chose it explicitly. "Default" = the owner accepted the plan's recommended default.

| ID | Decision | Answer | Source | Applied in |
|---|---|---|---|---|
| D-01 | Release line | Merge the Claude Code branch into `main` through a reviewed pull request; publish from `main` only. | Owner | Phase 0 (PR opened, not merged) |
| D-02 | Edited photos / undocumented back views | **C** — back views with no real photo become *pending* (hidden), never deleted; edited fronts labelled. | Owner | Phase 1 — live DB change, needs backup + approval first |
| D-03 | Host | Cloudflare Pages (free account). Account steps are given to the owner when Phase 6 starts. | Owner | Phase 6 |
| D-04 | Photography programme | Start in week 1, in parallel (genuine back views + detail photos, then one campaign photo per season). | Default | Phase 1 |
| D-05 | About-page facts | Hide sections that have no confirmed facts. | Default | Phase 3 |
| D-06 | Descriptions and minimum orders | Remove fabric wording and "flexible minimum order" until the owner confirms them. | Owner | Site copy: done 2026-12-13. Stored DB text (descriptions, `minimum_order_note`): Phase 1, needs backup + approval |
| D-07 | Bundle presentation | Plain line with the per-piece price. | Default | Phase 4 |
| D-08 | Free database pause | Accept the pause; rely on snapshot-first loading. | Default | Phase 4A (snapshot-first) / Phase 6 |
| D-09 | Language and digits | Arabic is the default language; digits are Western (0-9) in both languages. URL scheme follows the plan default (`/ar/` + `/en/`) unless the owner says otherwise. | Owner (language, digits) + Default (URLs) | Phase 1 |
| D-10 | Admin access | Remove the public footer admin link; keep the e-mail allowlist for now and document it. | Default | Phase 6 |

Analytics stays off and no domain is bought unless the owner asks (costs shown first).
