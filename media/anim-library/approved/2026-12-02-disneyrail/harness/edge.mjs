import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 400, height: 440 } }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
await p.goto('http://127.0.0.1:5661/.review/h/index.html?scene=d02-disneyrail&to=1'); await p.waitForFunction(() => window.ready);
const r = await p.evaluate(async () => { const m = await import('/src/anim/d02-disneyrail.js'); const out = [];
  for (const lite of [false, true]) for (const to of [0, 1, 3, 16, 9999, 1e6, 1e15, 7e18]) { const c = document.createElement('canvas'); c.width = 390; c.height = 420; const s = m.createScene({ canvas: c, W: 390, H: 420, from: 0, to, lite }); let prev = -1, ok = true, last;
    for (let t = 0; t < s.D; t += 0.05) { const r = s.update(t); if (r.count < prev) ok = false; prev = r.count; last = r.count; } const e = s.update(s.D - 0.001); s.render(); out.push([lite, to, ok, e.count === to, s.D]); s.dispose(); } return out; });
console.log(JSON.stringify(r)); console.log(errs.length ? errs : 'no errors'); await b.close();
