import { chromium } from 'playwright-core'; import fs from 'fs';
const [guess, ts, prefix, lite] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 362, height: 420 } });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text().slice(0, 300)); });
await p.goto('http://127.0.0.1:5867/prev.html?k=' + (process.env.K || 2)); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
const r = await p.evaluate(([g, ts, l]) => window.go(+g, ts.split(',').map(Number), !!l), [guess, ts, lite]);
r.forEach((o, i) => { fs.writeFileSync(`${prefix}-${ts.split(',')[i]}.png`, Buffer.from(o.url.split(',')[1], 'base64')); console.log(prefix, ts.split(',')[i], o.count); });
await b.close();
