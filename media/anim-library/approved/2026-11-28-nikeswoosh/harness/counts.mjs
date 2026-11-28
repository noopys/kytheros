import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/error|warn/i.test(m.type())) errs.push(m.text()); });
await p.goto('http://127.0.0.1:5492/prev.html'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
const r = await p.evaluate(async () => { const mod = await import('/src/anim/n28-nikeswoosh.js'); const out = [];
  for (const g of [0, 1, 2, 3, 7, 22, 34, 36, 59, 60, 61, 100, 999, 12345, 1e6, 1e9, 999999999999999]) for (const lite of [false, true]) {
    const cv = document.createElement('canvas'); cv.width = 200; cv.height = 232; const t0 = performance.now(); const sc = mod.createScene({ canvas: cv, W: 200, H: 232, from: 0, to: g, lite }); const build = performance.now() - t0;
    let prev = -1, mono = true, last = null, landT = null; for (let t = 0; t <= sc.D + 1e-9; t += 1 / 60) { const s = sc.update(t); if (s.count < prev) mono = false; prev = s.count; if (landT == null && s.count === g) landT = t; last = s; }
    sc.render(); sc.dispose(); out.push({ g, lite, D: sc.D, last: last.count, ok: last.count === g, mono, landT: +landT.toFixed(2), build: Math.round(build) }); }
  return out; });
console.table(r); console.log('errors', errs); await b.close();
