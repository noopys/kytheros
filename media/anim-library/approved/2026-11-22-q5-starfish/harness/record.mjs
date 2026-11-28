// Full Q5 turn in the real local UI, deterministic 30 fps via Playwright's fake clock. /api mocked in-browser (Q5 answer faked as 7).
import { chromium } from 'playwright-core'; import fs from 'fs';
const OUT = process.argv[2] || 'rec'; const GUESS = process.argv[3] || '6'; const FPS = 30, DT = 1000 / FPS;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const bank = JSON.parse(fs.readFileSync('worker/questions.json', 'utf8'))[12];
const mockAns = [40, 102, 122, 603, 7, 275];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/403/.test(m.text())) errs.push(m.text()); });
await p.addInitScript(() => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 }));
  const mm = window.matchMedia.bind(window); window.matchMedia = (q) => q.includes('pointer: coarse') ? { matches: false, addEventListener() {}, removeEventListener() {} } : mm(q);
  Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-22', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: '', fact: 'Mock fact for this test recording (not the real answer).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install();
await p.goto('http://127.0.0.1:5425/');
for (const g of [30, 100, 110, 500]) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 30000 }); await p.waitForTimeout(1500); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); }); await p.waitForTimeout(1500);
await p.evaluate(() => import('/src/anim/q5-starfish.js')); await p.evaluate(() => import('/src/anim/inline.js')); await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; window.__stepAnims(); });
let f = 0, acc = 0;
const shot = async () => { await p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png` }); f++; };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await p.clock.runFor(ms); await p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms); await new Promise(r => setTimeout(r, 5)); await shot(); };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
const log = (s) => console.log(`[${(f / FPS).toFixed(2)}s] ${s}`);
await shot(); log('Q5 card'); await hold(0.6);
await p.evaluate(() => document.getElementById('gin').focus()); await hold(0.35);
for (const ch of GUESS) { await p.keyboard.type(ch); await hold(0.22); }
await hold(0.35);
await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); }); log('tap STACK IT');
let guard = 0; while (!(await p.evaluate(() => !!document.querySelector('.kyi'))) && guard++ < 90) await step();
const animStart = f; log('anim started');
const counts = [];
while (await p.evaluate(() => !!document.querySelector('.kyi'))) { await step(); counts.push(await p.evaluate(() => document.querySelector('.kyi-count b')?.textContent)); }
log(`anim ended (${((f - animStart) / FPS).toFixed(2)} s)`);
await p.waitForSelector('#next', { timeout: 30000 }); await hold(2.4); log('reveal');
await p.evaluate(() => document.getElementById('next').click()); await hold(1.3); log('end');
await b.close(); fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS, counts: [...new Set(counts)], errs }));
console.log('counts', [...new Set(counts)].join(','), 'errs', errs.length, errs.slice(0, 3));
