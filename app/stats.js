(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const pct = (n, d) => d ? Math.round(100 * n / d) + '%' : '–';
  const clamp = v => Math.max(0, Math.min(1, v || 0));
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const fmtDay = s => pd(s).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const fmtShort = s => pd(s).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const monthName = k => pd(k + '-01').toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
  const weekStart = s => { const d = pd(s); d.setDate(d.getDate() - d.getDay()); return ymd(d); };
  let S, G, R;

  // ---------- tooltip (hover + keyboard focus) ----------
  const tip = document.createElement('div');
  tip.className = 'tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  function showTip(el) {
    tip.textContent = el.getAttribute('data-tip');
    tip.hidden = false;
    const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 + scrollX - tw / 2;
    x = Math.max(scrollX + 8, Math.min(x, scrollX + innerWidth - tw - 8));
    let y = r.top + scrollY - th - 8;
    if (y < scrollY + 4) y = r.bottom + scrollY + 8;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
  document.addEventListener('mouseout', e => { if (e.target.closest('[data-tip]')) tip.hidden = true; });
  document.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el); else tip.hidden = true; });
  document.addEventListener('focusout', () => { tip.hidden = true; });

  // ---------- data ----------
  function load() { S = loadS(); G = loadG(); R = dailyRollup(S); }
  function hasData() { return S.habits.length > 0 && R.length > 0 && Object.keys(S.log).length > 0; }
  function habitStats() {
    return S.habits.map(h => {
      let a = 0, c = 0;
      R.forEach(d => { if (applies(h, d.date)) { a++; if (done(S, h, d.date)) c++; } });
      let total = 0;
      for (const s in S.log) if (S.log[s][h.id]) total++;
      return { h, a, c, rate: a ? c / a : 0, streak: streak(S, h), total };
    });
  }
  function totals() {
    let A = 0, C = 0, F = 0, run = 0, longest = 0;
    R.forEach(d => {
      A += d.applicable; C += d.completed; if (d.full) F++;
      run = d.full ? run + 1 : 0; if (run > longest) longest = run;
    });
    let checks = 0;
    for (const s in S.log) for (const id in S.log[s]) checks++;
    const best = Math.max(0, ...habitStats().map(x => x.streak));
    return { A, C, F, n: R.length, longest, checks, best, rate: A ? C / A : 0, full: F / R.length };
  }

  // ---------- card filler ----------
  function fill(id, o) {
    const c = document.getElementById(id), chart = c.querySelector('.chart');
    chart.innerHTML = o.html;
    c.querySelector('.sum').textContent = o.sum || '';
    const ul = c.querySelector('.legend');
    if (ul) {
      const leg = o.legend || [];
      ul.hidden = leg.length < 2;
      ul.innerHTML = leg.map(x => `<li><i class="sw ${x.cls}"></i>${x.label}</li>`).join('');
    }
    const old = c.querySelector('details.data'); if (old) old.remove();
    if (o.head) {
      const d = document.createElement('details'); d.className = 'data';
      d.innerHTML = `<summary>Data table</summary><div class="tw"><table><thead><tr>${o.head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${o.rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      c.appendChild(d);
    }
  }
  const svgOpen = (w, h, label) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">`;
  function niceMax(m) {
    if (m <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(m))), f = m / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
  }
  function grid(vals, x0, pw, y, fmt) {
    return vals.map(v => `<line class="gl" x1="${x0}" x2="${x0 + pw}" y1="${y(v)}" y2="${y(v)}"/><text class="ax" x="${x0 - 6}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join('');
  }
  // Vertical bars with hover targets, labels and gridlines. items: {label, value, tip}
  function vbars(w, items, o) {
    const H = 210, pl = 36, pr = 6, pt = 12, pb = 28;
    const pw = w - pl - pr, ph = H - pt - pb, n = items.length;
    const top = o.max || niceMax(Math.max(0, ...items.map(i => i.value)));
    const y = v => pt + ph * (1 - v / top);
    const ticks = [...new Set([0, top / 2, top].map(v => o.int ? Math.round(v) : v))];
    const band = pw / n, bw = Math.max(3, Math.min(o.bw || 26, band * 0.62)), rx = Math.min(5, bw / 2);
    const step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / 52))));
    let s = svgOpen(w, H, o.label) + grid(ticks, pl, pw, y, o.fmt);
    items.forEach((it, i) => {
      const cx = pl + band * (i + 0.5), v = it.value || 0;
      if (v > 0) s += `<rect class="bar ${o.cls}" x="${cx - bw / 2}" y="${y(v)}" width="${bw}" height="${y(0) - y(v)}" rx="${rx}"/>`;
      s += `<rect class="hit" tabindex="0" data-tip="${esc(it.tip)}" x="${pl + band * i}" y="${pt}" width="${band}" height="${ph}"/>`;
      if (i % step === 0) s += `<text class="ax" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(it.label)}</text>`;
    });
    return s + '</svg>';
  }

  // ---------- tiles ----------
  function renderTiles(t) {
    const n = S.habits.length;
    const tiles = [
      [pct(t.C, t.A), 'Overall completion', `${t.C} of ${t.A} due habits done`],
      [pct(t.F, t.n), 'Followed days', `${t.F} of ${t.n} days fully done`],
      [plural(t.best, 'day'), 'Current best streak', `Longest full-day run: ${plural(t.longest, 'day')}`],
      [String(t.checks), 'Total check-ins', `Across ${plural(n, 'habit')}`]
    ];
    $('#tiles').innerHTML = tiles.map(x => `<div class="tile"><span class="tv">${esc(x[0])}</span><span class="tl">${esc(x[1])}</span><small>${esc(x[2])}</small></div>`).join('');
  }

  // ---------- consistency: dot-and-bar ----------
  function renderConsistency(t, w) {
    const span = Math.round((pd(today()) - pd(R[0].date)) / 864e5) + 1;
    const weekly = span > 84;
    const map = new Map();
    R.forEach(d => {
      const k = weekly ? weekStart(d.date) : d.date;
      let b = map.get(k);
      if (!b) map.set(k, b = { a: 0, c: 0, n: 0, f: 0 });
      b.a += d.applicable; b.c += d.completed; b.n++; if (d.full) b.f++;
    });
    const items = [...map.keys()].map(k => {
      const b = map.get(k);
      return { label: fmtShort(k), rate: b.c / b.a, full: b.f / b.n, b,
        tip: (weekly ? 'Week of ' : '') + fmtDay(k) + ': ' + pct(b.c, b.a) + ' of due habits done, ' + pct(b.f, b.n) + ' full days' };
    });
    const H = 240, pl = 40, pr = 10, pt = 14, pb = 30;
    const pw = w - pl - pr, ph = H - pt - pb, n = items.length;
    const y = v => pt + ph * (1 - v);
    const band = pw / n, bw = Math.max(3, Math.min(24, band * 0.6)), rx = Math.min(5, bw / 2);
    const step = Math.max(1, Math.ceil(n / Math.max(1, Math.floor(pw / 60))));
    let s = svgOpen(w, H, `Consistency, ${n} ${weekly ? 'weeks' : 'days'}`) + grid([0, 0.5, 1], pl, pw, y, v => Math.round(v * 100) + '%');
    items.forEach((it, i) => {
      const cx = pl + band * (i + 0.5);
      s += `<rect class="bar c1" x="${cx - bw / 2}" y="${y(it.rate)}" width="${bw}" height="${Math.max(0, y(0) - y(it.rate))}" rx="${rx}"/>`;
      s += `<circle class="dot" cx="${cx}" cy="${y(it.full)}" r="3.5"/>`;
      s += `<rect class="hit" tabindex="0" data-tip="${esc(it.tip)}" x="${pl + band * i}" y="${pt}" width="${band}" height="${ph}"/>`;
      if (i % step === 0) s += `<text class="ax" x="${cx}" y="${H - 8}" text-anchor="middle">${esc(it.label)}</text>`;
    });
    s += '</svg>';
    const avgRate = pct(t.C, t.A), avgFull = pct(t.F, t.n);
    fill('c-consistency', {
      html: s,
      legend: [{ cls: 'c1', label: 'Completion rate' }, { cls: 'c2 rd', label: 'Full days' }],
      sum: `${n} ${weekly ? 'weeks' : 'days'} shown. Overall completion ${avgRate}, full days ${avgFull}.`,
      head: ['Period', 'Completion rate', 'Full days'],
      rows: items.map(it => [esc(it.label), pct(it.b.c, it.b.a), pct(it.b.f, it.b.n)])
    });
  }

  // ---------- rings ----------
  function ring(v, big, label, sub, cls) {
    v = clamp(v);
    const tp = `${label}: ${big} (${sub})`;
    return `<figure class="ring" tabindex="0" data-tip="${esc(tp)}"><svg viewBox="0 0 120 120" width="112" height="112" role="img" aria-label="${esc(tp)}"><circle class="rt" cx="60" cy="60" r="50" pathLength="100"/><circle class="rv ${cls}" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${(v * 100).toFixed(2)} 100" transform="rotate(-90 60 60)"/><text class="rp" x="60" y="66" text-anchor="middle">${esc(big)}</text></svg><figcaption><b>${esc(label)}</b><small>${esc(sub)}</small></figcaption></figure>`;
  }
  function renderRings(t) {
    const target = t.best >= 30 ? Math.ceil(t.best / 30) * 30 : 30;
    const parts = [
      ring(t.rate, pct(t.C, t.A), 'Overall completion', `${t.C} of ${t.A} due habits`, 'c1'),
      ring(t.full, pct(t.F, t.n), 'Followed days', `${t.F} of ${t.n} days`, 'c2'),
      ring(t.best / target, plural(t.best, 'day'), 'Best current streak', `target ${target} days`, 'c3')
    ];
    const cols = ['c1', 'c2', 'c3'];
    let doneGoals = 0;
    G.forEach((g, i) => {
      const p = goalProgress(S, g);
      if (p.complete) doneGoals++;
      parts.push(ring(p.pct, Math.round(p.pct * 100) + '%', g.name,
        `${p.count} of ${g.target}${p.complete ? ' · complete' : ''}${g.due ? ' · due ' + fmtShort(g.due) : ''}`, cols[i % 3]));
    });
    const extra = G.length ? '' : '<p class="hint">No goals yet. Add goals on the tracker to see their progress rings here.</p>';
    fill('c-rings', {
      html: `<div class="rings">${parts.join('')}</div>${extra}`,
      sum: G.length ? `Goals complete: ${doneGoals} of ${G.length}.` : 'No goals set.'
    });
  }

  // ---------- per habit ----------
  function renderHabits(hs) {
    const list = hs.slice().sort((x, y) => y.rate - x.rate);
    const maxS = Math.max(1, ...hs.map(x => x.streak)), maxT = Math.max(1, ...hs.map(x => x.total));
    const bar = (label, frac, val, tp, cls) => `<div class="hrow"><span class="hl">${label}</span><div class="htrack" tabindex="0" data-tip="${esc(tp)}"><div class="hfill ${cls}" style="width:${Math.round(clamp(frac) * 100)}%"></div></div><span class="hv">${val}</span></div>`;
    const html = list.map(x => {
      const nm = x.h.name;
      return `<div class="hcard"><div class="hname">${esc(nm)} <small>${esc(schedLabel(x.h))}</small></div>` +
        bar('Done', x.rate, pct(x.c, x.a), `${nm}: ${pct(x.c, x.a)} done (${x.c} of ${x.a} due)`, 'c1') +
        bar('Streak', x.streak / maxS, plural(x.streak, 'day'), `${nm}: current streak ${plural(x.streak, 'day')}`, 'c2') +
        bar('Total', x.total / maxT, String(x.total), `${nm}: ${plural(x.total, 'check-in')} total`, 'c3') +
        '</div>';
    }).join('');
    fill('c-habits', {
      html,
      legend: [{ cls: 'c1', label: 'Completion rate' }, { cls: 'c2', label: 'Current streak' }, { cls: 'c3', label: 'Total check-ins' }],
      sum: list.length ? `Top habit: ${list[0].h.name} at ${pct(list[0].c, list[0].a)}.` : '',
      head: ['Habit', 'Schedule', 'Completion', 'Current streak', 'Total'],
      rows: list.map(x => [esc(x.h.name), esc(schedLabel(x.h)), pct(x.c, x.a), esc(plural(x.streak, 'day')), String(x.total)])
    });
  }

  // ---------- heatmap ----------
  function renderHeat(w) {
    const map = new Map(R.map(d => [d.date, d]));
    const t = today();
    const start = add(t, -pd(t).getDay() - 7 * 25);
    const cell = Math.max(8, Math.min(16, Math.floor((w - 34) / 26) - 3)), step = cell + 3;
    const W = 34 + 26 * step, H = 7 * step + 16;
    let body = '', labels = '';
    [1, 3, 5].forEach(r => { labels += `<text class="ax" x="0" y="${16 + r * step + cell - 2}">${DAYS[r]}</text>`; });
    const weeks = [];
    let lastM = -1, lastCol = -9, sumGot = 0, sumDue = 0;
    for (let c = 0; c < 26; c++) {
      let due = 0, got = 0;
      const wk = add(start, c * 7);
      for (let r = 0; r < 7; r++) {
        const date = add(start, c * 7 + r);
        if (date > t) continue;
        const x = 34 + c * step, y = 16 + r * step, d = map.get(date);
        let lvl, tp;
        if (!d) { lvl = 'none'; tp = fmtDay(date) + ': no habits due'; }
        else {
          const q = d.completed / d.applicable;
          lvl = q === 0 ? 0 : q <= 0.34 ? 1 : q <= 0.67 ? 2 : q < 1 ? 3 : 4;
          tp = fmtDay(date) + ': ' + d.completed + ' of ' + d.applicable + ' done';
          due += d.applicable; got += d.completed;
        }
        body += `<rect class="hm l${lvl}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" data-tip="${esc(tp)}"/>`;
        if (r === 0) {
          const m = pd(date).getMonth();
          if (m !== lastM && c - lastCol >= 3) { labels += `<text class="ax" x="${x}" y="10">${pd(date).toLocaleDateString(undefined, { month: 'short' })}</text>`; lastM = m; lastCol = c; }
        }
      }
      sumGot += got; sumDue += due;
      weeks.push([wk, got, due]);
    }
    const key = [0, 1, 2, 3, 4].map(i => `<i class="hm l${i}"></i>`).join('');
    const html = `<div class="hm-wrap">${svgOpen(W, H, 'Daily completion heatmap, last 26 weeks')}${labels}${body}</svg></div>` +
      `<div class="hm-key"><span>Less</span>${key}<span>More</span><i class="hm lnone"></i><span>No habits due</span></div>`;
    fill('c-heat', {
      html,
      sum: `Last 26 weeks: ${pct(sumGot, sumDue)} of due habits done.`,
      head: ['Week of', 'Done', 'Due', 'Completion'],
      rows: weeks.map(x => [esc(fmtShort(x[0])), String(x[1]), String(x[2]), pct(x[1], x[2])])
    });
  }

  // ---------- weekday ----------
  function renderWeekday(w) {
    const a = [0, 0, 0, 0, 0, 0, 0], c = [0, 0, 0, 0, 0, 0, 0];
    R.forEach(d => { const i = pd(d.date).getDay(); a[i] += d.applicable; c[i] += d.completed; });
    const items = DAYS.map((name, i) => ({
      label: name, value: a[i] ? c[i] / a[i] : 0,
      tip: name + ': ' + (a[i] ? `${pct(c[i], a[i])} done (${c[i]} of ${a[i]})` : 'no habits due')
    }));
    const best = items.reduce((b, x) => x.value > b.value ? x : b, items[0]);
    fill('c-weekday', {
      html: vbars(w, items, { label: 'Completion by weekday', max: 1, fmt: v => Math.round(v * 100) + '%', cls: 'c1', bw: 30 }),
      sum: best.value > 0 ? `Strongest day: ${best.label} at ${Math.round(best.value * 100)}%.` : 'No weekday data yet.',
      head: ['Day', 'Completion', 'Done', 'Due'],
      rows: DAYS.map((name, i) => [name, pct(c[i], a[i]), String(c[i]), String(a[i])])
    });
  }

  // ---------- streak history ----------
  function renderStreaks(w, t) {
    const best = new Map(); let run = 0;
    R.forEach(d => {
      run = d.full ? run + 1 : 0;
      if (run) { const k = weekStart(d.date); best.set(k, Math.max(best.get(k) || 0, run)); }
    });
    const first = weekStart(R[0].date), last = weekStart(today());
    const keys = [];
    for (let k = first; k <= last; k = add(k, 7)) keys.push(k);
    const items = keys.slice(-26).map(k => {
      const v = best.get(k) || 0;
      return { label: fmtShort(k), value: v, tip: 'Week of ' + fmtShort(k) + ': longest run ' + plural(v, 'full day') };
    });
    fill('c-streaks', {
      html: vbars(w, items, { label: 'Longest full-day run per week', int: true, cls: 'c3', fmt: v => Math.round(v) }),
      sum: `Longest full-day run overall: ${plural(t.longest, 'day')}.`,
      head: ['Week of', 'Longest run (days)'],
      rows: items.map(i => [esc(i.label), String(i.value)])
    });
  }

  // ---------- donut ----------
  function renderDonut() {
    let f = 0, p = 0, m = 0;
    R.forEach(d => { if (d.full) f++; else if (d.completed) p++; else m++; });
    const n = R.length, segs = [['Followed', f, 'c1'], ['Partial', p, 'c2'], ['Missed', m, 'cn']];
    let off = 0, arcs = `<circle class="rt" cx="100" cy="100" r="72"/>`;
    segs.forEach(([k, v, c]) => {
      const q = n ? 100 * v / n : 0;
      arcs += `<circle class="seg ${c}" cx="100" cy="100" r="72" pathLength="100" stroke-dasharray="${q.toFixed(2)} 100" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 100 100)" tabindex="0" data-tip="${esc(`${k}: ${v} of ${n} days (${pct(v, n)})`)}"/>`;
      off += q;
    });
    const html = `<svg class="donut" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="Followed ${f}, partial ${p}, missed ${m} days">${arcs}<text class="dc" x="100" y="100" text-anchor="middle">${pct(f, n)}</text><text class="dl" x="100" y="120" text-anchor="middle">followed</text></svg>`;
    fill('c-donut', {
      html,
      legend: [{ cls: 'c1', label: `Followed ${f}` }, { cls: 'c2', label: `Partial ${p}` }, { cls: 'cn', label: `Missed ${m}` }],
      sum: `${n} days tracked: ${f} followed, ${p} partial, ${m} missed.`,
      head: ['Outcome', 'Days', 'Share'],
      rows: [['Followed', String(f), pct(f, n)], ['Partial', String(p), pct(p, n)], ['Missed', String(m), pct(m, n)]]
    });
  }

  // ---------- monthly ----------
  function renderMonthly(w) {
    const now = pd(today()); now.setDate(1);
    const keys = [];
    for (let i = 11; i >= 0; i--) keys.push(ymd(new Date(now.getFullYear(), now.getMonth() - i, 1)).slice(0, 7));
    const count = new Map(keys.map(k => [k, 0]));
    for (const s in S.log) {
      const k = s.slice(0, 7);
      if (count.has(k)) count.set(k, count.get(k) + Object.keys(S.log[s]).length);
    }
    const items = keys.map(k => ({
      label: pd(k + '-01').toLocaleDateString(undefined, { month: 'short' }), value: count.get(k),
      name: monthName(k), tip: monthName(k) + ': ' + plural(count.get(k), 'check-in')
    }));
    const total = [...count.values()].reduce((a, b) => a + b, 0);
    fill('c-monthly', {
      html: vbars(w, items, { label: 'Check-ins per month', int: true, cls: 'c1', fmt: v => Math.round(v) }),
      sum: `Last 12 months: ${plural(total, 'check-in')}.`,
      head: ['Month', 'Check-ins'],
      rows: items.map(i => [esc(i.name), String(i.value)])
    });
  }

  // ---------- monthly summary (moved from the tracker dashboard) ----------
  let msView = null;
  function renderMonthSum() {
    const now = pd(today());
    if (!msView) msView = { y: now.getFullYear(), m: now.getMonth() };
    const { y, m } = msView, T = today();
    const first = ymd(new Date(y, m, 1)), last = ymd(new Date(y, m + 1, 0));
    const upto = last < T ? last : T;
    const per = S.habits.map(h => ({ h, due: 0, done: 0 }));
    let totDone = 0, totDue = 0;
    for (let s = first; s <= upto; s = add(s, 1)) {
      for (const r of per) {
        if (!applies(r.h, s)) continue;
        r.due++; totDue++;
        if (done(S, r.h, s)) { r.done++; totDone++; }
      }
    }
    const label = new Date(y, m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    $('#ms-label').textContent = label;
    const nowT = now.getFullYear() * 12 + now.getMonth();
    $('#ms-next').disabled = y * 12 + m >= nowT;
    const body = $('#ms-body');
    if (!totDue) { body.innerHTML = '<p class="ms-empty">No habit days yet in ' + esc(label) + '.</p>'; return; }
    const rated = per.filter(r => r.due > 0).map(r => ({ h: r.h, rate: r.done / r.due }));
    const best = rated.reduce((a, b) => (b.rate > a.rate ? b : a));
    const worst = rated.reduce((a, b) => (b.rate < a.rate ? b : a));
    body.innerHTML =
      '<div class="ms-big"><b>' + totDone + '</b> <span>completions</span></div>' +
      '<p class="ms-sub">' + pct(totDone, totDue) + ' of ' + totDue + ' due days</p>' +
      '<dl class="ms-kv"><dt>Best</dt><dd>' + esc(best.h.name) + ', ' + Math.round(best.rate * 100) + '%</dd>' +
      '<dt>Worst</dt><dd>' + esc(worst.h.name) + ', ' + Math.round(worst.rate * 100) + '%</dd></dl>';
  }
  function shiftMonth(d) {
    msView = { y: msView.y, m: msView.m + d };
    if (msView.m < 0) { msView.m = 11; msView.y--; }
    if (msView.m > 11) { msView.m = 0; msView.y++; }
    renderMonthSum();
  }
  $('#ms-prev').addEventListener('click', () => shiftMonth(-1));
  $('#ms-next').addEventListener('click', () => shiftMonth(1));

  // ---------- habit research widgets ----------
  function renderResearch() {
    const R0 = window.RESEARCH;
    if (!R0) return;
    $('#research-intro').textContent = R0.intro;
    const cite = txt => txt.split(/(\[\d+\])/).map(p => /^\[\d+\]$/.test(p)
      ? '<sup class="cite">' + p.slice(1, -1) + '</sup>' : esc(p)).join('');
    const sectionW = s => '<details class="card rw" id="rw-' + s.id + '"><summary><span class="rw-t">' + esc(s.title) +
      '</span><span class="rw-s">' + esc(s.summary) + '</span></summary><ul class="rw-list">' +
      s.points.map(p => '<li>' + cite(p) + '</li>').join('') + '</ul></details>';
    const EV = e => e.indexOf('Guideline') === 0 ? 'guideline' : e.indexOf('Trial') === 0 ? 'trial' : 'practical';
    const habitW = g => '<details class="card rw" id="rw-habits-' + g.id + '"><summary><span class="rw-t">' + esc(g.title) +
      ' habits</span><span class="rw-s">' + esc(g.summary) + '</span></summary><ul class="rw-habits">' +
      g.habits.map(h => '<li><div class="rw-hn">' + esc(h.name) + ' <span class="ev ev-' + EV(h.evidence) + '">' + esc(h.evidence) + '</span></div>' +
        '<div class="rw-meta">' + esc(h.schedule) + '</div><div class="rw-note">' + cite(h.note) + '</div></li>').join('') +
      '</ul></details>';
    const srcW = '<details class="card rw" id="rw-sources"><summary><span class="rw-t">Sources</span><span class="rw-s">' +
      R0.sources.length + ' numbered references</span></summary><ol class="rw-src">' +
      R0.sources.map(s => '<li value="' + s.n + '">' + esc(s.text) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener">link</a>' : '') + '</li>').join('') +
      '</ol></details>';
    $('#research').innerHTML = R0.sections.map(sectionW).join('') + R0.habitGroups.map(habitW).join('') + srcW;
  }

  // ---------- orchestration ----------
  function render() {
    load();
    const ok = hasData();
    $('#empty').hidden = ok; $('#grid').hidden = !ok; $('#tiles').hidden = !ok;
    if (!ok) {
      $('#range').textContent = 'No data yet';
      $('#empty-msg').textContent = S.habits.length
        ? 'You have habits but no check-ins yet. Mark habits done on the tracker and your stats will fill in here.'
        : 'No habits yet. Add habits on the tracker, then come back to see your stats.';
      return;
    }
    const t = totals();
    $('#range').textContent = `Tracking since ${fmtShort(R[0].date)} · ${plural(t.n, 'day')} · ${plural(S.habits.length, 'habit')}`;
    const W = id => Math.max(260, document.querySelector('#' + id + ' .chart').clientWidth || 600);
    renderTiles(t);
    renderConsistency(t, W('c-consistency'));
    renderRings(t);
    renderHabits(habitStats());
    renderWeekday(W('c-weekday'));
    renderHeat(W('c-heat'));
    renderStreaks(W('c-streaks'), t);
    renderDonut();
    renderMonthly(W('c-monthly'));
    renderMonthSum();
  }

  let timer;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(render, 150); });
  renderResearch();
  render();
})();
