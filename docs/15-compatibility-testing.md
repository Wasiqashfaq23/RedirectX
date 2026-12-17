# 15 — Compatibility Testing

| Field | Value |
| --- | --- |
| Script | `scripts/sqe/compat.ts` |
| Raw results | `test-results/compat/results.json`, `test-results/compat/run.log` |
| Browser executed | Google Chrome (headless, CDP) — `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/155.0.0.0 Safari/537.36` |
| Date | 2026-12-17 |

## 1. Engine / browser coverage

| Engine | Status | Notes |
| --- | --- | --- |
| Chromium (Google Chrome) | **EXECUTED — PASS** | 40/40 viewport checks + dark scheme check |
| Firefox (Gecko) | **NOT EXECUTED (BLOCKED by environment)** | No Firefox binary installed on the host (`/usr/bin`, `/opt` contain only Chrome); cannot verify NFR-COMP-01 Firefox clause in this environment |

The compatibility scan remains CDP-specific (`scripts/sqe/compat.ts`). Playwright and Selenium WebDriver adapters were added later for Chromium UI verification, but the 40-check compatibility matrix and dark-mode scan were not repeated in Firefox; Firefox is still not installed. This remains a verification gap, not a product failure.

## 2. Viewport matrix (40 checks)

Pages checked at each viewport: **landing `/`, login `/login`, dashboard `/app`, links `/app/links`, link detail `/app/links/:id`, settings `/app/settings`, team `/app/team`, analytics `/app/analytics`**. Each check asserts the route renders its expected heading/content and `document.documentElement.scrollWidth <= window.innerWidth + 1` (no horizontal overflow).

| Viewport | Checks | PASS | FAIL |
| --- | --- | --- | --- |
| mobile-375x812 | 8 | 8 | 0 |
| tablet-768x1024 | 8 | 8 | 0 |
| small-desktop-1024x768 | 8 | 8 | 0 |
| desktop-1440x900 | 8 | 8 | 0 |
| wide-1920x1080 | 8 | 8 | 0 |

| Width | Height | Evidence screenshot |
| --- | --- | --- |
| 375 px (mobile) | 812 | `docs/evidence/screenshots/21-compat-mobile-links.png`, `22-compat-mobile-landing.png`, plus manual `18-mobile-links.png`, `19-mobile-dashboard.png` |
| 768 px (tablet) | 1024 | `docs/evidence/screenshots/23-compat-tablet-links.png` |
| 1024 px | 768 | covered by COMPAT-* rows (no screenshot) |
| 1440 px (desktop) | 900 | covered by COMPAT-* rows; manual screenshots 01–20 |
| 1920 px (wide) | 1080 | covered by COMPAT-* rows |

NFR-COMP-01 required 375 / 768 / 1440 px widths; 1024 and 1920 were added for extra coverage. All 40 passed.

## 3. Color scheme and theme

- With `prefers-color-scheme: dark` emulated on `/app`, `<html>` received the `dark` class and the dashboard rendered (`24-compat-dark-dashboard.png`) — **PASS**. Theme persistence (localStorage/system preference) is implemented in `apps/web/src/main.tsx`; the toggle was not manually clicked in this run (existing suite does not cover theme toggle either).

## 4. API/OpenAPI contract spot checks

- `GET /api/v1/openapi.json` and `/docs` return the published document/UI (TC-PLT-002/003).
- Undefined API routes return 404 `NOT_FOUND` envelope with `requestId` for authenticated callers with a workspace header (TC-PLT-004); an unauthenticated request to an unknown API path returns 401 `UNAUTHENTICATED` because router-level auth runs first. No separate 405 handler exists for method mismatches (Express falls through to the 404 handler). The OpenAPI document lists all 110 paths but a full schema-vs-runtime diff was not executed.
- Swagger UI is served without CSP by design (the `/docs` middleware removes the header).

## 5. Residual compatibility gaps

1. Firefox/Gecko: NOT EXECUTED → NFR-COMP-01 is **Partial**.
2. Real mobile devices, Safari/WebKit, and touch gestures were not tested.
3. Production nginx static build was not rebuilt in this run; the SPA was tested through the Vite dev server (`:5173`), so production asset routing/caching headers (`/assets/` immutable) and nginx header behavior remain verified only by configuration review (DEF-007).
