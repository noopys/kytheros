import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.goto('http://127.0.0.1:5747/.review/h/index.html?scene=n29-daftpunk&to=1'); await p.waitForFunction(() => window.ready);
for (const sc of (process.argv[2] || 'n29-daftpunk,n28-hummingbird,n28-erastour').split(',')) for (const lite of [true, false]) {
  const r = await p.evaluate(async ([sc, lite]) => { const mod = await import('/src/anim/' + sc + '.js'); const cv = document.createElement('canvas'); cv.width = 740; cv.height = 840;
    const s = mod.createScene({ canvas: cv, W: 740, H: 840, from: 0, to: 57, lite }); s.update(0); s.render(); const gl = cv.getContext('webgl2'); const px = new Uint8Array(4);
    const t0 = performance.now(); for (let i = 0; i < 12; i++) { s.update(i * 0.25); s.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } const ms = (performance.now() - t0) / 12; s.dispose(); return ms.toFixed(0); }, [sc, lite]);
  console.log(sc, lite ? 'lite' : 'full', r, 'ms/frame'); }
await b.close();
