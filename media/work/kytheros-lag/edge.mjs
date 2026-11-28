import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const DIST = '/tmp/ky-lag-final-dist';
const bank = JSON.parse(fs.readFileSync('/workspace/kytheros/worker/questions.json', 'utf8'))[17];
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((req, res) => { let f = path.join(DIST, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html'); res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }).listen(0);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const mode of ['slow', 'fail', 'normal']) {
  const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
  await p.route(/\/api\//, async (rt) => { const u = new URL(rt.request().url());
    if (u.pathname === '/api/puzzle') return rt.fulfill({ json: { day: 18, date: '2026-11-27', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { if (mode === 'fail') return rt.abort(); if (mode === 'slow') await new Promise((k) => setTimeout(k, 4500)); const a = bank[0].a;
      return rt.fulfill({ json: { answer: a, points: 63, over: false, src: 'https://x.y', fact: 'f' } }); }
    return rt.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0, ok: true } }); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`, { waitUntil: 'networkidle' });
  await p.waitForTimeout(2500);
  await p.fill('#gin', '5'); const t0 = Date.now(); await p.click('#gobtn');
  const seen = { kyi: false, badge: false }; 
  const end = await Promise.race([p.waitForSelector('#next', { timeout: 25000 }).then(() => 'next').catch(() => 'timeout'), (async () => { for (;;) { const s = await p.evaluate(() => [!!document.querySelector('.kyi'), !!document.querySelector('.kyi-badge')]).catch(() => [0, 0]); seen.kyi ||= s[0]; seen.badge ||= s[1]; await new Promise((r) => setTimeout(r, 100)); } })()]);
  await p.waitForTimeout(300);
  const st = await p.evaluate(() => ({ kyiLeft: !!document.querySelector('.kyi'), btnDisabled: document.querySelector('#gobtn')?.disabled, toast: document.body.innerText.includes('Network hiccup'), next: !!document.querySelector('#next') }));
  console.log(mode, 'end=' + end, 'sec=' + ((Date.now() - t0) / 1000).toFixed(1), JSON.stringify(seen), JSON.stringify(st), 'errs', errs.length);
  await p.close();
}
await b.close(); srv.close();
