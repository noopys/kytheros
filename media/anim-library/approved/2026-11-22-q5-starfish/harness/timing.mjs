import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto('http://127.0.0.1:5425/');
for (const g of [6, 40]) for (const lite of [true, false]) {
const r = await p.evaluate(async ([g, lite]) => { const m = await import('/src/anim/q5-starfish.js'); const cv = document.createElement('canvas'); cv.width = 780; cv.height = 838;
  const t0 = performance.now(); const sc = m.createScene({ canvas: cv, W: 780, H: 838, from: 0, to: g, lite }); const t1 = performance.now(); sc.update(1); sc.render(); const t2 = performance.now();
  let u = 0; for (let i = 0; i < 10; i++) { const a = performance.now(); sc.update(1 + i * 0.03); u += performance.now() - a; } sc.dispose(); return [t1 - t0, t2 - t1, u / 10].map(x => x.toFixed(1)); }, [g, lite]);
console.log('guess', g, 'lite', lite, 'create/firstRender/update ms', r.join(' / ')); }
await b.close();
