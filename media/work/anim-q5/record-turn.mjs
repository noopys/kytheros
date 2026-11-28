// Q5 (Beatles No. 1s) worker copy. Records one full Q5 turn in the real local game UI, frame by frame with a fake clock (deterministic 30 fps).
// /api is mocked in-browser (Q5 answer faked as 12, NOT the live answer). Nothing leaves the box.
import { chromium } from 'playwright-core'; import fs from 'fs';
const OUT = process.argv[2] || 'rec-turn'; const FPS = 30; const DT = 1000 / FPS; const GUESS = process.argv[3] || '9';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const day = JSON.parse(fs.readFileSync('/workspace/magellan-anim/app/worker/questions.json', 'utf8'))[11];
const puzzle = { questions: day.map(({ a, src, fact, ...r }) => r) };
const mockAns = [10, 1100, 19, 40, 12, 27];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.addInitScript(() => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); window.__kyiRecord = true; });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: puzzle });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: day[i].fact } }); }
  return r.fulfill({ json: {} }); });
await p.clock.install();
await p.goto('http://127.0.0.1:5305/?anim=S');
// warm-up: answer Q1 and Q2 normally (not recorded)
console.log('loaded');
for (const g of [8, 900, 15, 30]) { console.log('warm', g); await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(1500); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); }); await p.waitForTimeout(1500);
// preload the scene code so the tap->anim gap is not spent importing during capture (real play also lazy-loads it)
await p.evaluate(() => import('/src/anim/q5-records.js'));
await p.evaluate(() => document.fonts.ready);
// ---- deterministic stepping ----
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; window.__stepAnims(); });
let f = 0, acc = 0;
const T = async (name, pr) => { let to; const r = await Promise.race([pr, new Promise((_, rej) => { to = setTimeout(() => rej(new Error('HANG ' + name + ' at frame ' + f)), 60000); })]); clearTimeout(to); return r; };
const shot = async () => { await T('render', p.evaluate(() => { window.__kyiRender?.(); })); await T('screenshot', p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png` })); f++; };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await T('runFor', p.clock.runFor(ms)); await T('stepAnims', p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms)); await new Promise(r => setTimeout(r, 5)); await shot(); };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
const log = (s) => console.log(`[${(f / FPS).toFixed(2)}s] ${s}`);
await shot(); log('Q5 card, empty');
await hold(0.6);
await p.evaluate(() => { const i = document.getElementById('gin'); i.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }); log('tap input'); await hold(0.35);
for (const ch of GUESS) { await p.keyboard.type(ch); log('type ' + ch); await hold(0.22); }
await hold(0.35);
await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); window.scrollTo({ top: 0, behavior: 'instant' }); }); log('tap STACK IT');
await p.waitForFunction(() => window.__kyiStarted, null, { timeout: 120000 }); const animStart = f; log('anim started');
while (await p.evaluate(() => !!document.querySelector('.kyi'))) await step();
log(`anim ended (${((f - animStart) / FPS).toFixed(2)} s)`);
await T('next', p.waitForSelector('#next')); await hold(2.4); log('reveal shown');
await p.evaluate(() => document.getElementById('next').click()); log('tap NEXT'); await hold(1.3); log('end');
await b.close(); fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS }));
