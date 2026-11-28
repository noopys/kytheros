// node shoot.mjs <variant> <guess> <t1,t2,...> [outprefix]  -> PNG stills (manual clock)
import { chromium } from 'playwright-core';
const [v = 'C', g = '12', ts = '0,2,4,6', out = '/tmp/kya'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.DPR || 1.5) });
page.on('console', m => { if (m.type() !== 'debug') console.log('console', m.text()); }); page.on('pageerror', e => console.log('pageerror', e.message));
await page.goto(`http://127.0.0.1:5288/anim-test.html?anim=${v}&g=${g}&animclock=manual&animdpr=${process.env.DPR || 1.5}`);
await page.waitForFunction(() => window.__kyAnim || window.__done, null, { timeout: 60000 });
await page.evaluate(() => document.fonts.ready);
for (const t of ts.split(',').map(Number)) { const t0 = Date.now(); await page.evaluate((t) => window.__kyAnim.seek(t), t); await page.screenshot({ path: `${out}-${v}-${g}-${t}.png` }); console.log('t', t, Date.now() - t0, 'ms'); }
await b.close();
