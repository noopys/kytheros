import { chromium } from 'playwright-core'; import fs from 'fs';
const [,, outp, times, to='1850', extra=''] = process.argv;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 400, height: 430 } }); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); }); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto(`http://127.0.0.1:5461/prev.html?t=${times}&to=${to}${extra}`); await p.waitForFunction(() => window.done, null, { timeout: 170000 });
const out = await p.evaluate(() => window.out); fs.mkdirSync(outp, { recursive: true });
out.forEach((o, i) => { fs.writeFileSync(`${outp}/t${o.t}.png`, Buffer.from(o.url.split(',')[1], 'base64')); console.log(o.t, o.count); }); await b.close();
