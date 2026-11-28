// Q5 still in the real local game UI (port 5305, /api mocked in-browser, fake Q5 answer 12). usage: node still.mjs out.png guess t
import { chromium } from 'playwright-core'; import fs from 'fs';
const [out, guess = "9", t = "1.5", extra = ""] = process.argv.slice(2);
const day = JSON.parse(fs.readFileSync('/workspace/magellan-anim/app/worker/questions.json', 'utf8'))[11];
const puzzle = { questions: day.map(({ a, src, fact, ...r }) => r) };
const mockAns = [10, 1100, 19, 40, 12, 27];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.addInitScript(() => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: puzzle });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: day[i].fact } }); }
  return r.fulfill({ json: {} }); });
await p.goto(`http://127.0.0.1:5305/?anim=S&still=${t}${extra}`);
for (const g of [8, 900, 15, 30]) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(700); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.fill('#gin', guess); await p.waitForTimeout(300); await p.click('#gobtn');
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300);
await p.screenshot({ path: out }); await b.close(); console.log('saved', out);
