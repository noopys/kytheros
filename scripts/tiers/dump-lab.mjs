// node scripts/tiers/dump-lab.mjs <url> <outdir>: saves each baked emblem PNG from the lab page (window.__out)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [url, dir] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', e => console.log('pageerror', e.message));
await p.goto(url); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
const out = await p.evaluate(() => window.__out);
for (const [k, v] of Object.entries(out)) fs.writeFileSync(`${dir}/${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
console.log(Object.keys(out).join(' ')); await b.close();
