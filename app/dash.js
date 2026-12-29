(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  let S = loadS();
  let G = loadG();
  let sel = today();
  const t0 = pd(sel);
  let view = { y: t0.getFullYear(), m: t0.getMonth() };
  const pick = new Set();

  const fmtDay = s => { const d = pd(s); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()].slice(0, 3); };

  // none: no habit applies; full/partial/missed from the log; open: today or future with nothing ticked yet
  function dayInfo(s) {
    const a = dayHabits(S, s);
    const k = a.filter(h => done(S, h, s)).length;
    let st = 'none';
    if (a.length && s <= today()) {
      if (k === a.length) st = 'full';
      else if (k > 0) st = 'partial';
      else st = s < today() ? 'missed' : 'open';
    }
    return { a, k, st };
  }

  function renderCal() {
    $('#cal-title').textContent = MONTHS[view.m] + ' ' + view.y;
    const T = today();
    const offset = new Date(view.y, view.m, 1).getDay();
    const count = new Date(view.y, view.m + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < offset; i++) cells.push('<span aria-hidden="true"></span>');
    for (let d = 1; d <= count; d++) {
      const s = ymd(new Date(view.y, view.m, d));
      const { a, k, st } = dayInfo(s);
      const cls = ['day', 'st-' + st];
      if (s === T) cls.push('is-today');
      if (s === sel) cls.push('is-sel');
      const dots = a.map(h => '<i class="' + (done(S, h, s) ? 'on' : '') + '"></i>').join('');
      cells.push('<button type="button" class="' + cls.join(' ') + '" data-date="' + s + '" aria-pressed="' + (s === sel) +
        '" aria-label="' + fmtDay(s) + ', ' + STATE_TXT[st] + ', ' + k + ' of ' + a.length + ' done"><span class="n">' + d + '</span><span class="g" aria-hidden="true"></span><span class="dots">' + dots + '</span></button>');
    }
    $('#grid').innerHTML = cells.join('');
  }

  function renderHabits() {
    $('#sel-label').textContent = fmtDay(sel) + (sel === today() ? ' (today)' : '');
    const ul = $('#habit-list');
    if (!S.habits.length) { ul.innerHTML = '<li class="empty">No habits yet. Add one above.</li>'; return; }
    ul.innerHTML = S.habits.map(h => {
      const due = applies(h, sel);
      return '<li class="habit' + (due ? '' : ' off') + '">' +
        '<label class="tick"><input type="checkbox" data-tick="' + h.id + '"' + (done(S, h, sel) ? ' checked' : '') + (due ? '' : ' disabled') + '>' +
        '<span class="hn">' + esc(h.name) + '</span><small>' + (due ? esc(schedLabel(h)) : 'Not scheduled') + '</small></label>' +
        '<button type="button" class="icon" data-del="' + h.id + '" aria-label="Delete ' + esc(h.name) + '">&times;</button></li>';
    }).join('');
  }

  // Score and rule come from streak.js (window.Streak). Falls back to the best single-habit streak if it is not loaded.
  function streakApi() {
    return (typeof window !== 'undefined' && window.Streak) || null;
  }

  function renderStreak() {
    const api = streakApi();
    const rows = S.habits.map(h => ({ h, n: api ? api.computeStreakScore([h], S.log, today()).score : streak(S, h) }));
    const best = rows.reduce((m, r) => Math.max(m, r.n), 0);
    const score = api ? api.computeStreakScore(S.habits, S.log, today()).score : best;
    $('#best').innerHTML = '<span class="big">' + score + '</span><span>' + (score === 1 ? 'day' : 'days') + ' current best</span>';
    $('#streak-rule').textContent = api ? api.streakRuleText() : '';
    const max = Math.max(best, 1);
    $('#streak-list').innerHTML = rows.length
      ? rows.map(r => '<li><span class="sn">' + esc(r.h.name) + '</span><span class="bar"><i style="width:' + Math.round(r.n / max * 100) +
          '%"></i></span><b>' + r.n + '</b></li>').join('')
      : '<li class="empty">Add a habit to start a streak.</li>';
  }

  function renderGoalScope() {
    const sc = $('#gscope');
    const cur = sc.value;
    sc.innerHTML = '<option value="">All habits</option>' + S.habits.map(h => '<option value="' + h.id + '">' + esc(h.name) + '</option>').join('');
    sc.value = cur;
  }

  function renderGoals() {
    renderGoalScope();
    const ul = $('#goal-list');
    if (!G.length) { ul.innerHTML = '<li class="empty">No goals yet.</li>'; return; }
    const T = today();
    ul.innerHTML = G.map(g => {
      const p = goalProgress(S, g);
      const h = g.habitId ? S.habits.find(x => x.id === g.habitId) : null;
      const scope = g.habitId ? (h ? esc(h.name) : 'Deleted habit') : 'All habits';
      const cls = ['goal'];
      if (p.complete) cls.push('is-done');
      if (g.due && g.due < T && !p.complete) cls.push('late');
      return '<li class="' + cls.join(' ') + '"><div class="goal-top"><strong>' + esc(g.name) + '</strong>' +
        '<button type="button" class="icon" data-gdel="' + g.id + '" aria-label="Delete goal ' + esc(g.name) + '">&times;</button></div>' +
        '<div class="bar"><i style="width:' + Math.round(p.pct * 100) + '%"></i></div>' +
        '<div class="gmeta">' + scope + ' · ' + p.count + ' / ' + g.target + (p.complete ? ' · Complete' : '') +
        (g.due ? ' · due ' + fmtDay(g.due) : '') + '</div></li>';
    }).join('');
  }

  function renderChips() {
    const type = $('#htype').value;
    $('#hdays-wrap').hidden = type === 'daily';
    if (type === 'daily') return;
    const weekly = type === 'weekly';
    $('#hdays-legend').textContent = weekly ? 'Repeat on' : 'Dates of the month';
    const vals = weekly ? [0, 1, 2, 3, 4, 5, 6] : Array.from({ length: 31 }, (_, i) => i + 1);
    $('#hdays').innerHTML = vals.map(v => '<button type="button" class="chip" data-v="' + v + '" aria-pressed="' +
      pick.has(v) + '" aria-label="' + (weekly ? DAYS[v] : 'Day ' + v) + '">' + (weekly ? DAYS[v] : v) + '</button>').join('');
  }

  // ---- Dashboard widgets ----
  const MOODS = ['\u{1F61E}', '\u{1F615}', '\u{1F610}', '\u{1F642}', '\u{1F604}'];
  const MOOD_NAMES = ['Rough', 'Meh', 'Okay', 'Good', 'Great'];
  const MOOD_KEY = 'habits-mood-v1';
  const loadM = () => { try { const v = JSON.parse(localStorage.getItem(MOOD_KEY)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const saveM = v => localStorage.setItem(MOOD_KEY, JSON.stringify(v));
  let M = loadM();
  let lottery = null;
  let lotSpinning = false;
  const dueOn = s => dayHabits(S, s);
  const undoneOn = s => dueOn(s).filter(h => !done(S, h, s));
  const dayDiff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const SYM = { full: '\u2713', partial: '\u00BD', missed: '\u2715', open: '\u2022', upcoming: '', none: '\u00B7' };
  const STATE_TXT = { full: 'full', partial: 'partial', missed: 'missed', open: 'to do', upcoming: 'upcoming', none: 'no habits' };

  function renderFocus() {
    const T = today(), due = dueOn(T), left = undoneOn(T).length;
    $('#focus-count').textContent = due.length ? left + ' of ' + due.length + ' left' : 'Nothing due today';
    $('#focus-list').innerHTML = due.map(h => '<li class="habit"><label class="tick"><input type="checkbox" data-focus="' + h.id + '"' +
      (done(S, h, T) ? ' checked' : '') + '><span class="hn">' + esc(h.name) + '</span></label></li>').join('');
  }

  function renderNext() {
    const h = undoneOn(today())[0];
    $('#next-up').innerHTML = h
      ? '<p class="nx"><strong>' + esc(h.name) + '</strong></p><button type="button" class="btn primary" data-next="' + h.id + '">Tick</button>'
      : '<p class="empty">All done for today.</p>';
  }

  function renderLottery() {
    if (lotSpinning) return;
    const T = today(), und = undoneOn(T), due = dueOn(T), box = $('#lottery');
    if (!due.length) { box.innerHTML = '<p class="empty">Nothing left to spin.</p>'; return; }
    const cur = und.find(h => h.id === lottery);
    if (cur) {
      box.innerHTML = '<p class="nx"><strong>' + esc(cur.name) + '</strong></p><div class="row-btns"><button type="button" class="btn ghost" data-spin>Spin again</button>' +
        '<button type="button" class="btn primary" data-lot-tick="' + cur.id + '">Tick</button></div>';
    } else if (!und.length) {
      box.innerHTML = '<p class="empty">Nothing left to spin.</p><button type="button" class="btn primary" data-spin>Spin</button>';
    } else {
      box.innerHTML = '<p class="empty">' + und.length + ' left to pick from.</p><button type="button" class="btn primary" data-spin>Spin</button>';
    }
  }

  // Spin lasts at least 5 seconds and slows down on an ease-out curve.
  // One habit left: it always lands on that habit.
  // None left: it flashes the day's habits and a blank, and lands on blank.
  function spinLottery() {
    const T = today(), und = undoneOn(T), due = dueOn(T), box = $('#lottery');
    if (!due.length || lotSpinning) return;
    let result = '';
    if (und.length === 1) result = und[0].id;
    else if (und.length > 1) {
      const pool = und.filter(h => h.id !== lottery), src = pool.length ? pool : und;
      result = src[Math.floor(Math.random() * src.length)].id;
    }
    const frames = und.length ? und.map(h => h.name) : due.map(h => h.name).concat(['']);
    const restoreFocus = !!box.querySelector('button:focus');
    lotSpinning = true;
    box.setAttribute('aria-busy', 'true');
    box.innerHTML = '<p class="nx"><strong id="lot-text"></strong></p><button type="button" class="btn ghost" disabled>Spinning</button>';
    const text = $('#lot-text');
    const start = performance.now(), DUR = 5000;
    let i = 0;
    const step = () => {
      const p = Math.min(1, (performance.now() - start) / DUR);
      if (p >= 1) {
        lotSpinning = false;
        box.removeAttribute('aria-busy');
        lottery = result || null;
        const picked = result ? S.habits.find(x => x.id === result) : null;
        announce(picked ? 'Picked ' + picked.name : 'Nothing left to pick');
        renderLottery();
        if (restoreFocus) { const b = box.querySelector('[data-spin]'); if (b) b.focus(); }
        return;
      }
      text.textContent = frames[i++ % frames.length] || '\u00a0';
      setTimeout(step, 60 + 340 * (1 - Math.pow(1 - p, 3)));
    };
    step();
  }

  function renderWeek() {
    const T = today(), sun = add(T, -pd(T).getDay()), counts = {};
    let html = '';
    for (let i = 0; i < 7; i++) {
      const s = add(sun, i), { a, st } = dayInfo(s);
      let state = st;
      if (s > T) state = a.length ? 'upcoming' : 'none';
      counts[state] = (counts[state] || 0) + 1;
      html += '<li class="wd st-' + state + '"' + (s === T ? ' aria-current="date"' : '') + '>' +
        '<span class="wl" aria-hidden="true">' + DAYS[i].slice(0, 1) + '</span><span class="wdot" aria-hidden="true">' + SYM[state] + '</span>' +
        '<span class="sr-only">' + DAYS[i] + ': ' + STATE_TXT[state] + '</span></li>';
    }
    $('#week-strip').innerHTML = html;
    $('#week-caption').textContent = ['full', 'partial', 'missed', 'open', 'upcoming'].filter(k => counts[k])
      .map(k => (counts[k]) + ' ' + STATE_TXT[k]).join(' · ') || 'No habit days this week';
  }

  // Auto mood index from the day's completion rate: 0 Rough .. 4 Great; null when nothing is due.
  function moodAuto(T) {
    const a = dueOn(T);
    if (!a.length) return null;
    const r = a.filter(h => done(S, h, T)).length / a.length;
    return r === 1 ? 4 : r >= 0.67 ? 3 : r >= 0.34 ? 2 : r > 0 ? 1 : 0;
  }

  function renderMood() {
    const T = today(), ov = M[T], idx = ov !== undefined ? ov : moodAuto(T);
    $('#mood-now').innerHTML = idx == null
      ? 'No habits due today.'
      : '<span class="mood-big" aria-hidden="true">' + MOODS[idx] + '</span>' + MOOD_NAMES[idx] + (ov !== undefined ? ' \u00B7 your pick' : ' \u00B7 auto');
    $('#faces').hidden = idx == null && ov === undefined;
    $('#faces').innerHTML = MOODS.map((f, i) => '<button type="button" class="face" data-mood="' + i + '" aria-pressed="' + (ov === i) +
      '" aria-label="' + MOOD_NAMES[i] + '">' + f + '</button>').join('') +
      '<button type="button" class="btn ghost" data-mood="auto" aria-pressed="' + (ov === undefined) + '">Auto</button>';
  }

  function renderMissed() {
    const Y = add(today(), -1), list = undoneOn(Y);
    $('#missed-date').textContent = fmtDay(Y);
    $('#missed').innerHTML = list.length
      ? list.map(h => '<li class="habit"><span class="hn">' + esc(h.name) + '</span><button type="button" class="btn ghost" data-backfill="' + h.id +
          '" aria-label="Log ' + esc(h.name) + ' as done for ' + fmtDay(Y) + '">Log as done</button></li>').join('')
      : '<li class="empty">Nothing missed yesterday.</li>';
  }

  // Longest run of consecutive applicable days done, ever. Today not yet done does not break it.
  function longestRun(h) {
    let best = 0, run = 0; const T = today();
    for (let s = h.created; s <= T; s = add(s, 1)) {
      if (!applies(h, s)) continue;
      if (done(S, h, s)) { if (++run > best) best = run; }
      else if (s !== T) run = 0;
    }
    return best;
  }

  function renderTrophy() {
    const rows = S.habits.map(h => ({ h, best: longestRun(h) }));
    const all = rows.reduce((m, r) => Math.max(m, r.best), 0);
    const cur = S.habits.reduce((m, h) => Math.max(m, streak(S, h)), 0);
    const owner = rows.find(r => r.best === all);
    const record = all > 1 && cur === all;
    $('#trophy').innerHTML = all
      ? '<p class="big-s">' + all + ' <span>' + (all === 1 ? 'day' : 'days') + '</span></p><p class="gmeta">' +
        (owner ? esc(owner.h.name) : '') + '</p>' + (record ? '<span class="badge">New record</span>' : '')
      : '<p class="empty">No streak yet.</p>';
  }

  function renderRings() {
    const T = today(), C = 2 * Math.PI * 36, box = $('#rings');
    if (!G.length) { box.innerHTML = '<p class="empty">Add a goal to see its countdown.</p>'; return; }
    box.innerHTML = G.map(g => {
      let frac = 0, label = 'no date';
      if (g.due) {
        const left = dayDiff(T, g.due), win = Math.max(1, dayDiff(g.created, g.due));
        frac = clamp01(left / win);
        label = left < 0 ? 'overdue' : left === 0 ? 'due today' : left + ' days left';
      }
      return '<div class="ring"><svg viewBox="0 0 88 88" width="88" height="88" aria-hidden="true"><circle class="rt" cx="44" cy="44" r="36"/>' +
        '<circle class="rf" cx="44" cy="44" r="36" stroke-dasharray="' + (frac * C).toFixed(1) + ' ' + C.toFixed(1) + '"/></svg>' +
        '<div class="rl"><strong>' + esc(g.name) + '</strong><span>' + label + '</span></div></div>';
    }).join('');
  }

  // Pace window: created to due date, or 30 days from created when there is no due date.
  function renderPace() {
    const T = today(), ul = $('#pace');
    if (!G.length) { ul.innerHTML = '<li class="empty">No goals yet.</li>'; return; }
    ul.innerHTML = G.map(g => {
      const p = goalProgress(S, g);
      if (!g.due) return '<li class="pace"><span class="pn">' + esc(g.name) + '</span><span class="ps">' + (p.complete ? 'Complete' : 'No deadline') + '</span><span class="gmeta">' + p.count + ' of ' + g.target + ' done</span></li>';
      const win = Math.max(1, dayDiff(g.created, g.due));
      const elapsed = clamp01(dayDiff(g.created, T) / win);
      const late = g.due < T && !p.complete;
      const status = p.complete ? 'Complete' : late ? 'Behind' : p.pct >= elapsed ? 'On track' : 'Behind';
      return '<li class="pace' + (status === 'Behind' ? ' behind' : '') + '"><span class="pn">' + esc(g.name) + '</span><span class="ps">' + status +
        '</span><span class="gmeta">' + p.count + ' of ' + g.target + ' done, ' + Math.round(elapsed * 100) + '% of time used</span></li>';
    }).join('');
  }

  // Screen reader status messages go to the polite live region in index.html.
  function announce(msg) {
    const el = document.getElementById('sr-status');
    if (!el) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 50);
  }

  // render() replaces the markup, so remember the focused control and focus its replacement afterwards.
  function focusKey() {
    const a = document.activeElement;
    if (!a || a === document.body) return null;
    if (a.id) return '#' + CSS.escape(a.id);
    for (const at of a.attributes) if (at.name.startsWith('data-')) return '[' + at.name + '="' + CSS.escape(at.value) + '"]';
    return null;
  }

  function render() {
    const keep = focusKey();
    renderAll();
    if (keep) { const n = document.querySelector(keep); if (n) n.focus(); }
  }

  function renderAll() {
    $('#today-line').textContent = fmtDay(today()) + ', ' + pd(today()).getFullYear();
    renderCal();
    renderHabits();
    renderStreak();
    renderGoals();
    renderFocus();
    renderNext();
    renderLottery();
    renderWeek();
    renderMood();
    renderMissed();
    renderTrophy();
    renderRings();
    renderPace();
  }

  // The theme button is a toggle, so it reports its state with aria-pressed.
  const syncThemeBtn = () => $('#theme').setAttribute('aria-pressed', String(document.documentElement.classList.contains('dark')));
  $('#theme').addEventListener('click', () => { toggleTheme(); syncThemeBtn(); });
  syncThemeBtn();

  // Calendar
  $('#grid').addEventListener('click', e => {
    const b = e.target.closest('button[data-date]');
    if (!b) return;
    sel = b.dataset.date;
    render();
  });
  $('#prev').addEventListener('click', () => { view.m--; if (view.m < 0) { view.m = 11; view.y--; } render(); });
  $('#next').addEventListener('click', () => { view.m++; if (view.m > 11) { view.m = 0; view.y++; } render(); });
  $('#goto-today').addEventListener('click', () => {
    const t = pd(today());
    sel = today();
    view = { y: t.getFullYear(), m: t.getMonth() };
    render();
  });

  // Habit ticks, deletes, chips
  document.addEventListener('change', e => {
    const d = e.target.dataset || {};
    let id, day;
    if (d.tick) { id = d.tick; day = sel; }
    else if (d.focus) { id = d.focus; day = today(); }
    else return;
    const h = S.habits.find(x => x.id === id);
    const wasDone = !!h && done(S, h, day);
    toggle(S, id, day);
    saveS(S);
    if (h) announce(h.name + (wasDone ? ' marked not done' : ' marked done') + (day === today() ? '' : ' for ' + fmtDay(day)));
    render();
  });

  // Dashboard widget controls
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const T = today();
    const mark = (id, day) => {
      const h = S.habits.find(x => x.id === id);
      if (h && !done(S, h, day)) toggle(S, id, day);
      lottery = null;
      saveS(S);
      if (h) announce(h.name + ' marked done' + (day === T ? '' : ' for ' + fmtDay(day)));
      render();
    };
    if (b.dataset.next) return mark(b.dataset.next, T);
    if (b.dataset.lotTick) return mark(b.dataset.lotTick, T);
    if (b.dataset.backfill) return mark(b.dataset.backfill, add(T, -1));
    if (b.hasAttribute('data-spin')) return spinLottery();
    if (b.dataset.mood !== undefined) {
      if (b.dataset.mood === 'auto') delete M[T]; else M[T] = Number(b.dataset.mood);
      saveM(M);
      announce(M[T] === undefined ? 'Mood set to automatic' : 'Mood set to ' + MOOD_NAMES[M[T]]);
      return render();
    }
  });
  $('#htype').addEventListener('change', () => { pick.clear(); renderChips(); });
  $('#hdays').addEventListener('click', e => {
    const c = e.target.closest('.chip');
    if (!c) return;
    const v = Number(c.dataset.v);
    if (pick.has(v)) pick.delete(v); else pick.add(v);
    c.setAttribute('aria-pressed', String(pick.has(v)));
  });

  document.addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const h = S.habits.find(x => x.id === del.dataset.del);
      if (!h) return;
      const linked = G.filter(g => g.habitId === h.id).length;
      if (!confirm('Delete "' + h.name + '" and its history' + (linked ? ' (and ' + linked + ' linked goal' + (linked > 1 ? 's' : '') + ')' : '') + '?')) return;
      deleteHabit(S, h.id);
      G = G.filter(g => g.habitId !== h.id);
      saveS(S);
      saveG(G);
      announce('Deleted habit ' + h.name);
      render();
      return;
    }
    const gdel = e.target.closest('[data-gdel]');
    if (gdel) {
      const g = G.find(x => x.id === gdel.dataset.gdel);
      if (!g || !confirm('Delete goal "' + g.name + '"?')) return;
      G = G.filter(x => x.id !== g.id);
      saveG(G);
      announce('Deleted goal ' + g.name);
      render();
    }
  });

  // Add habit
  $('#habit-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#hname').value.trim();
    const type = $('#htype').value;
    const msg = $('#hmsg');
    if (!name) { msg.textContent = 'Give the habit a name.'; $('#hname').focus(); return; }
    if (type !== 'daily' && !pick.size) {
      msg.textContent = type === 'weekly' ? 'Pick at least one day of the week.' : 'Pick at least one date.';
      return;
    }
    msg.textContent = '';
    S.habits.push({ id: uid('h'), name, type, days: type === 'daily' ? [] : [...pick].sort((a, b) => a - b), created: today() });
    saveS(S);
    pick.clear();
    e.target.reset();
    renderChips();
    announce('Added habit ' + name);
    render();
    $('#hname').focus();
  });

  // Add goal
  $('#goal-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#gname').value.trim();
    const target = Number($('#gtarget').value);
    const due = $('#gdue').value;
    const msg = $('#gmsg');
    if (!name) { msg.textContent = 'Name the goal.'; $('#gname').focus(); return; }
    if (!Number.isSafeInteger(target) || target < 1) { msg.textContent = 'Target must be a whole number, 1 or more.'; return; }
    msg.textContent = '';
    G.push({ id: uid('g'), name, habitId: $('#gscope').value || null, target, due: due || null, created: today() });
    saveG(G);
    e.target.reset();
    $('#gtarget').value = 10;
    announce('Added goal ' + name);
    render();
  });

  // ---- Widget layout editing (move, size, show/hide, reset) ----
  // Every control is a native button with a label, so it works from the keyboard.
  const editBtn = $('#edit-layout'), resetBtn = $('#reset-layout'), layoutMsg = $('#layout-msg');
  const SIZE_LABEL = { small: 'small', wide: 'wide', tall: 'tall' };
  const SIZE_NEXT = { small: 'wide', wide: 'tall', tall: 'small' };
  let editing = false;

  function toolsOf(el) { return Array.from(el.children).find(c => c.classList.contains('w-tools')) || null; }

  // Adds the controls to each widget in edit mode, keeps their labels current, and removes them otherwise.
  function syncTools() {
    Widgets.sections().forEach(w => {
      let tools = toolsOf(w.el);
      if (!editing) { if (tools) tools.remove(); return; }
      if (!tools) {
        tools = document.createElement('div');
        tools.className = 'w-tools';
        tools.setAttribute('role', 'group');
        tools.innerHTML = '<button type="button" class="btn ghost" data-lay="up">Up</button>' +
          '<button type="button" class="btn ghost" data-lay="down">Down</button>' +
          '<button type="button" class="btn ghost" data-lay="size"></button>' +
          '<button type="button" class="btn ghost" data-lay="toggle"></button>';
        w.el.insertBefore(tools, w.el.firstChild);
      }
      tools.dataset.id = w.id;
      tools.setAttribute('aria-label', 'Layout controls for ' + w.name);
      const up = tools.querySelector('[data-lay="up"]'), down = tools.querySelector('[data-lay="down"]');
      const size = tools.querySelector('[data-lay="size"]'), tog = tools.querySelector('[data-lay="toggle"]');
      up.setAttribute('aria-label', 'Move ' + w.name + ' up');
      down.setAttribute('aria-label', 'Move ' + w.name + ' down');
      size.textContent = 'Size: ' + SIZE_LABEL[w.size];
      size.setAttribute('aria-label', 'Size: ' + SIZE_LABEL[w.size] + '. Change ' + w.name + ' size to ' + SIZE_NEXT[w.size]);
      tog.textContent = w.visible ? 'Hide' : 'Show';
      tog.setAttribute('aria-label', (w.visible ? 'Hide ' : 'Show ') + w.name);
    });
  }

  function setEditing(on) {
    editing = on;
    document.body.classList.toggle('is-editing', on);
    editBtn.textContent = on ? 'Done' : 'Customize widgets';
    editBtn.setAttribute('aria-pressed', String(on));
    resetBtn.hidden = !on;
    Widgets.apply();
    syncTools();
  }

  editBtn.addEventListener('click', () => setEditing(!editing));
  resetBtn.addEventListener('click', () => {
    Widgets.reset();
    syncTools();
    layoutMsg.textContent = 'Layout reset to default.';
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-lay]');
    if (!b) return;
    const id = b.closest('.w-tools').dataset.id, act = b.dataset.lay;
    const before = Widgets.sections().find(w => w.id === id);
    if (!before) return;
    if (act === 'up') Widgets.move(id, -1);
    else if (act === 'down') Widgets.move(id, 1);
    else if (act === 'size') Widgets.cycleSize(id);
    else if (act === 'toggle') Widgets.setShown(id, !before.visible);
    const w = Widgets.sections().find(x => x.id === id);
    layoutMsg.textContent = act === 'up' ? 'Moved ' + w.name + ' up.' :
      act === 'down' ? 'Moved ' + w.name + ' down.' :
      act === 'size' ? w.name + ' is now ' + SIZE_LABEL[w.size] + '.' :
      w.name + (w.visible ? ' shown.' : ' hidden.');
    syncTools();
  });

  renderChips();
  render();
})();
