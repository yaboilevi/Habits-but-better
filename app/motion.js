// Hooks for the theme animations in app/motion/*.css. This file only sets attributes and classes; it moves nothing itself.
//   html[data-theme]      id of the theme in use ('original' when none), so each motion stylesheet stays in its own theme
//   html[data-arriving]   present for a moment after a page load or a theme change, for one-time entrances
// The dashboard rebuilds its lists on every change. mark() compares before and after, so only what really changed animates:
//   .is-new (habit or goal just added), .is-ticked / .is-unticked (its row), .is-changed (day, week mark, bar, number, mood),
//   .is-picked (day just selected), #grid.turn-next / #grid.turn-prev (month turned), --was (a bar's earlier width)
(function () {
  'use strict';
  const root = document.documentElement;
  const ARRIVE_MS = 1600;
  let timer = null;

  function arrive() {
    clearTimeout(timer);
    root.removeAttribute('data-arriving');
    void root.offsetWidth; // restart entrances that are already running
    root.setAttribute('data-arriving', '');
    timer = setTimeout(() => root.removeAttribute('data-arriving'), ARRIVE_MS);
  }

  function sync() {
    let t = null;
    try { t = JSON.parse(localStorage.getItem('habits-theme')); } catch (e) { /* original */ }
    const id = (t && t.id) || 'original';
    if (root.dataset.theme === id) return;
    root.dataset.theme = id;
    arrive();
  }

  const all = sel => Array.from(document.querySelectorAll(sel));
  const rowKey = li => { const b = li.querySelector('[data-del], [data-gdel]'); return b ? b.dataset.del || b.dataset.gdel : ''; };
  const stateOf = el => (el.className.match(/\bst-\w+/) || [''])[0];
  const barKey = i => { const li = i.closest('li'), n = li && li.querySelector('.sn, strong'); return li ? li.parentElement.id + '|' + (rowKey(li) || (n ? n.textContent : '')) : ''; };
  const NUMBERS = ['#best .big', '#trophy .big-s', '#focus-count', '#mood-now'];

  function snap() {
    const picked = document.querySelector('#grid .is-sel'), first = document.querySelector('#grid [data-date]');
    const s = { rows: new Set(), ticks: {}, days: {}, bars: {}, nums: {}, picked: picked ? picked.dataset.date : '', first: first ? first.dataset.date : '' };
    s.day = (document.getElementById('sel-label') || {}).textContent;
    all('#habit-list li, #goal-list li').forEach(li => s.rows.add(rowKey(li)));
    all('[data-tick], [data-focus]').forEach(c => { s.ticks[c.dataset.tick ? 't' + c.dataset.tick : 'f' + c.dataset.focus] = c.defaultChecked; }); // as last drawn, before the click
    all('#grid [data-date]').forEach(d => { s.days[d.dataset.date] = stateOf(d); });
    s.week = all('#week-strip .wd').map(stateOf);
    all('.w .bar > i').forEach(i => { s.bars[barKey(i)] = i.style.width; });
    NUMBERS.forEach(q => { const n = document.querySelector(q); s.nums[q] = n ? n.textContent : ''; });
    return s;
  }

  function mark(was) {
    if (!was || !was.first) return; // first draw of the page: nothing changed yet
    const now = snap(), grid = document.getElementById('grid');
    all('#habit-list li, #goal-list li').forEach(li => { const k = rowKey(li); if (k && !was.rows.has(k)) li.classList.add('is-new'); });
    all('[data-tick], [data-focus]').forEach(c => {
      const k = c.dataset.tick ? 't' + c.dataset.tick : 'f' + c.dataset.focus;
      if (c.dataset.tick && was.day !== now.day) return; // another day's ticks, not a change
      if (k in was.ticks && c.checked !== was.ticks[k]) c.closest('li').classList.add(c.checked ? 'is-ticked' : 'is-unticked');
    });
    grid.classList.remove('turn-next', 'turn-prev');
    if (now.first !== was.first) {
      void grid.offsetWidth;
      grid.classList.add(now.first > was.first ? 'turn-next' : 'turn-prev');
    } else {
      all('#grid [data-date]').forEach(d => {
        if (was.days[d.dataset.date] !== stateOf(d)) d.classList.add('is-changed');
        if (now.picked !== was.picked && d.dataset.date === now.picked) d.classList.add('is-picked');
      });
    }
    all('#week-strip .wd').forEach((d, i) => { if (was.week[i] !== stateOf(d)) d.classList.add('is-changed'); });
    all('.w .bar > i').forEach(i => {
      const w = was.bars[barKey(i)];
      if (w !== undefined && w !== i.style.width) { i.style.setProperty('--was', w); i.classList.add('is-changed'); }
    });
    NUMBERS.forEach(q => { 
      const n = document.querySelector(q);
      if (!n) return;
      n.classList.remove('is-changed');
      if (was.nums[q] !== n.textContent) { void n.offsetWidth; n.classList.add('is-changed'); }
    });
  }

  window.Motion = { sync, snap, mark };
  sync();
})();
