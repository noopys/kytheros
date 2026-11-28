import { chromium } from 'playwright-core';
const [out, to, ts, extra=''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 440, height: 510 }, deviceScaleFactor: 3 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error/i.test(m.type())) console.log('console', m.text()); });
await p.goto(`http://127.0.0.1:5245/quick.html?to=${to}&${extra}`); await p.waitForFunction('window.ready', null, { timeout: 120000 });
for (const t of ts.split(',').map(Number)) { const n = await p.evaluate((t) => window.shot(t), t); await p.waitForTimeout(100); await p.locator('canvas').screenshot({ path: `${out}-${t.toFixed(2)}.png` }); console.log(t, n); }
await b.close();
