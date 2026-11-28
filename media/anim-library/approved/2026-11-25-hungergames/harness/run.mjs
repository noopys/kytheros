// node h/run.mjs still <outPrefix> <QI> <guess> t1,t2 [lite]  |  node h/run.mjs rec <outDir> <QI> <guess> [lite]
import { chromium } from 'playwright-core'; import fs from 'fs';
const [mode, OUT, QIs, GUESS = '30', TS = '1.5', LITE] = process.argv.slice(2);
const QI = Number(QIs); const PORT = process.env.PORT || 5780;
const bank = [{q:'The new Hunger Games film opened to $120 million in North America. To the nearest million, how many dollars did it make overseas that weekend?',unit:'million $',icon:'film'},{q:'Second dummy question?',unit:'x',icon:'star'}];
const SCN = 'n25-hungergames';
const mockAns = [140, 10];
const isLite = mode === 'rec' ? TS === 'lite' : !!LITE;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.DSF || 3), isMobile: isLite, hasTouch: isLite, timezoneId: 'America/Los_Angeles' });
const p = await ctx.newPage(); const errs = [];
p.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url()); }); p.on('pageerror', e => { errs.push(e.message); console.log('pageerror', e.message); }); p.on('console', m => { if (/error|warn/i.test(m.type())) { errs.push(m.text()); console.log('console', m.type(), m.text()); } });
await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 16, date: '2026-11-25', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: 'https://example.com', fact: 'Mock fact for the harness (fake answer).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install();
await p.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle' });
// earlier questions: guess huge (> max) so their scenes are skipped quickly
for (let k = 0; k < QI; k++) { await p.waitForSelector('#gin'); await p.fill('#gin', '999999'); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 30000 }); await p.waitForTimeout(1200); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(1200);
await p.evaluate((s) => import(`/src/anim/${s}.js`), SCN); await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
const FPS = 30, DT = 1000 / FPS; let f = 0, acc = 0;
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; });
const adv = async (ms) => { await p.clock.runFor(ms); await p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms); };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await adv(ms); };
if (mode === 'still') {
  await p.fill('#gin', GUESS); await p.evaluate(() => document.getElementById('gobtn').click());
  for (let k = 0; k < 400 && !(await p.evaluate(() => !!document.querySelector('.kyi canvas'))); k++) { await adv(16); await p.waitForTimeout(20); }
  let tNow = 0;
  for (const t of TS.split(',').map(Number)) { while (tNow < t - 1e-6) { const d = Math.min(1 / 30, t - tNow); await adv(Math.round(d * 1000)); tNow += d; }
    await p.waitForTimeout(80); await p.evaluate(() => window.scrollTo(0, 0)); const o = `${OUT}-${t.toFixed(2)}.png`; await p.screenshot({ path: o, timeout: 300000 }); console.log('saved', o, await p.evaluate(() => document.querySelector('.kyi-count')?.textContent)); }
} else {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  const shot = async () => { await p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png`, timeout: 300000 }); f++; };
  const hold = async (s) => { for (let i = 0; i < Math.round(s * FPS); i++) { await step(); await shot(); } };
  await shot(); await hold(0.6);
  await p.evaluate(() => document.getElementById('gin').focus()); await hold(0.3);
  for (const ch of GUESS) { await p.keyboard.type(ch); await hold(0.2); }
  await hold(0.3);
  await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); document.getElementById('gobtn').click(); });
  let animStart = -1; const counts = [];
  for (let k = 0; k < 400; k++) { await step(); await shot(); const on = await p.evaluate(() => document.querySelector('.kyi-count b')?.textContent ?? null); if (on !== null) { if (animStart < 0) animStart = f - 1; counts.push(on); } else if (animStart >= 0) break; }
  console.log('anim frames', counts.length, 'secs', (counts.length / FPS).toFixed(2), 'last count', counts.filter(Boolean).at(-1));
  await p.waitForSelector('#next', { timeout: 20000 }).catch(() => {}); await hold(2.2);
  await p.evaluate(() => document.getElementById('next')?.click()); await hold(1.2);
  fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS, counts }));
}
console.log('errors:', errs.length); await b.close();
