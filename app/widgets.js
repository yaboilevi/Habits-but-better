// Minimize buttons on dashboard widgets and stats cards, and show/hide for dashboard widgets.
// Both choices are remembered on this device.
(function () {
  'use strict';
  const MKEY = 'habits-min-v1';
  const HKEY = 'habits-hidden-widgets-v1';
  const NAMES = { 'cal-title': 'Calendar' };

  function readObj(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function readArr(k) { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }

  const keyOf = sec => sec.getAttribute('aria-labelledby') || sec.id || '';
  function nameOf(sec) {
    const key = keyOf(sec);
    if (NAMES[key]) return NAMES[key];
    const h = document.getElementById(key);
    return h ? h.textContent.trim() : 'Widget';
  }

  // Wrap everything after the heading row in a body box that can collapse.
  function enhance(sec) {
    const key = keyOf(sec), h = document.getElementById(key);
    if (!h || sec.dataset.enhanced) return;
    sec.dataset.enhanced = '1';
    let head;
    if (h.parentElement === sec) {
      head = document.createElement('div');
      head.className = 'w-head';
      sec.insertBefore(head, h);
      head.appendChild(h);
    } else {
      head = h.parentElement;
    }
    const body = document.createElement('div');
    body.className = 'w-body';
    body.id = key + '-body';
    while (head.nextSibling) body.appendChild(head.nextSibling);
    sec.appendChild(body);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn ghost w-min';
    btn.setAttribute('aria-controls', body.id);
    head.appendChild(btn);

    const paint = collapsed => {
      sec.classList.toggle('is-min', collapsed);
      btn.textContent = collapsed ? 'Expand' : 'Minimize';
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.setAttribute('aria-label', (collapsed ? 'Expand ' : 'Minimize ') + nameOf(sec));
    };
    btn.addEventListener('click', () => {
      const collapsed = !sec.classList.contains('is-min');
      const m = readObj(MKEY);
      if (collapsed) m[key] = true; else delete m[key];
      localStorage.setItem(MKEY, JSON.stringify(m));
      paint(collapsed);
    });
    paint(!!readObj(MKEY)[key]);
  }

  // ---- Dashboard layout: order, size and visibility of the dashboard widgets ----
  // Saved as {"v":1,"items":[{"id","visible","size"}]} under LKEY. Items are in display order.
  // Missing or broken entries fall back to the default; the default is stored as "no key".
  const LKEY = 'habits-layout-v1';
  const SIZES = ['small', 'wide', 'tall'];
  const BOARD_IDS = ['h-habits', 'cal-title', 'h-streak', 'h-goals'];
  const BAND_IDS = ['t-focus', 't-next', 't-lot', 't-week', 't-mood', 't-missed', 't-trophy', 't-rings', 't-pace'];
  const DEFAULT_IDS = BOARD_IDS.concat(BAND_IDS);
  const defaultItems = () => DEFAULT_IDS.map(id => ({ id, visible: true, size: 'small' }));
  const isDefault = items => JSON.stringify(items) === JSON.stringify(defaultItems());
  const groupOf = id => (BOARD_IDS.includes(id) ? BOARD_IDS : BAND_IDS);

  function loadLayout() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(LKEY)); } catch (e) { raw = null; }
    const hid = readArr(HKEY), seen = new Set(), items = [];
    if (raw && raw.v === 1 && Array.isArray(raw.items)) {
      raw.items.forEach(it => {
        if (!it || typeof it !== 'object' || !DEFAULT_IDS.includes(it.id) || seen.has(it.id)) return;
        seen.add(it.id);
        items.push({ id: it.id, visible: typeof it.visible === 'boolean' ? it.visible : true, size: SIZES.includes(it.size) ? it.size : 'small' });
      });
    }
    // Widgets not in the saved list (new in an update) go at the end; the old hidden list still applies to them.
    DEFAULT_IDS.forEach(id => { if (!seen.has(id)) items.push({ id, visible: !hid.includes(id), size: 'small' }); });
    return items;
  }

  function saveLayout(items) {
    if (isDefault(items)) localStorage.removeItem(LKEY);
    else localStorage.setItem(LKEY, JSON.stringify({ v: 1, items }));
    // Keep the older hidden-list key in step so nothing that still reads it goes stale.
    localStorage.setItem(HKEY, JSON.stringify(items.filter(i => !i.visible).map(i => i.id)));
    applyLayout();
  }

  function sectionsById() {
    const map = {};
    document.querySelectorAll('section.w').forEach(sec => { map[keyOf(sec)] = sec; });
    return map;
  }

  // Custom order and sizes apply only once the layout differs from the default, so the default page is unchanged.
  // Hidden widgets stay visible (dimmed) while the dashboard is in edit mode, so they can be shown again.
  function applyLayout() {
    const items = loadLayout(), custom = !isDefault(items);
    const editing = document.body.classList.contains('is-editing');
    ['.board', '.band'].forEach(sel => { const c = document.querySelector(sel); if (c) c.classList.toggle('is-custom', custom); });
    const secs = sectionsById();
    items.forEach((it, i) => {
      const sec = secs[it.id];
      if (!sec) return;
      sec.style.order = custom ? String(i) : '';
      sec.classList.toggle('sz-wide', custom && it.size === 'wide');
      sec.classList.toggle('sz-tall', custom && it.size === 'tall');
      sec.classList.toggle('w-off', !it.visible);
      sec.dataset.size = it.size;
      sec.hidden = !it.visible && !editing;
    });
  }

  function moveWidget(id, dir) {
    const items = loadLayout(), i = items.findIndex(x => x.id === id);
    if (i < 0) return;
    const group = groupOf(id);
    let j = i + dir;
    while (j >= 0 && j < items.length && !group.includes(items[j].id)) j += dir;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j], items[i]];
    saveLayout(items);
  }

  function updateWidget(id, change) {
    const items = loadLayout(), it = items.find(x => x.id === id);
    if (!it) return;
    change(it);
    saveLayout(items);
  }

  // ---- Drag to rearrange (edit mode only) ----
  // Press and hold a widget (about 220 ms, or move a few pixels) to pick it up. Drag it over another widget in the
  // same group and let go to take that widget's place. Themes style the pick-up with .is-lifted and the drop with
  // .is-dropping (see the drag hooks in widgets.css). Keyboard users still have the Up and Down buttons.
  const HOLD_MS = 220, MOVE_PX = 6, INTERACTIVE = 'button, a, input, select, textarea, label, .w-tools, .w-min';
  let drag = null;

  function widgetAt(x, y, self, group) {
    let hit = null;
    document.querySelectorAll('section.w').forEach(s => {
      if (s === self || s.hidden || !group.includes(keyOf(s))) return;
      const r = s.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) hit = s;
    });
    return hit;
  }

  function lift() {
    if (!drag || drag.lifted) return;
    drag.lifted = true;
    clearTimeout(drag.timer);
    drag.sec.classList.add('is-lifted');
    drag.sec.style.zIndex = '60';
    document.body.classList.add('is-dragging-widget');
    try { drag.sec.setPointerCapture(drag.pid); } catch (e) { /* capture is a nicety */ }
  }

  function endDrag() {
    const d = drag;
    drag = null;
    if (!d) return;
    clearTimeout(d.timer);
    if (!d.lifted) return; // a plain press: nothing to do
    const sec = d.sec;
    sec.classList.remove('is-lifted');
    sec.style.translate = '';
    sec.style.zIndex = '';
    document.body.classList.remove('is-dragging-widget');
    if (d.target) d.target.classList.remove('is-drop-target');
    if (d.over) {
      const items = loadLayout(), from = items.findIndex(x => x.id === d.id), to = items.findIndex(x => x.id === d.over);
      if (from >= 0 && to >= 0 && from !== to) {
        const [moved] = items.splice(from, 1);
        items.splice(to, 0, moved);
        saveLayout(items);
        const msg = document.getElementById('layout-msg');
        if (msg) msg.textContent = 'Moved ' + nameOf(sec) + '.';
      }
    }
    // Every drop plays the theme's drop animation, whether or not the widget changed place.
    sec.classList.add('is-dropping');
    const done = () => { sec.classList.remove('is-dropping'); sec.removeEventListener('animationend', ended); };
    const ended = e => { if (e.target === sec && !e.pseudoElement) done(); }; // not when something inside the card finishes
    sec.addEventListener('animationend', ended);
    setTimeout(done, 1500);
  }

  document.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('is-editing') || e.button !== 0) return;
    if (e.target.closest(INTERACTIVE)) return;
    const sec = e.target.closest('section.w');
    if (!sec || sec.hidden) return;
    const id = keyOf(sec);
    drag = { sec, id, group: groupOf(id), pid: e.pointerId, x0: e.clientX, y0: e.clientY, lifted: false, timer: null, over: null, target: null };
    drag.timer = setTimeout(lift, HOLD_MS);
  });

  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.lifted) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > MOVE_PX) lift();
      return;
    }
    drag.sec.style.translate = (e.clientX - drag.x0) + 'px ' + (e.clientY - drag.y0) + 'px';
    const hit = widgetAt(e.clientX, e.clientY, drag.sec, drag.group);
    if (hit !== drag.target) {
      if (drag.target) drag.target.classList.remove('is-drop-target');
      if (hit) hit.classList.add('is-drop-target');
      drag.target = hit;
      drag.over = hit ? keyOf(hit) : null;
    }
  });

  document.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.pid) endDrag(); });
  document.addEventListener('pointercancel', e => { if (drag && e.pointerId === drag.pid) endDrag(); });

  window.Widgets = {
    list() {
      const shown = {};
      loadLayout().forEach(it => { shown[it.id] = it.visible; });
      return Array.from(document.querySelectorAll('section.w')).map(sec => ({
        id: keyOf(sec), name: nameOf(sec), shown: shown[keyOf(sec)] !== false
      }));
    },
    setShown(id, shown) { updateWidget(id, it => { it.visible = !!shown; }); },
    // Widgets in display order, for the edit controls.
    sections() {
      const secs = sectionsById();
      return loadLayout().filter(it => secs[it.id]).map(it => ({
        id: it.id, name: nameOf(secs[it.id]), el: secs[it.id], size: it.size, visible: it.visible
      }));
    },
    move: moveWidget,
    cycleSize(id) { updateWidget(id, it => { it.size = SIZES[(SIZES.indexOf(it.size) + 1) % SIZES.length]; }); },
    reset() { localStorage.removeItem(LKEY); localStorage.removeItem(HKEY); applyLayout(); },
    apply: applyLayout
  };

  document.querySelectorAll('section.w, section.card').forEach(enhance);
  applyLayout();
})();
