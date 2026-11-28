import { chromium } from 'playwright-core';
const [out, qs=''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 800, height: 500 } }); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('http://127.0.0.1:5331/head-test.html?' + qs); await p.waitForFunction(() => window.__ready, null, { timeout: 60000 });
await p.screenshot({ path: out }); await b.close();
