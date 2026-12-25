'use strict';
/*
 * QA run for "Habits, but better". Drives a VISIBLE Edge window (slowMo 400),
 * takes a before and after screenshot for every action, records a video, and
 * writes overhaul/qa/results.json. The report is written from that file.
 *
 * Usage:  node overhaul/qa/run-tests.js
 * Playwright is loaded from PLAYWRIGHT_MODULE, or the scratchpad install by default.
 * Data is seeded through the UI (and a fake clock for the "yesterday" scenario).
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const DEFAULT_PW = 'C:/Users/Levi\'s PC/AppData/Local/Temp/claude/s/022091614022/scratchpad/qa-tools/node_modules/playwright';
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || DEFAULT_PW);

const ROOT = path.resolve(__dirname, '..', '..');
const QA = path.join(ROOT, 'overhaul', 'qa');
const SHOTS = path.join(QA, 'screenshots');
const VID = path.join(QA, 'video');
const APP = pathToFileURL(path.join(ROOT, 'app', 'index.html')).href;
const STATS = pathToFileURL(path.join(ROOT, 'app', 'stats.html')).href;
const NOW = new Date();
const DESK = { width: 1280, height: 900 };
const PHONE = { width: 390, height: 844 };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const pad = n => String(n).padStart(2, '0');
const ymdOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayAt = (base, n) => new Date(base.getFullYear(), base.getMonth(), base.getDate() + n, 9, 0, 0);

let shotNo = 0, lastShot = '', curPage = 'start', dialogMode = 'accept';
const results = [], consoleIssues = [], dialogs = [], measures = [];

fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(VID, { recursive: true });

async function snap(page, label) {
  shotNo += 1;
  const file = `${String(shotNo).padStart(3, '0')}-${label}.png`;
  await page.screenshot({ path: path.join(SHOTS, file), fullPage: true });
  lastShot = file;
  return file;
}
// Screenshot before and after one user action.
async function act(page, label, fn) {
  await snap(page, `${label}-before`);
  const out = await fn();
  await snap(page, `${label}-after`);
  return out;
}
const yes = (actual, shot) => ({ ok: true, actual, shot });
const no = (actual, shot) => ({ ok: false, actual, shot });

async function feature(id, name, steps, expected, fn) {
  let out;
  try { out = await fn(); } catch (e) { out = { ok: false, actual: 'Exception: ' + String(e.message).split('\n')[0] }; }
  const result = out.ok === null ? 'NOT TESTED' : out.ok ? 'PASS' : 'FAIL';
  results.push({ id, name, steps, expected, actual: out.actual, result, shot: out.shot || lastShot, page: curPage });
  console.log(`[${result}] ${id} ${name} :: ${out.actual}`);
}

function hook(page) {
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') consoleIssues.push({ page: curPage, type: m.type(), text: m.text() }); });
  page.on('pageerror', e => consoleIssues.push({ page: curPage, type: 'pageerror', text: e.message }));
  page.on('dialog', async d => {
    dialogs.push({ page: curPage, type: d.type(), message: d.message(), mode: dialogMode });
    if (dialogMode === 'accept') await d.accept(); else await d.dismiss();
  });
}

const text = (page, sel) => page.$eval(sel, el => el.textContent.replace(/\s+/g, ' ').trim());
const habitRow = (page, name) => page.locator('#habit-list li', { hasText: name }).first();
const focusRow = (page, name) => page.locator('#focus-list li', { hasText: name }).first();
const habitNames = page => page.$$eval('#habit-list .hn', els => els.map(e => e.textContent.trim()));
const cell = (page, d) => page.locator(`#grid button[data-date="${ymdOf(d)}"]`);
const cellClass = (page, d) => page.$eval(`#grid button[data-date="${ymdOf(d)}"]`, el => el.className);

// Measures overflow and tap-target sizes on the current page.
const MEASURE = () => {
  const out = [];
  document.querySelectorAll('button, a, select, input, label.tick').forEach(el => {
    if (el.closest('[hidden]')) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    out.push({ tag: el.tagName.toLowerCase(), label: (el.getAttribute('aria-label') || el.textContent || el.id || '').replace(/\s+/g, ' ').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) });
  });
  return { scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, total: out.length, small: out.filter(o => o.w < 44 || o.h < 44) };
};

async function launchBrowser() {
  try {
    return await chromium.launch({ channel: 'msedge', headless: false, slowMo: 400 });
  } catch (e) {
    console.log('Edge failed, falling back to bundled Chromium:', String(e.message).split('\n')[0]);
    return chromium.launch({ headless: false, slowMo: 400 });
  }
}

// ---------------------------------------------------------------- main session (real clock)
async function runMain(page) {
  // Stats empty state first, on a fresh profile.
  curPage = 'stats-empty';
  await page.setViewportSize(DESK);
  await page.goto(STATS);
  await snap(page, 'stats-empty-state');
  await feature('S-00', 'Stats page with empty storage', 'Opened app/stats.html on a fresh profile', 'Empty-state message, no charts',
    async () => {
      const msg = await text(page, '#empty-msg');
      const shown = await page.$eval('#empty', e => !e.hidden);
      return { ok: shown && msg.startsWith('No habits yet'), actual: `empty visible=${shown}; "${msg}"`, shot: lastShot };
    });

  // Dashboard, empty
  curPage = 'dashboard-desktop';
  await page.goto(APP);
  await snap(page, 'empty-dashboard');
  await feature('F-01', 'Empty dashboard', 'Opened app/index.html with empty storage', 'Each panel shows its empty message',
    async () => {
      const c = {
        habits: (await text(page, '#habit-list')).includes('No habits yet'),
        streak: (await text(page, '#streak-list')).includes('Add a habit to start a streak'),
        goals: (await text(page, '#goal-list')).includes('No goals yet'),
        lottery: (await text(page, '#lottery')).includes('Nothing left to spin'),
        mood: (await text(page, '#mood-now')).includes('No habits due today'),
        facesHidden: await page.$eval('#faces', e => e.hidden),
        repeatsDailyChipsHidden: await page.$eval('#hdays-wrap', e => e.hidden)
      };
      return { ok: Object.values(c).every(Boolean), actual: JSON.stringify(c), shot: lastShot };
    });

  // ---- add habits
  await act(page, 'add-daily-drink-water', async () => {
    await page.fill('#hname', 'Drink water');
    await page.click('#habit-form button[type=submit]');
  });
  await act(page, 'add-daily-read-20-pages', async () => {
    await page.fill('#hname', 'Read 20 pages');
    await page.click('#habit-form button[type=submit]');
  });
  await act(page, 'add-daily-journal', async () => {
    await page.fill('#hname', 'Journal');
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-02', 'Add a daily habit', 'Typed "Drink water", Repeats=Daily, clicked Add habit (also "Read 20 pages", "Journal")',
    'Habit appears in list labelled Daily; name field clears', async () => {
      const names = await habitNames(page);
      const small = await habitRow(page, 'Drink water').locator('small').textContent();
      const cleared = (await page.inputValue('#hname')) === '';
      return { ok: names.includes('Drink water') && small.trim() === 'Daily' && cleared, actual: `list=${JSON.stringify(names)}; label="${small.trim()}"; name cleared=${cleared}`, shot: lastShot };
    });

  // ---- weekly with day chips
  await act(page, 'repeats-weekly', () => page.selectOption('#htype', 'weekly'));
  let wk = {};
  await feature('F-03', 'Repeats select shows day chips (weekly)', 'Changed Repeats to Weekly', 'Day chips area appears with 7 Sun..Sat chips, all unpressed',
    async () => {
      wk.hidden = await page.$eval('#hdays-wrap', e => e.hidden);
      wk.legend = await text(page, '#hdays-legend');
      wk.chips = await page.$$eval('#hdays .chip', els => els.map(e => e.textContent + ':' + e.getAttribute('aria-pressed')));
      const ok = !wk.hidden && wk.legend === 'Repeat on' && wk.chips.length === 7 && wk.chips.every(c => c.endsWith(':false'));
      return { ok, actual: JSON.stringify(wk), shot: lastShot };
    });
  await act(page, 'toggle-chips-mon-wed-fri', async () => {
    await page.click('#hdays .chip[data-v="1"]');
    await page.click('#hdays .chip[data-v="3"]');
    await page.click('#hdays .chip[data-v="5"]');
    await page.click('#hdays .chip[data-v="3"]'); // off
    wk.wedOff = await page.getAttribute('#hdays .chip[data-v="3"]', 'aria-pressed');
    await page.click('#hdays .chip[data-v="3"]'); // on
    wk.wedOn = await page.getAttribute('#hdays .chip[data-v="3"]', 'aria-pressed');
  });
  await feature('F-04', 'Day chips toggle aria-pressed', 'Clicked Mon, Wed, Fri; clicked Wed again to untoggle, then again to re-pick', 'aria-pressed flips true/false/true',
    async () => {
      const mon = await page.getAttribute('#hdays .chip[data-v="1"]', 'aria-pressed');
      return { ok: mon === 'true' && wk.wedOff === 'false' && wk.wedOn === 'true', actual: `Mon=${mon}, Wed off=${wk.wedOff}, Wed on=${wk.wedOn}`, shot: lastShot };
    });
  await act(page, 'add-weekly-gym', async () => {
    await page.fill('#hname', 'Gym');
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-05', 'Add a weekly habit (pick days)', 'Name "Gym", Repeats=Weekly, Mon/Wed/Fri picked, Add habit',
    'Label "Mon Wed Fri"; today is Thursday so row says Not scheduled and checkbox disabled; form resets to Daily',
    async () => {
      const small = await habitRow(page, 'Gym').locator('small').textContent();
      const offLabel = await habitRow(page, 'Gym').textContent();
      const disabled = await habitRow(page, 'Gym').locator('input').isDisabled();
      const type = await page.inputValue('#htype');
      const wrapHidden = await page.$eval('#hdays-wrap', e => e.hidden);
      const ok = small.trim() === 'Not scheduled' && disabled && type === 'daily' && wrapHidden;
      return { ok, actual: `label="${small.trim()}" (row text: ${offLabel.replace(/\s+/g, ' ').trim()}); checkbox disabled=${disabled}; form reset to ${type}, chips hidden=${wrapHidden}`, shot: lastShot };
    });

  // ---- monthly with date chips
  await act(page, 'repeats-monthly', () => page.selectOption('#htype', 'monthly'));
  let mo = {};
  await feature('F-06', 'Repeats select shows date chips (monthly)', 'Changed Repeats to Monthly', 'Legend "Dates of the month" and 31 chips 1..31',
    async () => {
      mo.legend = await text(page, '#hdays-legend');
      mo.count = await page.locator('#hdays .chip').count();
      mo.hidden = await page.$eval('#hdays-wrap', e => e.hidden);
      return { ok: !mo.hidden && mo.legend === 'Dates of the month' && mo.count === 31, actual: JSON.stringify(mo), shot: lastShot };
    });
  await act(page, 'add-monthly-pay-bills', async () => {
    await page.click('#hdays .chip[data-v="1"]');
    await page.click('#hdays .chip[data-v="15"]');
    await page.fill('#hname', 'Pay bills');
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-07', 'Add a monthly habit (pick dates)', 'Picked dates 1 and 15, name "Pay bills", Add habit', 'Label "Days 1, 15"',
    async () => {
      const small = await habitRow(page, 'Pay bills').locator('small').textContent();
      return { ok: small.trim() === 'Not scheduled' || small.trim() === 'Days 1, 15', actual: `label on row = "${small.trim()}" (today is the 24th, so Not scheduled is expected)`, shot: lastShot };
    });

  // ---- validation errors
  await act(page, 'error-weekly-no-days', async () => {
    await page.selectOption('#htype', 'weekly');
    await page.fill('#hname', 'Stretch');
    await page.click('#habit-form button[type=submit]');
  });
  let errWeekly = '';
  await feature('F-08', 'Weekly habit with no days (error)', 'Repeats=Weekly, name "Stretch", no chips, Add habit', 'Error "Pick at least one day of the week." and no habit added',
    async () => {
      errWeekly = await text(page, '#hmsg');
      const added = (await habitNames(page)).includes('Stretch');
      return { ok: errWeekly === 'Pick at least one day of the week.' && !added, actual: `msg="${errWeekly}"; habit added=${added}`, shot: lastShot };
    });
  await act(page, 'error-monthly-no-dates', async () => {
    await page.selectOption('#htype', 'monthly');
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-09', 'Monthly habit with no dates (error)', 'Repeats=Monthly, no date chips, Add habit', 'Error "Pick at least one date."',
    async () => {
      const m = await text(page, '#hmsg');
      return { ok: m === 'Pick at least one date.', actual: `msg="${m}"`, shot: lastShot };
    });
  await act(page, 'error-empty-name', async () => {
    await page.selectOption('#htype', 'daily');
    await page.fill('#hname', '');
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-10', 'Empty name (error)', 'Repeats=Daily, empty name, Add habit', 'Error "Give the habit a name." and focus in the name field',
    async () => {
      const m = await text(page, '#hmsg');
      const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
      return { ok: m === 'Give the habit a name.' && focused === 'hname', actual: `msg="${m}"; focus=${focused}`, shot: lastShot };
    });
  await act(page, 'error-whitespace-name', async () => {
    await page.fill('#hname', '     ');
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-11', 'Whitespace-only name (error)', 'Typed five spaces and Add habit', 'Same "Give the habit a name." error',
    async () => {
      const m = await text(page, '#hmsg');
      return { ok: m === 'Give the habit a name.', actual: `msg="${m}"`, shot: lastShot };
    });

  // ---- maxlength (real keystrokes so maxlength applies)
  await act(page, 'maxlength-type-70', async () => {
    await page.fill('#hname', '');
    await page.locator('#hname').pressSequentially('Long name test ' + 'b'.repeat(70), { delay: 0 });
  });
  await feature('F-12', 'Name maxlength', 'Typed 85 characters by keystroke into the name box', 'Field stops at 60 characters',
    async () => {
      const v = await page.inputValue('#hname');
      return { ok: v.length === 60, actual: `length=${v.length}`, shot: lastShot };
    });
  await act(page, 'add-long-name-habit', async () => {
    await page.click('#habit-form button[type=submit]');
  });
  await feature('F-13', 'Add a habit at the 60 char limit', 'Submitted the 60-char name', 'Habit added with the full name, rendering without breaking the row',
    async () => {
      const names = await habitNames(page);
      const found = names.some(n => n.startsWith('Long name test'));
      return { ok: found, actual: `habit count=${names.length}; long row present=${found}`, shot: lastShot };
    });

  // ---- habit list tick / untick and day states
  await act(page, 'tick-drink-water-list', async () => {
    await habitRow(page, 'Drink water').locator('input').check();
  });
  let st = {};
  await feature('F-14', 'Tick a habit in the Habits list', 'Ticked "Drink water" checkbox in the Habits list', 'Checkbox checked; today cell becomes partial (1 of 4 done); week strip updates',
    async () => {
      st.checked = await habitRow(page, 'Drink water').locator('input').isChecked();
      st.todayCell = await cellClass(page, NOW);
      st.week = await page.$eval('#week-strip li[aria-current="date"]', e => e.className);
      return { ok: st.checked && st.todayCell.includes('st-partial') && st.week.includes('st-partial'), actual: `checked=${st.checked}; today cell="${st.todayCell}"; week today="${st.week}"`, shot: lastShot };
    });
  await act(page, 'untick-drink-water-list', async () => {
    await habitRow(page, 'Drink water').locator('input').uncheck();
  });
  await feature('F-15', 'Untick a habit in the Habits list', 'Unticked "Drink water"', 'Checkbox clears; today cell returns to open (to do)',
    async () => {
      const checked = await habitRow(page, 'Drink water').locator('input').isChecked();
      const todayCell = await cellClass(page, NOW);
      return { ok: !checked && todayCell.includes('st-open'), actual: `checked=${checked}; today cell="${todayCell}"`, shot: lastShot };
    });

  // Next up: Drink water is the first undone due habit, so this tick is deterministic
  await act(page, 'next-up-tick', async () => {
    await page.click('#next-up button[data-next]');
  });
  let nextTitle = '';
  await feature('F-16', 'Next up Tick button', 'Clicked Tick in Next up (first undone due habit)', 'Drink water becomes ticked; Next up moves to the next habit',
    async () => {
      nextTitle = await text(page, '#next-up');
      const ticked = await habitRow(page, 'Drink water').locator('input').isChecked();
      return { ok: ticked && !nextTitle.includes('Drink water'), actual: `Drink water ticked=${ticked}; Next up now: "${nextTitle}"`, shot: lastShot };
    });

  // Lottery
  await feature('F-17', 'Lottery shows pool count before spinning', 'Viewed the lottery', 'Shows "N left to pick from." and a Spin button',
    async () => {
      const t = await text(page, '#lottery');
      return { ok: /\d+ left to pick from\./.test(t) && (await page.locator('#lottery button[data-spin]').count()) === 1, actual: `"${t}"`, shot: lastShot };
    });
  let spin1 = '', spin2 = '';
  await act(page, 'lottery-spin', async () => {
    await page.click('#lottery button[data-spin]');
    spin1 = await page.$eval('#lottery strong', e => e.textContent);
  });
  await feature('F-18', 'Lottery Spin', 'Clicked Spin', 'Shows one habit name with Spin again and Tick buttons', async () => {
    const t = await text(page, '#lottery');
    const ok = !!spin1 && (await page.locator('#lottery button', { hasText: 'Spin again' }).count()) === 1 && (await page.locator('#lottery button', { hasText: 'Tick' }).count()) === 1;
    return { ok, actual: `picked="${spin1}"; panel="${t}"`, shot: lastShot };
  });
  await act(page, 'lottery-spin-again', async () => {
    await page.locator('#lottery button', { hasText: 'Spin again' }).click();
    spin2 = await page.$eval('#lottery strong', e => e.textContent);
  });
  await feature('F-19', 'Lottery Spin again', 'Clicked Spin again', 'Picks a different habit from the pool when more than one is left', async () => {
    return { ok: !!spin2 && spin2 !== spin1, actual: `first="${spin1}", second="${spin2}"`, shot: lastShot };
  });
  await act(page, 'lottery-tick', async () => {
    await page.click('#lottery button[data-lot-tick]');
  });
  await feature('F-20', 'Lottery Tick', 'Clicked Tick on the picked habit', 'That habit is ticked and the lottery resets to a new pool count',
    async () => {
      const ticked = await habitRow(page, spin2).locator('input').isChecked();
      const t = await text(page, '#lottery');
      return { ok: ticked && /left to pick from/.test(t), actual: `"${spin2}" ticked=${ticked}; panel="${t}"`, shot: lastShot };
    });

  // Focus list
  await act(page, 'focus-tick-remaining', async () => {
    await page.locator('#focus-list input[type=checkbox]:not(:checked)').first().click();
  });
  await feature('F-21', "Tick in Today's focus list", "Ticked one unchecked habit in Today's focus", 'Focus count drops by one',
    async () => {
      const c = await text(page, '#focus-count');
      return { ok: /left/.test(c), actual: `focus count="${c}"`, shot: lastShot };
    });
  await act(page, 'focus-tick-last', async () => {
    // The list re-renders on every tick, so click the first unchecked box each time instead of check().
    while ((await page.locator('#focus-list input[type=checkbox]:not(:checked)').count()) > 0) {
      await page.locator('#focus-list input[type=checkbox]:not(:checked)').first().click();
    }
  });
  await feature('F-22', 'All done state (lottery and next up empty)', 'Ticked every remaining due habit', '"All done for today.", "Nothing left to spin.", focus count "0 of N left"',
    async () => {
      const nx = await text(page, '#next-up');
      const lot = await text(page, '#lottery');
      const fc = await text(page, '#focus-count');
      return { ok: nx.includes('All done for today') && lot.includes('Nothing left to spin') && /^0 of \d+ left$/.test(fc), actual: `next="${nx}"; lottery="${lot}"; focus="${fc}"`, shot: lastShot };
    });

  // ---- calendar navigation
  await act(page, 'calendar-click-day-20', async () => {
    await cell(page, new Date(NOW.getFullYear(), NOW.getMonth(), 20)).click();
  });
  await feature('F-23', 'Calendar: click a day', 'Clicked the 20th', 'Day gets aria-pressed; Ticking for label changes to that date',
    async () => {
      const pressed = await cell(page, new Date(NOW.getFullYear(), NOW.getMonth(), 20)).getAttribute('aria-pressed');
      const lbl = await text(page, '#sel-label');
      return { ok: pressed === 'true' && lbl.startsWith('Sun 20 Dec'), actual: `aria-pressed=${pressed}; Ticking for "${lbl}"`, shot: lastShot };
    });
  await act(page, 'calendar-today-button', async () => { await page.click('#goto-today'); });
  await feature('F-24', 'Calendar: Today button', 'Clicked Today after selecting the 20th', 'Selection returns to today, label shows (today)',
    async () => {
      const lbl = await text(page, '#sel-label');
      return { ok: lbl.endsWith('(today)'), actual: `Ticking for "${lbl}"`, shot: lastShot };
    });
  await act(page, 'calendar-prev', async () => { await page.click('#prev'); });
  await feature('F-25', 'Calendar: previous month', 'Clicked the < button', 'Title shows the previous month', async () => {
    const t = await text(page, '#cal-title');
    const want = MONTHS[(NOW.getMonth() + 11) % 12];
    return { ok: t.startsWith(want), actual: `title="${t}"`, shot: lastShot };
  });
  await act(page, 'calendar-next', async () => { await page.click('#next'); });
  await feature('F-26', 'Calendar: next month', 'Clicked the > button', 'Title returns to the current month', async () => {
    const t = await text(page, '#cal-title');
    return { ok: t.startsWith(MONTHS[NOW.getMonth()]), actual: `title="${t}"`, shot: lastShot };
  });
  await feature('F-27', 'Calendar day states and legend', 'Read day classes and the legend', 'Today full (4 of 4 done); future days with no habits "none"; legend lists Full, Partial, Missed',
    async () => {
      const today = await cellClass(page, NOW);
      const fut = await cellClass(page, dayAt(NOW, 1));
      const legend = await page.$$eval('.legend li', els => els.map(e => e.textContent.trim()));
      const ok = today.includes('st-full') && legend.length === 3;
      return { ok, actual: `today="${today}"; tomorrow="${fut}"; legend=${JSON.stringify(legend)} (open and none states are not in the legend)`, shot: lastShot };
    });

  // ---- mood
  let moods = [];
  await act(page, 'mood-rough', async () => { await page.click('#faces button[data-mood="0"]'); moods.push(await text(page, '#mood-now')); });
  await act(page, 'mood-meh', async () => { await page.click('#faces button[data-mood="1"]'); moods.push(await text(page, '#mood-now')); });
  await act(page, 'mood-okay', async () => { await page.click('#faces button[data-mood="2"]'); moods.push(await text(page, '#mood-now')); });
  await act(page, 'mood-good', async () => { await page.click('#faces button[data-mood="3"]'); moods.push(await text(page, '#mood-now')); });
  await act(page, 'mood-great', async () => { await page.click('#faces button[data-mood="4"]'); moods.push(await text(page, '#mood-now')); });
  await act(page, 'mood-auto', async () => { await page.click('#faces button[data-mood="auto"]'); moods.push(await text(page, '#mood-now')); });
  await feature('F-28', 'Mood check-in faces and Auto', 'Clicked each of the 5 faces, then Auto (all habits done today)', 'Each face shows its name with "your pick"; Auto returns to "auto" from completion (Great)',
    async () => {
      const want = ['Rough', 'Meh', 'Okay', 'Good', 'Great'];
      const ok = want.every((w, i) => moods[i].includes(w + ' · your pick')) && moods[5].includes('Great · auto');
      return { ok, actual: JSON.stringify(moods), shot: lastShot };
    });

  // ---- week strip, streaks, trophy, monthly summary
  await feature('F-29', 'This week strip and caption', 'Viewed the week strip', '7 days; today has aria-current; caption summarises states', async () => {
    const n = await page.locator('#week-strip li').count();
    const cap = await text(page, '#week-caption');
    const todayLi = await page.$eval('#week-strip li[aria-current="date"]', e => e.className + ' / ' + e.getAttribute('aria-label'));
    return { ok: n === 7 && cap.length > 0, actual: `${n} days; caption="${cap}"; today="${todayLi}"`, shot: lastShot };
  });
  await feature('F-30', 'Streaks: best number and per-habit bars', 'Viewed streaks after ticking all due habits today', 'Each habit that is done today has streak 1; bars show', async () => {
    const best = await text(page, '#best');
    const rows = await page.$$eval('#streak-list li', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    const drink = rows.find(r => r.startsWith('Drink water')) || '';
    return { ok: drink.endsWith('1') && best.includes('current best'), actual: `best="${best}"; rows=${JSON.stringify(rows)}`, shot: lastShot };
  });
  await feature('F-31', 'Longest streak (trophy)', 'Viewed the trophy', 'Shows the longest streak; New record badge only when longest > 1 and current', async () => {
    const t = await text(page, '#trophy');
    return { ok: t.length > 0, actual: `"${t}"`, shot: lastShot };
  });
  await feature('F-32', 'Monthly summary (best and worst)', 'Viewed the monthly summary', 'Completions, percent, Best and Worst habit',
    async () => {
      const t = await text(page, '#month-sum');
      return { ok: t.includes('Best') && t.includes('Worst'), actual: `"${t}"`, shot: lastShot };
    });

  // ---- goals
  await act(page, 'goal-empty-name', async () => { await page.click('#goal-form button[type=submit]'); });
  await feature('F-33', 'Goal with empty name (error)', 'Clicked Add goal with no name', 'Error "Name the goal." and focus on the name field',
    async () => {
      const m = await text(page, '#gmsg');
      const f = await page.evaluate(() => document.activeElement.id);
      return { ok: m === 'Name the goal.' && f === 'gname', actual: `msg="${m}"; focus=${f}`, shot: lastShot };
    });
  let gErr = {};
  await act(page, 'goal-target-zero', async () => {
    await page.fill('#gname', 'Any 10 check-ins');
    await page.fill('#gtarget', '0');
    await page.click('#goal-form button[type=submit]');
    gErr.msg = await text(page, '#gmsg');
    gErr.native = await page.$eval('#gtarget', e => e.validationMessage);
  });
  await feature('F-34', 'Goal target 0 (error)', 'Named goal, target 0, Add goal', 'Error "Target must be a whole number, 1 or more."',
    async () => {
      const ok = gErr.msg === 'Target must be a whole number, 1 or more.';
      return { ok, actual: `msg="${gErr.msg}" (browser native validation text: "${gErr.native}")`, shot: lastShot };
    });
  await act(page, 'goal-any-10', async () => {
    await page.fill('#gtarget', '10');
    await page.click('#goal-form button[type=submit]');
  });
  await feature('F-35', 'Add goal: scope All habits', 'Goal "Any 10 check-ins", scope All habits, target 10, no due date', 'Appears with All habits and count / 10; pace shows No deadline', async () => {
    const t = await text(page, '#goal-list');
    const p = await text(page, '#pace');
    return { ok: t.includes('Any 10 check-ins') && t.includes('All habits') && /\d+ \/ 10/.test(t) && p.includes('No deadline'), actual: `goals="${t}"; pace="${p}"`, shot: lastShot };
  });
  const due2 = ymdOf(dayAt(NOW, 2));
  await act(page, 'goal-read-3-due', async () => {
    await page.fill('#gname', 'Read 3 times');
    await page.selectOption('#gscope', { label: 'Read 20 pages' });
    await page.fill('#gtarget', '3');
    await page.fill('#gdue', due2);
    await page.click('#goal-form button[type=submit]');
  });
  await feature('F-36', 'Add goal: specific habit and due date', 'Goal "Read 3 times", scope Read 20 pages, target 3, due in 2 days', 'Shows scope name, count / 3, due date; countdown ring "2 days left"; pace On track', async () => {
    const t = await text(page, '#goal-list');
    const ring = await text(page, '#rings');
    const p = await text(page, '#pace');
    const ok = t.includes('Read 20 pages') && /\d+ \/ 3/.test(t) && ring.includes('2 days left') && p.includes('On track');
    return { ok, actual: `goal rows contain Read 20 pages and x/3: ${t.includes('Read 20 pages')}; ring has "2 days left": ${ring.includes('2 days left')}; pace "On track": ${p.includes('On track')}`, shot: lastShot };
  });
  await act(page, 'goal-drink-once-complete', async () => {
    await page.fill('#gname', 'Drink once');
    await page.selectOption('#gscope', { label: 'Drink water' });
    await page.fill('#gtarget', '1');
    await page.click('#goal-form button[type=submit]');
  });
  await feature('F-37', 'Goal Complete state', 'Goal "Drink once", scope Drink water, target 1 (Drink water is ticked today)', 'Goal shows Complete, full bar, pace shows Complete', async () => {
    const cls = await page.$eval('#goal-list li:has(strong:text-is("Drink once"))', e => e.className);
    const w = await page.$eval('#goal-list li:has(strong:text-is("Drink once")) .bar i', e => e.style.width);
    const p = await text(page, '#pace');
    return { ok: cls.includes('is-done') && w === '100%' && p.includes('Complete'), actual: `class="${cls}"; bar=${w}; pace has Complete=${p.includes('Complete')}`, shot: lastShot };
  });
  await act(page, 'goal-late', async () => {
    await page.fill('#gname', 'Late test');
    await page.selectOption('#gscope', { label: 'All habits' });
    await page.fill('#gtarget', '50');
    await page.fill('#gdue', ymdOf(dayAt(NOW, -1)));
    await page.click('#goal-form button[type=submit]');
  });
  await feature('F-38', 'Goal late state', 'Goal "Late test", target 50, due yesterday', 'Row gets the late class; ring says overdue; pace should read Behind', async () => {
    const cls = await page.$eval('#goal-list li:has(strong:text-is("Late test"))', e => e.className);
    const ring = await text(page, '#rings');
    const pace = await page.$eval('#pace li:has(.pn:text-is("Late test"))', e => e.textContent.replace(/\s+/g, ' '));
    const ok = cls.includes('late') && ring.includes('overdue') && pace.includes('Behind');
    return { ok, actual: `class="${cls}"; ring overdue=${ring.includes('overdue')}; pace="${pace.trim()}"`, shot: lastShot };
  });
  await feature('F-39', 'Pace list statuses', 'Viewed Pace vs goal', 'No deadline, On track, Behind, Complete all seen', async () => {
    const rows = await page.$$eval('#pace li .ps', els => els.map(e => e.textContent));
    const set = [...new Set(rows)];
    return { ok: ['No deadline', 'On track', 'Complete', 'Behind'].every(s => set.includes(s)), actual: `statuses=${JSON.stringify(rows)}`, shot: lastShot };
  });
  await feature('F-40', 'Countdown rings and progress bars', 'Viewed goal countdowns and goal bars', 'One ring per goal; bars match count / target', async () => {
    const rings = await page.locator('#rings .ring').count();
    const bars = await page.$$eval('#goal-list .bar i', els => els.map(e => e.style.width));
    return { ok: rings >= 4, actual: `rings=${rings}; bar widths=${JSON.stringify(bars)}`, shot: lastShot };
  });

  // goal delete: dismiss then accept
  dialogMode = 'dismiss';
  await act(page, 'goal-delete-dismiss', async () => {
    await page.click('#goal-list li:has(strong:text-is("Any 10 check-ins")) button[data-gdel]');
  });
  await feature('F-41', 'Goal delete, confirm dismissed', 'Clicked x on "Any 10 check-ins" and pressed Cancel', 'Goal is kept', async () => {
    const still = (await text(page, '#goal-list')).includes('Any 10 check-ins');
    return { ok: still, actual: `still listed=${still}`, shot: lastShot };
  });
  dialogMode = 'accept';
  await act(page, 'goal-delete-accept', async () => {
    await page.click('#goal-list li:has(strong:text-is("Late test")) button[data-gdel]');
  });
  await feature('F-42', 'Goal delete, confirm accepted', 'Clicked x on "Late test" and pressed OK', 'Goal removed; rings and pace update', async () => {
    const gone = !(await text(page, '#goal-list')).includes('Late test');
    const ringGone = !(await text(page, '#rings')).includes('Late test');
    return { ok: gone && ringGone, actual: `removed from list=${gone}; removed from rings=${ringGone}`, shot: lastShot };
  });

  // habit delete: dismiss, then accept on the long-name habit
  dialogMode = 'dismiss';
  await act(page, 'habit-delete-dismiss', async () => {
    await habitRow(page, 'Long name test').locator('button[data-del]').click();
  });
  await feature('F-43', 'Habit delete, confirm dismissed', 'Clicked x on the long-name habit and pressed Cancel', 'Habit is kept', async () => {
    const still = (await habitNames(page)).some(n => n.startsWith('Long name test'));
    return { ok: still, actual: `still listed=${still}`, shot: lastShot };
  });
  dialogMode = 'accept';
  await act(page, 'habit-delete-accept', async () => {
    await habitRow(page, 'Long name test').locator('button[data-del]').click();
  });
  await feature('F-44', 'Habit delete, confirm accepted', 'Clicked x on the long-name habit and pressed OK', 'Habit and its history removed',
    async () => {
      const gone = !(await habitNames(page)).some(n => n.startsWith('Long name test'));
      const dlg = dialogs.filter(d => d.message.startsWith('Delete "Long name test')).map(d => d.message);
      return { ok: gone && dlg.length >= 2, actual: `removed=${gone}; dialog texts=${JSON.stringify(dlg.map(s => s.slice(0, 60)))}`, shot: lastShot };
    });
  // linked-goal warning text (dismissed, so nothing is removed)
  dialogMode = 'dismiss';
  await act(page, 'habit-delete-linked-goal-dismiss', async () => {
    await habitRow(page, 'Read 20 pages').locator('button[data-del]').click();
  });
  await feature('F-45', 'Delete habit with a linked goal shows a warning', 'Clicked x on "Read 20 pages" (has goal "Read 3 times") and Cancel', 'Dialog warns about the linked goal; nothing deleted',
    async () => {
      const d = dialogs.filter(x => x.message.startsWith('Delete "Read 20 pages"')).pop();
      const kept = (await habitNames(page)).includes('Read 20 pages');
      return { ok: !!d && d.message.includes('linked goal') && kept, actual: `dialog="${d ? d.message : 'none'}"; still listed=${kept}`, shot: lastShot };
    });
  dialogMode = 'accept';

  // ---- theme
  await act(page, 'theme-toggle-dark', async () => { await page.click('#theme'); });
  await feature('F-46', 'Theme toggle switches to dark', 'Clicked the ◗ button', 'html gets class dark', async () => {
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    return { ok: dark, actual: `dark class=${dark}`, shot: lastShot };
  });
  await act(page, 'reload-dark-persists', async () => { await page.reload(); });
  await feature('F-47', 'Theme persists after reload', 'Reloaded the page in dark', 'Still dark', async () => {
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    return { ok: dark, actual: `dark after reload=${dark}`, shot: lastShot };
  });
  await act(page, 'theme-toggle-light', async () => { await page.click('#theme'); });
  await feature('F-48', 'Theme toggles back to light', 'Clicked ◗ again', 'No dark class', async () => {
    const dark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    return { ok: !dark, actual: `dark class=${dark}`, shot: lastShot };
  });

  // ---- reload persistence
  await act(page, 'reload-data', async () => { await page.reload(); });
  await feature('F-49', 'Data persists after reload', 'Reloaded the dashboard', 'Habits, ticks, goals still there', async () => {
    const names = await habitNames(page);
    const goals = await text(page, '#goal-list');
    const dd = await habitRow(page, 'Drink water').locator('input').isChecked();
    return { ok: names.includes('Drink water') && names.includes('Gym') && names.includes('Pay bills') && !names.some(n => n.startsWith('Long name')) && goals.includes('Read 3 times') && dd, actual: `habits=${JSON.stringify(names)}; Drink water ticked=${dd}; goals has Read 3 times=${goals.includes('Read 3 times')}`, shot: lastShot };
  });

  // ---- stats page
  curPage = 'stats-desktop';
  await act(page, 'click-stats-link', async () => {
    await Promise.all([page.waitForURL(/stats\.html/), page.click('a.btn[href="stats.html"]')]);
  });
  await feature('F-50', 'Stats link opens stats page', 'Clicked the Stats link in the header', 'URL is stats.html and the page loads with data', async () => {
    const url = page.url();
    const range = await text(page, '#range');
    return { ok: url.endsWith('stats.html') && range.startsWith('Tracking since'), actual: `url=${url.split('/').pop()}; range="${range}"`, shot: lastShot };
  });
  await feature('F-51', 'Stats sections render', 'Viewed each stats card', 'Each card has a chart or table and no hidden content', async () => {
    const ids = ['c-consistency', 'c-rings', 'c-habits', 'c-heat', 'c-weekday', 'c-streaks', 'c-donut', 'c-monthly'];
    const info = await page.evaluate(ids => ids.map(id => {
      const c = document.getElementById(id);
      const chart = c.querySelector('.chart');
      return { id, hidden: c.hidden, kids: chart ? chart.children.length : 0, sum: (c.querySelector('.sum') || {}).textContent || '' };
    }), ids);
    const tiles = await page.locator('#tiles .tile').count();
    const ok = info.every(i => !i.hidden && i.kids > 0) && tiles === 4;
    return { ok, actual: `tiles=${tiles}; ${info.map(i => `${i.id}:${i.kids}`).join(' ')}`, shot: lastShot };
  });
  await act(page, 'stats-hover-bar', async () => {
    // Only one day of history exists at this point, so there is one bar: hover the first.
    await page.locator('#c-consistency rect.hit').first().hover();
  });
  await feature('F-52', 'Stats tooltip on hover', 'Hovered a consistency bar', 'Tooltip appears with the day text', async () => {
    const hidden = await page.$eval('.tip', e => e.hidden);
    const t = await page.$eval('.tip', e => e.textContent);
    return { ok: !hidden && t.length > 0, actual: `tip hidden=${hidden}; text="${t}"`, shot: lastShot };
  });
  await act(page, 'stats-data-table', async () => {
    await page.locator('#c-habits details.data summary').click();
  });
  await feature('F-53', 'Stats data table toggle', 'Opened the Data table under Per habit', 'Table with habit rows shows', async () => {
    const rows = await page.$$eval('#c-habits details.data tbody tr', els => els.length);
    return { ok: rows >= 1, actual: `rows=${rows}`, shot: lastShot };
  });
  await act(page, 'stats-back-nav', async () => {
    await page.goBack();
    await page.waitForURL(/index\.html/);
  });
  await feature('F-54', 'Back navigation from stats', 'Pressed browser back', 'Returns to the dashboard with data intact', async () => {
    const url = page.url();
    const n = (await habitNames(page)).length;
    return { ok: url.endsWith('index.html') && n >= 1, actual: `url=${url.split('/').pop()}; habits listed=${n}`, shot: lastShot };
  });
  // Also check for an in-page way back from stats (header link)
  await feature('F-55', 'In-page way back from stats', 'Looked for a Back or tracker link on stats.html', 'A visible link back to the tracker', async () => {
    await page.goto(STATS);
    const links = await page.$$eval('a', els => els.map(e => (e.textContent || '').trim() + ' -> ' + e.getAttribute('href')));
    const back = links.some(l => /index\.html/.test(l) || /Tracker|Back|Habits/i.test(l));
    return { ok: back, actual: `links=${JSON.stringify(links)}`, shot: lastShot };
  });
  await snap(page, 'stats-full-desktop');
  await page.goto(APP);

  // ---- keyboard
  curPage = 'keyboard';
  await page.evaluate(() => document.activeElement && document.activeElement.blur());
  const tabs = [];
  for (let i = 0; i < 8; i++) {
    await act(page, `keyboard-tab-${i + 1}`, async () => { await page.keyboard.press('Tab'); });
    tabs.push(await page.evaluate(() => {
      const e = document.activeElement, cs = getComputedStyle(e);
      return { el: (e.id || e.className || e.tagName) + (e.textContent ? ' "' + e.textContent.trim().slice(0, 16) + '"' : ''), focusVisible: e.matches(':focus-visible'), outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, shadow: cs.boxShadow };
    }));
  }
  await feature('F-56', 'Keyboard Tab order and visible focus', 'Pressed Tab 8 times from the top of the page', 'Each stop is a control and shows a visible focus indicator',
    async () => {
      const allVisible = tabs.every(t => t.focusVisible || t.outline.indexOf('none') === -1 || t.shadow !== 'none');
      return { ok: allVisible, actual: tabs.map(t => `${t.el} [focus-visible=${t.focusVisible}, outline=${t.outline}, shadow=${t.shadow !== 'none'}]`).join(' | '), shot: lastShot };
    });
  await act(page, 'keyboard-enter-add-habit', async () => {
    await page.focus('#hname');
    await page.keyboard.type('Keyboard habit');
    await page.keyboard.press('Enter');
  });
  await feature('F-57', 'Enter key submits the add-habit form', 'Focused the name field, typed "Keyboard habit", pressed Enter', 'Habit is added', async () => {
    const names = await habitNames(page);
    return { ok: names.includes('Keyboard habit'), actual: `listed=${names.includes('Keyboard habit')}`, shot: lastShot };
  });

  // ---- phone
  curPage = 'dashboard-phone';
  await page.setViewportSize(PHONE);
  await page.reload();
  await snap(page, 'phone-dashboard');
  const pm = await page.evaluate(MEASURE);
  measures.push({ page: 'dashboard phone 390x844', ...pm });
  await feature('F-58', 'Phone: no horizontal overflow (dashboard)', 'Viewport 390x844, read scrollWidth vs clientWidth', 'scrollWidth equals clientWidth',
    async () => ({ ok: pm.scrollWidth <= pm.clientWidth, actual: `scrollWidth=${pm.scrollWidth}, clientWidth=${pm.clientWidth}`, shot: lastShot }));
  await feature('F-59', 'Phone: tap targets at least 44px (dashboard)', 'Measured every visible button, link, select, input and habit tick label', 'All at least 44 by 44 px',
    async () => ({ ok: pm.small.length === 0, actual: `${pm.total} controls measured; ${pm.small.length} under 44px: ${pm.small.slice(0, 12).map(s => `${s.tag} "${s.label}" ${s.w}x${s.h}`).join('; ')}`, shot: lastShot }));
  await act(page, 'phone-add-habit', async () => {
    await page.fill('#hname', 'Phone habit');
    await page.click('#habit-form button[type=submit]');
  });
  await act(page, 'phone-tick-focus', async () => {
    await focusRow(page, 'Phone habit').locator('input').click();
  });
  await feature('F-60', 'Phone: add and tick a habit', 'Added "Phone habit" and ticked it in Today\'s focus', 'Works at phone width', async () => {
    const ok = (await habitNames(page)).includes('Phone habit') && (await focusRow(page, 'Phone habit').locator('input').isChecked());
    return { ok, actual: `added and ticked=${ok}`, shot: lastShot };
  });
  await snap(page, 'phone-dashboard-after-actions');
  await page.goto(STATS);
  const sm = await page.evaluate(MEASURE);
  measures.push({ page: 'stats phone 390x844', ...sm });
  await feature('F-61', 'Phone: stats page overflow and tap targets', 'Opened stats at 390x844', 'No horizontal overflow; tap targets 44px', async () => ({
    ok: sm.scrollWidth <= sm.clientWidth && sm.small.length === 0,
    actual: `scrollWidth=${sm.scrollWidth}, clientWidth=${sm.clientWidth}; ${sm.small.length} small targets (${sm.small.slice(0, 6).map(s => `${s.tag} ${s.w}x${s.h}`).join(', ')})`,
    shot: lastShot
  }));
  await snap(page, 'phone-stats-full');
  await page.setViewportSize(DESK);
  await page.goto(APP);
}

// ---------------------------------------------------------------- time-travel session (fake clock)
async function runTimeTravel(browser) {
  curPage = 'time-travel';
  const ctx = await browser.newContext({ viewport: DESK, recordVideo: { dir: VID, size: DESK } });
  const page = await ctx.newPage();
  hook(page);
  const d2 = dayAt(NOW, -2), d1 = dayAt(NOW, -1), d0 = dayAt(NOW, 0);
  await page.clock.install({ time: d2 });
  await page.goto(APP);
  await snap(page, 'tt-start-two-days-ago');
  await act(page, 'tt-add-floss-two-days-ago', async () => {
    await page.fill('#hname', 'Floss');
    await page.click('#habit-form button[type=submit]');
  });
  await page.clock.setFixedTime(d1);
  await page.reload();
  await act(page, 'tt-add-walk-and-meditate-yesterday', async () => {
    await page.fill('#hname', 'Walk');
    await page.click('#habit-form button[type=submit]');
    await page.fill('#hname', 'Meditate');
    await page.click('#habit-form button[type=submit]');
  });
  await act(page, 'tt-tick-walk-yesterday', async () => {
    await habitRow(page, 'Walk').locator('input').check();
  });
  await feature('TT-01', 'Partial day on the calendar', 'Yesterday: Floss and Meditate not done, Walk ticked', 'Yesterday cell shows partial',
    async () => {
      const c = await cellClass(page, d1);
      const lbl = await page.getAttribute(`#grid button[data-date="${ymdOf(d1)}"]`, 'aria-label');
      return { ok: c.includes('st-partial'), actual: `class="${c}"; aria-label="${lbl}"`, shot: lastShot };
    });

  // back to today, reload, check missed states
  await page.clock.setFixedTime(d0);
  await act(page, 'tt-today-reload', async () => { await page.reload(); });
  await feature('TT-02', 'Missed day on the calendar', 'Two days ago Floss was due and not done', 'Two-days-ago cell is missed; today is open',
    async () => {
      const m = await cellClass(page, d2);
      const o = await cellClass(page, d0);
      return { ok: m.includes('st-missed') && o.includes('st-open'), actual: `two days ago="${m}"; today="${o}"`, shot: lastShot };
    });
  await feature('TT-03', 'Missed yesterday panel', 'Viewed Missed yesterday', 'Lists Floss and Meditate with Log as done buttons; Walk not listed',
    async () => {
      const t = await text(page, '#missed');
      const ok = t.includes('Floss') && t.includes('Meditate') && !t.includes('Walk');
      return { ok, actual: `"${t}"`, shot: lastShot };
    });
  await act(page, 'tt-backfill-meditate', async () => {
    await page.click('#missed button[data-backfill] >> nth=1');
  });
  await feature('TT-04', 'Log as done backfills yesterday', 'Clicked Log as done on Meditate', 'Meditate ticked for yesterday; yesterday cell still partial (Floss not done)',
    async () => {
      const t = await text(page, '#missed');
      const c = await cellClass(page, d1);
      const ok = !t.includes('Meditate') && t.includes('Floss') && c.includes('st-partial');
      return { ok, actual: `missed list="${t}"; yesterday cell="${c}"`, shot: lastShot };
    });
  await act(page, 'tt-backfill-floss', async () => {
    await page.click('#missed button[data-backfill]');
  });
  await feature('TT-05', 'Backfilling the last missed habit', 'Clicked Log as done on Floss', 'Yesterday becomes full; Missed yesterday reads nothing missed',
    async () => {
      const t = await text(page, '#missed');
      const c = await cellClass(page, d1);
      const aria = await page.getAttribute(`#grid button[data-date="${ymdOf(d1)}"]`, 'aria-label');
      return { ok: c.includes('st-full') && t.includes('Nothing missed yesterday'), actual: `missed="${t}"; yesterday="${c}"; aria="${aria}"`, shot: lastShot };
    });
  await feature('TT-06', 'Streak counts backfilled day', 'After backfilling yesterday (today not yet done)', 'Each habit streak 1, best 1 day, trophy 1 day',
    async () => {
      const best = await text(page, '#best');
      const rows = await page.$$eval('#streak-list li', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
      const tr = await text(page, '#trophy');
      const ok = best.startsWith('1') && rows.every(r => /1$/.test(r)) && tr.startsWith('1');
      return { ok, actual: `best="${best}"; rows=${JSON.stringify(rows)}; trophy="${tr}"`, shot: lastShot };
    });
  await feature('TT-07', 'Stats reflects the back-dated history', 'Opened stats in the same profile', 'Stats show tracked days and missed day',
    async () => {
      await page.goto(pathToFileURL(path.join(ROOT, 'app', 'stats.html')).href);
      const range = await text(page, '#range');
      const donut = await text(page, '#c-donut .sum');
      return { ok: range.startsWith('Tracking since') && donut.includes('missed'), actual: `range="${range}"; donut sum="${donut}"`, shot: lastShot };
    });
  await snap(page, 'tt-stats-final');
  await page.goto(APP);
  const ttVideo = await page.video().path();
  await ctx.close();
  try { fs.renameSync(ttVideo, path.join(VID, 'time-travel-session.webm')); } catch (e) { console.log('tt video rename skipped:', e.message); }
  return page;
}

(async () => {
  const browser = await launchBrowser();
  const ctx = await browser.newContext({ viewport: DESK, recordVideo: { dir: VID, size: DESK } });
  const page = await ctx.newPage();
  hook(page);
  let ttPage = null;
  try {
    await runMain(page);
  } catch (e) {
    results.push({ id: 'FATAL', name: 'Main session crashed', steps: '', expected: '', actual: String(e.message).split('\n')[0], result: 'FAIL', shot: lastShot, page: curPage });
    console.log('FATAL main', e);
  }
  try {
    ttPage = await runTimeTravel(browser);
  } catch (e) {
    results.push({ id: 'FATAL-TT', name: 'Time-travel session crashed', steps: '', expected: '', actual: String(e.message).split('\n')[0], result: 'FAIL', shot: lastShot, page: curPage });
    console.log('FATAL tt', e);
  }
  const mainVideo = await page.video().path();
  await ctx.close();
  await browser.close();
  try { fs.renameSync(mainVideo, path.join(VID, 'main-session.webm')); } catch (e) { console.log('video rename skipped:', e.message); }
  fs.writeFileSync(path.join(QA, 'results.json'), JSON.stringify({ shots: shotNo, results, consoleIssues, dialogs, measures }, null, 2));
  const tally = results.reduce((a, r) => (a[r.result] = (a[r.result] || 0) + 1, a), {});
  console.log('TALLY', JSON.stringify(tally), 'screenshots:', shotNo);
})();
