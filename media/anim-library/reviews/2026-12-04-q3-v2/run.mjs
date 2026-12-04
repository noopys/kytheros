// node run.mjs <port> <outDir> <guess> <t0> <t1> <step> [lite] [reduced]
import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs'; import fs from 'fs'; import crypto from 'crypto';
const [PORT, OUT, GUESS, T0, T1, STEP, LITE, RED] = process.argv.slice(2);
const bank = JSON.parse(fs.readFileSync('/workspace/kyt-q3/daily-sets/2026-12-04.json', 'utf8'));
const mockAns = [20, 30, 90, 9, 70, 60]; const QI = 2;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: !!LITE, hasTouch: !!LITE, reducedMotion: RED ? 'reduce' : 'no-preference', timezoneId: 'America/Los_Angeles' });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) errs.push(m.type() + ' ' + m.text()); });
await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 25, date: '2026-12-04', questions: bank.map(({ q, unit, icon }, i) => ({ q: i === QI ? q : `Warm-up ${i + 1}: how many?`, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: 'https://example.com', fact: 'Mock fact (fake answer).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install();
await p.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
for (const g of [5, 20].slice(0, QI)) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 20000 }); await p.waitForTimeout(1200); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(1200);
await p.evaluate(() => import('/src/anim/n25-washington-inaugural.js')); await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; });
const adv = async (ms) => { await p.clock.runFor(ms); await p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms); };
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
await p.fill('#gin', GUESS); await p.evaluate(() => document.getElementById('gobtn').click());
let started = false, k0 = 0;
for (let k = 0; k < 125 && !(started = await p.evaluate(() => !!document.querySelector('.kyi canvas'))); k++) { await adv(16); k0++; }
const log = [{ animCanvas: started }];
let tNow = 0; const rows = [];
for (let t = Number(T0); t <= Number(T1) + 1e-6; t += Number(STEP)) {
  while (tNow < t - 1e-6) { const d = Math.min(1 / 30, t - tNow); await adv(Math.round(d * 1000)); tNow += d; }
  await p.waitForTimeout(60);
  const cnv = await p.$('.kyi canvas'); const txt = await p.evaluate(() => document.querySelector('.kyi-count')?.textContent ?? null);
  let h = null; const name = `${OUT}/t${t.toFixed(2)}`;
  if (cnv) { const buf = await cnv.screenshot({ timeout: 300000 }).catch(() => null); if (buf) { h = crypto.createHash('md5').update(buf).digest('hex').slice(0, 8); fs.writeFileSync(name + '-canvas.png', buf); } }
  await p.screenshot({ path: name + '.png', timeout: 300000 });
  rows.push({ t: +t.toFixed(2), count: txt, canvasHash: h });
}
fs.writeFileSync(`${OUT}/rows.json`, JSON.stringify({ errs, started, rows }, null, 1));
console.log(PORT, GUESS, 'errs', errs.length, errs.slice(0, 3).join(' | '), 'canvas', started, rows.map(r => `${r.t}:${(r.count||'').replace(/\s+/g,' ')}`).join(' '));
await b.close();
