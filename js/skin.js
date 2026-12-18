const SKINS = {
  wheel: [['', 'Default', 'Current wheel chart'], ['wheel-1', 'Wheel 1', 'Glowing green arc, pill legend chips'], ['wheel-2', 'Wheel 2', 'Thick ring, dotted missed track, ruled legend']],
  form: [['', 'Default', 'Current habit form'], ['form-1', 'Form 1', 'Pill inputs, filled Add button, one row on desktop'], ['form-2', 'Form 2', 'Dashed card, underline inputs, solid Add button']],
  overview: [['', 'Default', 'Current month overview'], ['overview-1', 'Overview 1', 'Heat tiles: tinted done and missed tiles'], ['overview-2', 'Overview 2', 'Dot grid: filled dot done, red ring missed']]
};
const DEFAULT = { overview: 1 };
const base = document.currentScript.src.replace(/js\/skin\.js$/, '');
const bar = document.createElement('div');
bar.style.cssText = 'position:fixed;bottom:12px;left:12px;right:12px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center;z-index:9';
document.body.prepend(bar);
for (const g of (document.body.dataset.skins || '').split(' ').filter(Boolean)) {
  const list = SKINS[g];
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  document.head.append(link);
  const btn = document.createElement('button');
  btn.style.cssText = 'box-shadow:0 2px 8px rgba(0,0,0,.2)';
  bar.append(btn);
  const saved = localStorage.getItem('skin-' + g);
  let i = (saved === null ? (DEFAULT[g] || 0) : +saved) % list.length;
  const show = () => {
    const [file, name, desc] = list[i];
    link.href = file ? base + 'css/options/' + file + '.css' : '';
    btn.textContent = name + ' (' + (i + 1) + '/' + list.length + '): ' + desc + ' - click to swap';
  };
  btn.onclick = () => { i = (i + 1) % list.length; localStorage.setItem('skin-' + g, i); show(); };
  show();
}
