const $ = s => document.querySelector(s);
const KEY = 'habits-v1';
let S = JSON.parse(localStorage.getItem(KEY)) || { habits: [], log: {} };
const T = ymd(new Date());
let sel = T, view = new Date(), type = 'daily', picked = new Set();
view.setDate(1);

function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function add(s, n) { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
function esc(t) { return String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }
function save() { localStorage.setItem(KEY, JSON.stringify(S)); }
function applies(h, s) {
  if (s < h.created) return false;
  if (h.type === 'daily') return true;
  const d = pd(s);
  return h.days.includes(h.type === 'weekly' ? d.getDay() : d.getDate());
}
function done(h, s) { return !!(S.log[s] && S.log[s][h.id]); }
function dayHabits(s) { return S.habits.filter(h => applies(h, s)); }
function toggle(id, s) {
  const L = S.log[s] || (S.log[s] = {});
  if (L[id]) delete L[id]; else L[id] = 1;
  if (!Object.keys(L).length) delete S.log[s];
  save(); render();
}
function pick(s) { sel = s; const d = pd(s); view = new Date(d.getFullYear(), d.getMonth(), 1); render(); }
function flip(v) { picked.has(v) ? picked.delete(v) : picked.add(v); renderDays(); }
function del(id) {
  if (!confirm('Delete this habit and its history?')) return;
  S.habits = S.habits.filter(h => h.id !== id);
  for (const s in S.log) { delete S.log[s][id]; if (!Object.keys(S.log[s]).length) delete S.log[s]; }
  save(); render();
}
function sched(h) {
  if (h.type === 'daily') return 'Daily';
  if (h.type === 'weekly') return h.days.map(i => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][i]).join(' ');
  return 'Days ' + h.days.join(', ');
}
function stats() {
  let followed = 0, missed = 0, inst = 0, hit = 0;
  const starts = S.habits.map(h => h.created).sort();
  if (starts.length) {
    for (let s = starts[0]; s <= T; s = add(s, 1)) {
      const a = dayHabits(s);
      if (!a.length) continue;
      const k = a.filter(h => done(h, s)).length;
      inst += a.length; hit += k;
      if (k === a.length) followed++; else if (s < T) missed++;
    }
  }
  return { followed, missed, pct: inst ? Math.round(hit / inst * 100) : 0 };
}
function streak(h) {
  let s = T, n = 0;
  for (let i = 0; i < 400; i++) {
    if (applies(h, s)) { if (done(h, s)) n++; else if (s !== T) break; }
    s = add(s, -1);
  }
  return n;
}

function render() { renderWeek(); renderGrid(); renderDay(); renderTable(); renderStats(); renderHabits(); renderDays(); }

function renderWeek() {
  const start = add(sel, -pd(sel).getDay());
  let h = '';
  for (let i = 0; i < 7; i++) {
    const s = add(start, i);
    h += `<button class="${s === sel ? 'sel' : ''} ${s === T ? 'today' : ''}" onclick="pick('${s}')"><small>${'SMTWTFS'[i]}</small>${pd(s).getDate()}</button>`;
  }
  $('#week').innerHTML = h;
}

function renderGrid() {
  const y = view.getFullYear(), m = view.getMonth();
  $('#mon').textContent = view.toLocaleString('default', { month: 'long', year: 'numeric' });
  let h = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<div><small>${x}</small></div>`).join('');
  for (let i = 0; i < view.getDay(); i++) h += '<div class="cell blank"></div>';
  const n = new Date(y, m + 1, 0).getDate();
  for (let d = 1; d <= n; d++) {
    const s = ymd(new Date(y, m, d));
    const a = dayHabits(s);
    const k = a.filter(x => done(x, s)).length;
    const c = a.length && k === a.length ? 'full' : a.length && s < T ? 'miss' : '';
    h += `<button class="cell ${c} ${s === T ? 'today' : ''} ${s === sel ? 'sel' : ''}" onclick="pick('${s}')">${d}${a.length ? `<small>${k}/${a.length}</small>` : ''}</button>`;
  }
  $('#grid').innerHTML = h;
}

function renderDay() {
  const a = dayHabits(sel);
  $('#dayT').textContent = pd(sel).toLocaleDateString('default', { weekday: 'long', month: 'short', day: 'numeric' }) + (sel === T ? ' (today)' : '');
  $('#list').innerHTML = a.length
    ? a.map(h => `<label class="check"><input type="checkbox" ${done(h, sel) ? 'checked' : ''} onchange="toggle('${h.id}','${sel}')"><span>${esc(h.name)}</span></label>`).join('')
    : '<p class="mute">Nothing scheduled. Add a habit below.</p>';
}

function renderTable() {
  if (!S.habits.length) { $('#table').innerHTML = '<p class="mute">No habits yet.</p>'; return; }
  const y = view.getFullYear(), m = view.getMonth(), n = new Date(y, m + 1, 0).getDate();
  let h = '<table><tr><th>Habit</th>';
  for (let d = 1; d <= n; d++) h += `<th>${d}</th>`;
  h += '</tr>';
  for (const x of S.habits) {
    h += `<tr><td>${esc(x.name)}</td>`;
    for (let d = 1; d <= n; d++) {
      const s = ymd(new Date(y, m, d));
      let c = '', t = '';
      if (applies(x, s)) {
        if (done(x, s)) { c = 'y'; t = '✓'; }
        else if (s < T) { c = 'n'; t = '✗'; }
        else t = '·';
      }
      h += `<td class="${c}">${t}</td>`;
    }
    h += '</tr>';
  }
  $('#table').innerHTML = h + '</table>';
}

function renderStats() {
  const g = stats();
  $('#stats').innerHTML =
    `<div class="stat"><span>Days followed</span><b>${g.followed}</b></div>` +
    `<div class="stat"><span>Days missed</span><b>${g.missed}</b></div>` +
    `<div class="stat"><span>Completion rate</span><b>${g.pct}%</b></div>` +
    S.habits.map(h => `<div class="stat"><span>${esc(h.name)}</span><b>🔥 ${streak(h)}</b></div>`).join('');
}

function renderHabits() {
  $('#habits').innerHTML = S.habits.length
    ? S.habits.map(h => `<div class="stat"><span>${esc(h.name)} <small class="mute">${sched(h)}</small></span><button class="del" onclick="del('${h.id}')">Delete</button></div>`).join('')
    : '<p class="mute">No habits yet.</p>';
}

function renderDays() {
  const b = $('#days');
  b.hidden = type === 'daily';
  if (type === 'daily') return;
  const labels = type === 'weekly' ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] : Array.from({ length: 31 }, (_, i) => i + 1);
  b.innerHTML = labels.map((l, i) => {
    const v = type === 'weekly' ? i : i + 1;
    return `<button type="button" class="chip ${picked.has(v) ? 'on' : ''}" onclick="flip(${v})">${l}</button>`;
  }).join('');
}

$('#type').onchange = e => { type = e.target.value; picked.clear(); renderDays(); };
$('#add').onclick = () => {
  const name = $('#name').value.trim();
  if (!name) return;
  if (type !== 'daily' && !picked.size) return alert('Pick at least one day.');
  S.habits.push({ id: Date.now().toString(36), name, type, days: [...picked].sort((a, b) => a - b), created: T });
  save();
  $('#name').value = '';
  picked.clear();
  render();
};
$('#prev').onclick = () => { view = new Date(view.getFullYear(), view.getMonth() - 1, 1); render(); };
$('#next').onclick = () => { view = new Date(view.getFullYear(), view.getMonth() + 1, 1); render(); };

render();
