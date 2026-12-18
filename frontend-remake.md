# RedirectX frontend remake handoff

Finish the simplified `/app` UI work already in this working tree, verify it, then commit and push the finished changes. User asked for a lean app and explicitly delegated the commit/push to the completing agent.

## Product scope

Keep the authenticated app to these six pages: **Overview, Links, QR Codes, Campaigns, Analytics, Settings**. Keep the light theme. Preserve existing authentication, APIs, and data behavior. Link creation should ask only for a link name and destination/title, then show the short URL. Remove UTM Builder from Campaigns. Settings should contain only profile, reset password, and appearance. Simplify tests to cover those core flows; run them in Chrome with the existing self-healing/Healenium test.

## Work already in this tree

- Navigation and routes have been reduced to the six app pages; the corresponding pages and forms have been simplified.
- Campaigns, QR Codes, Links, Overview/Analytics, and Settings have been revised; supporting components and styles were trimmed.
- Old admin, developer, reports, team, management, rule-builder, and related UI/test files have been removed.
- Playwright now covers the core six-page flow; Selenium/Healenium covers profile locator healing. README and compatibility checks were also being updated.
- Previous checks reported web typecheck/build, the Chrome walkthrough, and a real Healenium healing run passing. Re-run checks after inspecting the current tree; docs/compatibility edits may be incomplete because that agent stopped unexpectedly.

## Finish and handoff

1. Inspect `git status` and the actual diff. Check the six routes, navigation, and that Campaigns has no UTM Builder.
2. Finish any incomplete README/compatibility work only if needed. Run `pnpm --filter @scalelink/web typecheck`, `pnpm --filter @scalelink/web build`, and the Chrome walkthrough (`ALLOW_INTEGRATION_TESTS=1 pnpm test:browser`). README documents the isolated stack environment variables and compatibility command. Run the Healenium flow if its local proxy/stack is available.
3. Review generated screenshots/results and fix any failures or visible issues. The app is expected at localhost:5173 in normal development; isolated browser tests can use separate ports.
4. Stage only the remake work. Preserve unrelated existing changes/artifacts, especially `.env.example`, `apps/web/src/styles.css`, `docker-compose.yml`, tool configuration folders, and `output/`, unless the diff proves a specific change is required for this task.
5. Commit and push the completed remake to the current branch. Report the commit and test outcomes.

## Notes

- Do not use the main app/worker for test registrations: its mail delivery is configured for Resend. Use the isolated test stack/Mailpit described in README.
- A prior full unit run was blocked by the external DB-IP dataset download returning HTTP 403; distinguish that environment issue from UI regressions if it recurs.
