// Browser check against a local worker with the archive build: BASE=http://127.0.0.1:8793 node tests/archive-browser.mjs
// Needs uid 'aaaaaaaa-0000-4000-8000-000000000001' unlocked (run tests/archive.mjs first) and OUT for screenshots.
import { chromium } from 'playwright-core'; import fs from 'node:fs';
import { puzzleNumber } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:8793', OUT = process.env.OUT || '/tmp/ky-arc-shots'; fs.mkdirSync(OUT, { recursive: true });
const T = puzzleNumber(new Date()), host = new URL(BASE).hostname;
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function ctxFor(uidN) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addCookies([{ name: 'uid', value: `aaaaaaaa-0000-4000-8000-${String(uidN).padStart(12, '0')}`, domain: host, path: '/' }]);
  return ctx;
}
const seed = (p) => p.addInitScript(([T]) => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1, playerId: 'archtest-browser-player-01', days: { [T]: { results: Array.from({ length: 6 }, (_, i) => ({ guess: 5, answer: 10, points: 50 + i, over: false, src: 'https://example.com', fact: 'f' })), done: true } } })); }, [T]);

// ---- 1. a locked player (uid 5): label + line, then pending after Share
{ const ctx = await ctxFor(5), p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await seed(p);
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForSelector('#share'); await p.waitForTimeout(1200);
  check((await p.textContent('#share')).trim() === 'SHARE', `share button reads "${(await p.textContent('#share')).trim()}"`);
  { const t = (await p.textContent('#unlockline')).trim(); check(t === 'Unlock the archive when a friend plays' || t === 'Waiting for a friend to play to unlock the archive', 'unlock line text: ' + t); }
  check(await p.locator('.tabs').count() === 0, 'no Archive tab before unlock');
  await p.screenshot({ path: `${OUT}/locked.png` });
  await p.click('#share'); await p.waitForTimeout(800);
  check((await p.textContent('#unlockline')).trim() === 'Waiting for a friend to play to unlock the archive', 'line becomes the pending copy after Share');
  await p.screenshot({ path: `${OUT}/pending.png` });
  await p.reload({ waitUntil: 'load' }); await p.waitForSelector('#unlockline'); await p.waitForTimeout(800);
  check((await p.textContent('#unlockline')).includes('Waiting'), 'pending survives a reload');
  check(errs.length === 0, 'no page errors ' + errs.join('|')); await ctx.close(); }

// ---- 2. unlocked player (uid 1): toast once, tab, list, play a past day
{ const ctx = await ctxFor(1), p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await seed(p);
  await p.goto(BASE + '/', { waitUntil: 'load' }); await p.waitForSelector('.tabs', { timeout: 8000 });
  check(await p.locator('.toast.unlock').count() === 1, 'Archive unlocked toast appears');
  check((await p.textContent('.toast.unlock')).includes('Archive unlocked 🎉'), 'toast text');
  check(await p.locator('#unlockline').count() === 0, 'unlock line removed once unlocked');
  await p.screenshot({ path: `${OUT}/unlocked-toast.png` });
  await p.reload({ waitUntil: 'load' }); await p.waitForSelector('.tabs'); await p.waitForTimeout(800);
  check(await p.locator('.toast.unlock').count() === 0, 'toast does not come back');
  await p.click('.tab:has-text("ARCHIVE")'); await p.waitForSelector('.arow'); await p.waitForTimeout(500);
  check(await p.locator('.arow').count() === T - 1, `archive list shows ${T - 1} past days`);
  await p.screenshot({ path: `${OUT}/list.png` });
  await p.click('.arow[href="/archive/5"]'); await p.waitForSelector('#gin');
  check((await p.textContent('#sub')).includes('Archive · Daily #5'), 'archive game header');
  for (let i = 0; i < 6; i++) { await p.waitForSelector('#gin'); await p.fill('#gin', '3'); await p.click('#gobtn'); await p.waitForSelector('.reveal', { timeout: 40000 }); await p.click('#next'); await p.waitForTimeout(300); }
  await p.waitForSelector('.arcres', { timeout: 15000 }); await p.waitForTimeout(1500);
  const txt = await p.textContent('.arcres');
  check(/ARCHIVE · DAILY #5/.test(txt) && /top \d+%|place|first players|frozen/.test(txt), 'archive results show a percentile line: ' + txt.replace(/\s+/g, ' ').slice(0, 160));
  check(await p.locator('#share').count() === 0, 'no share button on archive results');
  await p.screenshot({ path: `${OUT}/archive-results.png` });
  await p.goto(BASE + '/archive', { waitUntil: 'load' }); await p.waitForSelector('.arow'); await p.waitForTimeout(400);
  check((await p.textContent('.arow[href="/archive/5"]')).includes('/ 900'), 'played day now shows its score in the list');
  const today = await (await fetch(BASE + '/api/archive/status')).json(); check(today.unlocked === false, 'cookie-less request is locked');
  check(errs.length === 0, 'no page errors ' + errs.join('|')); await ctx.close(); }
// ---- 3. direct visit to /archive while locked goes home
{ const ctx = await ctxFor(5), p = await ctx.newPage(); await p.goto(BASE + '/archive', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  check(new URL(p.url()).pathname === '/', 'locked player on /archive is sent back to the game'); await ctx.close(); }
await browser.close(); console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);
