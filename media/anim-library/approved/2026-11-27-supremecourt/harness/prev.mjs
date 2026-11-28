import { chromium } from '/tmp/kyth-n27-supremecourt/node_modules/playwright-core/index.mjs';
const [out, ts, to = '213', lite = '0', sc = '1'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 440, height: 520 }, deviceScaleFactor: +sc })).newPage();
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error/i.test(m.type())) console.log('console', m.text()); });
await p.goto(`http://127.0.0.1:5461/prev.html?to=${to}&lite=${lite}`); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
for (const t of ts.split(',')) { const n = await p.evaluate((t) => window.shot(+t), t); await p.locator('#c').screenshot({ path: `${out}-${t}.png` }); console.log(t, n); }
await b.close();
