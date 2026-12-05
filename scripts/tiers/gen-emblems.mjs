// Prerender the tier emblems to src/tiers/<tier>.png (popup, ~120 css px wide at 3x) and <tier>-sm.png (rows and chips).
// Usage: node_modules/.bin/vite --port 5299 &  then  node scripts/tiers/gen-emblems.mjs http://127.0.0.1:5299
// Art: scripts/tiers/tier-art.js; voxels + lighting: scripts/tiers/emblem-vox.js. Re-run after editing either.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import fs from 'node:fs';
const base = process.argv[2] || 'http://127.0.0.1:5299';
const OUT = new URL('../../src/tiers/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message));
for (const [suffix, px] of [['', 10], ['-sm', 4]]) {
  await p.goto(`${base}/scripts/tiers/lab.html?px=${px}`); await p.waitForFunction(() => window.__ready, null, { timeout: 120000 });
  const out = await p.evaluate(() => window.__out);
  for (const [k, v] of Object.entries(out)) {
    const file = `${OUT}${k}${suffix}.png`;
    await sharp(Buffer.from(v.split(',')[1], 'base64')).png({ palette: true, quality: 95, effort: 10, compressionLevel: 9 }).toFile(file);
    const m = await sharp(file).metadata();
    console.log(file.replace(OUT, 'src/tiers/'), `${m.width}x${m.height}`, fs.statSync(file).size, 'bytes');
  }
}
await b.close();
