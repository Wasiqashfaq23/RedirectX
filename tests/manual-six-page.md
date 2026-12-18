# RedirectX: six-page manual test checklist

Use this checklist against the running app. Unless a case says otherwise, sign in with a test account and start from `/app`. Use disposable test data where possible.

The automated Chrome run is `pnpm run pnpm:test`. To watch it in a visible Chrome window, run `pnpm run pnpm:manual`. Both commands need the local test app/API/Mailpit endpoints; set `TEST_APP_ORIGIN`, `TEST_API_URL`, and `TEST_MAILPIT_URL` when they use ports other than 5173, 4000, and 8025. Chrome defaults to `/opt/google/chrome/google-chrome`.

## Cases

### MAN-01 — Desktop navigation and page scope
**Preconditions:** App is running; signed-in desktop browser (about 1440 px wide).
**Steps:** Visit Overview, Links, QR Codes, Campaigns, Analytics, and Settings from the app navigation. Inspect the navigation and page headings.
**Expected:** Each of the six pages opens and its heading matches the selected item. No extra product pages or Campaigns UTM Builder appear. The active navigation item is clear.

### MAN-02 — Mobile navigation
**Preconditions:** Signed-in browser with a mobile viewport (about 390 px wide).
**Steps:** Open the app navigation, visit each of the six pages, and dismiss the navigation after each selection.
**Expected:** All six destinations remain reachable; navigation and page content fit the viewport without horizontal overflow; the selected page is identifiable.

### MAN-03 — Overview loads and reflects app data
**Preconditions:** Signed-in account; at least one existing link, or a new account with no links.
**Steps:** Open Overview, inspect its summary and any recent-link section, then reload.
**Expected:** The page loads without an error. Existing data is shown when available; otherwise an intentional empty state is shown. Reload does not leave a broken or indefinite loading state.

### MAN-04 — Create a link and copy its short URL
**Preconditions:** Signed-in account; a reachable destination URL, such as `https://example.com`.
**Steps:** In Links, create a link using a name and destination. Save it, then use the row’s copy action and paste into a text field.
**Expected:** The link is saved and appears in the list with a generated short URL. The copied value matches that short URL and provides visible success feedback.

### MAN-05 — Reject an invalid link destination
**Preconditions:** Signed-in account; Links page open.
**Steps:** Try to save a link with an empty or malformed destination (for example, `not a url`).
**Expected:** The form shows a clear validation error, does not create a link, and preserves entered values where practical. Saving is disabled while required fields are invalid, or submission is safely rejected with feedback.

### MAN-06 — Create and download a QR code
**Preconditions:** Signed-in account; at least one saved link.
**Steps:** Open QR Codes, create a QR code for the saved link, then download it.
**Expected:** The QR code is associated with the chosen link, its preview is visible, and download produces a non-empty image file. Missing link selection or other invalid input is explained and cannot silently create a bad code.

### MAN-07 — Create and assign a campaign
**Preconditions:** Signed-in account; at least one saved link.
**Steps:** In Campaigns, create a campaign, then assign or associate the saved link using the available control. Reopen or refresh the page.
**Expected:** The campaign is saved and the link association persists. The page offers the intended simple campaign workflow and contains no UTM Builder.

### MAN-08 — Analytics shows the supported breakdowns
**Preconditions:** Signed-in account; analytics data exists, or no traffic has been recorded yet.
**Steps:** Open Analytics and inspect Country, Devices, and Browsers. Check the page for other breakdowns or metrics.
**Expected:** The breakdown section contains only Country (derived from visitor IP), Devices, and Browsers, with a useful empty state when there is no data. Other summary metrics and the traffic chart may remain. Localhost or private-network traffic may show Country as **Unknown**, since it cannot be reliably geolocated.

### MAN-09 — Update profile and appearance
**Preconditions:** Signed-in account; Settings page open.
**Steps:** Change a profile field and save; switch appearance and reload the page.
**Expected:** Valid profile changes save and remain after reload. Appearance changes apply immediately or after save as indicated, and the selected appearance persists. Invalid profile input receives a clear error without losing unrelated settings.

### MAN-10 — Change password and verify action states
**Preconditions:** Signed-in account with its current password; Settings page open.
**Steps:** Enter the current password and a valid new password, submit, then sign in again with the new password. Repeat with an incorrect current password or too-short new password. Observe controls while each request is pending.
**Expected:** A valid password change succeeds and the new password works. Invalid input shows a clear error. Actions cannot be submitted repeatedly while pending; disabled controls look disabled and errors are understandable.
