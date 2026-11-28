import { chromium } from '/tmp/kyth-n27-mandela/node_modules/playwright-core/index.mjs';
const [out, t, x, y, z, to = '27', w='440', h='520'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 })).newPage();
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error/i.test(m.type())) console.log('console', m.text()); });
await p.addInitScript((d) => { globalThis.__dbg = d; }, { x: +x, y: +y, z: +z });
await p.goto(`http://127.0.0.1:5249/prev.html?to=${to}&lite=0`); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
await p.evaluate((t) => window.shot(+t), t); await p.locator('#c').screenshot({ path: out }); await b.close();
