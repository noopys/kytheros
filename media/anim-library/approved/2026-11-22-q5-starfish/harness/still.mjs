// still of the real UI with the scene frozen at t. usage: node still.mjs out.png guess t [lite]
import { chromium } from 'playwright-core'; import fs from 'fs';
const [out, guess = '6', T = '2.2', lite] = process.argv.slice(2);
const bank = JSON.parse(fs.readFileSync('worker/questions.json', 'utf8'))[12];
const mockAns = [40, 102, 122, 603, 7, 275]; // Q5 faked as 7 (NOT the real answer)
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: !lite ? true : true, hasTouch: !!lite });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/.test(m.type())) console.log('console', m.text()); });
await p.addInitScript(([T]) => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); window.__kyiFreeze = Number(T); }, [T]);
if (!lite) await p.addInitScript(() => { const mm = window.matchMedia.bind(window); window.matchMedia = (q) => q.includes('pointer: coarse') ? { matches: false, addEventListener() {}, removeEventListener() {} } : mm(q); Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 8 }); Object.defineProperty(navigator, 'deviceMemory', { get: () => 8 }); });
await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-22', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
    return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: '', fact: 'Mock fact for testing.' } }); }
  if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
  return r.fulfill({ json: { ok: true } }); });
await p.goto('http://127.0.0.1:5425/');
for (const g of [30, 100, 110, 500]) { await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 20000 }); await p.waitForTimeout(600); await p.click('#next'); }
await p.waitForSelector('#gin'); await p.fill('#gin', guess); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(300);
await p.click('#gobtn'); await p.waitForSelector('.kyi', { timeout: 10000 }); await p.waitForTimeout(Number(process.env.WAIT || 9000));
await p.screenshot({ path: out }); await b.close(); console.log('saved', out);
