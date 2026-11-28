// TEMP: records one full Q6 turn in the real local UI with a fake clock (deterministic 30 fps). /api mocked in-browser; Q6 answer FAKED (320).
import { chromium } from 'playwright-core'; import fs from 'fs';
const OUT = process.argv[2] || '/tmp/kyt-n23q2/cap/rec'; const FPS = 30; const DT = 1000 / FPS; const GUESS = process.argv[3] || '230';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const FAKE = Number(process.env.FAKE||151);
const QS = [
 {q:'How many keys does a standard modern piano have?',unit:'keys',icon:'music',a:88,src:'https://en.wikipedia.org/wiki/Piano',fact:'Mock.'},
 {q:'In the longest tennis match ever played (Isner vs Mahut, Wimbledon 2010), how many games were played in the final set alone?',unit:'games',icon:'ball',a:FAKE,src:'https://en.wikipedia.org/wiki/Isner%E2%80%93Mahut_match_at_the_2010_Wimbledon_Championships',fact:'Mock fact for this capture (the answer shown here is fake).'},
 {q:'How many bones are in the typical adult human body?',unit:'bones',icon:'bone',a:206,src:'x',fact:'Mock.'}];
const bank = QS;
const ans = bank.map((q) => q.a);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: false, hasTouch: false });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.addInitScript(() => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-23', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = ans[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: bank[i].fact } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.clock.install();
await p.goto('http://127.0.0.1:5723/');
for (let i = 0; i < 1; i++) { await p.waitForSelector('#gin'); await p.fill('#gin', '1'); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(800); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(1500);
await p.evaluate(() => Promise.all([import('/src/anim/q2-isner.js'), import('/src/anim/inline.js')]));
await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; window.__stepAnims(); });
let f = 0, acc = 0;
const T = async (name, pr) => { let to; const r = await Promise.race([pr, new Promise((_, rej) => { to = setTimeout(() => rej(new Error('HANG ' + name + ' at frame ' + f)), 60000); })]); clearTimeout(to); return r; };
const shot = async () => { await T('render', p.evaluate(() => { if (document.querySelector('.kyi')) window.__kyiRender?.(); })); await T('screenshot', p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png` })); f++; };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await T('runFor', p.clock.runFor(ms)); await T('stepAnims', p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms)); await new Promise(r => setTimeout(r, 5)); await shot(); };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
const log = (s) => console.log(`[${(f / FPS).toFixed(2)}s] ${s}`);
await shot(); log('Q6 card, empty'); await hold(0.6);
await p.evaluate(() => document.getElementById('gin').focus()); log('tap input'); await hold(0.35);
for (const ch of GUESS) { await p.keyboard.type(ch); await hold(0.22); }
await hold(0.35);
await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); }); log('tap STACK IT');
const tStack = f;
while (!(await p.evaluate(() => !!document.querySelector('.kyi')))) { await step(); if (f - tStack > 90) throw new Error('anim never started'); }
const animStart = f; log('anim started');
const counts = [];
while (await p.evaluate(() => !!document.querySelector('.kyi'))) { counts.push(await p.evaluate(() => document.querySelector('.kyi-count b')?.textContent)); await step(); }
log(`anim ended (${((f - animStart) / FPS).toFixed(2)} s); counts ${counts[0]} .. ${counts.at(-1)}`);
await T('next', p.waitForSelector('#next')); await hold(2.4); log('reveal shown');
await p.evaluate(() => document.getElementById('next').click()); log('tap NEXT'); await hold(1.3); log('end');
await b.close(); fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS, counts }));
