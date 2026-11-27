// Daily Dash sign stays put (2026-11-21): the gold sign's box (page coordinates) is identical before stacking, during
// the answer animation and after several stacks, and never overlaps the plinth / blocks / ? block / rubble.
// Mobile 390x844 + 375x667 and desktop 1280x900. /dash: no sign there (confirmed). /api mocked in the browser.
// Usage: BASE=http://127.0.0.1:4173 node tests/dash-sign-fixed.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { puzzleNumber } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:4173', TAG = process.env.TAG || 'after', SUF = process.env.SUFFIX || '';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/ui-fixes/dash-sign-fixed'; fs.mkdirSync(OUT, { recursive: true });
const DAY = puzzleNumber(new Date());
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAY - 1];
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const SIZES = [['mobile-390', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ['mobile-375', { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
  ['desktop', { viewport: { width: 1280, height: 900 } }]];
const GUESS = (i) => [bank[0].a, bank[1].a, Math.round(bank[2].a * 0.8), bank[3].a * 2 + 1, bank[4].a, bank[5].a][i]; // big exact blocks, one under, one over

async function open(browser, opts, path) {
  const ctx = await browser.newContext({ ...opts, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1, playerId: 'signfixed-test' })));
  await p.route(/\/api\//, (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAY, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = bank[i].a, over = guess > a;
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: bank[i].fact } }); }
    if (u.pathname === '/api/dash') return r.fulfill({ json: { id: 'd-test', state: 'open', question: 'Test question?', unit: 'm' } });
    if (u.pathname === '/api/score' || u.pathname === '/api/today') return r.fulfill({ json: { ok: true, total: 3, counts: [], place: 1 } });
    return r.fulfill({ json: { ok: true } }); });
  await p.goto(BASE + path, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(900);
  return p;
}
const signBox = (p) => p.evaluate(() => { const e = document.querySelector('.dashsign'); if (!e || e.hidden) return null; const r = e.getBoundingClientRect();
  return [r.left + scrollX, r.top + scrollY, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(','); });
const overlaps = (p) => p.evaluate(() => { const s = document.querySelector('.dashsign').getBoundingClientRect();
  return [...document.querySelectorAll('#tower .plinth, #tower .block, #tower .qblock:not([hidden]), #tower .rubble, #tower .overtag')].filter((e) => {
    const r = e.getBoundingClientRect(); return r.width && r.left < s.right - 1 && r.right > s.left + 1 && r.top < s.bottom - 1 && r.bottom > s.top + 1; })
    .map((e) => e.className.split(' ')[0]); });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: GL });
for (const [name, opts] of SIZES) {
  console.log(`\n== daily game ${name} ==`);
  const p = await open(browser, opts, '/');
  const b0 = await signBox(p); check(!!b0, `${name}: sign visible before stacking (${b0})`);
  check((await overlaps(p)).length === 0, `${name}: no overlap before stacking`);
  await p.screenshot({ path: `${OUT}/${TAG}-${name}-0-start${SUF}.png` });
  let moved = [], ov = [], midSeen = 0;
  for (let i = 0; i < 5; i++) {
    await p.fill('#gin', String(GUESS(i))); await p.click('#gobtn');
    // sample while the answer animation / drop plays
    const t0 = Date.now();
    while (Date.now() - t0 < 2500) { const b = await signBox(p); if (await p.locator('#stage .kyi').count()) midSeen++; if (b !== b0) moved.push(`Q${i + 1} mid ${b}`); await p.waitForTimeout(120); }
    await p.locator('#stage').dispatchEvent('pointerdown').catch(() => {});
    await p.waitForSelector('.reveal', { timeout: 15000 }); await p.waitForTimeout(900); // block drop + stage growth settle
    const b = await signBox(p); if (b !== b0) moved.push(`Q${i + 1} after ${b}`);
    const o = await overlaps(p); if (o.length) ov.push(`Q${i + 1}: ${o.join('/')}`);
    if (i === 2 || i === 4) await p.screenshot({ path: `${OUT}/${TAG}-${name}-${i + 1}-after-stack${SUF}.png` });
    await p.click('#next'); await p.waitForSelector('#gin');
    const bq = await signBox(p); if (bq !== b0) moved.push(`Q${i + 2} question ${bq}`);
  }
  check(midSeen > 0, `${name}: sampled during the answer animation (${midSeen} samples)`);
  check(moved.length === 0, `${name}: sign box identical before, during and after 5 stacks${moved.length ? ' — moved: ' + moved.slice(0, 3).join('; ') : ''}`);
  check(ov.length === 0, `${name}: never overlaps plinth/blocks/? block/rubble${ov.length ? ' — ' + ov.join('; ') : ''}`);
  await p.context().close();
  console.log(`== /dash ${name} ==`);
  const d = await open(browser, opts, '/dash');
  check(await d.locator('.dashsign').count() === 0, `${name}: /dash has no sign (nothing to move)`);
  await d.context().close();
}
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
