// Submit -> first animation frame latency. Serves a dist dir statically, mocks /api in the browser (nothing is written anywhere).
// DIST=/tmp/ky-lag/dist PROFILE=desktop|mobile RUNS=3 QIS=0,2,3,5 RTT=80 node measure.mjs
import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const DIST = process.env.DIST, PROFILE = process.env.PROFILE || 'desktop', RUNS = Number(process.env.RUNS || 3), RTT = Number(process.env.RTT ?? 80);
const QIS = (process.env.QIS || '0,2,3,5').split(',').map(Number), READ = Number(process.env.READ || 3000);
const bank = JSON.parse(fs.readFileSync('/workspace/kytheros/worker/questions.json', 'utf8'))[17];
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((req, res) => { let f = path.join(DIST, decodeURIComponent(req.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }).listen(0);
const BASE = `http://127.0.0.1:${srv.address().port}`;
const launch = () => chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: !process.env.HEADFUL, args: process.env.ANGLE ? ['--use-gl=angle', '--use-angle=' + process.env.ANGLE, '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let browser = null; const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const out = {};
for (const qi of QIS) {
  const rows = [];
  for (let r = 0; r < RUNS; r++) {
    browser = await launch();
    const ctx = await browser.newContext(PROFILE === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 900 } });
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((seed) => { window.__seed = seed; }, bank.slice(0, qi).map((b) => ({ guess: Math.max(1, Math.round(b.a * 0.5)), answer: b.a, points: 50, over: false, src: b.src, fact: b.fact })));
    await p.addInitScript(() => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1, days: Object.fromEntries([15,16,17,18,19,20].map((d) => [d, { done: false, results: window.__seed || [] }])) })); document.addEventListener('submit', () => { window.__sub = performance.now(); }, true); });
    await p.route(/\/api\//, async (rt) => { const u = new URL(rt.request().url());
      if (u.pathname === '/api/puzzle') return rt.fulfill({ json: { day: 18, date: '2026-11-27', questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
      if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(rt.request().postData()); const a = bank[i].a; const over = guess > a; if (RTT) await new Promise((k) => setTimeout(k, RTT));
        return rt.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: bank[i].fact } }); }
      return rt.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0, ok: true } }); });
    const cdp = await ctx.newCDPSession(p); if (PROFILE === 'mobile') await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU || 4) });
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    // (progress is seeded: questions before qi already answered, so every sample is a cold first scene)
    if (qi > 0) { await p.waitForSelector('#next'); await p.click('#next'); }
    await p.waitForSelector('#gin');
    await p.evaluate(() => { window.__lt = []; window.__delay = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ entryTypes: ['longtask'] });
      document.addEventListener('keydown', (e) => window.__delay.push(Math.round(performance.now() - e.timeStamp)), true); });
    await p.click('#gin');
    const MODE = process.env.MODE || 'A';
    if (MODE === 'A') { for (let k = 0; k < 14; k++) { await p.keyboard.press(String(1 + (k % 9))); await p.waitForTimeout(400); } }   // typing continuously, never pausing 600 ms
    else { for (let k = 0; k < 4; k++) { await p.keyboard.press(String(1 + k)); await p.waitForTimeout(1800); } }              // type, pause ~1.8 s (speculation window), type again
    const jr = await p.evaluate(() => ({ longtasks: window.__lt, maxInputDelay: Math.max(...window.__delay) }));
    rows.push({ jank: true, ...jr, paint: 0, play: 0 });
    await ctx.close(); await browser.close(); continue;
    const m = await p.evaluate(() => { const g = (n) => performance.getEntriesByName(n)[0]?.startTime; return { sub: window.__sub, resp: g('ky:resp'), c0: g('ky:create0'), c1: g('ky:create1'), first: g('ky:first'), warm1: g('ky:warm1'), play: g('ky:play'),  f0: g('ky:frame0'), r0: g('ky:render0'), paint: g('ky:paint') }; });
    if (process.env.DBG) console.log(JSON.stringify(Object.fromEntries(Object.entries(m).map(([k,v])=>[k,Math.round(v-m.sub)]))));
    if (m.paint) rows.push({ play: m.play - m.sub, f0: 0, r0: 0, loop: 0, resp: m.resp - m.sub, create: m.c1 - m.c0, first: m.first - m.sub, paint: m.paint - m.sub, errs: errs.length });
    else rows.push({ fail: true, errs });
    await ctx.close(); await browser.close();
  }
  console.log(PROFILE, 'Q'+(qi+1), 'JANK', JSON.stringify(rows.map(({longtasks,maxInputDelay})=>({longtasks,maxInputDelay}))));
  const ok = rows.filter((x) => !x.fail);
  out[qi] = { n: ok.length, fails: rows.length - ok.length, paintMed: Math.round(med(ok.map((x) => x.paint))), paint: ok.map((x) => Math.round(x.paint)), play: ok.map((x) => Math.round(x.play)) };
  console.log(PROFILE, 'Q' + (qi + 1), JSON.stringify(out[qi]));
}
srv.close();
