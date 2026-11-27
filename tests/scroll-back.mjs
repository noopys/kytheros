// Scroll-back check (2026-11-21): on a short mobile viewport, focusing the answer scrolls the page down to the input;
// after submitting (STACK IT / GO FOR GOLD) the input is blurred and the page returns to the top so the stage (answer
// animation, new block, Dash trophy) is on screen from the start. Also simulates a late keyboard close that restores
// the old scroll (iOS) and a keyboard still up (visual viewport shorter than the layout viewport).
// /api is mocked in the browser; nothing is written. Usage: BASE=http://127.0.0.1:4173 TAG=after node tests/scroll-back.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { puzzleNumber } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:4173', TAG = process.env.TAG || 'after', SUF = process.env.SUFFIX || '';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/ui-fixes/scroll-back'; fs.mkdirSync(OUT, { recursive: true });
const DAY = puzzleNumber(new Date());
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAY - 1];
const STRICT = TAG !== 'before';
let fails = 0; const check = (c, m) => { if (!STRICT) return console.log('  info ' + m + ' = ' + !!c); console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const H = 520, MOBILE = { viewport: { width: 390, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DASH = { id: 'd-test', state: 'open', question: 'On each of the 7 continents, find the tallest mountain whose name contains the letter A. Add up their heights in meters.', unit: 'm' };

async function open(browser, path, seed, dashAnswer) {
  const ctx = await browser.newContext({ ...MOBILE, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  await p.addInitScript((s) => { localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { seenHelp: 1, playerId: 'scrollback-test', ...seed });
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAY, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = bank[i].a, over = guess > a;
      await new Promise((ok) => setTimeout(ok, 250));
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: bank[i].fact } }); }
    if (u.pathname === '/api/dash') return r.fulfill({ json: DASH });
    if (u.pathname === '/api/dash/me') return r.fulfill({ json: { name: 'Pat', last4: '0100' } });
    if (u.pathname === '/api/dash/answer') { await new Promise((ok) => setTimeout(ok, 250)); return r.fulfill({ json: dashAnswer }); }
    return r.fulfill({ json: { ok: true } }); });
  await p.goto(BASE + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(1200);
  return p;
}
const view = (p) => p.evaluate(() => { const s = document.getElementById('stage').getBoundingClientRect(); const a = document.activeElement;
  return { y: Math.round(scrollY), stageTop: Math.round(s.top), stageBottom: Math.round(s.bottom), h: innerHeight, typingField: !!a?.matches?.('input, textarea') }; });
const stageOnScreen = (v) => v.y <= 2 && v.stageTop >= 0 && v.stageTop < v.h * 0.4;

async function typeAndSubmit(p, label, btnLabel) {
  await p.tap('#gin'); await p.waitForTimeout(400);
  await p.keyboard.type(String(label.guess));
  await p.evaluate(() => document.getElementById('gobtn').scrollIntoView({ block: 'end' })); await p.waitForTimeout(150);
  const before = await view(p); check(before.y > 20, `${label.name}: typing view is scrolled down to the input (scrollY ${before.y})`);
  await p.screenshot({ path: `${OUT}/${TAG}-${label.name}-1-typing${SUF}.png` });
  await p.tap('#gobtn');
  return before;
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: GL });
// ---- daily game: Q1 (answer animation) ----
{ console.log('== daily game ==');
  const p = await open(browser, '/');
  await typeAndSubmit(p, { name: 'game', guess: Math.round(bank[0].a * 0.8) || 1 });
  const anim = await p.waitForSelector('#stage .kyi', { timeout: 6000 }).then(() => true).catch(() => false);
  await p.waitForTimeout(500);
  const v = await view(p);
  check(anim, 'game: answer animation started in the stage');
  check(!v.typingField, 'game: input blurred on submit (keyboard closes)');
  check(stageOnScreen(v), `game: page back at the top with the stage on screen while it plays (scrollY ${v.y}, stage top ${v.stageTop})`);
  await p.screenshot({ path: `${OUT}/${TAG}-game-2-after-submit-anim${SUF}.png` });
  await p.waitForSelector('#next', { timeout: 15000 });
  // second question: keyboard still up when the answer comes back, then closes late and restores the old scroll
  await p.click('#next'); await p.waitForSelector('#gin');
  await p.tap('#gin'); await p.keyboard.type(String(bank[1].a));
  await p.evaluate(() => { document.getElementById('gobtn').scrollIntoView({ block: 'end' });
    window.__ih = Object.getOwnPropertyDescriptor(window, 'innerHeight'); Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => 900 }); }); // keyboard "up": visual viewport 520 < layout 900
  await p.tap('#gobtn'); await p.waitForTimeout(300);
  const y1 = await p.evaluate(() => { scrollTo(0, 500); window.visualViewport.dispatchEvent(new Event('resize')); return scrollY; });
  await p.waitForTimeout(100);
  check(await p.evaluate(() => scrollY) === y1 && y1 > 0, `game: no scroll fight while the keyboard is still up (held at ${y1})`);
  await p.evaluate(() => { Object.defineProperty(window, 'innerHeight', window.__ih); scrollTo(0, 500); window.visualViewport.dispatchEvent(new Event('resize')); }); // keyboard closes late, iOS restored the old scroll
  await p.waitForTimeout(250);
  const v2 = await view(p);
  check(stageOnScreen(v2), `game: late keyboard close still ends at the top (scrollY ${v2.y}, stage top ${v2.stageTop})`);
  await p.screenshot({ path: `${OUT}/${TAG}-game-3-late-keyboard-close${SUF}.png` });
  await p.waitForSelector('#next', { timeout: 15000 });
  // dismiss the keyboard without submitting
  await p.click('#next'); await p.waitForSelector('#gin'); await p.tap('#gin');
  await p.evaluate(() => document.getElementById('gobtn').scrollIntoView({ block: 'end' })); await p.waitForTimeout(150);
  await p.tap('.sub'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(700);
  const v3 = await view(p);
  check(v3.y <= 2, `game: dismissing the keyboard without submitting goes back to the top (scrollY ${v3.y})`);
  await p.context().close(); }
// ---- Daily Dash: personal-link player wins (trophy in the stage) ----
{ console.log('== dash win ==');
  const p = await open(browser, '/dash', { dash: { token: 'x'.repeat(24), name: 'Pat', last4: '0100', tries: {} } }, { result: 'won', name: 'Pat', elapsed: '4m 2s', answer: 39619, range: { min: 39500, max: 39750 }, token: 'x'.repeat(24) });
  await typeAndSubmit(p, { name: 'dash', guess: 39619 });
  await p.waitForSelector('.wintitle', { timeout: 6000 }); await p.waitForTimeout(700);
  const v = await view(p);
  check(!v.typingField, 'dash: input blurred on submit');
  check(stageOnScreen(v), `dash: back at the top with the stage (trophy) on screen (scrollY ${v.y}, stage top ${v.stageTop})`);
  await p.screenshot({ path: `${OUT}/${TAG}-dash-2-after-submit-win${SUF}.png` });
  await p.context().close(); }
// ---- Daily Dash: wrong answer ----
{ console.log('== dash wrong ==');
  const p = await open(browser, '/dash', { dash: { token: 'x'.repeat(24), name: 'Pat', last4: '0100', tries: {} } }, { result: 'wrong', token: 'x'.repeat(24) });
  await typeAndSubmit(p, { name: 'dash-wrong', guess: 100 });
  await p.waitForTimeout(900);
  const v = await view(p);
  check(stageOnScreen(v) && !v.typingField, `dash wrong: back at the top (scrollY ${v.y})`);
  await p.screenshot({ path: `${OUT}/${TAG}-dash-wrong-2-after-submit${SUF}.png` });
  await p.context().close(); }
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);
