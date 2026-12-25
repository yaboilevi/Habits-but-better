# Overhaul status (resume point)

Started: 2026-12-24. Owner: manager agent (main Claude session).

## Ownership (so agents do not overwrite each other)
- `overhaul/research/` : habit research (Agent R), condensers (Agents C1, C2)
- `overhaul/qa/` : feature test log, report, screenshots (Agent T). Does NOT edit app code.
- `overhaul/ui-research/` : UI research (Agent U) and UI template screenshots (Agent D)
- `app/themes/` : theme CSS files written by Agent D. Manifest: `app/themes/themes.json`
- `app/index.html`, `app/dash.js`, `app/dash.css`, `app/data.js`: owned by the manager only (settings button, wiring)

## Phases
| Phase | Agent | Output | State |
|---|---|---|---|
| 1 | R: habit research | overhaul/research/01-raw-research.md | DONE (42 sources; most from search excerpts; no evidence on how many habits to track) |
| 1 | T: feature test as user | overhaul/qa/report.md + screenshots | pending |
| 1 | U: UI research | overhaul/ui-research/01-ui-brief.md | pending |
| 2 | C1: condense + cite | overhaul/research/02-condensed-cited.md | DONE (28 claims kept; key citations web-confirmed; Gardner & Lally year conflict 2022 vs 2023 unresolved) |
| 2 | C2: habit suggestions | overhaul/research/03-suggested-habits.md | DONE (24 habits: 4 guideline, 8 trial, 12 practical only) |
| 2 | D: theme builder | app/themes/*.css, overhaul/ui-research/02-build-report.md, screenshots | DONE (6 themes, screenshots in overhaul/ui-research/screenshots/) |
| 2 | Manager fix: calendar status glyph | app/dash.js (span.g), app/dash.css (.day .g), theme files (::after removed) | DONE in code, NOT yet re-screenshotted |
| 2 | C2: habit suggestions for app | overhaul/research/03-suggested-habits.md | blocked on C1 |
| 2 | D: build UI templates + screenshots | app/themes/*.css, overhaul/ui-research/screenshots/ | RUNNING (U done: 6 themes in brief; brief sources are search snippets, not fetched pages) |
| 3 | Manager: settings button + theme list, final screenshots shown to user | app/index.html, app/dash.js | blocked on D |

## Done by manager (before phase 1 finished)
- Settings button (`#open-settings`) on the dashboard; dialog built by `app/settings.js`, styled by `app/settings.css`.
- Theme list lives in `app/themes/themes.js` as `window.THEME_LIST = [...]`. Chosen theme is stored as `habits-theme` in localStorage and loaded in `<head>` before paint.
- Theme CSS contract: override the variables from `app/dash.css` in `:root` AND `html.dark`.
- Stats page is NOT themed yet (it uses `stats.css` with its own variables).

## Final state (end of run)
- Research: overhaul/research/01 (raw), 02 (condensed, cited), 03 (24 suggested habits). Citations: 02 has the confirmed set; Gardner & Lally year (2022 vs 2023) still unresolved.
- UI: 6 themes in app/themes/ (paper-and-ink, swiss-grid, warm-earth-dark, soft-pastel, oled-mono, retro-terminal). Re-shot with glyphs: overhaul/ui-research/screenshots/final/. Brief sources are search snippets, not fetched pages.
- Feature test (Agent T): overhaul/qa/report.md, PASS 63 / FAIL 6 before fixes.
- Fixes made after QA (verified in Edge: overhaul/qa/verify-fixes.js, 11/11 pass, shots in overhaul/qa/verify-shots/):
  - Pace: overdue goal reads Behind; completed no-deadline goal reads Complete.
  - Goal form: novalidate, so the app's own target message shows.
  - Phone: calendar day cells 44px+; Stats back link 44px tall.
  - Calendar: ✓ ½ ✕ glyphs added so status is not colour-only.
- NOT fixed / NOT verified:
  - Phone checkboxes (22px inputs) are still under 44px; the label row is the tap target.
  - 60-character habit name overflow on desktop: CSS changed, not re-tested.
  - Stats page is not themed.
  - Habit suggestions (24) are not in the app yet; that's a product decision.
  - Nothing committed to git.

## Token budget
The manager cannot read the 5-hour usage counter directly. Checkpoints: update this file after each phase so work resumes from here.
