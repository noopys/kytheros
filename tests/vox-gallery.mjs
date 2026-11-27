// Screenshot the voxel piece gallery: node tests/vox-gallery.mjs "http://127.0.0.1:5299/tests/vox-gallery.html?icons=ship,food&pts=60" out.png [w] [h]  (vite dev server)
import { chromium } from 'playwright-core';
const [url, out, w = 1300, h = 900] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => console.log('console', m.type(), m.text()));
await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
console.log('bake ms', await p.evaluate(() => window.__bakeMs));
await p.screenshot({ path: out, fullPage: true }); await b.close();
