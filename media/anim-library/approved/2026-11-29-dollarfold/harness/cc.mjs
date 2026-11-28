import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage(); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await p.goto('http://127.0.0.1:5729/.review/h/cc.html'); await p.waitForFunction(() => window.ready, null, { timeout: 600000 }); console.log((await p.evaluate(() => window.out)).join('\n')); console.log('errors', errs); await b.close();
