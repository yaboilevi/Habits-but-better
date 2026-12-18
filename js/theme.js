const theme = localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
document.documentElement.classList.toggle('dark', theme === 'dark');
function toggleTheme() {
  const d = document.documentElement.classList.toggle('dark');
  localStorage.setItem('theme', d ? 'dark' : 'light');
}
function nextLayout() {
  const L = ['a', 'b', 'c', 'd'];
  const cur = (location.pathname.match(/layouts\/([abcd])\//) || [0, 'c'])[1];
  const next = L[(L.indexOf(cur) + 1) % L.length];
  localStorage.setItem('layout', next);
  location.href = '../' + next + '/index.html';
}
