// UI fixes check (2026-11-21; sign check updated: one fixed top-left stage spot on every screen, see tests/dash-sign-fixed.mjs), mobile answer entry
// hides the Made Of footer while typing (keyboard simulated by shrinking the viewport after focus), TOWER COMPLETE has no
// per-question recap, and the matching /dash screens. /api is mocked in the browser; nothing is written anywhere.
// Usage: BASE=http://127.0.0.1:4173 TAG=after node tests/ui-fixes.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { puzzleNumber } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:4173', TAG = process.env.TAG || 'after', SUF = process.env.SUFFIX || '';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/ui-fixes'; fs.mkdirSync(OUT, { recursive: true });
const DAY = puzzleNumber(new Date());
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[(DAY - 1) % 1000];
const STRICT = TAG !== 'before';
let fails = 0; const check = (c, m) => { if (!STRICT) return console.log('  info ' + m + ' = ' + !!c); console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESK = { viewport: { width: 1280, height: 900 } };
const DASH = { id: 'd-test', state: 'open', question: 'On each of the 7 continents, find the tallest mountain whose name contains the letter A. Add up their heights in meters.', unit: 'm' };
const stats = { ok: true, total: 30, average: 400, avg: 400, counts: [{ score: 220, n: 4 }, { score: 380, n: 9 }, { score: 450, n: 12 }, { score: 610, n: 5 }], place: 4, betterThan: 80, lower: 24, enough: true };

async function open(browser, opts, path, seed) {
  const ctx = await browser.newContext({ ...opts, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  await p.addInitScript((s) => { localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { seenHelp: 1, playerId: 'uifix-test', ...seed });
  await p.route(/\/api\//, (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAY, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/score' || u.pathname === '/api/today') return r.fulfill({ json: stats });
    if (u.pathname === '/api/dash') return r.fulfill({ json: DASH });
    if (u.pathname === '/api/dash/me') return r.fulfill({ json: { name: 'Pat', last4: '0100' } });
    return r.fulfill({ json: { ok: true } }); });
  await p.goto(BASE + path, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1500);
  return p;
}
const box = (p, s) => p.locator(s).first().boundingBox();
const visibleInViewport = (p, s) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); const vv = window.visualViewport; const top = vv ? vv.offsetTop : 0, h = vv ? vv.height : innerHeight; return r.width > 0 && r.bottom > top && r.top < top + h; }, s);
const doneDay = () => ({ results: bank.map((q, i) => { const g = i === 3 ? q.a * 2 : i % 2 ? Math.round(q.a * 0.8) : q.a; const over = g > q.a; return { guess: g, answer: q.a, over, points: over ? 0 : g === q.a ? 150 : Math.round(100 * g / q.a) }; }), done: true, rank: stats });

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: GL });
// (a) desktop sign
{ console.log('== desktop main game ==');
  const p = await open(browser, DESK, '/');
  const s = await box(p, '.dashsign'), st = await box(p, '#stage'), q = await box(p, '.qblock'), pl = await box(p, '.plinth');
  const apart = (a, b) => a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1;
  check(s && st && Math.abs(s.y - st.y) < 12 && s.x - st.x < 16, 'desktop: sign in the top-left corner of the stage (same spot as mobile)');
  check(s && q && pl && apart(s, q) && apart(s, pl), 'desktop: sign clear of the ? block and plinth');
  await p.screenshot({ path: `${OUT}/${TAG}-a-desktop-main-sign${SUF}.png` }); await p.context().close(); }
// (b) mobile sign
{ console.log('== mobile main game ==');
  const p = await open(browser, MOBILE, '/');
  const s = await box(p, '.dashsign'), st = await box(p, '#stage');
  check(s && st && Math.abs(s.y - st.y) < 12 && s.x - st.x < 16, 'mobile: sign in the top-left corner of the stage');
  await p.screenshot({ path: `${OUT}/${TAG}-b-mobile-main-sign${SUF}.png` });
  // (c) answer entry with keyboard open
  console.log('== mobile answer entry, keyboard ==');
  check(await visibleInViewport(p, '.promo'), 'promo visible before typing');
  await p.tap('#gin'); await p.setViewportSize({ width: 390, height: 470 }); await p.waitForTimeout(600);
  check(!(await visibleInViewport(p, '.promo')) && await p.evaluate(() => getComputedStyle(document.querySelector('.foot')).display === 'none'), 'Made Of card hidden while typing');
  check(await visibleInViewport(p, '#gin') && await visibleInViewport(p, '#gobtn'), 'input + STACK IT on screen');
  const gb = await box(p, '#gobtn'); check(gb && gb.y + gb.height <= 470, 'STACK IT fully above the keyboard');
  await p.screenshot({ path: `${OUT}/${TAG}-c-mobile-typing-keyboard${SUF}.png` });
  await p.evaluate(() => document.activeElement.blur()); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(500);
  check(await p.evaluate(() => getComputedStyle(document.querySelector('.foot')).display !== 'none'), 'footer back after keyboard closes');
  check(await p.getAttribute('.promo', 'href') === 'https://madeof.kytheros.app/?utm_source=kytheros', 'promo href intact');
  await p.context().close(); }
// desktop: focus must not hide footer
{ const p = await open(browser, DESK, '/'); await p.click('#gin'); await p.waitForTimeout(300);
  check(await p.evaluate(() => getComputedStyle(document.querySelector('.foot')).display !== 'none'), 'desktop: footer stays when the input is focused');
  await p.context().close(); }
// (d) finish screen
for (const [lbl, opts] of [['mobile', MOBILE], ['desktop', DESK]]) { console.log(`== results ${lbl} ==`);
  const p = await open(browser, opts, '/', { days: { [DAY]: doneDay() } });
  await p.waitForSelector('.res');
  check(await p.locator('.recap').count() === 0, 'no per-question recap list');
  check(await p.locator('.res .curve').count() === 1 && await p.locator('#share').isVisible() && await p.locator('#cd').count() === 1, 'curve, share, countdown kept');
  const c = await box(p, '.res .curve'), sh = await box(p, '#share'); check(c && sh && sh.y > c.y + c.height && sh.y - (c.y + c.height) < 60, 'share sits right under the curve');
  check(await p.locator('.res .dashpromo').count() === 0, 'Daily Dash sign-up removed from the finish screen');
  await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/${TAG}-d-results-${lbl}${SUF}.png`, fullPage: true });
  await p.context().close(); }
// (e) Daily Dash
{ console.log('== dash ==');
  let p = await open(browser, DESK, '/dash');
  check(await p.locator('.dashsign').count() === 0, '/dash has no floating sign (nothing to move)');
  await p.screenshot({ path: `${OUT}/${TAG}-e1-dash-desktop${SUF}.png` }); await p.context().close();
  p = await open(browser, MOBILE, '/dash');
  await p.tap('#gin'); await p.setViewportSize({ width: 390, height: 470 }); await p.waitForTimeout(600);
  check(!(await visibleInViewport(p, '.promo')) && await p.evaluate(() => getComputedStyle(document.querySelector('.foot')).display === 'none'), 'dash: Made Of card hidden while typing');
  check(await visibleInViewport(p, '#gin') && await visibleInViewport(p, '#gobtn'), 'dash: input + GO FOR GOLD on screen');
  await p.screenshot({ path: `${OUT}/${TAG}-e2-dash-mobile-typing-keyboard${SUF}.png` }); await p.context().close();
  p = await open(browser, MOBILE, '/dash', { dash: { token: 'x'.repeat(24), name: 'Pat', last4: '0100', tries: { 'd-test': { result: 'won', guess: 39619, answer: 39619, elapsed: '4m 2s' } } } });
  check(await p.locator('.recap').count() === 0, 'dash win: no Q-row recap');
  await p.screenshot({ path: `${OUT}/${TAG}-e3-dash-win-mobile${SUF}.png`, fullPage: true }); await p.context().close();
  p = await open(browser, MOBILE, '/dash', { dash: { tries: { 'd-test': { result: 'late', correct: true, guess: 39600, answer: 39619, winner: { name: 'Matt', elapsed: '59m 45s' } } } } });
  check(await p.locator('.recap').count() === 0, 'dash late: no Q-row recap');
  await p.screenshot({ path: `${OUT}/${TAG}-e4-dash-late-mobile${SUF}.png`, fullPage: true }); await p.context().close(); }
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
