import { chromium } from 'playwright-core'; import { QS } from './bank.mjs';
const [out, T = '1.45', GUESS = '3790000000', LITE = '', FAKE = '3100000000'] = process.argv.slice(2);
const ans = QS.map((q, i) => i === 0 ? Number(FAKE) : q.a);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: !!LITE, hasTouch: !!LITE });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/.test(m.type())) console.log('console', m.text()); });
await p.addInitScript((t) => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); window.__kyiFreezeAt = t; }, Number(T));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 14, date: '2026-11-23', questions: QS.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = ans[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: QS[i].src, fact: 'Mock fact (fake answer for capture).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.goto('http://localhost:5731/', { waitUntil: 'networkidle' });
await p.waitForSelector('#gin'); await p.fill('#gin', GUESS); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(300);
const t0 = Date.now(); await p.click('#gobtn');
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); console.log('ready in', Date.now() - t0, 'ms'); await p.waitForTimeout(300);
await p.evaluate(() => window.__kyiRender?.());
await p.screenshot({ path: out });
for (const tt of process.argv.slice(7)) { await p.evaluate((t) => window.__kyiSeek(t), Number(tt)); await p.screenshot({ path: out.replace('.png', `-${tt}.png`) }); }
await b.close(); console.log('saved', out);
