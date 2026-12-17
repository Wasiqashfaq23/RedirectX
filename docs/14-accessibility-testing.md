# 14 — Accessibility Testing

| Field | Value |
| --- | --- |
| Scope | Public landing, login, dashboard, links, analytics, settings (NFR-USA-02 pages + public/login); 4 targeted structural checks |
| Tool | axe-core 4.14.1 (tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`, `best-practice`) injected into headless Google Chrome through CDP by `scripts/sqe/a11y.ts` (axe source fetched via `npm pack` into `/tmp/opencode`, not added to project dependencies) |
| Results (final) | **6 pages, 0 violations** across all impact levels; core checks **4/4 PASS** (`test-results/a11y/results.json`) |
| Date | 2026-12-17 |

## 1. Baseline findings (first execution, before fixes)

The initial axe pass on the unmodified pages reported **9 violations**:

| Page(s) | Rule | Impact | Nodes | Meaning | Disposition |
| --- | --- | --- | --- | --- | --- |
| Dashboard, Links, Analytics, Settings | `label-content-name-mismatch` | **serious** | 1 per page | `button[aria-label="Toggle sidebar"]` accessible name does not contain the visible text "Collapse sidebar" (WCAG 2.5.3 Label in Name) | **DEF-005** — fixed in `apps/web/src/layouts/AppLayout.tsx` |
| Public landing | `region`, `skip-link` | moderate | 1 + 1 | Skip target `#main` missing on public pages; skip link outside landmarks | **DEF-006** — fixed in `apps/web/src/pages/Public.tsx` |
| Login | `landmark-one-main`, `region`, `skip-link` | moderate | 1 + 7 + 1 | Auth card not inside a `<main>` landmark; skip target missing | **DEF-006** — fixed in `apps/web/src/pages/AuthPage.tsx` |

Targeted checks at baseline: 3/4 passed. The focus-indicator check failed because it called `element.focus()` programmatically, which does not trigger Chrome's keyboard `:focus-visible` ring; the check was corrected to Tab from the keyboard and then verified real keyboard focus styling (passes). This was a test-method correction, not a product defect.

## 2. Fixes applied

- **DEF-005:** sidebar toggle now sets `aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}` and `aria-expanded={!collapsed}`, so the accessible name contains the visible label text when expanded.
- **DEF-006:** all six public `<main>` elements in `Public.tsx` gained `id="main"`; `AuthPage`'s wrapper `<div className="auth-card">` became `<main id="main" className="auth-card">`, giving every page a skip-link target and a main landmark without changing CSS classes.

## 3. Final axe results by page

| ID | Route | Page | Violations | critical/serious/moderate/minor | Passing rule checks |
| --- | --- | --- | --- | --- | --- |
| A11Y-PUBLIC | `/` | Public landing | 0 | 0/0/0/0 | 29 |
| A11Y-LOGIN | `/login` | Login page | 0 | 0/0/0/0 | 35 |
| A11Y-DASHBOARD | `/app` | Dashboard | 0 | 0/0/0/0 | 45 |
| A11Y-LINKS | `/app/links` | Links list | 0 | 0/0/0/0 | 39 |
| A11Y-ANALYTICS | `/app/analytics` | Analytics | 0 | 0/0/0/0 | 42 |
| A11Y-SETTINGS | `/app/settings` | Settings | 0 | 0/0/0/0 | 36 |

## 4. Targeted structural checks

| Check | Title | Status | Detail |
| --- | --- | --- | --- |
| A11Y-CHK-01 | Login inputs expose programmatic labels | PASS | [{"id":":r0:-email","type":"email","labelled":true},{"id":":r0:-password","type":"password","labelled":true},{"id":":r0:-remember","type":"c |
| A11Y-CHK-02 | Decorative/content images provide alt attributes | PASS | [] |
| A11Y-CHK-03 | Keyboard-focused input displays a visible focus indicator | PASS | {"id":":r0:-email","type":"email","outlineStyle":"auto","outlineWidth":"1px","boxShadow":"none","focusVisible":true} |
| A11Y-CHK-04 | First Tab stop reaches skip-to-content link | PASS | {"tag":"A","text":"Skip to main content","href":"#main"} |

## 5. Interpretation and residual gaps

- No `critical` or `serious` axe violations remain; NFR-USA-02 ("no critical axe violations on login, dashboard, links, analytics; keyboard navigable forms; labels present") is satisfied after the two fixes and re-verification.
- Axe covers automated WCAG A/AA rules only; manual screen-reader testing (NVDA/VoiceOver), contrast in dark mode, zoom/reflow at 200–400%, and reduced-motion behavior were not executed. Dark mode was exercised visually in compatibility screenshots (`24-compat-dark-dashboard.png`) and axe ran in light scheme only.
- Public/auth pages benefited from the landmark fix; the global skip link is the first Tab stop on `/login` (A11Y-CHK-04) and is verified present on app pages (UI-021).
