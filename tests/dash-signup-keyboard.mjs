// Dash sign-up with the phone keyboard up (2026-11-21). Fakes an iOS keyboard + AutoFill bar: the layout viewport stays
// 390x844 while window.visualViewport reports a shorter visible area (844 - 336), and, like iOS, the visible area pans
// down (visualViewport.offsetTop) when the focused field would sit under the keyboard. Checks that fields stay stacked,
// every helper line stays visible (not display:none), the description is never clamped, the focused field and ENROLL
// stay in the visible area (dialog may scroll; ENROLL is sticky).
// Surfaces: gold sign dialog (game), results-screen sign-up, /dash enroll button, /dash phone+name answer form, game answer.
// /api is mocked in the browser; nothing is written. Usage: BASE=http://127.0.0.1:4173 TAG=after node tests/dash-signup-keyboard.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { puzzleNumber } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:4173', TAG = process.env.TAG || 'after', SUF = process.env.SUFFIX || '';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/ui-fixes/dash-signup-keyboard'; fs.mkdirSync(OUT, { recursive: true });
const DAY = puzzleNumber(new Date());
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAY - 1];
const STRICT = TAG !== 'before';
let fails = 0; const check = (c, m) => { if (!STRICT) return console.log('  info ' + m + ' = ' + !!c); console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
let KB = 336, W = 390; let MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DASH = { id: 'd-test', state: 'open', question: 'On each of the 7 continents, find the tallest mountain whose name contains the letter A. Add up their heights in meters.', unit: 'm' };
const stats = { ok: true, total: 30, average: 400, avg: 400, counts: [{ score: 220, n: 4 }, { score: 450, n: 12 }], place: 4, betterThan: 80, lower: 24, enough: true };
const doneDay = () => ({ results: bank.map((q) => ({ guess: q.a, answer: q.a, over: false, points: 150 })), done: true, rank: stats });

async function open(browser, path, seed, dash = DASH) {
  const ctx = await browser.newContext({ ...MOBILE, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  await p.addInitScript((s) => { localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { seenHelp: 1, playerId: 'kbtest', ...seed });
  await p.route(/\/api\//, (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAY, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/score' || u.pathname === '/api/today') return r.fulfill({ json: stats });
    if (u.pathname === '/api/dash') return r.fulfill({ json: dash });
    return r.fulfill({ json: { ok: true } }); });
  await p.goto(BASE + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
  return p;
}
// keyboard up: shrink the visual viewport, then pan it like iOS if the focused field is hidden
async function keyboard(p) {
  await p.evaluate((KB) => {
    const vv = window.visualViewport, H = innerHeight - KB; window.__kb = { H, off: 0 };
    Object.defineProperty(vv, 'height', { configurable: true, get: () => window.__kb.H });
    Object.defineProperty(vv, 'offsetTop', { configurable: true, get: () => window.__kb.off });
    vv.dispatchEvent(new Event('resize'));
  }, KB);
  await p.waitForTimeout(120);
  await p.evaluate(() => { const f = document.activeElement, r = f.getBoundingClientRect(), k = window.__kb;
    if (r.bottom + 12 > k.off + k.H) { k.off = Math.round(r.bottom + 12 - k.H); window.visualViewport.dispatchEvent(new Event('scroll')); } });
  await p.waitForTimeout(150);
}
async function keyboardDown(p) { await p.evaluate(() => { const vv = window.visualViewport; delete vv.height; delete vv.offsetTop; window.__kb = null; vv.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(150); }
// is the element (or its first ~24 characters for text) inside the visible area and not clipped by a scrolling dialog?
const seen = (p, sel, textStart = false) => p.evaluate(({ sel, textStart }) => {
  const e = document.querySelector(sel); if (!e) return false;
  let r = e.getBoundingClientRect();
  if (textStart) { const t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode(); const g = document.createRange(); g.setStart(t, 0); g.setEnd(t, Math.min(24, t.length)); r = g.getBoundingClientRect(); }
  const k = window.__kb, top = k ? k.off : 0, bot = k ? k.off + k.H : innerHeight;
  let ok = r.height > 0 && r.top >= top - 1 && r.bottom <= bot + 1;
  const d = e.closest('dialog'); if (d) { const dr = d.getBoundingClientRect(); ok = ok && r.top >= dr.top - 1 && r.bottom <= dr.bottom + 1; }
  // not covered by another element (e.g. the sticky button over a field)
  const x = Math.min(Math.max(r.left + 6, 1), innerWidth - 2), y = (r.top + r.bottom) / 2; const hit = document.elementFromPoint(x, y);
  return ok && !!hit && (e.contains(hit) || hit.contains(e) || hit === e);
}, { sel, textStart });
const shot = (p, name) => p.evaluate(() => { const k = window.__kb; return k ? { y: k.off, h: k.H } : { y: 0, h: innerHeight }; })
  .then(({ y, h }) => p.screenshot({ path: `${OUT}/${TAG}-${name}${SUF}.png`, clip: { x: 0, y, width: W, height: h } }));

const FULL = 'For more fun enroll in the daily dash. Every day at a random time everyone on Kytheros gets a hard question that is unlikely to be found on the internet. Feel free to try to search, no holds barred. Be the first to open the site and answer it to win Kytheros gold.';
// exact text, never clamped or ellipsized. onScreen=true also requires every line in the visible area + dialog.
const fullLead = (p, onScreen = false) => p.evaluate(({ FULL, onScreen }) => {
  const e = document.querySelector('#dashdlg .lead'), cs = getComputedStyle(e);
  if (e.textContent.replace(/\s+/g, ' ').trim() !== FULL) return 'text differs';
  const clamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none';
  if (clamp || cs.textOverflow === 'ellipsis' || e.scrollHeight > e.clientHeight + 1) return 'clamped';
  if (!onScreen) return 'ok';
  const g = document.createRange(); g.selectNodeContents(e); const rs = [...g.getClientRects()].filter((r) => r.width > 0);
  const k = window.__kb, top = k ? k.off : 0, bot = k ? k.off + k.H : innerHeight, dr = e.closest('dialog').getBoundingClientRect();
  const bad = rs.find((r) => r.top < Math.max(top, dr.top) - 1 || r.bottom > Math.min(bot, dr.bottom) + 1);
  return bad ? `line off screen at y=${Math.round(bad.top)}` : 'ok';
}, { FULL, onScreen });
const helpersShown = (p) => p.evaluate(() => {
  const want = { '.hours': 'Sent between 9 AM and 9 PM PT', '#dash-phone-help': 'We will only ever text you for the Daily Dash', '#dash-name-help': 'Shown to others when you win' };
  for (const [s, text] of Object.entries(want)) {
    const e = document.querySelector(s); if (!e) return false;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
    if (e.textContent.replace(/\s+/g, ' ').trim() !== text && !e.classList.contains('err')) return false;
  }
  return true;
});
const stacked = (p) => p.evaluate(() => {
  const phone = document.querySelector('#dash-phone')?.closest('.finbox');
  const name = document.querySelector('#dash-name')?.closest('.finbox');
  if (!phone || !name) return false;
  const pr = phone.getBoundingClientRect(), nr = name.getBoundingClientRect();
  return nr.top >= pr.bottom - 2 && Math.abs(nr.left - pr.left) < 8;
});
const phoneNotClipped = (p) => p.evaluate(() => {
  const i = document.querySelector('#dash-phone');
  if (!i) return false;
  const prev = i.value; i.value = i.placeholder || '(555) 555-0100';
  const ok = i.scrollWidth <= i.clientWidth + 1;
  i.value = prev;
  return ok;
});
async function dialogChecks(p, name) {
  await p.waitForSelector('#dashdlg[open]'); await p.waitForTimeout(300);
  const fl0 = await fullLead(p, true); check(await seen(p, '#dash-h') && fl0 === 'ok', `${name}: dialog opens on the title + FULL description (${fl0})`);
  check(!(await p.evaluate(() => document.activeElement?.id === 'dash-phone')), `${name}: phone field not auto-focused on a phone (no keyboard yet)`);
  check(await stacked(p) && await helpersShown(p), `${name}: fields stacked, all helper lines shown`);
  await shot(p, `${name}-0-open`);
  await p.tap('#dash-phone'); await keyboard(p);
  const fl1 = await fullLead(p, false); check(fl1 === 'ok', `${name} + keyboard (phone): FULL description present, not clamped (${fl1})`);
  check(await helpersShown(p), `${name} + keyboard: hours + both helper lines still shown`);
  check(await stacked(p), `${name} + keyboard: phone and name stay stacked`);
  check(await phoneNotClipped(p), `${name} + keyboard: phone placeholder not clipped`);
  check(await seen(p, '#dash-phone'), `${name} + keyboard: phone field visible`);
  check(await seen(p, '#dash-go'), `${name} + keyboard: ENROLL button above the keyboard`);
  await shot(p, `${name}-1-phone-keyboard`);
  await keyboardDown(p); await p.tap('#dash-name'); await keyboard(p);
  check(await seen(p, '#dash-name') && await seen(p, '#dash-go'), `${name} + keyboard: name field + ENROLL visible`);
  const fl2 = await fullLead(p, false); check(fl2 === 'ok', `${name} + keyboard (name): FULL description present, not clamped (${fl2})`);
  check(await helpersShown(p) && await stacked(p), `${name} + keyboard (name): helpers shown, fields stacked`);
  await shot(p, `${name}-2-name-keyboard`);
  await keyboardDown(p);
  check(await p.evaluate(() => !document.querySelector('#dashdlg').classList.contains('kbfit')), `${name}: dialog back to normal after the keyboard closes`);
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
{ console.log('== game: gold sign dialog ==');
  const p = await open(browser, '/'); await p.tap('.dashsign'); await dialogChecks(p, 'game-sign'); await p.context().close(); }
{ console.log('== /dash: enroll button ==');
  const p = await open(browser, '/dash', {}, { state: 'none' }); await p.tap('#dash-en'); await dialogChecks(p, 'dash-enroll'); await p.context().close(); }
{ console.log('== /dash: phone + name on the answer form ==');
  const p = await open(browser, '/dash');
  check(await p.evaluate(() => {
    const tel = document.querySelector('#dash-tel')?.closest('.finbox');
    const nm = document.querySelector('#dash-nm')?.closest('.finbox');
    if (!tel || !nm) return false;
    const a = tel.getBoundingClientRect(), b = nm.getBoundingClientRect();
    return b.top >= a.bottom - 2 && Math.abs(b.left - a.left) < 8;
  }), '/dash answer form: phone and name stacked on a phone');
  for (const f of ['#dash-tel', '#dash-nm']) {
    await p.tap(f); await keyboard(p);
    check(await seen(p, f) && await seen(p, '#gobtn'), `/dash ${f} + keyboard: field + GO FOR GOLD visible`);
    check(!(await p.locator('.promo').isVisible()), `/dash ${f} + keyboard: Made Of footer hidden`);
    await shot(p, `dash-answer-${f.slice(1)}-keyboard`); await keyboardDown(p);
  }
  await p.context().close(); }
{ console.log('== game: answer field ==');
  const p = await open(browser, '/'); await p.tap('#gin'); await keyboard(p);
  check(await seen(p, '#gin') && await seen(p, '#gobtn'), 'game answer + keyboard: input + STACK IT visible');
  await shot(p, 'game-answer-keyboard'); await p.context().close(); }
{ console.log('== small phone (375x667, keyboard + AutoFill 300): gold sign dialog ==');
  KB = 300; W = 375; MOBILE = { ...MOBILE, viewport: { width: 375, height: 667 } };
  let p = await open(browser, '/'); await p.tap('.dashsign'); await dialogChecks(p, 'se-game-sign'); await p.context().close();
  p = await open(browser, '/dash', {}, { state: 'none' }); await p.tap('#dash-en'); await dialogChecks(p, 'se-dash-enroll'); await p.context().close(); }
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
