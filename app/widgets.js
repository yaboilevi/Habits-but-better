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

  function applyHidden() {
    const hid = readArr(HKEY);
    document.querySelectorAll('section.w').forEach(sec => { sec.hidden = hid.includes(keyOf(sec)); });
  }

  window.Widgets = {
    list() {
      const hid = readArr(HKEY);
      return Array.from(document.querySelectorAll('section.w')).map(sec => ({
        id: keyOf(sec), name: nameOf(sec), shown: !hid.includes(keyOf(sec))
      }));
    },
    setShown(id, shown) {
      const hid = new Set(readArr(HKEY));
      if (shown) hid.delete(id); else hid.add(id);
      localStorage.setItem(HKEY, JSON.stringify([...hid]));
      applyHidden();
    }
  };

  document.querySelectorAll('section.w, section.card').forEach(enhance);
  applyHidden();
})();
