// Light/dark mode. No stored 'theme' key means "system": follow prefers-color-scheme and keep following it.
// Stored 'light' or 'dark' means the user picked one (the header button or Settings).
const systemDark = matchMedia('(prefers-color-scheme: dark)');
function applyThemeMode() {
  const mode = localStorage.getItem('theme') || (systemDark.matches ? 'dark' : 'light');
  document.documentElement.classList.toggle('dark', mode === 'dark');
  applyColourOverrides();
}

// Colour overrides for the current theme (Settings > Themes > Colours for this theme).
// Stored per theme id and per light/dark mode under COLOUR_KEY, applied as inline CSS variables on <html>.
const COLOUR_KEY = 'habits-theme-colours';
const COLOUR_TOKENS = ['--paper', '--card', '--ink', '--mute', '--moss', '--full', '--partial', '--missed'];
function readColourOverrides() {
  try { return JSON.parse(localStorage.getItem(COLOUR_KEY)) || {}; } catch (e) { return {}; }
}
function currentThemeId() {
  try { const t = JSON.parse(localStorage.getItem('habits-theme')); return t && t.id ? t.id : null; } catch (e) { return null; }
}
function currentColourMode() {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}
function applyColourOverrides() {
  const root = document.documentElement;
  COLOUR_TOKENS.forEach(t => root.style.removeProperty(t));
  const id = currentThemeId();
  if (!id) return;
  const set = (readColourOverrides()[id] || {})[currentColourMode()] || {};
  COLOUR_TOKENS.forEach(t => { if (/^#[0-9a-f]{6}$/i.test(set[t] || '')) root.style.setProperty(t, set[t]); });
}
// Sets one token for a theme and mode, or clears it when value is empty. Pass value '' to clear.
function setColourOverride(themeId, mode, token, value) {
  const all = readColourOverrides();
  all[themeId] = all[themeId] || {};
  all[themeId][mode] = all[themeId][mode] || {};
  if (value) all[themeId][mode][token] = value; else delete all[themeId][mode][token];
  localStorage.setItem(COLOUR_KEY, JSON.stringify(all));
  applyColourOverrides();
}
// Removes every override for one theme and mode, so the theme's own colours show again.
function resetColourOverrides(themeId, mode) {
  const all = readColourOverrides();
  if (all[themeId]) delete all[themeId][mode];
  localStorage.setItem(COLOUR_KEY, JSON.stringify(all));
  applyColourOverrides();
}
applyThemeMode();
if (systemDark.addEventListener) systemDark.addEventListener('change', applyThemeMode);
// mode: 'system' | 'light' | 'dark'
function setThemeMode(mode) {
  if (mode === 'light' || mode === 'dark') localStorage.setItem('theme', mode);
  else localStorage.removeItem('theme');
  applyThemeMode();
}
function toggleTheme() {
  const d = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', d ? 'dark' : 'light');
  applyColourOverrides();
}
function nextLayout() {
  const L = ['a', 'b', 'c', 'd'];
  const cur = (location.pathname.match(/layouts\/([abcd])\//) || [0, 'c'])[1];
  const next = L[(L.indexOf(cur) + 1) % L.length];
  localStorage.setItem('layout', next);
  location.href = '../' + next + '/index.html';
}
