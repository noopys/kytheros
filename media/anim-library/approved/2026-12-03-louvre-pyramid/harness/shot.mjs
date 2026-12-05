import { chromium } from 'playwright-core'; import fs from 'node:fs';
const [out, to = '500', ...ts] = process.argv.slice(2); const lite = process.env.LITE ? 1 : 0;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 420 }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => m.type()==='error' && console.log('console', m.text()));
await p.goto(`http://127.0.0.1:5299/dev/louvre.html?to=${to}&lite=${lite}`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
for (const t of ts) { const r = await p.evaluate((t) => { const r = window.shot(t); return [r, window.__png]; }, +t); fs.writeFileSync(`${out}-${t}.png`, Buffer.from(r[1].split(',')[1], 'base64')); console.log(t, JSON.stringify(r[0])); }
await b.close();
