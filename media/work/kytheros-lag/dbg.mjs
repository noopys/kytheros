import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const bank = JSON.parse(fs.readFileSync('/workspace/kytheros/worker/questions.json', 'utf8'))[17];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage();
p.on('console', (m) => console.log('console', m.type(), m.text().slice(0, 200))); p.on('pageerror', (e) => console.log('pageerror', e.message));
p.on('request', (r) => { if (/n27|three|voxkit/.test(r.url())) console.log('req', r.url().split('/').pop()); });
await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
await p.route(/\/api\//, (rt) => { const u = new URL(rt.request().url());
  if (u.pathname === '/api/puzzle') return rt.fulfill({ json: { day: 18, date: '2026-11-27', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') return rt.fulfill({ json: { answer: 8, points: 63, over: false, src: 'https://x.y', fact: 'f' } });
  return rt.fulfill({ json: { ok: true } }); });
await p.goto(process.argv[2], { waitUntil: 'networkidle' });
await p.fill('#gin', '5'); await p.click('#gobtn');
for (let k = 0; k < 8; k++) { await p.waitForTimeout(1000); console.log(k, await p.evaluate(() => [!!document.querySelector('.kyi'), document.querySelector('#next') ? 'next' : '', performance.getEntriesByType('mark').map((e) => e.name + '@' + Math.round(e.startTime)).join(' ')])); }
await b.close();
