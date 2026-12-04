import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [to, lite] of [[1000000000000,0],[3,1],[0,0],[1,1]]) {
  const p = await b.newPage({ viewport: { width: 440, height: 380 }, deviceScaleFactor: 1 }); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:5691/.review/h/index.html?scene=d02-xmastrees&w=880&h=760&to=${to}${lite ? '&lite=1' : ''}`); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const c = []; for (const t of [0, 0.5, 1.2, 2.0, 2.6, 3.3, 3.5]) c.push(await p.evaluate((t) => window.renderAt(t), t));
  const shot = `/tmp/gb-edge-${to}.png`; await p.evaluate((t) => window.renderAt(t), 2.8); await p.locator('#wrap').screenshot({ path: shot });
  console.log('to', to, 'lite', lite, 'counts', c.join(','), 'errs', errs.join('|') || 'none'); await p.close();
}
await b.close();
