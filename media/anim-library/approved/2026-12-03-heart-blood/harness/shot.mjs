import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs'; import fs from 'node:fs'; import { execSync } from 'node:child_process';
const [out, to, ts, lite] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 400, height: 430 }, deviceScaleFactor: 2 }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://localhost:5741/.review/h.html?to=${to}${lite ? '&lite=1' : ''}`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 });
const times = ts.split(',').map(Number); fs.mkdirSync(out + '-f', { recursive: true }); const cs = [];
for (let i = 0; i < times.length; i++) { cs.push(await p.evaluate(t => window.renderAt(t), times[i])); await p.locator('#c').screenshot({ path: `${out}-f/${i}.png` }); }
await b.close(); const n = times.length, cols = Math.min(n, 4);
execSync(`ffmpeg -y -loglevel error -i ${out}-f/%d.png -start_number 0 -vf "scale=390:420,tile=${cols}x${Math.ceil(n / cols)}" -frames:v 1 ${out}.png`);
console.log('counts', cs.join(','), errs.slice(0, 4));
