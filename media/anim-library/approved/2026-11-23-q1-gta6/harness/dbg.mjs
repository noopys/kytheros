import { chromium } from 'playwright-core';
const [out, w, yaw = '0'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 800 } }); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto(`http://localhost:5731/dbg.html?w=${w}&yaw=${yaw}`); await p.waitForFunction(() => window.__done); await p.screenshot({ path: out }); await b.close();
