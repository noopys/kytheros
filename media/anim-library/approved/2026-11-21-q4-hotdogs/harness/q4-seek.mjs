// Q4 multi-time stills in one session: node q4-seek.mjs <prefix> <guess> t1,t2,...
import { chromium } from 'playwright-core'; import fs from 'fs';
const [pre, guess = '48', ts = '0.3,1.0,2.0,3.0'] = process.argv.slice(2);
const day = JSON.parse(fs.readFileSync('app/worker/questions.json', 'utf8'))[11];
const puzzle = { questions: day.map(({ a, src, fact, ...r }) => r) };
const mockAns = [10, 1100, 19, 58, 12, 27];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.addInitScript(() => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: puzzle });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: day[i].fact } }); }
  return r.fulfill({ json: {} }); });
await p.goto(`http://127.0.0.1:5304/?anim=S&t=0`);
for (const g of [8, 900, 12]) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(900); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.fill('#gin', guess); await p.waitForTimeout(300); await p.click('#gobtn');
await p.waitForFunction(() => window.__ready, null, { timeout: 240000 }); await p.evaluate(() => window.scrollTo(0, 0));
const outs = [];
for (const t of ts.split(',')) { await p.evaluate((t) => window.__seek(Number(t)), t); await p.waitForTimeout(150); const o = `${pre}-${t}.png`; await p.screenshot({ path: o, clip: { x: 0, y: 78, width: 390, height: 420 } }); outs.push(o); }
await b.close();
// sheet
import('child_process').then(({ execFileSync }) => { execFileSync('python3', ['-c', `
import sys
from PIL import Image
fs=sys.argv[1:-1]; ims=[Image.open(f) for f in fs]; w,h=ims[0].size; s=0.5
S=Image.new('RGB',(int(w*s)*len(ims),int(h*s)),'#0b1030')
for i,im in enumerate(ims): S.paste(im.resize((int(w*s),int(h*s))),(i*int(w*s),0))
S.save(sys.argv[-1])`, ...outs, `${pre}-sheet.png`]); console.log('sheet', `${pre}-sheet.png`); });
