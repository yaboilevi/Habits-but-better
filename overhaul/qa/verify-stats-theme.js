// Checks that a chosen theme carries from the dashboard to the Stats page, and that Original is unchanged.
const path = require('path');
const { chromium } = require(path.join("C:/Users/Levi's PC/AppData/Local/Temp/claude/s/022091614022/scratchpad/qa-tools/node_modules/playwright"));
const BASE = 'file:///c:/Users/Levi%27s%20PC/OneDrive/Documents/GitHub/Habits-but-better/app/';
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const bgOf = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto(BASE + 'stats.html'); await page.evaluate(() => localStorage.clear()); await page.reload();
  const original = await bgOf();
  await page.goto(BASE + 'index.html');
  await page.click('#open-settings');
  await page.click('#settings-dialog [data-theme-id="swiss-grid"]');
  await page.goto(BASE + 'stats.html');
  const themed = await bgOf();
  const cardColor = await page.evaluate(() => getComputedStyle(document.querySelector('.empty') || document.body).backgroundColor);
  await page.screenshot({ path: "c:/Users/Levi's PC/OneDrive/Documents/GitHub/Habits-but-better/overhaul/qa/verify-shots/stats-swiss-grid.png", fullPage: true });
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  const themedDark = await bgOf();
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const backToOriginal = await bgOf();
  console.log(JSON.stringify({ original, themed, themedDark, backToOriginal, cardColor, errors }, null, 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
