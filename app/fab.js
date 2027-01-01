// FAB menu: the one place for page actions (Dark mode, Settings, Customize widgets, Reset layout).
// Opens from the + button, closes on Escape, on the scrim, or after an item is chosen.
(function () {
  'use strict';
  const toggle = document.getElementById('fab-toggle');
  const items = document.getElementById('fab-items');
  const scrim = document.getElementById('fab-scrim');
  if (!toggle || !items || !scrim) return;

  const isOpen = () => !items.hidden;

  function setOpen(open) {
    const hadFocusInMenu = items.contains(document.activeElement);
    items.hidden = !open;
    scrim.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    if (open) {
      const first = items.querySelector('button:not([hidden])');
      if (first) first.focus();
    } else if (hadFocusInMenu) {
      // Only pull focus back if it was in the menu; an action may have opened a dialog that now holds it.
      toggle.focus();
    }
  }

  toggle.addEventListener('click', () => setOpen(!isOpen()));
  scrim.addEventListener('click', () => setOpen(false));
  items.addEventListener('click', e => {
    if (e.target.closest('a, button')) setOpen(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isOpen()) setOpen(false);
  });
})();
