// Settings dialog: lists every theme in window.THEME_LIST, lets you apply one, and remembers the choice.
// The early part (applyStoredTheme) runs from <head> so the chosen theme loads before first paint.
(function () {
  'use strict';
  const KEY = 'habits-theme';

  function readStored() {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; }
  }

  function applyTheme(t) {
    let link = document.getElementById('theme-css');
    if (!t) {
      if (link) link.remove();
      localStorage.removeItem(KEY);
      if (window.Motion) window.Motion.sync();
      applyColourOverrides();
      return;
    }
    if (!link) {
      link = document.createElement('link');
      link.rel = 'stylesheet';
      link.id = 'theme-css';
      document.head.appendChild(link);
    }
    link.href = t.file;
    localStorage.setItem(KEY, JSON.stringify({ id: t.id, file: t.file }));
    if (window.Motion) window.Motion.sync();
    applyColourOverrides();
  }

  // Colour tokens a user can change for a theme. These are the names the theme files define.
  const COLOUR_FIELDS = [
    ['--paper', 'Background'], ['--card', 'Card'], ['--ink', 'Text'], ['--mute', 'Secondary text'],
    ['--moss', 'Accent'], ['--full', 'Full day'], ['--partial', 'Partial day'], ['--missed', 'Missed day']
  ];

  // Current value of a token as a 6-digit hex, for the colour picker.
  function hexOf(tok) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(tok).trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(v)) return v;
    if (/^#[0-9a-f]{3}$/.test(v)) return '#' + v[1] + v[1] + v[2] + v[2] + v[3] + v[3];
    return '#000000';
  }

  function colourPanel(cur) {
    if (!cur || !cur.id) return '<p class="settings-help">Pick a theme above to change its colours.</p>';
    const themes = Array.isArray(window.THEME_LIST) ? window.THEME_LIST : [];
    const t = themes.find(x => x.id === cur.id);
    const mode = currentColourMode();
    const fields = COLOUR_FIELDS.map(([tok, name]) =>
      '<label><span>' + name + '</span><input type="color" data-colour="' + tok + '" value="' + hexOf(tok) + '"></label>'
    ).join('');
    return '<div class="colour-custom">' +
      '<p class="colour-title"><strong>Colours for ' + esc(t ? t.name : cur.id) + '</strong> (' + mode + ' mode)</p>' +
      '<div class="colour-grid">' + fields + '</div>' +
      '<p><button type="button" class="btn ghost" data-colour-reset>Reset to theme</button></p>' +
      '<p class="settings-help" data-colour-status role="status"></p></div>';
  }

  function esc(t) { return String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }

  function widgetItems() {
    if (!window.Widgets) return '';
    return window.Widgets.list().map(w =>
      '<li><label><input type="checkbox" data-widget-id="' + esc(w.id) + '"' + (w.shown ? ' checked' : '') + '>' +
      esc(w.name) + '</label></li>').join('');
  }

  // Light / dark / system. The stored 'theme' key is absent while the mode is "system".
  function modeButtons() {
    const stored = localStorage.getItem('theme') || 'system';
    return [['system', 'Match system'], ['light', 'Light'], ['dark', 'Dark']].map(([m, label]) =>
      '<button type="button" class="btn ghost" data-mode="' + m + '" aria-pressed="' + (stored === m) + '">' + label + '</button>'
    ).join('');
  }

  function buildDialog() {
    const themes = Array.isArray(window.THEME_LIST) ? window.THEME_LIST : [];
    const cur = readStored();
    const dlg = document.createElement('dialog');
    dlg.id = 'settings-dialog';
    dlg.setAttribute('aria-labelledby', 'settings-title');
    const cards = [
      { id: '', name: 'Original', mood: 'The app as it was before themes. Light or dark follows your system unless you choose below.', swatch: ['#f4efe4', '#fffcf5', '#3b6b4e'], file: '', notes: '' }
    ].concat(themes).map(t => {
      const active = (t.id === '' && !cur) || (cur && cur.id === t.id);
      const sw = (t.swatch || []).map(c => '<i style="background:' + esc(c) + '" aria-hidden="true"></i>').join('');
      return '<li class="theme-card' + (active ? ' is-current' : '') + '">' +
        '<div class="theme-meta"><strong>' + esc(t.name) + '</strong>' + (active ? '<span class="theme-badge">In use</span>' : '') +
        '<p>' + esc(t.mood || '') + '</p>' +
        (t.notes ? '<p class="theme-notes">' + esc(t.notes) + '</p>' : '') +
        '</div><div class="swatch">' + sw + '</div>' +
        '<button type="button" class="btn ghost" data-theme-id="' + esc(t.id) + '"' + (active ? ' disabled' : '') + '>' +
        (active ? 'Using this' : 'Use this theme') + '</button></li>';
    }).join('');
    dlg.innerHTML =
      '<div class="settings-box">' +
      '<div class="settings-head"><h2 id="settings-title">Settings</h2>' +
      '<button type="button" class="btn ghost" data-close>Close</button></div>' +
      '<section class="settings-sec" aria-labelledby="settings-themes"><h3 id="settings-themes">Themes</h3>' +
      '<p class="settings-help">' + (themes.length ? themes.length + ' saved to review. Your choice is kept on this device.' : 'No themes saved yet.') + '</p>' +
      '<div class="theme-mode" role="group" aria-label="Light or dark">' + modeButtons() + '</div>' +
      '<ul class="theme-list">' + cards + '</ul>' + colourPanel(cur) + '</section>' +
      '<section class="settings-sec" aria-labelledby="settings-widgets"><h3 id="settings-widgets">Edit widgets</h3>' +
      '<p class="settings-help">Tick a widget to show it on the tracker. Unticked widgets are hidden, not deleted.</p>' +
      '<ul class="widget-list">' + widgetItems() + '</ul></section>' +
      '<section class="settings-sec" aria-labelledby="settings-data"><h3 id="settings-data">Data</h3>' +
      '<p class="settings-help">Save your habits to a file, or add habits from a backup made on another device. Import adds to what you have and never deletes.</p>' +
      '<p><button type="button" class="btn ghost" data-export>Export backup</button> ' +
      '<button type="button" class="btn ghost" data-import>Import backup</button></p>' +
      '<input type="file" accept="application/json,.json" data-import-file hidden>' +
      '<p class="settings-help" data-data-status role="status"></p></section>' +
      '</div>';
    document.body.appendChild(dlg);

    dlg.addEventListener('change', e => {
      const cb = e.target.closest('input[data-widget-id]');
      if (cb && window.Widgets) window.Widgets.setShown(cb.dataset.widgetId, cb.checked);
      const f = e.target.closest('input[data-import-file]');
      if (f && f.files && f.files[0]) importFile(f);
    });
    // Live preview: each colour change is saved for this theme and light/dark mode.
    dlg.addEventListener('input', e => {
      const c = e.target.closest('input[data-colour]');
      const id = currentThemeId();
      if (c && id) setColourOverride(id, currentColourMode(), c.dataset.colour, c.value);
    });
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.hasAttribute('data-close')) { dlg.close(); return; }
      if (e.target.closest('[data-colour-reset]')) {
        const id = currentThemeId();
        if (!id) return;
        const mode = currentColourMode();
        resetColourOverrides(id, mode);
        dlg.querySelectorAll('input[data-colour]').forEach(i => { i.value = hexOf(i.dataset.colour); });
        const st = dlg.querySelector('[data-colour-status]');
        if (st) st.textContent = 'Colours reset to the theme.';
        return;
      }
      if (e.target.closest('[data-export]')) { exportBackup(); return; }
      if (e.target.closest('[data-import]')) { dlg.querySelector('[data-import-file]').click(); return; }
      const m = e.target.closest('[data-mode]');
      if (m && window.setThemeMode) { window.setThemeMode(m.dataset.mode); rebuild(true); return; }
      const b = e.target.closest('[data-theme-id]');
      if (!b || b.disabled) return;
      const id = b.dataset.themeId;
      const t = id === '' ? null : themes.find(x => x.id === id);
      applyTheme(t ? t : null);
      const sr = document.getElementById('sr-status');
      if (sr) sr.textContent = 'Theme set to ' + (t ? t.name : 'Original');
      rebuild(true);
    });
  }

  // Backup export and import. Pure logic lives in backup.js; this part reads and writes storage.
  const DATA_KEYS = { habits: 'habits-v1', goals: 'habits-goals-v1', mood: 'habits-mood-v1' };

  function readData() {
    const out = {};
    for (const k in DATA_KEYS) {
      try { out[k] = JSON.parse(localStorage.getItem(DATA_KEYS[k])); } catch (e) { out[k] = null; }
    }
    return out;
  }

  function setDataStatus(msg) {
    const el = document.querySelector('[data-data-status]');
    if (el) el.textContent = msg;
  }

  function localDate(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function exportBackup() {
    const now = new Date();
    const obj = window.Backup.buildBackup(readData(), now);
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'habits-backup-' + localDate(now) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDataStatus('Backup saved.');
  }

  async function importFile(input) {
    const file = input.files[0];
    input.value = '';
    let parsed;
    try {
      parsed = JSON.parse(await file.text());
    } catch (e) {
      setDataStatus('That file is not a valid backup.');
      return;
    }
    const result = window.Backup.validateBackup(parsed);
    if (!result.ok) {
      setDataStatus('That file is not a habit backup: ' + result.error + '.');
      return;
    }
    const local = readData();
    const localNorm = {
      habits: local.habits && Array.isArray(local.habits.habits) ? local.habits : { habits: [], log: {} },
      goals: Array.isArray(local.goals) ? local.goals : [],
      mood: local.mood && typeof local.mood === 'object' ? local.mood : {}
    };
    const { merged, summary } = window.Backup.mergeBackup(localNorm, result.data);
    const total = summary.habitsAdded + summary.goalsAdded + summary.completionsAdded + summary.moodAdded;
    if (total === 0) {
      setDataStatus('Nothing new to add. Your data already has everything in this backup.');
      return;
    }
    const ok = window.confirm('Add ' + summary.habitsAdded + ' habits, ' + summary.goalsAdded + ' goals, ' +
      summary.completionsAdded + ' completions, and ' + summary.moodAdded + ' mood entries from this backup? Your existing data stays.');
    if (!ok) { setDataStatus('Import cancelled.'); return; }
    localStorage.setItem(DATA_KEYS.habits, JSON.stringify(Object.assign({}, merged.habits, { version: window.DataStore.DATA_VERSION })));
    localStorage.setItem(DATA_KEYS.goals, JSON.stringify(merged.goals));
    localStorage.setItem(DATA_KEYS.mood, JSON.stringify(merged.mood));
    location.reload();
  }

  // Rebuild the list so the "In use" marker moves; keep it open if it was open.
  // Focus goes back to the current theme so keyboard users stay in the list.
  function rebuild(keepOpen) {
    const old = document.getElementById('settings-dialog');
    if (old) old.remove();
    buildDialog();
    if (!keepOpen) return;
    const dlg = document.getElementById('settings-dialog');
    dlg.showModal();
    const cur = dlg.querySelector('.theme-card.is-current');
    if (cur) { cur.tabIndex = -1; cur.focus(); }
  }

  function init() {
    const btn = document.getElementById('open-settings');
    if (!btn) return;
    buildDialog();
    // Rebuild on open so colour pickers show the current light/dark mode and theme.
    btn.addEventListener('click', () => { rebuild(false); document.getElementById('settings-dialog').showModal(); });
    // Closing the dialog (Escape, Close button, or backdrop) returns focus to the Settings button.
    document.addEventListener('close', e => {
      if (e.target.id !== 'settings-dialog' || !btn.isConnected) return;
      // The button sits in the FAB menu, which is hidden when closed; focus the menu toggle instead.
      (btn.offsetParent ? btn : document.getElementById('fab-toggle') || btn).focus();
    }, true);
  }

  // Head snippet is inlined in each page; this keeps it callable for tests.
  window.applyTheme = applyTheme;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
