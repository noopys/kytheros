import { chromium } from 'playwright-core'; import fs from 'node:fs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [to, lite] of [[0,0],[3,0],[1e12,0],[673,1],[1,1]]) {
  const p = await b.newPage({ viewport: { width: 390, height: 420 }, deviceScaleFactor: 1 }); const errs=[];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto(`http://127.0.0.1:5299/dev/louvre.html?to=${to}&lite=${lite}`); await p.waitForFunction(() => window.__ready, null, {timeout:120000});
  const r = await p.evaluate(() => [0, 0.5, 1.7, 3.0, 3.49].map(t => window.shot(t).count)); // seek order incl. backwards
  const r2 = await p.evaluate(() => { const a = window.shot(3.2).count; window.sc.dispose(); return a; });
  console.log(to, lite, JSON.stringify(r), r2, errs.join('|') || 'no errors'); await p.close(); }
await b.close();
