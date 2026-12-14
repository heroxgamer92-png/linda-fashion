# Baseline — 2026-12-14 (before Phase 4A)

Recorded at commit `e898c29` + the Phase 0 test suite, before any redesign work.
Re-run with `node tests/baseline.js <dir>` and `node --test --test-concurrency=1 tests/e2e/*.test.js`.

## Deployment map (as it is today)
| Piece | Where | Notes |
|---|---|---|
| Source + built site | GitHub `heroxgamer92-png/linda-fashion`, branch `claude/youthful-allen-bpnmx4` | `main` is behind; D-01 → merge through a PR, publish from `main` |
| Public preview | GitHub Pages from the branch root → site at `/linda-fashion/dist/` | Not a release; owner to confirm the Pages source setting |
| Data | Supabase free plan, project `kwadbcyzpcmpkisophkg` (eu-central-1), anon key + RLS | Not reachable from this cloud session (network Limited) — every test mocks it |
| Fallback data | `dist/catalog-snapshot.json` (2 designs + public settings) | Refreshed only by a manual build with network access |
| Release host | none yet | D-03: Cloudflare Pages, Phase 6 |

## Scenario results (`scenario-results.txt`)
24 browser tests: **16 pass, 8 fail.** All 8 failures are the catalogue-loading problems the plan names (C1–C4):

| Scenario | Result | What happened |
|---|---|---|
| Healthy DB | FAIL | "Coming Soon" flashes before the cards (~100 ms) |
| DB fails fast | FAIL | Same flash, then snapshot cards |
| DB hangs | FAIL | Error shown at 6 s, cards only at ~8 s |
| DB + snapshot both fail | FAIL | "Coming Soon" shown before the error |
| Genuinely empty | pass | |
| Live newer than snapshot | FAIL | Nothing until live answers (3 s); snapshot never shown first |
| Home/collections, DB hangs | FAIL | Empty blocks shown for ~8 s |
| Design page, DB hangs | FAIL | "LINDA FASHION" placeholder for ~8 s |
| No JavaScript | FAIL | "Coming Soon" text visible |
| Smoke 10 routes × AR/EN × 5 widths | pass (10/10) | |
| WhatsApp links | pass (5/5) | |

## Lab numbers (`lab.json`) — lab only, not field data
390×844 mobile, 150 ms RTT, 1.6 Mbit/s, CPU ×4, cache off, Arabic.

| Page | DB | LCP ms | CLS | Cards visible ms | Transfer KB |
|---|---|---|---|---|---|
| Home | abort | 4596 | 0.082 | 5704 | 955 |
| Home | hang | 4580 | 0.082 | 13711 | 932 |
| Designs | abort | 5396 | 0 | 5606 | 1009 |
| Designs | hang | 5396 | 0 | 13646 | 1009 |
| Design 2002 | abort | 7496 | 0.636 | – | 1196 |
| Design 2002 | hang | 2500* | 0.636 | – | 733 |

\* the largest paint is the placeholder; the design never appeared within 10 s.
Targets from the plan: LCP ≤ 2.5 s, CLS ≤ 0.1, first view ≤ 600 KB — none met on these paths yet.

## Screenshots
`screenshots/` — home, designs, design 2002 × AR/EN × 360/390/430/768/1440 (DB unreachable, snapshot path, JPEG).

## After Phase 4A (same day, same lab profile) — `after-4a-*.json/txt`
Browser tests: **25/25 pass** (the 24 above + "design page, both sources fail → honest error, never 'not found'").

| Page | DB | LCP ms | CLS | Cards visible ms | Transfer KB |
|---|---|---|---|---|---|
| Home | abort | 4600 | 0.082 | 5659 | 937 |
| Home | hang | 4604 | 0.082 | 5684 (was 13711) | 2052 |
| Designs | abort | 5432 | 0 | 5637 | 1014 |
| Designs | hang | 5444 | 0 | 5653 (was 13646) | 2954 |
| Design 2002 | abort | 7532 | 0.014 (was 0.636) | – | 1202 |
| Design 2002 | hang | 7616 | 0.014 (was 0.636) | – | 1202 |

A hanging database no longer delays anything. Transfer is higher on the "hang" rows only because the photos now
finish loading inside the 10 s window (before, they never started). LCP is unchanged: it is set by photo and font
weight, which Phases 2–4 address (responsive images). Targets still not met: LCP ≤ 2.5 s, first view ≤ 600 KB.
