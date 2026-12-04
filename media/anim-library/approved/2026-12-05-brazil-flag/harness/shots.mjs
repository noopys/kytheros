// node shots.mjs <scene> <to> <out-prefix> [times csv | "video"] [lite]
import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
import fs from 'node:fs'; import { execSync } from 'node:child_process';
const [scene, to, out, ts = '0.3,0.8,1.4,2.0,2.6,3.0', lite] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 400, height: 440 }, deviceScaleFactor: Number(process.env.DPR||2) }); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${process.env.PORT || 5661}/.review/h/${process.env.PAGE || 'index'}.html?scene=${scene}&to=${to}${lite ? '&lite=1' : ''}`); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
await p.evaluate(() => document.fonts.ready);
const D = await p.evaluate(() => window.D);
const times = ts === 'video' ? Array.from({ length: Math.ceil(D * 24) + 1 }, (_, i) => i / 24) : ts.split(',').map(Number);
const dir = out + '-frames'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const counts = [];
let nf = 0;
for (let i = 0; i < times.length; i++) { const c = await p.evaluate((t) => window.renderAt(t), times[i]); if (ts === 'video' && await p.evaluate(() => window.lastFade > 0)) break; counts.push(c); await p.locator('#wrap').screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png` }); nf = i + 1; }
// video: the game hands over to the stack after the fade, so the review cut ends on a 0.75 s hold of the final frame instead of the fade-to-void
if (ts === 'video') for (let k = 0; k < 18; k++) fs.copyFileSync(`${dir}/${String(nf - 1).padStart(4, '0')}.png`, `${dir}/${String(nf + k).padStart(4, '0')}.png`);
await b.close();
if (ts === 'video') execSync(`ffmpeg -y -loglevel error -framerate 24 -i ${dir}/%04d.png -pix_fmt yuv420p -vf scale=740:840 ${out}.mp4`);
else { const n = times.length, cols = Math.min(n, 3); execSync(`ffmpeg -y -loglevel error -i ${dir}/%04d.png -vf "scale=370:420,tile=${cols}x${Math.ceil(n / cols)}" -frames:v 1 ${out}.png`); }
console.log('D', D, 'counts', counts.join(','), errs.length ? 'ERRORS: ' + errs.slice(0, 5).join(' | ') : 'no errors');
