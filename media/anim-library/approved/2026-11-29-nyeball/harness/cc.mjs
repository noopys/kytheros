import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:5661/.review/h/index.html?scene=n29-nyeball&to=1'); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
const res = await p.evaluate(async () => { const mod = await import('/src/anim/n29-nyeball.js'); const out = [];
  for (const lite of [false, true]) for (const to of [0, 1, 2, 3, 7, 12, 89, 90, 91, 400, 519, 520, 759, 760, 761, 3200, 5279, 5280, 5281, 9999, 1e6, 1e9, 999999999999999]) {
    const cv = document.createElement('canvas'); cv.width = 370; cv.height = 420; const t0 = performance.now();
    const sc = mod.createScene({ canvas: cv, W: 370, H: 420, from: 0, to, lite }); const build = performance.now() - t0;
    let prev = -1, mono = true, last, nan = false; for (let t = 0; t <= sc.D + 1e-9; t += 1 / 60) { const s = sc.update(t); if (!Number.isFinite(s.count)) nan = true; if (s.count < prev) mono = false; prev = s.count; last = s.count; }
    const s = sc.update(sc.D); sc.render(); sc.dispose();
    out.push(`${lite ? 'lite' : 'full'} ${to}: last=${last} ${last === to ? 'OK' : 'BAD'} mono=${mono} nan=${nan} D=${sc.D} fadeOutEnd=${s.fadeOut} build=${build.toFixed(0)}ms`); }
  return out; });
console.log(res.join('\n')); console.log('errors', errs.length, errs.slice(0, 3).join(' | ')); await b.close();
