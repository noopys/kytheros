// Full Nov 30 (Day 21) preview (phone 390x844): real local build, /api mocked IN THE BROWSER with FAKE answers (never the real ones).
// Writes <OUT>/preview-raw.webm + stills. Nothing leaves the box.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const OUT = process.env.OUT || 'shots/anim/2026-11-30-preview'; fs.mkdirSync(OUT, { recursive: true });
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[23];
const GUESS = [500, 1200, 40, 150, 450, 100];
const FAKE = [640, 1500, 60, 300, 590, 170];
bank.forEach((q, i) => { if (FAKE[i] === q.a) throw new Error('fake answer equals real for Q' + (i + 1)); });
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'America/Los_Angeles',
  recordVideo: { dir: OUT + '/raw', size: { width: 780, height: 1688 } } });
const p = await ctx.newPage(); const errs = [];
// shift only Date (not performance.now / timers) to Nov 30 09:30 PT so the header reads Daily #21 · Nov 30 and scenes run at real speed
await p.addInitScript(() => { const off = Date.parse('2026-12-03T17:30:00Z') - Date.now(); const R = Date;
  class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }
  window.Date = D; });
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 24, date: '2026-12-03', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = FAKE[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: 'https://example.com/preview', fact: 'Preview only: fake answer.' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 120, average: 380, counts: [], place: 14, lower: 80, betterThan: 66 } });
  return r.fulfill({ json: { ok: true } }); });
const t0 = Date.now(); const marks = [];
await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1200);
for (let i = 0; i < 6; i++) { if (i !== 4) { await p.waitForSelector('#gin'); await p.locator('#gin').click(); await p.locator('#gin').pressSequentially(String(GUESS[i])); await p.evaluate(() => document.activeElement?.blur()); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.click('#next'); continue; }
  await p.waitForSelector('#gin'); await p.waitForTimeout(700);
  await p.locator('#gin').click(); await p.locator('#gin').pressSequentially(String(GUESS[i]), { delay: 140 }); await p.waitForTimeout(350);
  await p.evaluate(() => document.activeElement?.blur()); await p.click('#gobtn');
  await p.waitForSelector('.kyi', { timeout: 6000 }); marks.push({ q: i + 1, anim: (Date.now() - t0) / 1000 });
  await p.waitForFunction(() => { const e = document.querySelector('.kyi-badge'); return e && Number(e.style.opacity) > 0.9; }, null, { timeout: 6000, polling: 'raf' }).catch(() => {});
  await p.waitForTimeout(200);
  await p.screenshot({ path: `${OUT}/still-q${i + 1}.png` });
  await p.waitForSelector('#next', { timeout: 15000 }); await p.waitForTimeout(2200);
  await p.click('#next');
}
await p.waitForTimeout(1500); await p.screenshot({ path: `${OUT}/still-final.png` });
const vid = p.video(); await ctx.close(); await browser.close();
fs.renameSync(await vid.path(), OUT + '/preview-raw.webm'); fs.rmSync(OUT + '/raw', { recursive: true, force: true });
fs.writeFileSync(OUT + '/preview-marks.json', JSON.stringify({ marks, errs }, null, 1));
console.log(JSON.stringify(marks), errs.length ? 'ERRORS ' + errs.join(' | ') : 'no console errors');
