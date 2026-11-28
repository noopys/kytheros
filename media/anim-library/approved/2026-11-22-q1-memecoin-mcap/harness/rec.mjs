// Local capture of the real game UI (vite dev of the temp copy) with /api mocked in-browser. Nothing leaves the box.
// node rec.mjs still <out.png> <guess> <tSec> [lite]   |   node rec.mjs turn <outDir> <guess>
import { chromium } from 'playwright-core'; import fs from 'fs';
const [mode, OUT, GUESS = '140', TS = '1.2', LITE] = process.argv.slice(2);
const FPS = 30, DT = 1000 / FPS;
const bank = JSON.parse(fs.readFileSync('worker/questions.json', 'utf8'))[12];
const FAKE = [11000000000, 90, 115, 560, 6, 250];   // fake answers (NOT the real ones)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: !LITE ? true : true, timezoneId: 'America/Los_Angeles' });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', e => { errs.push(e.message); console.log('pageerror', e.message); }); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('console', m.type(), m.text()); });
await p.addInitScript((lite) => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); window.__kyiRecord = true;
  if (!lite) { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); const mm = window.matchMedia.bind(window); window.matchMedia = (q) => q.includes('pointer: coarse') ? { matches: false, addEventListener() {}, removeEventListener() {} } : mm(q); } }, !!LITE);
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-22', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = FAKE[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: 'https://example.com/mock', fact: 'Mock fact for local testing (fake answer).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install({ time: new Date('2026-11-22T09:00:00-08:00') });
await p.goto('http://127.0.0.1:5341/');
await p.waitForSelector('#gin'); await p.waitForTimeout(1500);
await p.evaluate(() => import('/src/anim/q1-memecoin.js')); await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; window.__stepAnims(); });
let f = 0, acc = 0;
const shot = async (path) => { await p.evaluate(() => { window.__kyiRender?.(); }); await p.screenshot({ path }); };
const step = async (rec = true) => { acc += DT; const ms = Math.round(acc); acc -= ms; await p.clock.runFor(ms); await p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms); await new Promise(r => setTimeout(r, 5)); if (rec) { await shot(`${OUT}/f${String(f).padStart(4, '0')}.png`); f++; } };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
const log = (s) => console.log(`[${(f / FPS).toFixed(2)}s] ${s}`);
if (mode === 'still') {
  await p.fill('#gin', GUESS); await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); });
  await p.waitForFunction(() => window.__kyiStarted, null, { timeout: 60000, polling: 100 }).catch(async () => { for (let i = 0; i < 40 && !(await p.evaluate(() => window.__kyiStarted)); i++) await p.clock.runFor(50); });
  const n = Math.round(Number(TS) * FPS); for (let i = 0; i < n; i++) await step(false);
  await shot(OUT); console.log('saved', OUT, errs.length ? 'ERRS ' + errs.join('|') : '');
} else {
  fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
  await shot(`${OUT}/f${String(f++).padStart(4, '0')}.png`); log('Q1 card, empty'); await hold(0.6);
  await p.evaluate(() => document.getElementById('gin').focus()); log('tap input'); await hold(0.35);
  for (const ch of GUESS) { await p.keyboard.type(ch); log('type ' + ch); await hold(0.22); }
  await hold(0.35);
  await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); }); log('tap STACK IT');
  let animStart = -1; for (let i = 0; i < 90 && animStart < 0; i++) { await step(); if (await p.evaluate(() => !!window.__kyiStarted)) animStart = f; }
  log('anim started');
  while (await p.evaluate(() => !!document.querySelector('.kyi'))) await step();
  log(`anim ended (${((f - animStart) / FPS).toFixed(2)} s)`);
  for (let i = 0; i < 200 && !(await p.evaluate(() => !!document.querySelector('#next'))); i++) await step();
  await hold(2.4); log('reveal shown');
  await p.evaluate(() => document.getElementById('next').click()); log('tap NEXT'); await hold(1.3); log('end');
  fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS, errs }));
  console.log('errors:', errs.length ? errs : 'none');
}
await b.close();
