// node harness/prev.mjs <guess> <out.png> [t csv] [lite] [w] [h]
import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs'; import fs from 'fs'; import { execSync } from 'child_process';
const [guess, out, ts = '0.3,0.9,1.5,2.2,2.8,3.05', lite, w = '362', h = '420'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 800, height: 900 } }); const errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${process.env.PORT || 5631}/harness/prev.html`); await p.waitForFunction(() => window.ready, null, { timeout: 90000 });
const r = await p.evaluate(([g, ts, lite, w, h]) => window.go(g, ts, lite, w, h), [Number(guess), ts.split(',').map(Number), !!lite, +w, +h]);
const dir = out + '-f'; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
r.out.forEach((o, i) => fs.writeFileSync(`${dir}/${String(i).padStart(3, '0')}.png`, Buffer.from(o.url.split(',')[1], 'base64')));
const n = r.out.length, cols = Math.min(n, 3);
if (n > 1) execSync(`ffmpeg -y -loglevel error -i ${dir}/%03d.png -vf "scale=${w}:${h},tile=${cols}x${Math.ceil(n / cols)}" -frames:v 1 ${out}`); else fs.copyFileSync(`${dir}/000.png`, out);
console.log('build', r.build.toFixed(0), 'D', r.D, 'counts', r.out.map((o) => o.count).join(','), errs.length ? 'ERRS ' + errs.slice(0, 4).join(' | ') : 'no errors');
await b.close();
