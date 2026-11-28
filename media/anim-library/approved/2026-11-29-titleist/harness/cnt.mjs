import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://127.0.0.1:5713/.review/h/index.html?scene=n29-titleist&to=1');
await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
const res = await p.evaluate(async () => { const mod = await import('/src/anim/n29-titleist.js'); const out = [];
  for (const lite of [false, true]) for (const g of [0, 1, 2, 3, 7, 24, 25, 100, 299, 388, 439, 440, 441, 1000, 12345, 1e6, 999999999999999]) {
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 340; const t0 = performance.now();
    const sc = mod.createScene({ canvas: cv, W: 300, H: 340, from: 0, to: g, lite }); const bt = performance.now() - t0;
    let prev = -1, mono = true, last; for (let t = 0; t <= sc.D + 1e-9; t += 1 / 60) { const s = sc.update(t); if (s.count < prev) mono = false; prev = s.count; last = s.count; }
    sc.render(); sc.dispose(); out.push(`${lite ? 'lite' : 'full'} ${g}: last=${last} ${last === g ? 'OK' : 'BAD'} mono=${mono} build=${bt.toFixed(0)}ms D=${sc.D}`); }
  return out; });
console.log(res.join('\n')); console.log('errors', errs); await b.close();
