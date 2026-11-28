import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://127.0.0.1:5747/.review/h/index.html?scene=n29-daftpunk&to=1'); await p.waitForFunction(() => window.ready);
const res = await p.evaluate(async () => { const mod = await import('/src/anim/n29-daftpunk.js'); const out = [];
  for (const lite of [false, true]) for (const to of [0,1,2,3,7,39,40,41,80,143,145,200,320,321,999,12345,1e6,1e9,999999999999999]) {
    const cv = document.createElement('canvas'); cv.width = 740; cv.height = 840; const t0 = performance.now();
    const sc = mod.createScene({ canvas: cv, W: 740, H: 840, from: 0, to, lite }); const build = Math.round(performance.now() - t0);
    let prev = -1, mono = true, last; for (let t = 0; t <= sc.D + 1e-9; t += 1/60) { const s = sc.update(t); if (s.count < prev) mono = false; prev = s.count; last = s.count; }
    const end = sc.update(sc.D).count; sc.dispose(); out.push(`${lite?'lite':'full'} to=${to} last=${last} end=${end} ok=${last===to&&end===to&&mono} build=${build}ms`); }
  return out; });
console.log(res.join('\n')); console.log('errors', errs.length, errs.slice(0,3).join(' | ')); await b.close();
