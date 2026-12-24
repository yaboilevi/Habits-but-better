# Habits But Better: goals and plans

## Goals

- A calm, widget-style habit tracker that works offline and saves everything locally.
- One place to see today, the month, and how consistent you are over time.
- Simple enough to open every day and finish in under a minute.

## Current state

- Dashboard (`app/index.html`): month calendar, Add Habit, Goals, Streak, plus ten widgets (Today's Focus, Next Up, Lottery, This Week, Mood, Missed Yesterday, Longest Streak, Goal Rings, Pace vs Goal, Monthly Summary).
- Stats page (`app/stats.html`): consistency chart, rings, per-habit bars, heatmap, weekday bars, streak history, donut, 12-month view.
- Packages: Windows portable exe (`dist/desktop`) and browser version (`dist/web`).

## Future plans

### Widget customization
- Show, hide, and reorder widgets; remember the layout per device.
- Resize widgets (small, wide, tall) and reset to default.
- Choose which widgets appear on the phone layout.

### Streak score rework
- Replace the plain "consecutive days" count with a score that tolerates one missed day, so a single slip does not erase a long run.
- Weight habits by frequency: a weekly habit done once counts as a full week, not a broken streak.
- Show the score's rule in plain words next to the number so users know how it is calculated.
- Keep the all-time record, but define it on the new score so it is comparable.

### Layout themes
- Ship a few named themes (light, dark, and one or two distinctive palettes) that change colours and type together.
- Respect the system light or dark setting by default.
- Keep status colours (full, partial, missed) readable in every theme and add non-colour cues where needed.

### Mobile compatibility
- Make the layout work as a one-column phone app with a bottom bar for Today, Calendar, and Stats.
- Test touch targets, safe areas, and orientation changes on a real phone.
- Decide between a responsive web app (installable from the browser) or a wrapped native app (Capacitor) for phones.

### Data and reliability
- Add export and import (JSON file) so data can be backed up and moved between machines.
- Add a version field to saved data and a migration step, so future changes do not break existing habits.
- Replace the browser-only data location with one that works in packaged apps (see the Store list below).

## Path A: Microsoft Store

1. Decide the package format: MSIX (required for the Store) built from the Electron app, using electron-builder's `appx` target or the MSIX Packaging Tool.
2. Move data out of the install folder. The current portable build writes `HabitsData` next to the exe, which a Store app cannot do. Use the app's user-data folder instead.
3. Check that saved data survives an app update in the packaged app.
4. Create a Microsoft Partner Center developer account and pay the one-time registration fee.
5. Reserve the app name in Partner Center.
6. Write the Store listing: description, short and long text, category, keywords, support contact.
7. Prepare assets: app icon at all required sizes (replace the default Electron icon), Store logo, and at least one screenshot per supported screen size.
8. Write a privacy policy. The app stores data only on the device, so state that and say nothing is sent out.
9. Complete the age rating questionnaire and select supported markets.
10. Test the MSIX package on a clean Windows install: install, launch, add data, update, uninstall.
11. Submit for certification and fix anything the review flags.
12. Plan a release process: version number per build, changelog text per release.

## Path B: Downloadable launcher to send out

1. Choose the installer format: NSIS installer (a normal setup.exe) or keep the portable exe.
2. Replace the default Electron icon and set the app name, version, and publisher in the build config.
3. Move data out of the install folder, the same change as Path A step 2.
4. Get a code-signing certificate. Without one, Windows SmartScreen shows a warning on download. Decide whether to pay for one or accept the warning and tell recipients how to get past it.
5. Build the installer and test it on a clean machine: install, launch, add data, update, uninstall.
6. Write a short readme for recipients: what the app does, where data lives, how to uninstall, and how to get past any SmartScreen warning.
7. Choose a distribution spot (a GitHub release, a download page, or a shared drive) and decide how recipients get updates.
8. Add a simple version check so users know when a new build is out.

## Shared steps for both paths

- Fix the one-line bugs from QA and review as they appear, and keep a changelog.
- Add automated tests for the data logic (streaks, pace, goal progress) so the streak rework can be checked against known cases.
- Remove test data from the dev profile and keep sample data out of release builds.
- Clean up the leftover `dist/desktop/win-unpacked` folder when it is no longer locked.

## Open questions

- Should the streak score be the default, or should users pick between the old and new rules?
- Is a paid code-signing certificate worth it for a small send-out, or is a warning plus a readme enough?
- Is mobile a separate app (Capacitor) or only the installable web version?
