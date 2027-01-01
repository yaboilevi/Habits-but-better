// Shared data layer. Owned by the lead. Do not edit from agent tasks; request changes instead.
// Habits: same key/shape as js/app.js so existing data carries over.
//   S = { habits: [{ id, name, type:'daily'|'weekly'|'monthly', days:[], created:'YYYY-MM-DD' }],
//         log: { 'YYYY-MM-DD': { [habitId]: 1 } } }
// Goals (new): stored under GKEY as an array:
//   [{ id, name, habitId|null, target:int (completions), due:'YYYY-MM-DD'|null, created }]
const KEY = 'habits-v1';
const GKEY = 'habits-goals-v1';
const CORRUPT_KEY = 'habits-v1-corrupt';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Data version stored as S.version. Missing version = 0 (saves from before versioning).
// 1 = current shape (habits + log, nothing renamed yet).
const DATA_VERSION = 1;

// Pure: upgrades parsed habits data to DATA_VERSION. Never removes habits, log entries or unknown keys.
// Idempotent: migrating current data returns an equal object.
function migrate(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return data;
  const out = Object.assign({}, data);
  const from = typeof out.version === 'number' ? out.version : 0;
  if (from < 1) {
    if (out.habits === undefined) out.habits = [];
    if (out.log === undefined) out.log = {};
    if (Array.isArray(out.habits)) {
      out.habits = out.habits.map(h => (h && typeof h === 'object' && h.days === undefined) ? Object.assign({}, h, { days: [] }) : h);
    }
  }
  if (from < DATA_VERSION) out.version = DATA_VERSION;
  return out;
}

// Set when stored habits exist but cannot be read. While set, saveS refuses to write so the
// unreadable original (kept under CORRUPT_KEY) is never overwritten with empty data.
let storageLoadFailed = false;

// Corrupt or wrong-shaped storage falls back to empty instead of breaking the page.
function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function loadS() {
  let raw;
  try { raw = localStorage.getItem(KEY); } catch (e) { storageLoadFailed = true; return { habits: [], log: {} }; }
  if (raw === null) { storageLoadFailed = false; return { habits: [], log: {} }; }
  let v = null;
  try { v = JSON.parse(raw); } catch (e) { v = null; }
  if (!v || typeof v !== 'object' || !Array.isArray(v.habits)) {
    storageLoadFailed = true;
    try { if (localStorage.getItem(CORRUPT_KEY) === null) localStorage.setItem(CORRUPT_KEY, raw); } catch (e) { /* keep going */ }
    return { habits: [], log: {} };
  }
  storageLoadFailed = false;
  const S = migrate(v);
  if (!S.log || typeof S.log !== 'object') S.log = {};
  return S;
}
function saveS(S) {
  if (storageLoadFailed) { console.warn('Habit data could not be read; changes are not saved over it.'); return; }
  localStorage.setItem(KEY, JSON.stringify(Object.assign({}, S, { version: DATA_VERSION })));
}
function loadG() { const v = readJSON(GKEY); return Array.isArray(v) ? v : []; }
function saveG(G) { localStorage.setItem(GKEY, JSON.stringify(G)); }

function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function add(s, n) { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
function today() { return ymd(new Date()); }

// Does habit h apply on date string s?
function applies(h, s) {
  if (s < h.created) return false;
  if (h.type === 'daily') return true;
  const d = pd(s);
  return h.days.includes(h.type === 'weekly' ? d.getDay() : d.getDate());
}
function done(S, h, s) { return !!(S.log[s] && S.log[s][h.id]); }
function dayHabits(S, s) { return S.habits.filter(h => applies(h, s)); }
function toggle(S, id, s) {
  const L = S.log[s] || (S.log[s] = {});
  if (L[id]) delete L[id]; else L[id] = 1;
  if (!Object.keys(L).length) delete S.log[s];
}
function deleteHabit(S, id) {
  S.habits = S.habits.filter(h => h.id !== id);
  for (const s in S.log) { delete S.log[s][id]; if (!Object.keys(S.log[s]).length) delete S.log[s]; }
}
function schedLabel(h) {
  if (h.type === 'daily') return 'Daily';
  if (h.type === 'weekly') return h.days.map(i => DAYS[i]).join(' ');
  return 'Days ' + h.days.join(', ');
}
// Current streak of consecutive applicable days done, ending today (today not yet done does not break it).
function streak(S, h) {
  let s = today(), n = 0;
  for (let i = 0; i < 400; i++) {
    if (applies(h, s)) { if (done(S, h, s)) n++; else if (s !== today()) break; }
    s = add(s, -1);
  }
  return n;
}
// Per-day rollup from first habit start to today: [{date, applicable, completed, full}]
function dailyRollup(S) {
  const out = [];
  const starts = S.habits.map(h => h.created).sort();
  if (!starts.length) return out;
  const T = today();
  for (let s = starts[0]; s <= T; s = add(s, 1)) {
    const a = dayHabits(S, s);
    if (!a.length) continue;
    const k = a.filter(h => done(S, h, s)).length;
    out.push({ date: s, applicable: a.length, completed: k, full: k === a.length });
  }
  return out;
}
// Goal progress: completions of its habit (or all habits if habitId null) from created to today, capped at target.
function goalProgress(S, g) {
  let n = 0;
  for (const s in S.log) {
    if (s < g.created) continue;
    for (const id in S.log[s]) if (!g.habitId || g.habitId === id) n++;
  }
  return { count: n, target: g.target, pct: g.target ? Math.min(1, n / g.target) : 0, complete: n >= g.target };
}
function esc(t) { return String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }

const dataApi = { DATA_VERSION, migrate };
if (typeof module !== 'undefined' && module.exports) module.exports = dataApi;
if (typeof window !== 'undefined') window.DataStore = dataApi;
