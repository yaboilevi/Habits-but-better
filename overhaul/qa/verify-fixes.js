// Verifies the manager's fixes and the Settings dialog in Microsoft Edge. Run from the scratchpad qa-tools folder.
const path = require('path');
const { chromium } = require(path.join('C:/Users/Levi\'s PC/AppData/Local/Temp/claude/s/022091614022/scratchpad/qa-tools/node_modules/playwright'));

const APP = 'file:///c:/Users/Levi%27s%20PC/OneDrive/Documents/GitHub/Habits-but-better/app/index.html';
const OUT = 'c:/Users/Levi\'s PC/OneDrive/Documents/GitHub/Habits-but-better/overhaul/qa/verify-shots';
const results = [];
const check = (name, ok, detail) => { results.push({ name, ok, detail }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (detail ? ' :: ' + detail : '')); };

(async () => {
  const fs = require('fs'); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: false, slowMo: 150 });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

  const today = await page.evaluate(() => new Date().toISOString().slice(0, 10));
  const yest = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); });
  // Seed: a daily habit created 3 days ago, done today and yesterday; goals of each kind.
  const c = new Date(); c.setDate(c.getDate() - 3); const created = c.toISOString().slice(0, 10);
  await page.goto(APP);
  await page.evaluate(({ created, today, yest }) => {
    localStorage.setItem('habits-v1', JSON.stringify({ habits: [{ id: 'h1', name: 'Walk', type: 'daily', days: [], created }], log: { [today]: { h1: 1 }, [yest]: { h1: 1 } } }));
    localStorage.setItem('habits-goals-v1', JSON.stringify([
      { id: 'g1', name: 'Overdue', habitId: null, target: 50, due: yest, created },
      { id: 'g2', name: 'Done no date', habitId: 'h1', target: 1, due: null, created },
      { id: 'g3', name: 'On pace', habitId: null, target: 2, due: today, created }
    ]));
  }, { created, today, yest });
  await page.reload();
  await page.screenshot({ path: OUT + '/01-dashboard-seeded.png', fullPage: true });

  // Pace statuses
  const pace = await page.$$eval('#pace li', ls => ls.map(l => l.querySelector('.ps').textContent.trim()));
  check('pace: overdue goal reads Behind', pace[0] === 'Behind', JSON.stringify(pace));
  check('pace: completed no-deadline goal reads Complete', pace[1] === 'Complete', JSON.stringify(pace));

  // Calendar glyph on today (done) and yesterday (done): look for ✓ text
  const glyphs = await page.$$eval('#grid .day.st-full .g', els => els.length);
  const glyphText = await page.evaluate(() => getComputedStyle(document.querySelector('#grid .day.st-full .g'), '::before').content);
  check('calendar: full day has a glyph', glyphs > 0 && glyphText.includes('\u2713') || glyphText.includes('✓'), glyphText);

  // Goal target 0: our message should show
  await page.fill('#gname', 'Zero test');
  await page.fill('#gtarget', '0');
  await page.click('#goal-form button[type=submit]');
  const gmsg = await page.textContent('#gmsg');
  check('goal target 0 shows app error', gmsg.includes('whole number'), gmsg);
  await page.screenshot({ path: OUT + '/02-goal-zero-error.png' });

  // Settings: open, see themes, apply one, check reload keeps it, then revert to Original
  await page.click('#open-settings');
  await page.waitForSelector('#settings-dialog[open]');
  const cards = await page.$$eval('#settings-dialog .theme-card', l => l.length);
  check('settings: dialog lists Original + 6 themes', cards === 7, 'cards=' + cards);
  await page.screenshot({ path: OUT + '/03-settings-open.png' });
  await page.click('#settings-dialog [data-theme-id="swiss-grid"]');
  await page.waitForSelector('#settings-dialog[open]');
  await page.waitForTimeout(400);
  const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim());
  check('settings: applying Swiss Grid changes --paper', bg.toLowerCase() === '#f2f2f2', bg);
  await page.screenshot({ path: OUT + '/04-swiss-grid-applied.png' });
  await page.reload();
  const kept = await page.evaluate(() => document.getElementById('theme-css') && document.getElementById('theme-css').getAttribute('href'));
  check('settings: theme survives reload', kept === 'themes/swiss-grid.css', String(kept));
  await page.click('#open-settings');
  await page.click('#settings-dialog [data-theme-id=""]');
  await page.waitForTimeout(300);
  const reset = await page.evaluate(() => !document.getElementById('theme-css'));
  check('settings: Original removes the theme', reset);

  // Phone: calendar cell widths and tap targets
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  const cellW = await page.$$eval('#grid .day', ds => Math.min(...ds.map(d => d.getBoundingClientRect().width)));
  check('phone: calendar day cells at least 44px wide', cellW >= 44, 'min=' + cellW.toFixed(1));
  await page.screenshot({ path: OUT + '/05-phone-dashboard.png', fullPage: true });

  // Stats back link
  await page.goto(APP.replace('index.html', 'stats.html'));
  const back = await page.$eval('.back', a => { const r = a.getBoundingClientRect(); return r.height; });
  check('phone stats: back link at least 44px tall', back >= 44, 'h=' + back);

  check('no page errors', errors.length === 0, errors.join(' | ') || 'none');
  fs.writeFileSync(OUT + '/results.json', JSON.stringify(results, null, 2));
  await browser.close();
  console.log('DONE ' + results.filter(r => r.ok).length + '/' + results.length + ' passed');
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
