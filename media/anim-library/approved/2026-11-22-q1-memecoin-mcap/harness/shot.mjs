import { chromium } from 'playwright-core';
const [out, qs] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 420 }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (m.type() === 'error' || m.type()==='warning') console.log('console', m.text()); });
await p.goto('http://127.0.0.1:5341/n22q1-test.html?' + qs);
await p.waitForFunction(() => window.__ready, null, { timeout: 120000 }); await p.waitForTimeout(200);
await p.screenshot({ path: out }); await b.close(); console.log('saved', out);
