const S = JSON.parse(localStorage.getItem('habits-v1')) || { habits: [], log: {} };
const T = ymd(new Date());

function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function pd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function add(s, n) { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); }
function applies(h, s) {
  if (s < h.created) return false;
  if (h.type === 'daily') return true;
  const d = pd(s);
  return h.days.includes(h.type === 'weekly' ? d.getDay() : d.getDate());
}
function done(h, s) { return !!(S.log[s] && S.log[s][h.id]); }

let followed = 0, missed = 0;
const starts = S.habits.map(h => h.created).sort();
if (starts.length) {
  for (let s = starts[0]; s <= T; s = add(s, 1)) {
    const a = S.habits.filter(h => applies(h, s));
    if (!a.length) continue;
    if (a.every(h => done(h, s))) followed++; else if (s < T) missed++;
  }
}

const total = followed + missed;
const f = total ? followed / total : 0;
const R = 70, C = 2 * Math.PI * R;
document.getElementById('wheel').innerHTML = `
<g transform="rotate(-90 100 100)">
<circle cx="100" cy="100" r="${R}" fill="none" stroke="#c0463c" stroke-width="30"/>
<circle cx="100" cy="100" r="${R}" fill="none" stroke="#2f7d5b" stroke-width="30" stroke-dasharray="${f * C} ${C}"/>
</g>
<text x="100" y="109" text-anchor="middle" font-size="28" font-weight="700">${Math.round(f * 100)}%</text>`;
document.getElementById('legend').innerHTML = total
  ? `<p><b style="color:#2f7d5b">■</b> Followed: ${followed}</p><p><b style="color:#c0463c">■</b> Missed: ${missed}</p>`
  : '<p>No days tracked yet.</p>';
