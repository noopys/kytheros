// Q6 worker: still of the real game screen mid-animation (Q6), API mocked in-browser (fake answers; nothing leaves the box).
// node q6-still.mjs <outprefix> <guess> t1 t2 ...
import { chromium } from 'playwright-core'; import fs from 'fs';
const [pre, guess = '19', ...ts] = process.argv.slice(2);
const day = JSON.parse(fs.readFileSync('/workspace/anim-q6/app/worker/questions.json', 'utf8'))[11];
const puzzle = { questions: day.map(({ a, src, fact, ...r }) => r) };
const mockAns = [10, 1100, 19, 40, 12, 23];   // Q6 faked as 23 (NOT the live answer)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); await p.addInitScript({ path: '/workspace/anim-q6/q6-preserve.js' });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.addInitScript((t) => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); window.__q6FreezeAt = t; }, ts[0] || '2.0');
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: puzzle });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: i === 5 ? 'Local test fact (mock answer, not the real one).' : day[i].fact } }); }
  return r.fulfill({ json: {} }); });
await p.goto('http://127.0.0.1:5306/?anim=S');
for (const g of [8, 900, 15, 30, 10]) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(700); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.fill('#gin', guess); await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); }); await p.waitForTimeout(300); await p.evaluate(() => document.getElementById('gobtn').click());
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); await p.waitForTimeout(300);
for (const t of ts) { await p.evaluate((t) => { window.scrollTo(0, 0); window.__q6Frame(Number(t)); }, t); await p.waitForTimeout(150); await p.screenshot({ path: `${pre}-${t}.png` }); console.log('saved', `${pre}-${t}.png`); }
await b.close();
