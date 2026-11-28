// harness: real local UI (vite :5743), /api mocked, Q5 (index 4) answer FAKED as 20.
// node h-run.mjs still <outPrefix> <guess> t1,t2,...   |   node h-run.mjs rec <outDir> <guess> [lite]
import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs'; import fs from 'fs';
const [mode, OUT, GUESS = '30', TS = '1.5', LITE] = process.argv.slice(2);
const bank = JSON.parse(fs.readFileSync('/workspace/kytheros/daily-sets/2026-11-29.json', 'utf8'));
const mockAns = [500, 300, 2000, 90, 20, 3000];   // FAKE answers (Q5 faked as 20; the real answer is different)
const QI = 4;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.DPR || 2), isMobile: !!LITE, hasTouch: !!LITE, timezoneId: 'America/Los_Angeles' });
const p = await ctx.newPage(); const errs = [];
p.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url().slice(0, 120)); }); p.on('pageerror', e => { errs.push(e.message); console.log('pageerror', e.message); }); p.on('console', m => { if (/error|warn/i.test(m.type())) { errs.push(m.text()); console.log('console', m.type(), m.text()); } });
await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 20, date: '2026-11-29', questions: bank.map(({ q, unit, icon }, i) => ({ q: i === QI ? q : `Harness warm-up question ${i + 1}: how many?`, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: 'https://example.com', fact: 'Mock fact for the harness (fake answer).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install();
await p.goto('http://127.0.0.1:5743/', { waitUntil: 'networkidle' });
for (const g of [5, 60, 30, 20, 10].slice(0, QI)) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 20000 }); await p.waitForTimeout(1200); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(1200);
await p.evaluate(() => import('/src/anim/n29-crayola.js')); await p.evaluate(() => document.fonts.ready);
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
  for (const ch of GUESS) { await p.keyboard.type(ch); await hold(0.22); }
  await hold(0.35);
  await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); });
  let animStart = -1; const counts = [];
  for (let k = 0; k < 400; k++) { await step(); await shot(); const on = await p.evaluate(() => document.querySelector('.kyi-count b')?.textContent ?? null); if (on !== null) { if (animStart < 0) animStart = f - 1; counts.push(on); } else if (animStart >= 0) break; if (animStart >= 0 && f - animStart > 125 && await p.evaluate(() => !!document.querySelector('#next'))) break; }
  console.log('anim frames', counts.length, 'secs', (counts.length / FPS).toFixed(2), 'last count', counts.filter(Boolean).at(-1));
  await p.waitForSelector('#next', { timeout: 20000 }).catch(() => {}); await hold(2.4);
  await p.evaluate(() => document.getElementById('next')?.click()); await hold(1.3);
  fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS, counts }));
}
console.log('errors:', errs.length); await b.close();
