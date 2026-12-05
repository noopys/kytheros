// node scripts/tiers/shot-lab.mjs <url> <out.png>
import { chromium } from 'playwright-core';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
await p.screenshot({ path: out, fullPage: true }); await b.close();
