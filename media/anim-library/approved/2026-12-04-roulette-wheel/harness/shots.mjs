import { chromium } from 'playwright-core'; import fs from 'node:fs';
const to = process.env.TO || 180, ts = (process.env.TS || '0.6,1.2,1.8,2.2,2.6,3.0').split(',').map(Number), OUT = process.env.OUT || 'h/s'; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 430 }, deviceScaleFactor: 1 }); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://localhost:4541/h/seek.html?to=${to}&lite=${process.env.LITE || 0}`); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
for (const t of ts) { await p.evaluate((t) => at(t), t); await p.locator('#c').screenshot({ path: `${OUT}/t${t}.png` }); }
console.log(errs); await b.close();
