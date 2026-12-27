const test = require('node:test');
const assert = require('node:assert/strict');
const { buildBackup, validateBackup, mergeBackup } = require('../app/backup.js');

const FMT = 'habits-but-better-backup';

test('validateBackup rejects non-object input', () => {
  assert.equal(validateBackup(null).ok, false);
  assert.equal(validateBackup('text').ok, false);
});

test('validateBackup rejects a file with the wrong format', () => {
  assert.equal(validateBackup({ format: 'other', version: 1, data: {} }).ok, false);
});

test('validateBackup rejects an unknown version', () => {
  assert.equal(validateBackup({ format: FMT, version: 2, data: {} }).ok, false);
});

test('validateBackup rejects a habit without a string name or an array of days', () => {
  const bad = { format: FMT, version: 1,
    data: { habits: { habits: [{ id: 'h1', name: 5, type: 'daily', days: [], created: '2026-12-01' }], log: {} } } };
  assert.equal(validateBackup(bad).ok, false);
});

test('validateBackup accepts a good file and fills missing mood and goals', () => {
  const good = { format: FMT, version: 1, data: { habits: { habits: [], log: {} } } };
  const r = validateBackup(good);
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.goals, []);
  assert.deepEqual(r.data.mood, {});
});

test('buildBackup wraps the three stored values and defaults missing ones', () => {
  const b = buildBackup({ habits: null, goals: null, mood: null }, new Date('2026-12-27T10:00:00Z'));
  assert.equal(b.format, FMT);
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
  const incoming = {
    habits: { habits: [{ id: 'h1', name: 'A', type: 'daily', days: [], created: '2026-12-01' }], log: { '2026-12-01': { h1: 1 } } },
    goals: [{ id: 'g1', name: 'G', habitId: null, target: 3, due: null, created: '2026-12-01' }],
    mood: { '2026-12-01': 4 },
  };
  const empty = { habits: { habits: [], log: {} }, goals: [], mood: {} };
  const once = mergeBackup(empty, incoming).merged;
  const twice = mergeBackup(once, incoming);
  assert.deepEqual(twice.merged, once);
  const s = twice.summary;
  assert.equal(s.habitsAdded + s.goalsAdded + s.completionsAdded + s.moodAdded, 0);
});

test('mergeBackup keeps existing mood on the same date', () => {
  const local = { habits: { habits: [], log: {} }, goals: [], mood: { '2026-12-01': 2 } };
  const incoming = { habits: { habits: [], log: {} }, goals: [], mood: { '2026-12-01': 5, '2026-12-02': 3 } };
  const { merged } = mergeBackup(local, incoming);
  assert.deepEqual(merged.mood, { '2026-12-01': 2, '2026-12-02': 3 });
});

test('validateBackup rejects a mood value outside 0 to 4', () => {
  const bad = { format: FMT, version: 1, data: { habits: { habits: [], log: {} }, mood: { '2026-12-01': 'great' } } };
  assert.equal(validateBackup(bad).ok, false);
  const bad2 = { format: FMT, version: 1, data: { habits: { habits: [], log: {} }, mood: { '2026-12-01': 9 } } };
  assert.equal(validateBackup(bad2).ok, false);
});

test('validateBackup rejects a goal whose target is not a positive whole number', () => {
  const bad = { format: FMT, version: 1, data: { habits: { habits: [], log: {} },
    goals: [{ id: 'g1', name: 'G', habitId: null, target: 'ten', due: null, created: '2026-12-01' }] } };
  assert.equal(validateBackup(bad).ok, false);
});
