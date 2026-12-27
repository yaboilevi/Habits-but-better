# Moving habits between the desktop app and the website

Date: 2026-12-27
Status: approved (option 1). Options 2 and 3 are planned, not built.

## Intent and why

People use the Windows app and the browser version of Habits But Better. Today each one keeps its own data in its own browser storage, so a habit added in one never shows up in the other. Users need a way to copy their habits from one to the other.

## Goals

- Export all habit data to a single file from either version.
- Import that file into either version and get the same habits, goals, and completions.
- Keep working fully offline with no accounts or servers.

## Non-goals

- Automatic or background sync (option 2 and 3 below).
- Encryption of the backup file.
- Conflict prompts. Merging is automatic and never deletes data.

## Anti-goals

- An import that silently wipes or overwrites existing habits.
- A backup format that breaks when the app changes later.

## Constraints

- Both apps are plain HTML, CSS, and JavaScript with no build step for the app code. The desktop app loads a copy of `app/` (`desktop/www/`, made by `desktop/build.ps1`).
- Data lives in localStorage under these keys (from `app/data.js`, `app/dash.js`, `app/widgets.js`, `app/settings.js`):
  - `habits-v1`: habits and the completion log.
  - `habits-goals-v1`: goals.
  - `habits-mood-v1`: mood check-ins by date.
  - `habits-theme`, `habits-min-v1`, `habits-hidden-widgets-v1`: device look and layout.
- Habit and goal IDs are `Date.now()` plus random text, so IDs from two devices will not collide.

## Approaches

1. **Export and import a JSON file (chosen).** Works offline, no accounts, runs in both apps with the same code. Cost: the user moves the file by hand.
2. **Shared file in a synced folder.** The desktop app reads and writes a JSON file in OneDrive or Dropbox. The website needs the File System Access API, which only Chromium browsers support, and it asks for permission each session. Poor fit for the web version.
3. **Cloud account sync.** Both apps sign in and exchange changes through a small hosted backend. Automatic everywhere, but needs hosting, accounts, and a privacy policy change, since the Store plan promises data stays on the device.

## Design for option 1

### Backup file

- Name: `habits-backup-YYYY-MM-DD.json`.
- Shape:

  ```json
  {
    "format": "habits-but-better-backup",
    "version": 1,
    "exported": "2026-12-27T10:00:00.000Z",
    "data": {
      "habits": { "habits": [], "log": {} },
      "goals": [],
      "mood": {}
    }
  }
  ```

- `habits` is the same object stored under `habits-v1`. `goals` is the array stored under `habits-goals-v1`. `mood` is the object stored under `habits-mood-v1`.
- Theme and widget layout are not exported. They are per-device choices. *(My call.)*

### Export

- Settings gets a new "Data" section with an **Export backup** button.
- The button builds the JSON from the three keys and downloads it.

### Import

- Settings "Data" section gets an **Import backup** file picker.
- Validate first: `format` must match, `version` must be 1, and each part must have the right shape. A bad file shows an error and changes nothing.
- Show a summary before applying: number of habits, goals, and completions in the file, and how many are new.
- Merge, never replace:
  - Habits and goals: add any whose ID is not already present. Existing entries win on the same ID.
  - Completion log: for each date and habit, mark done if either side is done.
  - Mood: add dates not already present. Existing entries win on the same date.
- Save the merged result, then re-render the dashboard.

### Versioning

- `version` lets a future release read old backups. Version 1 is the first. *(My call: this also covers the "version field" item in `PLAN.md`.)*

### Desktop note

- Electron saves downloads to the Downloads folder without asking by default. The desktop export therefore needs no change beyond the shared code. If that is not acceptable, add a save dialog in `desktop/main.js`. *(My call: leave it for now.)*

### Testing

- Export produces valid JSON with the expected keys.
- Import of a backup into an empty app gives the same habits, goals, log, and mood.
- Import of the same backup twice changes nothing the second time.
- Import of a file with the wrong `format` or `version` shows an error and leaves data untouched.
- Round trip: export from the desktop build, import into the web build, export again, and compare.

## Later: option 2, shared file in a synced folder

- Desktop: pick a folder once (for example, OneDrive). The app writes `habits-sync.json` there after each change and reads it on start and on focus.
- Web: needs the File System Access API. Show a clear message in browsers that lack it and keep option 1 as the fallback.
- Reuses the option 1 format and merge rules, so the file is the same.
- Open questions: how often to check for changes; what to do when two devices write while offline.

## Later: option 3, cloud account sync

- Add sign-in and a small hosted store (for example Supabase or Firebase). Both apps push and pull the same backup-format document.
- Reuses the option 1 merge rules on the server side.
- Needs: hosting, account recovery, a privacy policy update, and a change to the "data stays on the device" promise in the Store plan.
- Open questions: which provider; whether sign-in is required or optional; whether data is end-to-end encrypted.

## Left to the builder

- Exact placement of the Data section in the Settings dialog, which follows the existing Themes and Widgets sections.
- Wording of messages and the import summary.
- File reading uses the browser's FileReader; no new libraries.
