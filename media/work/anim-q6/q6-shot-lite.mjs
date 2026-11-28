// Q6 worker: renders the scene alone at several times. node q6-shot.mjs <outprefix> <guess> t1 t2 ...
import { chromium } from 'playwright-core';
const [pre, g, ...ts] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 420 } }); await p.addInitScript({ path: '/workspace/anim-q6/q6-preserve.js' });
p.on('pageerror', e => console.log('pageerror', e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log('console', m.text()); });
await p.goto(`http://127.0.0.1:5306/q6-test.html?g=${g}&t=0&lite=1`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
for (const t of ts) { const s = await p.evaluate((t) => window.__shot(Number(t)), t); await p.screenshot({ path: `${pre}-${t}.png` }); console.log(t, JSON.stringify(s)); }
await b.close();
