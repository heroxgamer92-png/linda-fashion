# Tests

No packages are needed for the site. Tests use Node's built-in runner (Node 22+).

```bash
node --test tests/unit/*.test.js                          # helpers: prices, bundle, slots, messages
node --test --test-concurrency=1 tests/e2e/*.test.js      # browser tests (needs Playwright + Chromium)
```

- Browser tests build nothing: they serve the committed `dist/` from a small Node server
  (`tests/lib/server.js`) under `/linda-fashion/dist/`, the same sub-path as GitHub Pages.
- Supabase is **always mocked** (`tests/lib/harness.js` → `routeSupabase`): `abort` (unreachable),
  `hang` (never answers), `healthy` (answers from the snapshot, optional delay / changed data).
  The tests never touch the live database.
- `catalog-scenarios` — snapshot-first loading and honest states (no false "empty" / "error").
- `smoke` — 10 routes × AR/EN × 360/390/430/768/1440: direction, no overflow, no broken images, no JS errors.
- `whatsapp` — inquiry links carry the right number, design code, colour and language.
- Screenshots of failures go to `tests/output/` (git-ignored; uploaded by CI).
- Why Node and not Python: Node Playwright is what the cloud session and CI have; the plan's tests are the same.
