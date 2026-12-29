const test = require('node:test');
const assert = require('node:assert/strict');
const { DATA_VERSION, migrate } = require('../app/data.js');
const { buildBackup, validateBackup } = require('../app/backup.js');

const habit = { id: 'h1', name: 'Read', type: 'daily', days: [], created: '2026-12-01' };
const weekly = { id: 'h2', name: 'Gym', type: 'weekly', days: [1, 3], created: '2026-12-01' };

test('DATA_VERSION is a positive integer', () => {
  assert.ok(Number.isInteger(DATA_VERSION) && DATA_VERSION >= 1);
});

test('migrate upgrades data with no version field and keeps every habit and log entry', () => {
  const old = { habits: [habit, weekly], log: { '2026-12-01': { h1: 1 }, '2026-12-02': { h2: 1 } } };
  const out = migrate(old);
  assert.equal(out.version, DATA_VERSION);
  assert.deepEqual(out.habits, [habit, weekly]);
  assert.deepEqual(out.log, old.log);
});

test('migrate fills a missing days list on an old habit without dropping it', () => {
  const noDays = { id: 'h3', name: 'Old', type: 'daily', created: '2026-12-01' };
  const out = migrate({ habits: [noDays], log: {} });
  assert.equal(out.habits.length, 1);
  assert.equal(out.habits[0].id, 'h3');
  assert.deepEqual(out.habits[0].days, []);
});

test('migrate does not modify the input object', () => {
  const old = { habits: [habit], log: {} };
  const snapshot = JSON.parse(JSON.stringify(old));
  migrate(old);
  assert.deepEqual(old, snapshot);
});

test('migrate leaves already-current data unchanged', () => {
  const current = { version: DATA_VERSION, habits: [habit, weekly], log: { '2026-12-01': { h1: 1 } } };
  assert.deepEqual(migrate(current), current);
});

test('migrate is idempotent', () => {
  const old = { habits: [habit], log: { '2026-12-01': { h1: 1 } } };
  const once = migrate(old);
  assert.deepEqual(migrate(once), once);
});

test('migrate preserves unknown keys', () => {
  const old = { habits: [habit], log: {}, theme: 'dark', extra: { a: 1 } };
  const out = migrate(old);
  assert.equal(out.theme, 'dark');
  assert.deepEqual(out.extra, { a: 1 });
  const current = migrate(out);
  assert.equal(current.theme, 'dark');
  assert.deepEqual(current.extra, { a: 1 });
});

test('migrate does not downgrade data written by a newer version', () => {
  const newer = { version: DATA_VERSION + 1, habits: [habit], log: {} };
  assert.equal(migrate(newer).version, DATA_VERSION + 1);
});

test('migrate passes non-object input through unchanged', () => {
  assert.equal(migrate(null), null);
  assert.equal(migrate('text'), 'text');
});

test('buildBackup stamps dataVersion and the migrated habits carry the version', () => {
  const b = buildBackup({ habits: { habits: [habit], log: {} }, goals: [], mood: {} }, new Date('2026-12-27T10:00:00Z'));
  assert.equal(b.dataVersion, DATA_VERSION);
  assert.equal(b.data.habits.version, DATA_VERSION);
  assert.equal(validateBackup(b).ok, true);
});

test('validateBackup accepts an older backup with no dataVersion and migrates its habits', () => {
  const old = { format: 'habits-but-better-backup', version: 1,
    data: { habits: { habits: [{ id: 'h3', name: 'Old', type: 'daily', created: '2026-12-01' }], log: {} } } };
  const r = validateBackup(old);
  assert.equal(r.ok, true);
  assert.equal(r.data.habits.version, DATA_VERSION);
  assert.equal(r.data.habits.habits[0].id, 'h3');
  assert.deepEqual(r.data.habits.habits[0].days, []);
});

test('validateBackup rejects a backup from a newer data version', () => {
  const future = { format: 'habits-but-better-backup', version: 1, dataVersion: DATA_VERSION + 1,
    data: { habits: { habits: [], log: {} } } };
  assert.equal(validateBackup(future).ok, false);
});
