// still: node h/still.mjs out.png guess t [hq]
import { open } from './common.mjs';
const [out, guess = '60', t = '1.6', hq = '1'] = process.argv.slice(2);
const { b, p } = await open(); p.on('console', (m) => { if (/anim skipped/.test(m.text())) { console.log('SKIPPED'); process.exit(2); } });
await p.clock.install({ time: new Date('2026-11-22T10:00:00-08:00') });
await p.goto(`http://127.0.0.1:5322/?t=${t}${hq === '1' ? '&hq' : ''}`);
await p.waitForSelector('#gin'); await p.fill('#gin', '80'); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 20000 }); await p.waitForTimeout(800); await p.click('#next');
await p.waitForSelector('#gin'); await p.fill('#gin', guess); await p.waitForTimeout(200); await p.click('#gobtn');
await p.waitForFunction(() => window.__ready, null, { timeout: 60000 }); await p.waitForTimeout(400);
const ts = process.argv.slice(6); 
await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(200); await p.screenshot({ path: out });
for (const x of ts) { await p.evaluate((x) => window.__seek(Number(x)), x); await p.waitForTimeout(150); await p.screenshot({ path: out.replace('.png', `-t${x}.png`) }); }
await b.close(); console.log('saved', out);
