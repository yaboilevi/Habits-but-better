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
  }

  function esc(t) { return String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'); }

  function widgetItems() {
    if (!window.Widgets) return '';
    return window.Widgets.list().map(w =>
      '<li><label><input type="checkbox" data-widget-id="' + esc(w.id) + '"' + (w.shown ? ' checked' : '') + '>' +
      esc(w.name) + '</label></li>').join('');
  }

  function buildDialog() {
    const themes = Array.isArray(window.THEME_LIST) ? window.THEME_LIST : [];
    const cur = readStored();
    const dlg = document.createElement('dialog');
    dlg.id = 'settings-dialog';
    dlg.setAttribute('aria-labelledby', 'settings-title');
    const cards = [
      { id: '', name: 'Original', mood: 'The app as it was before themes.', swatch: ['#f4efe4', '#fffcf5', '#3b6b4e'], file: '', notes: '' }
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
      '<ul class="theme-list">' + cards + '</ul></section>' +
      '<section class="settings-sec" aria-labelledby="settings-widgets"><h3 id="settings-widgets">Edit widgets</h3>' +
      '<p class="settings-help">Tick a widget to show it on the tracker. Unticked widgets are hidden, not deleted.</p>' +
      '<ul class="widget-list">' + widgetItems() + '</ul></section>' +
      '</div>';
    document.body.appendChild(dlg);

    dlg.addEventListener('change', e => {
      const cb = e.target.closest('input[data-widget-id]');
      if (cb && window.Widgets) window.Widgets.setShown(cb.dataset.widgetId, cb.checked);
    });
    dlg.addEventListener('click', e => {
      if (e.target === dlg || e.target.hasAttribute('data-close')) { dlg.close(); return; }
      const b = e.target.closest('[data-theme-id]');
      if (!b || b.disabled) return;
      const id = b.dataset.themeId;
      const t = id === '' ? null : themes.find(x => x.id === id);
      applyTheme(t ? t : null);
      rebuild(true);
    });
  }

  // Rebuild the list so the "In use" marker moves; keep it open if it was open.
  function rebuild(keepOpen) {
    const old = document.getElementById('settings-dialog');
    if (old) old.remove();
    buildDialog();
    if (keepOpen) document.getElementById('settings-dialog').showModal();
  }

  function init() {
    const btn = document.getElementById('open-settings');
    if (!btn) return;
    buildDialog();
    btn.addEventListener('click', () => document.getElementById('settings-dialog').showModal());
  }

  // Head snippet is inlined in each page; this keeps it callable for tests.
  window.applyTheme = applyTheme;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
