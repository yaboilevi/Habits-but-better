// Rules for the theme animations: they stay in their own theme, stop for reduced motion, and never loop on their own.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const app = path.join(__dirname, '..', 'app');
const read = f => fs.readFileSync(path.join(app, f), 'utf8');

global.window = {};
require('../app/themes/themes.js');
// theme id -> prefix of its keyframes and custom properties
const PREFIX = { original: 'basic', 'paper-and-ink': 'ledger', 'swiss-grid': 'orders', 'warm-earth-dark': 'glen', 'soft-pastel': 'washi', 'oled-mono': 'watch', 'retro-terminal': 'terminal', 'high-contrast': 'signs' };
const ids = ['original'].concat(window.THEME_LIST.map(t => t.id));

// Splits CSS into { head, body, kids } blocks. Strings and comments may hold braces, so both are blanked first.
function blocks(css) {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/"[^"\n]*"/g, s => (s.startsWith('"') && /^"[\w-]+"$/.test(s) ? s : '""'));
  const top = { head: '', own: '', kids: [] }, stack = [top];
  let buf = '';
  for (const c of src) {
    const cur = stack[stack.length - 1];
    if (c === '{') { const b = { head: buf.trim(), own: '', kids: [] }; cur.kids.push(b); stack.push(b); buf = ''; }
    else if (c === '}') { cur.own += buf; buf = ''; stack.pop(); assert.ok(stack.length, 'one } too many'); }
    else if (c === ';') { cur.own += buf + ';'; buf = ''; }
    else buf += c;
  }
  assert.equal(stack.length, 1, 'a { is not closed');
  return top.kids;
}

test('every theme has a motion stylesheet, linked on every page', () => {
  for (const page of ['index.html', 'stats.html', 'research.html']) {
    const html = read(page);
    for (const id of ids) assert.ok(html.includes('href="motion/' + id + '.css"'), page + ' does not link ' + id);
    assert.ok(html.includes('src="motion.js"'), page + ' does not load motion.js');
  }
});

for (const id of ids) {
  test(id + ': animations stay in their theme, respect reduced motion and do not loop on their own', () => {
    const css = read('motion/' + id + '.css'), pre = PREFIX[id], bad = [];
    const scope = '[data-theme="' + id + '"]';
    const walk = (list, safe, parent) => {
      for (const b of list) {
        const h = b.head;
        if (/^@keyframes/.test(h)) { if (!h.startsWith('@keyframes ' + pre + '-')) bad.push('name: ' + h); continue; }
        if (/^@property/.test(h)) { if (!h.startsWith('@property --' + pre + '-')) bad.push('name: ' + h); continue; }
        if (h.startsWith('@')) { walk(b.kids, safe || /^@media screen and .*prefers-reduced-motion: no-preference/.test(h), parent); continue; }
        if (!safe) bad.push('outside the reduced-motion query: ' + h);
        // split on commas that are not inside brackets
        const parts = h.split(/,(?![^(]*\))/).map(s => s.trim());
        if (!parent && !parts.every(p => p.startsWith(scope))) bad.push('reaches other themes: ' + h);
        const full = parent + ' ' + h;
        if (/\binfinite\b/.test(b.own) && !/:hover|:focus|:active|is-lifted|aria-busy/.test(full)) bad.push('loops on its own: ' + full);
        if (/!important/.test(b.own)) bad.push('!important beats the reduced-motion rule: ' + full);
        walk(b.kids, safe, full);
      }
    };
    walk(blocks(css), false, '');
    assert.deepEqual(bad, []);
    assert.ok(/animation:/.test(css), 'no animations yet');
  });
}
