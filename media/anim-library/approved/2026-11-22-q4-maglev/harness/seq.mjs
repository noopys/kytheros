import { chromium } from 'playwright-core'; import fs from 'fs';
const [dir, to = '450', fps = '10', extra = ''] = process.argv.slice(2); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 360, height: 412 }, deviceScaleFactor: 1 });
p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto(`http://127.0.0.1:5422/n22q4.html?t=0&to=${to}${extra}`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
const n = Math.round(3.6 * Number(fps)); const log = [];
for (let i = 0; i <= n; i++) { const t = i / Number(fps); const s = await p.evaluate((t) => window.__set(t), t); log.push(`${t.toFixed(2)} ${s.count}`); await p.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.png` }); }
fs.writeFileSync(`${dir}/log.txt`, log.join('\n')); await b.close(); console.log(log.join(' | '));
