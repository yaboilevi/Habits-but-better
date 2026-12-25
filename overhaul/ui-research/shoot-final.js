// Re-shoots each theme on the dashboard (desktop, light and dark) with seeded data. Run from scratchpad qa-tools.
const path = require('path');
const fs = require('fs');
const { chromium } = require(path.join("C:/Users/Levi's PC/AppData/Local/Temp/claude/s/022091614022/scratchpad/qa-tools/node_modules/playwright"));
const ROOT = 'file:///c:/Users/Levi%27s%20PC/OneDrive/Documents/GitHub/Habits-but-better/app/index.html';
const OUT = "c:/Users/Levi's PC/OneDrive/Documents/GitHub/Habits-but-better/overhaul/ui-research/screenshots/final";
const THEMES = ['paper-and-ink', 'swiss-grid', 'warm-earth-dark', 'soft-pastel', 'oled-mono', 'retro-terminal'];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const day = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  const log = {};
  for (const slug of THEMES) for (const mode of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(ROOT);
    await page.evaluate(({ slug, mode, d0, d1, d2 }) => {
      localStorage.clear();
      localStorage.setItem('habits-theme', JSON.stringify({ id: slug, file: 'themes/' + slug + '.css' }));
      localStorage.setItem('theme', mode);
      const c = d => d;
      localStorage.setItem('habits-v1', JSON.stringify({ habits: [
        { id: 'a', name: 'Walk 20 minutes', type: 'daily', days: [], created: d2 },
        { id: 'b', name: 'Read 10 pages', type: 'daily', days: [], created: d2 },
        { id: 'c', name: 'Stretch', type: 'weekly', days: [1, 3, 5], created: d2 }
      ], log: { [d0]: { a: 1, b: 1 }, [d1]: { a: 1 }, [d2]: { a: 1, b: 1 } } }));
      localStorage.setItem('habits-goals-v1', JSON.stringify([{ id: 'g', name: 'Walk 30 days', habitId: 'a', target: 30, due: null, created: d2 }]));
    }, { slug, mode, d0: day(0), d1: day(1), d2: day(4) });
    await page.reload();
    await page.evaluate(mode => document.documentElement.classList.toggle('dark', mode === 'dark'), mode);
    await page.waitForTimeout(250);
    await page.screenshot({ path: OUT + '/' + slug + '-' + mode + '.png', fullPage: true });
    log[slug + '-' + mode] = await page.evaluate(() => getComputedStyle(document.querySelector('.day.st-full') || document.body).getPropertyValue('--paper'));
    await page.close();
  }
  await browser.close();
  console.log('shots written to ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
