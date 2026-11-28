import { chromium } from 'playwright-core';
const [out, qs = ''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => console.log('console', m.text()));
await p.goto('http://127.0.0.1:5288/style.html?' + qs); await p.waitForFunction(() => window.__ready, null, { timeout: 240000 });
await p.screenshot({ path: out }); await b.close(); console.log('saved', out);
