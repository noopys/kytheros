// TEMP: still of the Q6 Sherman scene in the real UI (local dev server, /api mocked in the browser; Q6 answer FAKED).
import { chromium } from 'playwright-core'; import fs from 'fs';
const [out, T = '1.45', GUESS = '230', LITE = ''] = process.argv.slice(2);
const FAKE = Number(process.env.FAKE||151);
const QS = [
 {q:'How many keys does a standard modern piano have?',unit:'keys',icon:'music',a:88,src:'https://en.wikipedia.org/wiki/Piano',fact:'Mock.'},
 {q:'In the longest tennis match ever played (Isner vs Mahut, Wimbledon 2010), how many games were played in the final set alone?',unit:'games',icon:'ball',a:FAKE,src:'https://en.wikipedia.org/wiki/Isner%E2%80%93Mahut_match_at_the_2010_Wimbledon_Championships',fact:'Mock fact for this capture (the answer shown here is fake).'},
 {q:'How many bones are in the typical adult human body?',unit:'bones',icon:'bone',a:206,src:'x',fact:'Mock.'}];
const bank = QS;
const ans = bank.map((q) => q.a);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: !!LITE, hasTouch: !!LITE });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/.test(m.type())) console.log('console', m.text()); });
await p.addInitScript((t) => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); window.__kyiFreezeAt = t; }, Number(T));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-23', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = ans[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: 'Mock fact (fake answer for capture).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.goto('http://127.0.0.1:5723/', { waitUntil: 'networkidle' });
for (let i = 0; i < 1; i++) { await p.waitForSelector('#gin'); await p.fill('#gin', '1'); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(700); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.fill('#gin', GUESS); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(300);
const t0 = Date.now(); await p.click('#gobtn');
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); console.log('ready in', Date.now() - t0, 'ms'); await p.waitForTimeout(300);
await p.evaluate(() => window.__kyiRender?.());
const extra = process.argv.slice(6);
await p.screenshot({ path: out });
for (const tt of extra) { await p.evaluate((t) => window.__kyiSeek(t), Number(tt)); await p.screenshot({ path: out.replace('.png', `-${tt}.png`) }); }
await b.close(); console.log('saved', out);
