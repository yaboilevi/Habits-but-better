// Backup export/import logic. Pure functions: they take and return plain objects and never touch storage.
// settings.js reads and writes localStorage and calls these.
(function () {
  'use strict';
  const BACKUP_FORMAT = 'habits-but-better-backup';
  const BACKUP_VERSION = 1;
  const TYPES = ['daily', 'weekly', 'monthly'];

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }

  // The data layer (app/data.js) owns DATA_VERSION and migrate(). In node, require it;
  // in the browser it is already loaded as window.DataStore.
  function dataApi() {
    if (typeof require === 'function' && typeof module !== 'undefined' && module.exports) return require('./data.js');
    return window.DataStore;
  }

  function buildBackup(stored, now) {
    const s = stored || {};
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      dataVersion: dataApi().DATA_VERSION,
      exported: now.toISOString(),
      data: {
        habits: isObj(s.habits) ? dataApi().migrate(s.habits) : { habits: [], log: {} },
        goals: Array.isArray(s.goals) ? s.goals : [],
        mood: isObj(s.mood) ? s.mood : {},
      },
    };
  }

  function checkHabit(h) {
    if (!isObj(h)) return 'a habit is not an object';
    if (typeof h.id !== 'string' || !h.id) return 'a habit has no id';
    if (typeof h.name !== 'string') return 'a habit has no name';
    if (!TYPES.includes(h.type)) return 'a habit has an unknown type';
    if (!Array.isArray(h.days)) return 'a habit has no days list';
    if (typeof h.created !== 'string') return 'a habit has no start date';
    return null;
  }

  function validateBackup(obj) {
    if (!isObj(obj)) return { ok: false, error: 'the file is not a backup object' };
    if (obj.format !== BACKUP_FORMAT) return { ok: false, error: 'the file format is not ' + BACKUP_FORMAT };
    if (obj.version !== BACKUP_VERSION) return { ok: false, error: 'unsupported backup version ' + obj.version };
    if (!isObj(obj.data)) return { ok: false, error: 'the backup has no data' };
    const dv = dataApi().DATA_VERSION;
    // Backups made before data versioning have no dataVersion; they are migrated below.
    if (obj.dataVersion !== undefined && (!Number.isInteger(obj.dataVersion) || obj.dataVersion > dv)) {
      return { ok: false, error: 'the backup was made by a newer version of the app' };
    }
    const d = obj.data;
    const habits = isObj(d.habits) ? dataApi().migrate(d.habits) : d.habits;
    if (!isObj(habits) || !Array.isArray(habits.habits) || !isObj(habits.log)) {
      return { ok: false, error: 'the habits section is malformed' };
    }
    for (const h of habits.habits) {
      const err = checkHabit(h);
      if (err) return { ok: false, error: err };
    }
    if (d.goals !== undefined && !Array.isArray(d.goals)) return { ok: false, error: 'the goals section is malformed' };
    for (const g of d.goals || []) {
      if (!isObj(g) || typeof g.id !== 'string' || !g.id || typeof g.name !== 'string') {
        return { ok: false, error: 'a goal is malformed' };
      }
      if (!Number.isInteger(g.target) || g.target < 1) return { ok: false, error: 'a goal has an invalid target' };
    }
    if (d.mood !== undefined && !isObj(d.mood)) return { ok: false, error: 'the mood section is malformed' };
    for (const date in d.mood || {}) {
      const v = d.mood[date];
      if (!Number.isInteger(v) || v < 0 || v > 4) return { ok: false, error: 'a mood value is outside 0 to 4' };
    }
    return {
      ok: true,
      data: {
        habits: habits,
        goals: d.goals || [],
        mood: d.mood || {},
      },
    };
  }

  function mergeBackup(local, incoming) {
    const merged = {
      habits: Object.assign({}, local.habits, { habits: local.habits.habits.slice(), log: JSON.parse(JSON.stringify(local.habits.log)) }),
      goals: local.goals.slice(),
      mood: Object.assign({}, local.mood),
    };
    const summary = { habitsAdded: 0, goalsAdded: 0, completionsAdded: 0, moodAdded: 0 };

    const habitIds = new Set(merged.habits.habits.map(h => h.id));
    for (const h of incoming.habits.habits) {
      if (!habitIds.has(h.id)) { habitIds.add(h.id); merged.habits.habits.push(h); summary.habitsAdded++; }
    }

    const goalIds = new Set(merged.goals.map(g => g.id));
    for (const g of incoming.goals) {
      if (!goalIds.has(g.id)) { goalIds.add(g.id); merged.goals.push(g); summary.goalsAdded++; }
    }

    for (const date in incoming.habits.log) {
      const day = incoming.habits.log[date];
      if (!isObj(day)) continue;
      for (const id in day) {
        const localDay = merged.habits.log[date] || (merged.habits.log[date] = {});
        if (!localDay[id]) { localDay[id] = 1; summary.completionsAdded++; }
      }
    }

    for (const date in incoming.mood) {
      if (!(date in merged.mood)) { merged.mood[date] = incoming.mood[date]; summary.moodAdded++; }
    }

    return { merged, summary };
  }

  const api = { BACKUP_FORMAT, BACKUP_VERSION, buildBackup, validateBackup, mergeBackup };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.Backup = api;
})();
