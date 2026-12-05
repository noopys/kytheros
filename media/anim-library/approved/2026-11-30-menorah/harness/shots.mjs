import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const [to, out, ts = '0.4,0.9,1.4,2.0,2.6,3.0', lite] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 440, height: 400 }, deviceScaleFactor: 2 }); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
p.on('console', (m) => console.log('c:', m.text().slice(0,300))); p.on('pageerror',(e)=>{console.log('PE', e.message.slice(0,300)); process.exit(3);});
await p.goto(`http://localhost:${process.env.PORT || 5751}/.rv/p.html?to=${to}${lite ? '&lite=1' : ''}`); await p.waitForFunction(() => window.ready, null, { timeout: 400000 });
const D = await p.evaluate(() => window.D);
const times = ts === 'video' ? Array.from({ length: Math.round(D * 24) + 1 }, (_, i) => i / 24) : ts.split(',').map(Number);
const dir = out + '-frames'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); const counts = [];
for (let i = 0; i < times.length; i++) { counts.push(await p.evaluate((t) => window.renderAt(t), times[i])); await p.locator('#wrap').screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png` }); }
await b.close();
if (ts === 'video') execSync(`ffmpeg -y -loglevel error -framerate 24 -i ${dir}/%04d.png -pix_fmt yuv420p -vf scale=880:800 ${out}.mp4`);
else { const n = times.length, cols = Math.min(n, 3); execSync(`ffmpeg -y -loglevel error -i ${dir}/%04d.png -vf "scale=440:400,tile=${cols}x${Math.ceil(n / cols)}" -frames:v 1 ${out}.png`); }
console.log('D', D, 'counts', counts.join(','), errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'no errors');
