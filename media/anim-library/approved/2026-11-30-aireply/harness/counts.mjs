import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto('http://127.0.0.1:5631/harness/prev.html'); await p.waitForFunction(() => window.ready2, null, { timeout: 90000 });
const G = [0, 1, 2, 3, 4, 7, 10, 42, 99, 100, 500, 999, 1000, 1001, 12345, 999999, 1000000, 1e9, 999999999999999];
for (const lite of [false, true]) { const r = await p.evaluate(([G, l]) => window.counts(G, l), [G, lite]); console.log(lite ? 'lite' : 'full', r.every((x) => x.ok) ? 'ALL OK' : 'FAIL', JSON.stringify(r.filter((x) => !x.ok)), 'build ms', r.map((x) => x.build).join(',')); }
console.log(errs.length ? 'ERRS ' + errs.join(' | ') : 'no errors'); await b.close();
