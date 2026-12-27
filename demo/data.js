// Shared data layer. Owned by the lead. Do not edit from agent tasks; request changes instead.
// Habits: same key/shape as js/app.js so existing data carries over.
//   S = { habits: [{ id, name, type:'daily'|'weekly'|'monthly', days:[], created:'YYYY-MM-DD' }],
//         log: { 'YYYY-MM-DD': { [habitId]: 1 } } }
// Goals (new): stored under GKEY as an array:
//   [{ id, name, habitId|null, target:int (completions), due:'YYYY-MM-DD'|null, created }]
const KEY = 'habits-v1';
const GKEY = 'habits-goals-v1';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Corrupt or wrong-shaped storage falls back to empty instead of breaking the page.
function readJSON(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function loadS() {
  const v = readJSON(KEY);
  if (!v || typeof v !== 'object' || !Array.isArray(v.habits)) return { habits: [], log: {} };
  if (!v.log || typeof v.log !== 'object') v.log = {};
  return v;
}
function saveS(S) { localStorage.setItem(KEY, JSON.stringify(S)); }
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
