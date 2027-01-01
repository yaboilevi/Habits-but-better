const test = require('node:test');
const assert = require('node:assert/strict');
const { computeStreakScore, streakRuleText } = require('../app/streak.js');

const T = '2026-12-28'; // a Monday

// Build a log that checks a habit on each listed date.
function logOf(id, dates) {
  const log = {};
  for (const s of dates) log[s] = { [id]: 1 };
  return log;
}

// Every date from start to end inclusive, as 'YYYY-MM-DD'.
function range(start, end) {
  const out = [];
  for (let d = new Date(start + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

test('empty data gives a zero score and record', () => {
  assert.deepEqual(computeStreakScore([], {}, T), { score: 0, record: 0 });
  assert.deepEqual(computeStreakScore(undefined, undefined, T), { score: 0, record: 0 });
});

test('a plain daily run counts every checked day', () => {
  const h = { id: 'h1', name: 'Read', type: 'daily', days: [], created: '2026-12-20' };
  const log = logOf('h1', range('2026-12-20', T));
  assert.deepEqual(computeStreakScore([h], log, T), { score: 9, record: 9 });
});

test('a single missed day does not erase the run', () => {
  const h = { id: 'h1', name: 'Read', type: 'daily', days: [], created: '2026-12-20' };
  // Missed 2026-12-24 only, done every other day up to today.
  const dates = range('2026-12-20', T).filter(s => s !== '2026-12-24');
  const r = computeStreakScore([h], logOf('h1', dates), T);
  assert.equal(r.score, 8);
  assert.ok(r.record >= r.score);
});

test('two missed days in a row break the run', () => {
  const h = { id: 'h1', name: 'Read', type: 'daily', days: [], created: '2026-12-20' };
  // Missed 2026-12-24 and 2026-12-25, done on the rest.
  const dates = range('2026-12-20', T).filter(s => s !== '2026-12-24' && s !== '2026-12-25');
  const r = computeStreakScore([h], logOf('h1', dates), T);
  assert.equal(r.score, 3); // 26, 27, 28
  assert.equal(r.record, 4); // 20, 21, 22, 23 before the break
});

test('a weekly habit done once in its week counts as a full week', () => {
  // Weekly on Wednesday (3), started in the week of 2026-12-06 (Sunday start).
  const h = { id: 'w1', name: 'Clean', type: 'weekly', days: [3], created: '2026-12-02' };
  // One check on Wednesday in each of the weeks starting 12-06, 12-13, 12-20 (current week 12-27 not yet done).
  const log = logOf('w1', ['2026-12-09', '2026-12-16', '2026-12-23']);
  assert.equal(computeStreakScore([h], log, T).score, 3);
  // Checking on a different day of the same week still counts once.
  const log2 = logOf('w1', ['2026-12-06', '2026-12-16', '2026-12-23']);
  assert.equal(computeStreakScore([h], log2, T).score, 3);
});

test('record is never less than score', () => {
  const h = { id: 'h1', name: 'Read', type: 'daily', days: [], created: '2026-12-01' };
  const log = logOf('h1', range('2026-12-01', '2026-12-10'));
  const r = computeStreakScore([h], log, T);
  assert.equal(r.score, 0);
  assert.equal(r.record, 10);
  assert.ok(r.record >= r.score);
});

test('streakRuleText returns a non-empty string', () => {
  const text = streakRuleText();
  assert.equal(typeof text, 'string');
  assert.ok(text.trim().length > 0);
});
