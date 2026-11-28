// Full-turn recording in the real (built) game UI, deterministic 30 fps with Playwright's fake clock. /api mocked in-browser.
// Q4 answer FAKED (not the real one). Usage: node rec.mjs <outdir> <guess> <fakeAnswer> [stillAt]
import { chromium } from 'playwright-core'; import fs from 'fs';
const [OUT, GUESS = '450', FAKE = '520', STILL = ''] = process.argv.slice(2); const FPS = 30, DT = 1000 / FPS;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const day = JSON.parse(fs.readFileSync('worker/questions.json', 'utf8'))[12];
const mockAns = [140, 90, 110, Number(FAKE), 7, 260];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'America/Los_Angeles' });
const errs = []; p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-22', questions: day.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: 'Test fact (mock).' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install({ time: new Date('2026-11-22T09:30:00-08:00') });
await p.goto('http://127.0.0.1:5423/');
for (const g of [100, 80, 95]) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 30000 }); await p.clock.runFor(2500); await p.click('#next'); await p.clock.runFor(1500); }
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.clock.runFor(1500);
await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(1500); await p.clock.runFor(500);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; });
let f = 0, acc = 0;
const snap = async (path) => { for (let k = 0; k < 6; k++) { try { await p.screenshot({ path, timeout: 30000 }); return; } catch (e) { console.log('shot retry', k); await p.clock.runFor(1); } } throw new Error('screenshot failed'); };
const shot = async () => { await snap(`${OUT}/f${String(f).padStart(4, '0')}.png`); f++; };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await p.clock.runFor(ms); await p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms); await shot(); };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
if (!STILL) { await shot(); await hold(0.6); }
await p.evaluate(() => document.getElementById('gin').focus()); if (!STILL) await hold(0.35);
for (const ch of GUESS) { await p.keyboard.type(ch); if (!STILL) await hold(0.22); }
if (!STILL) await hold(0.35);
await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); });
// wait (real time) for the scene chunk + the .kyi box; the fake clock must tick for rAF
let animStart = -1;
for (let k = 0; k < 400 && animStart < 0; k++) { if (STILL) { await p.clock.runFor(16); await p.waitForTimeout(20); } else await step(); if (await p.evaluate(() => !!document.querySelector('.kyi'))) animStart = f; }
console.log('animStart', animStart, errs); if (STILL) { for (let k = 0; k < Math.round(Number(STILL) * 1000 / 16); k++) await p.clock.runFor(16); await p.waitForTimeout(300); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(100); await snap(`${OUT}/still.png`); console.log('still', await p.textContent('.kyi-count')); await b.close(); process.exit(0); }
const log = [];
while (await p.evaluate(() => !!document.querySelector('.kyi'))) { await step(); log.push(await p.evaluate(() => document.querySelector('.kyi-count b')?.textContent)); }
const animEnd = f; await p.waitForSelector('#next', { timeout: 30000 }); await hold(2.4);
await p.evaluate(() => document.getElementById('next').click()); await hold(1.3);
fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, animEnd, fps: FPS }));
console.log('frames', f, 'anim', animStart, animEnd, ((animEnd - animStart) / FPS).toFixed(2) + 's', 'counts', [...new Set(log)].slice(0, 5).join(','), '...', log.filter(Boolean).at(-1), 'errs', errs.length ? errs : 'none');
await b.close();
