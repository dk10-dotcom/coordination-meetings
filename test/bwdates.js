// Before Ward Council (Nov 29, 2026): opening a name shows its dates at the top (a new member's baptism date; someone
// being taught: baptism date and next appointment), each tappable to change with the calendar, then Edit details, then
// the steps.
const { chromium, devices } = require('playwright');
let failed = 0, passed = 0;
const ok = (c, m) => { if (c) { passed++; console.log('PASS ' + m); } else { failed++; console.log('FAIL ' + m); } };
const card = o => Object.assign({ name: '', sac: false, bap: '', temple: false, committed: false, ordinance: '', need: '', hneed: '', action: '', assigned: '', when: '', touched: '2026-11-15' }, o);
const huddle = { ward: 'Sample Ward', date: '2026-11-15', rr: [], cp: { nm: [card({ name: 'Daniel Rivera', bap: '2026-11-01' })], rm: [card({ name: 'Olivia Chen' })], bt: [card({ name: 'Marcus Hill', bap: '2026-11-28', committed: true, appt: '2026-11-18' })] },
  cpNone: {}, tn: [card({}), card({}), card({})], find: { items: [], opps: [] }, referrals: [], verified: {} };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ ...devices['iPhone SE'] });
  await c.addInitScript(s => { try { ['huddle-tour-seen', 'huddle-help-seen', 'huddle-names-hint-seen'].forEach(k => localStorage.setItem(k, '1')); if (!sessionStorage.getItem('seeded')) { localStorage.setItem('huddle-agenda-v1', s); sessionStorage.setItem('seeded', '1'); } } catch (e) {} }, JSON.stringify(huddle));
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-11-15T10:00:00'));
  const w = ms => p.waitForTimeout(ms);
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('huddle-agenda-v1') || '{}'));
  await p.goto('http://127.0.0.1:8765/'); await w(800); await p.click('[data-action="dismiss-install"]').catch(() => {});
  await p.click('#before-box'); await w(500);
  await p.click('#before-list [data-action="row-toggle"][data-a="bw|bt|0"]'); await w(500);
  const open = '#before-list .exp-li.is-open';
  const labels = await p.$$eval(open + ' .exp-date .after-k', e => e.map(x => x.textContent));
  ok(labels.join('|') === 'Baptism date|Next appointment', 'someone being taught shows Baptism date and Next appointment at the top: ' + labels.join('|'));
  ok(/Sat, Nov 28/.test(await p.textContent(open + ' .exp-date >> nth=0')) && /Wed, Nov 18/.test(await p.textContent(open + ' .exp-date >> nth=1')), 'with their dates');
  ok(await p.evaluate(o => { const body = document.querySelector(o + ' .exp-body'); const kids = [...body.children].map(x => x.className); return kids[0] === 'exp-dates' && /exp-edit/.test(kids[1]) && kids[2] === 'ck-list'; }, open), 'then Edit details, then the steps');
  await p.click(open + ' .exp-date >> nth=1'); await w(400);
  ok(await p.isVisible('#confirm-sheet') && (await p.textContent('#confirm-title')).trim() === 'Next appointment', 'tapping a date opens the calendar');
  await p.click('#confirm-sheet .cal-day[data-day="2026-11-20"]'); await p.click('#confirm-primary'); await w(500);
  ok((await saved()).cp.bt[0].appt === '2026-11-20' && await p.isVisible(open) && /Fri, Nov 20/.test(await p.textContent(open + ' .exp-date >> nth=1')), 'Apply changes it, and the name stays open');
  await p.click(open + ' .exp-date >> nth=0'); await w(400); await p.click('#confirm-secondary'); await w(500);
  ok(!(await saved()).cp.bt[0].bap && (await saved()).cp.bt[0].committed === false && /Add a date/.test(await p.textContent(open + ' .exp-date >> nth=0')), 'Clear takes the baptism date off (and committed with it)');
  await p.click(open + ' [data-action="row-toggle"]'); await w(300);
  await p.click('#before-list [data-action="row-toggle"][data-a="bw|nm|0"]'); await w(500);
  ok((await p.$$eval(open + ' .exp-date .after-k', e => e.map(x => x.textContent))).join('|') === 'Baptism date' && /Sun, Nov 1/.test(await p.textContent(open + ' .exp-date')), 'a new member shows the baptism date');
  await p.click(open + ' [data-action="row-toggle"]'); await w(300);
  await p.click('#before-list [data-action="row-toggle"][data-a="bw|rm|0"]'); await w(500);
  ok(await p.locator(open + ' .exp-date').count() === 0, 'a returning member has no dates there');
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'it fits a small iPhone');
  ok(!errs.length, 'no page errors ' + errs.join('; '));
  await b.close();
  console.log(`${passed}/${passed + failed} checks passed`); process.exit(failed ? 1 : 0);
})();
