# 10 — Manual Test Execution

| Field | Value |
| --- | --- |
| Executed | 2026-12-17 (re-run 20:25 local; `test-results/manual/run.log` + `results.json`) |
| Tooling | Headless Google Chrome driven via CDP (`tests/browser.ts`), script `scripts/sqe/manual-ui.ts`, same form controls and routes a user sees |
| Environment | Native dev stack (`pnpm dev`): web `http://localhost:5173`, API `http://localhost:4000`, Postgres/Redis/Mailpit containers |
| Data | Disposable verified owner (`sqe-manual-*@example.test`), campaign "SQE Manual Campaign", links "SQE Summer Launch", "SQE Winter Promo", password-gated "SQE Password Gate", plus one link created through the UI (fresh codes per run; this run's password-gate short code is recorded in UI-015) |
| Results | **21 executed, 21 PASS, 0 FAIL** (`test-results/manual/results.json`) |
| Evidence | 20 screenshots under `docs/evidence/screenshots/` indexed in 19 |

## 1. Manual cases

| ID | Title | Steps | Expected | Actual | Status | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| UI-001 | Public landing page renders | Open http://localhost:5173/ | Landing page renders with hero and navigation | Landing rendered (1188 chars) | PASS | `01-public-landing.png` |
| UI-002 | Login page renders form | Open /login while signed out | Email/password fields and Sign in button | Login form rendered | PASS | `02-login-page.png` |
| UI-003 | Invalid login shows error feedback | Submit wrong credentials on /login | Alert with invalid credentials message | Alert shown: Invalid email or password | PASS | `03-login-error.png` |
| UI-004 | Valid UI login reaches dashboard | Sign in through the login form with the seeded verified account | Redirects into /app dashboard | Navigated to /app | PASS | `04-dashboard.png` |
| UI-005 | Dashboard shows workspace overview without verification banner | Inspect dashboard content as verified owner | Overview widgets render, no verify-email banner | Overview dashboard rendered | PASS | `05-dashboard-reload.png` |
| UI-006 | Links page lists seeded links | Open /app/links | Seeded links with short codes and destinations visible | Seeded links visible in table | PASS | `06-links-list.png` |
| UI-007 | Create link through UI modal | Open Create link dialog, fill Destination URL and Title, submit | New link appears in the list | UI-created link listed | PASS | `07-links-after-create.png` |
| UI-008 | Links search filters the table | Type "Summer" into the links search box | Only matching links remain; UI Created Evidence is filtered out | Search narrowed list to Summer matches | PASS | `08-links-search.png` |
| UI-009 | Link detail page shows configuration | Open /app/links/{summerId} | Detail page renders title, destination and tabs | Link detail rendered with destination and tabs | PASS | `09-link-detail.png` |
| UI-010 | Analytics page renders charts | Open /app/analytics | Analytics heading and chart panels render | Analytics rendered with 18 content panels | PASS | `10-analytics.png` |
| UI-011 | Settings page shows personal profile form | Open /app/settings | Personal profile form with Save control | Personal profile settings rendered | PASS | `11-settings.png` |
| UI-012 | Team page lists workspace owner | Open /app/team | Owner name and role visible | Team page lists owner membership with OWNER role | PASS | `12-team.png` |
| UI-013 | Developers page renders API integration tools | Open /app/developers as owner | Developers page with API key or webhook sections | Developers page rendered | PASS | `13-developers.png` |
| UI-014 | QR codes page renders generator | Open /app/qr-codes | QR codes heading and create controls render | QR codes page rendered | PASS | `14-qr-codes.png` |
| UI-015 | Password-protected link shows unlock gate | Navigate to short URL /smJElJGC | HTML password challenge, no redirect | Password gate rendered at /smJElJGC | PASS | `15-unlock-gate.png` |
| UI-016 | Unknown short link returns friendly error page | Navigate to /this-code-does-not-exist on short host | Error page without redirect | Short-link error page rendered: ScaleLink
NOT FOUND

This short link does not exist

Powered by ScaleLink · Repo | PASS | `16-public-404.png` |
| UI-017 | SPA unknown route shows 404 page | Open /this-page-does-not-exist in the web app | In-app Not Found page renders | In-app Not Found page rendered | PASS | `17-app-404.png` |
| UI-018 | Mobile links view fits 375px viewport | Emulate 375x812, open /app/links, measure horizontal overflow | scrollWidth <= innerWidth + 1 and links visible | No horizontal overflow (375 <= 375) | PASS | `18-mobile-links.png` |
| UI-019 | Mobile dashboard fits 375px viewport | Emulate 375x812, open /app | scrollWidth <= innerWidth + 1 and Overview visible | No horizontal overflow (375 <= 375) | PASS | `19-mobile-dashboard.png` |
| UI-020 | Platform admin page renders for admin session | Sign in as platform admin via API, set cookies, open /app/admin | Platform administration dashboard renders | Platform administration rendered for admin | PASS | `20-admin.png` |
| UI-021 | Skip-to-content link is present on app shell | Inspect DOM for skip link targeting #main | Anchor href="#main" with skip label | Skip link found: "Skip to main content" | PASS | — |

## 2. Exploratory observations (non-defect notes)

- The sidebar toggle's accessible name did not contain its visible "Collapse sidebar" text; found by the automated axe pass and fixed as DEF-005 (see 14).
- The Team members table displays member **names** and roles, not email addresses in the members table; invitations table shows email. Sign-in email is not visible on the Team page — noted as a usability observation, not a defect (member list API does return `user.email`).
- Login failure surfaces a single inline alert ("Invalid email or password") without leaking whether the email exists, matching FR-ACC-05.
- Password-protected short link presents a standalone HTML gate page with the destination hidden until unlock; the app's SPA skip link and dark theme also behave as expected.
- Mobile layouts at 375×812 show no horizontal overflow on links/dashboard; navigation toggle is icon-only when collapsed. **Observation (logged as DEF-008):** the top-bar page title is clipped in the 375 px header ("Link" for "Links" in UI-018 and "Overvi" for "Overview" in UI-019).
- Links search with a single match renders the result count as "1 links" (wording polish, not logged as a defect).
- Admin session opens the platform administration page; a regular workspace owner would see the role-boundary error instead (covered by TC-ADM-002).
- SPA unknown routes show an in-app "Not Found" view; unknown short codes on port 4000 render a standalone error page with no redirect.

## 3. Manual execution caveats

- Manual sessions were executed by the automation harness with deterministic form fills and assertions rather than hand-clicking; screenshots capture the rendered result at each checkpoint.
- No screen-reader walkthrough, real mobile device, or Firefox session was performed; these are listed as residual gaps in 14 and 15.

