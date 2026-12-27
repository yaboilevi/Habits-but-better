# Habit Backup Export and Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let users export all habit data to a JSON backup file from the Settings dialog, and import such a file into either the desktop app or the website without losing existing data.

**Architecture:** The backup logic lives in one new browser script, `app/backup.js`, with pure functions (build, validate, merge) that take plain objects and never touch storage. Node's built-in test runner tests those functions directly. `app/settings.js` adds a "Data" section that reads and writes localStorage and calls those functions. The desktop app is rebuilt from `app/` with `desktop/build.ps1`.

**Tech Stack:** Plain browser JavaScript (no build step, no libraries), Node 26 built-in `node:test` for unit tests, PowerShell `desktop/build.ps1` for packaging.

**Spec:** `docs/superpowers/specs/2026-12-27-data-transfer-design.md`

## Global Constraints

- Format string is exactly `habits-but-better-backup`.
- Format version is exactly `1`.
- Storage keys are exactly `habits-v1` (habits and log), `habits-goals-v1` (goals), `habits-mood-v1` (mood).
- Import never deletes or overwrites existing habits, goals, completions, or mood entries. On a shared ID or date, the existing local entry wins, except completions, which are unioned.
- Theme (`habits-theme`), widget layout (`habits-min-v1`, `habits-hidden-widgets-v1`) are never exported or imported.
- Backup file name: `habits-backup-YYYY-MM-DD.json`.
- No new third-party libraries. No changes to `app/data.js` or `app/dash.js`.

## Review Focus

1. A file that is not JSON (for example a renamed image or a truncated download) must show an error and change nothing. Test: Task 1 `validateBackup` rejects non-object input; Task 2 import handler catches JSON parse errors.
2. A valid JSON file from some other program must be rejected, not merged. Test: Task 1 rejects wrong `format`.
3. Importing a backup on a device that already has habits must add to them, not replace them. Test: Task 1 merge keeps existing habits and adds new ones.
4. Importing the same backup twice must change nothing the second time. Test: Task 1 merge is idempotent.
5. A backup with a habit missing its `days` array or with a non-string `name` must not crash the app. Test: Task 1 validation rejects malformed habits.

---

### Task 1: Pure backup logic (`app/backup.js`)

**Files:**
- Create: `app/backup.js`
- Test: `tests/backup.test.js`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces (exact names; used by Task 2):
  - `BACKUP_FORMAT` (string) = `'habits-but-better-backup'`
  - `BACKUP_VERSION` (number) = `1`
  - `buildBackup(stored, now)` where `stored` is `{ habits: object|null, goals: array|null, mood: object|null }` (the already-parsed values of the three keys, `null` when absent) and `now` is a `Date`. Returns the backup object `{ format, version, exported: ISO string, data: { habits: {habits:[],log:{}}, goals: [], mood: {} } }`. Missing parts default to empty.
  - `validateBackup(obj)` returns `{ ok: true, data }` or `{ ok: false, error: string }`. `data` is the normalized `{ habits, goals, mood }`.
  - `mergeBackup(local, incoming)` where both are `{ habits, goals, mood }` in the normalized shape. Returns `{ merged, summary }` where `summary = { habitsAdded, goalsAdded, completionsAdded, moodAdded }`.
  - In the browser, these are globals on `window`. In Node, they are exported via `module.exports`.

- [ ] **Step 1: Write the failing tests**

Create `tests/backup.test.js` using `node:test` and `assert/strict`, requiring `../app/backup.js`. Cover:

```js
test('validateBackup rejects non-object input', () => {
  assert.equal(validateBackup(null).ok, false);
  assert.equal(validateBackup('text').ok, false);
});
test('validateBackup rejects a file with the wrong format', () => {
  assert.equal(validateBackup({ format: 'other', version: 1, data: {} }).ok, false);
});
test('validateBackup rejects an unknown version', () => {
  assert.equal(validateBackup({ format: 'habits-but-better-backup', version: 2, data: {} }).ok, false);
});
test('validateBackup rejects a habit without a string name or an array of days', () => {
  const bad = { format: 'habits-but-better-backup', version: 1,
    data: { habits: { habits: [{ id: 'h1', name: 5, type: 'daily', days: [], created: '2026-12-01' }], log: {} } } };
  assert.equal(validateBackup(bad).ok, false);
});
test('validateBackup accepts a good file and fills missing mood and goals', () => {
  const good = { format: 'habits-but-better-backup', version: 1,
    data: { habits: { habits: [], log: {} } } };
  const r = validateBackup(good);
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.goals, []);
  assert.deepEqual(r.data.mood, {});
});
test('buildBackup wraps the three stored values and defaults missing ones', () => {
  const b = buildBackup({ habits: null, goals: null, mood: null }, new Date('2026-12-27T10:00:00Z'));
  assert.equal(b.format, 'habits-but-better-backup');
  assert.equal(b.version, 1);
  assert.equal(b.exported, '2026-12-27T10:00:00.000Z');
  assert.deepEqual(b.data, { habits: { habits: [], log: {} }, goals: [], mood: {} });
});
test('mergeBackup adds new habits and keeps existing ones on the same id', () => {
  const local = { habits: { habits: [{ id: 'h1', name: 'Local', type: 'daily', days: [], created: '2026-12-01' }], log: {} }, goals: [], mood: {} };
  const incoming = { habits: { habits: [
      { id: 'h1', name: 'Imported', type: 'daily', days: [], created: '2026-12-01' },
      { id: 'h2', name: 'New', type: 'daily', days: [], created: '2026-12-02' }], log: {} }, goals: [], mood: {} };
  const { merged, summary } = mergeBackup(local, incoming);
  assert.deepEqual(merged.habits.habits.map(h => h.name), ['Local', 'New']);
  assert.equal(summary.habitsAdded, 1);
});
test('mergeBackup unions completions across both sides', () => {
  const local = { habits: { habits: [], log: { '2026-12-01': { h1: 1 } } }, goals: [], mood: {} };
  const incoming = { habits: { habits: [], log: { '2026-12-01': { h2: 1 }, '2026-12-02': { h1: 1 } } }, goals: [], mood: {} };
  const { merged, summary } = mergeBackup(local, incoming);
  assert.deepEqual(merged.habits.log, { '2026-12-01': { h1: 1, h2: 1 }, '2026-12-02': { h1: 1 } });
  assert.equal(summary.completionsAdded, 2);
});
test('mergeBackup is idempotent: importing the same backup twice changes nothing', () => {
  const incoming = { habits: { habits: [{ id: 'h1', name: 'A', type: 'daily', days: [], created: '2026-12-01' }], log: { '2026-12-01': { h1: 1 } } }, goals: [{ id: 'g1', name: 'G', habitId: null, target: 3, due: null, created: '2026-12-01' }], mood: { '2026-12-01': 4 } };
  const empty = { habits: { habits: [], log: {} }, goals: [], mood: {} };
  const once = mergeBackup(empty, incoming).merged;
  const twice = mergeBackup(once, incoming);
  assert.deepEqual(twice.merged, once);
  assert.equal(twice.summary.habitsAdded + twice.summary.goalsAdded + twice.summary.completionsAdded + twice.summary.moodAdded, 0);
});
test('mergeBackup keeps existing mood on the same date', () => {
  const local = { habits: { habits: [], log: {} }, goals: [], mood: { '2026-12-01': 2 } };
  const incoming = { habits: { habits: [], log: {} }, goals: [], mood: { '2026-12-01': 5, '2026-12-02': 3 } };
  const { merged } = mergeBackup(local, incoming);
  assert.deepEqual(merged.mood, { '2026-12-01': 2, '2026-12-02': 3 });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `node --test tests/backup.test.js`
Expected: FAIL with "Cannot find module" (or similar) because `app/backup.js` does not exist yet.

- [ ] **Step 3: Implement `app/backup.js`**

One IIFE. Define the constants and the three functions above. Use only `Array.isArray`, `typeof`, and plain object checks.

- `validateBackup`: reject if the input is not a non-null object, `format !== BACKUP_FORMAT`, `version !== BACKUP_VERSION`, or `data` is missing. Then check `data.habits` is an object with an array `habits` and an object `log`; every habit has string `id` and `name`, a `type` of `'daily'`, `'weekly'`, or `'monthly'`, an array `days`, and a string `created`. `goals`, if present, must be an array; `mood`, if present, must be a plain object. Default missing `goals` to `[]` and missing `mood` to `{}`. Return the error text for the first failure.
- `buildBackup`: map `null` to empty defaults, as in the Interfaces block.
- `mergeBackup`: copy `local` first; add incoming habits and goals whose `id` is not present; for the log, for each incoming date and habit ID not already marked in local, set it and increment `completionsAdded`; for mood, add incoming dates not present in local and increment `moodAdded`. Count `habitsAdded` and `goalsAdded` the same way. Do not mutate the inputs.
- Export: `if (typeof module !== 'undefined') module.exports = { BACKUP_FORMAT, BACKUP_VERSION, buildBackup, validateBackup, mergeBackup };` and `window.Backup = { ... }` when `window` exists.

- [ ] **Step 4: Run tests to verify they pass**

Run: `node --test tests/backup.test.js`
Expected: PASS, all 8 tests.

- [ ] **Step 5: Commit**

Do not commit unless the user asks. Leave the files in the working tree.

---

### Task 2: Data section in Settings (export, import, wiring)

**Files:**
- Modify: `app/settings.js` (add the Data section inside `buildDialog`, and handlers)
- Modify: `app/index.html` (add `<script src="backup.js"></script>` before `<script src="settings.js"></script>`)
- Modify: `app/stats.html` only if the Settings dialog is reachable there. Check first with `grep -n "open-settings" app/*.html`; if it is not there, make no change.

**Interfaces:**
- Consumes: `window.Backup.buildBackup`, `window.Backup.validateBackup`, `window.Backup.mergeBackup` from Task 1.
- Produces: no new interface for later tasks.

- [ ] **Step 1: Add the Data section markup**

In `buildDialog` in `app/settings.js`, after the "Edit widgets" section, add a section `<section class="settings-sec" aria-labelledby="settings-data">` with:
- `<h3 id="settings-data">Data</h3>`
- A help paragraph: "Save your habits to a file, or add habits from a backup made on another device. Import adds to what you have and never deletes."
- A button `<button type="button" class="btn ghost" data-export>Export backup</button>`
- A button `<button type="button" class="btn ghost" data-import>Import backup</button>`
- A hidden `<input type="file" accept="application/json,.json" data-import-file hidden>`
- A status line `<p class="settings-help" data-data-status role="status"></p>`

- [ ] **Step 2: Wire export**

On `data-export` click: read the three keys with `JSON.parse(localStorage.getItem(key))` inside try/catch (`null` on failure), call `window.Backup.buildBackup(stored, new Date())`, serialize with `JSON.stringify(obj, null, 2)`, create a `Blob` with type `application/json`, make an `<a download="habits-backup-YYYY-MM-DD.json">` pointing at `URL.createObjectURL(blob)`, click it, then revoke the URL. Use the local date for `YYYY-MM-DD`.

- [ ] **Step 3: Wire import**

On `data-import` click: trigger the hidden file input. On its `change`:
1. Read the file with `file.text()`. On failure or `JSON.parse` error, set the status to "That file is not a valid backup." and stop.
2. `validateBackup(parsed)`. If `!ok`, set status to "That file is not a habit backup: " plus the error, and stop.
3. Read local data the same way as export. Call `mergeBackup(local, result.data)`.
4. If the summary is all zeros, set status to "Nothing new to add. Your data already has everything in this backup." and stop.
5. `confirm()` with text: "Add N habits, M goals, K completions, and J mood entries from this backup? Your existing data stays." If the user cancels, stop.
6. Write back: `localStorage.setItem('habits-v1', JSON.stringify(merged.habits))`, same for `habits-goals-v1` with `merged.goals` and `habits-mood-v1` with `merged.mood`.
7. Call `location.reload()` so the dashboard reads the new data. (Reload avoids coupling to render functions inside `dash.js`.)

Clear the input's value after each change so the same file can be picked again.

- [ ] **Step 4: Add the script tag**

In `app/index.html`, insert `<script src="backup.js"></script>` directly before `<script src="settings.js"></script>`. Check `app/stats.html` as described above.

- [ ] **Step 5: Verify in a browser**

Run: serve `app/` (for example `npx --yes http-server app -p 8080` or open `app/index.html` directly) and open the page. Then check by hand:
- Settings shows the Data section with both buttons.
- Export downloads a file named `habits-backup-<today>.json` that parses as JSON with `format` set to `habits-but-better-backup`.
- Import of that file into the same browser shows "Nothing new to add."
- Import of a non-backup JSON file shows "That file is not a habit backup."
- Import of a non-JSON file shows "That file is not a valid backup."
- Expected: no console errors in DevTools.

Note in the final report that this was checked by hand, not by an automated browser test.

- [ ] **Step 6: Commit**

Do not commit unless the user asks.

---

### Task 3: Rebuild the packages and check the desktop app

**Files:**
- Regenerated: `desktop/www/` (from `app/`), `dist/web/`, `dist/desktop/`

**Interfaces:**
- Consumes: the finished `app/` from Tasks 1 and 2.
- Produces: nothing for later tasks.

- [ ] **Step 1: Run the unit tests once more**

Run: `node --test tests/backup.test.js`
Expected: PASS, all 8 tests.

- [ ] **Step 2: Rebuild all packages**

Run: `powershell -ExecutionPolicy Bypass -File desktop\build.ps1 -Target all`
Expected: prints the paths for `dist\web\index.html` and `dist\desktop`, exit code 0. If electron-builder fails, report the error text and stop; do not edit build files to work around it.

- [ ] **Step 3: Check the desktop copy**

Run: `node -e "require('fs').accessSync('desktop/www/backup.js')"` and `grep -c "backup.js" desktop/www/index.html`
Expected: no error, and a count of 1.

- [ ] **Step 4: Round-trip check in the desktop app**

Launch the portable exe or `desktop/node_modules/electron/dist/electron.exe desktop`. Export from Settings, then import the file in the same app. Expected: "Nothing new to add." Then check the web build (`dist/web/index.html`) by importing the desktop file: the habits from the desktop app should appear after the reload. Report what was observed.

- [ ] **Step 5: Commit**

Do not commit unless the user asks.
