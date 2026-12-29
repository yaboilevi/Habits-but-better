// Streak score. Pure functions: they take habits, the log and a 'YYYY-MM-DD' today string, and never touch the DOM or storage.
// Shape: habits = [{ id, name, type:'daily'|'weekly'|'monthly', days:[], created:'YYYY-MM-DD' }],
//        log = { 'YYYY-MM-DD': { [habitId]: 1 } }
//
// Algorithm, per habit:
//  - The habit is split into periods: each day (daily), each Sunday-to-Saturday week (weekly), each calendar month (monthly).
//    Periods run from the period containing the habit's start date up to the period containing today.
//  - A period is "hit" if the habit was checked at least once inside it. A weekly habit done once in its week is a full hit.
//  - Walking the periods in order: a hit adds 1 to the run. A single miss leaves the run unchanged (one slip is forgiven).
//    Two misses in a row reset the run to 0.
//  - The period containing today is open: if it is not hit yet, it is skipped, so it neither adds nor breaks the run.
//  - score = the run at today. record = the highest run reached at any point in history.
// Across habits: score and record are the best value over all habits.
(function () {
  'use strict';
  const MS_DAY = 86400000;

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

  // Parse 'YYYY-MM-DD' into a day number (days since 1970-01-01, UTC arithmetic so DST cannot shift it).
  function dayNum(s) {
    const [y, m, d] = String(s).split('-').map(Number);
    return Math.round(Date.UTC(y, m - 1, d) / MS_DAY);
  }
  function weekday(dn) { return new Date(dn * MS_DAY).getUTCDay(); }
  function monthNum(dn) { const d = new Date(dn * MS_DAY); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }

  // Period key for a day number: a day, the Sunday starting its week, or the year*12+month.
  function periodKey(type, dn) {
    if (type === 'weekly') return dn - weekday(dn);
    if (type === 'monthly') return monthNum(dn);
    return dn;
  }

  // Every period key from the start day through today, in order.
  function periodKeys(type, startDn, todayDn) {
    const out = [];
    if (type === 'monthly') {
      for (let k = monthNum(startDn); k <= monthNum(todayDn); k++) out.push(k);
    } else if (type === 'weekly') {
      for (let k = periodKey(type, startDn); k <= todayDn; k += 7) out.push(k);
    } else {
      for (let k = startDn; k <= todayDn; k++) out.push(k);
    }
    return out;
  }

  // Walk one habit. Returns { score, record } for that habit.
  function scoreHabit(h, log, todayStr) {
    if (!isObj(h) || typeof h.created !== 'string') return { score: 0, record: 0 };
    const todayDn = dayNum(todayStr), startDn = dayNum(h.created);
    if (!(startDn <= todayDn)) return { score: 0, record: 0 };
    const type = h.type === 'weekly' || h.type === 'monthly' ? h.type : 'daily';

    // Collect the period keys in which the habit was checked (days after today are ignored).
    const hit = new Set();
    for (const s in log) {
      if (!isObj(log[s]) || !log[s][h.id] || s > todayStr) continue;
      const dn = dayNum(s);
      if (dn >= startDn) hit.add(periodKey(type, dn));
    }

    const todayKey = periodKey(type, todayDn);
    let run = 0, record = 0, lastMiss = false;
    for (const k of periodKeys(type, startDn, todayDn)) {
      if (hit.has(k)) { run++; lastMiss = false; }
      else if (k === todayKey) { /* open period: not yet a miss */ }
      else if (lastMiss) { run = 0; }
      else { lastMiss = true; }
      if (run > record) record = run;
    }
    return { score: run, record };
  }

  function computeStreakScore(habits, log, today) {
    let score = 0, record = 0;
    for (const h of Array.isArray(habits) ? habits : []) {
      const r = scoreHabit(h, isObj(log) ? log : {}, today);
      if (r.score > score) score = r.score;
      if (r.record > record) record = r.record;
    }
    return { score, record: Math.max(record, score) };
  }

  function streakRuleText() {
    return 'Your streak counts each day, week or month you complete a habit. One missed day or week does not break it; two in a row do. ' +
      'A weekly or monthly habit counts as done when you check it once in that week or month.';
  }

  const api = { computeStreakScore, streakRuleText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Streak = api;
})();
