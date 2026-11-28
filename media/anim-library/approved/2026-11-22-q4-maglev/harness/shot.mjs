import { chromium } from 'playwright-core';
const [out, t = '1.6', to = '450', extra = ''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 360, height: 412 }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.goto(`http://127.0.0.1:5422/n22q4.html?t=${t}&to=${to}${extra}`);
await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.waitForTimeout(200);
await p.screenshot({ path: out }); await b.close(); console.log('saved', out);
