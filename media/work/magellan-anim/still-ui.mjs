// Screenshot of the real game screen (local dev server) mid answer-animation. /api is mocked here; nothing leaves the box.
import { chromium } from 'playwright-core'; import fs from 'fs';
const [out, qs = ''] = process.argv.slice(2);
const day = JSON.parse(fs.readFileSync('app/worker/questions.json', 'utf8'))[11];
const puzzle = { questions: day.map(({ a, src, fact, ...r }) => r) };
const mockAns = [10, 1100, 19]; // Q3 mocked as 19 (NOT the live answer)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (m.type() !== 'debug') console.log('console', m.text()); });
await p.addInitScript(() => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: puzzle });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: day[i].fact } }); }
  return r.fulfill({ json: {} }); });
await p.goto('http://127.0.0.1:5288/?anim=S&animclock=manual&' + qs);
const guesses = [8, 900];
try {
for (const g of guesses) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(900); await p.click('#next'); }
} catch (e) { console.log('ERR', e.message.split('\n')[0]); await p.screenshot({ path: '/tmp/dbg.png' }); await b.close(); process.exit(1); }
await p.waitForSelector('#gin'); await p.fill('#gin', '25'); await p.waitForTimeout(400); await p.click('#gobtn');
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); await p.waitForTimeout(300);
await p.screenshot({ path: out }); await b.close(); console.log('saved', out);
