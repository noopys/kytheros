// Screenshots + layout checks for the stage-height (no empty gap) fix. Usage: BASE=... TAG=before|after PLAY=1 node tests/gapfix-shots.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import DAYS from '../worker/questions.json' with { type: 'json' };
const BASE = process.env.BASE || 'http://127.0.0.1:8797';
const TAG = process.env.TAG || 'after';
const PLAY = process.env.PLAY === '1';
const MODE = process.env.MODE || 'exact'; // exact = tallest tower; low = small blocks; mix
const OUT = 'shots/gapfix'; fs.mkdirSync(OUT, { recursive: true });
const sizes = [['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }], ['desktop', { viewport: { width: 1280, height: 800 } }], ['ipad', { viewport: { width: 788, height: 1024 } }]];
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
for (const [name, opts] of sizes) {
  console.log(`== ${name} ==`);
  const ctx = await browser.newContext({ ...opts, timezoneId: 'America/Los_Angeles' });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + '/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  if (await page.locator('#helpdlg[open]').count()) await page.click('#helpdlg .go');
  await page.waitForSelector('#gin'); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${TAG}-${name}-firstload.png` });
  const geo = () => page.evaluate(() => {
    const r = (s) => document.querySelector(s)?.getBoundingClientRect();
    const st = r('#stage'), cd = r('#card'), sub = r('#sub');
    const towerTop = Math.min(...[...document.querySelectorAll('#tower .block, #tower .qblock:not([hidden])')].map(e => e.getBoundingClientRect().top));
    const gin = r('#gin');
    return { stageH: Math.round(st.height), stageTop: Math.round(st.top), sub: Math.round(sub.bottom), cardTop: Math.round(cd.top), cardBottom: Math.round(cd.bottom), towerTop: Math.round(towerTop), gin: gin ? [Math.round(gin.top), Math.round(gin.bottom)] : null, vh: innerHeight, scrollY };
  });
  const g0 = await geo(); console.log('  first load', JSON.stringify(g0));
  check(g0.cardTop - g0.sub < 260, `card sits close under header (gap ${g0.cardTop - g0.sub}px)`);
  check(g0.gin && g0.gin[1] <= g0.vh, 'input visible on first load');
  if (!PLAY) { await ctx.close(); continue; }
  const day = await page.evaluate(() => Number(document.querySelector('#sub').textContent.match(/#(\d+)/)[1]));
  const qs = DAYS[(day - 1) % DAYS.length];
  for (let i = 0; i < 6; i++) {
    await page.waitForSelector('#gin');
    const gq = await geo(); check(gq.gin[0] >= 0 && gq.gin[1] <= gq.vh, `Q${i + 1} input visible ${JSON.stringify(gq.gin)} vh ${gq.vh}`);
    const a = qs[i].a; const g = MODE === 'low' ? Math.max(1, Math.floor(a / 3)) : MODE === 'mix' && i === 1 ? a + 1 : a;
    await page.fill('#gin', String(g)); await page.click('#gobtn');
    await page.waitForSelector('.reveal'); await page.waitForTimeout(1700);
    const gr = await geo(); console.log(`  after ${i + 1}`, JSON.stringify(gr));
    check(gr.towerTop >= gr.sub - 2, `after ${i + 1}: tower top ${gr.towerTop} below header ${gr.sub}`);
    check(gr.stageTop + gr.stageH <= gr.cardTop + 1, `after ${i + 1}: stage doesn't overlap card`);
    if (i === 2 || i === 5) { await page.screenshot({ path: `${OUT}/${TAG}-${name}-after${i + 1}.png` }); await page.screenshot({ path: `${OUT}/${TAG}-${name}-after${i + 1}-full.png`, fullPage: true }); }
    await page.click('#next');
  }
  await page.waitForSelector('.res', { timeout: 15000 }); await page.waitForTimeout(1500);
  const gf = await geo(); console.log('  results', JSON.stringify(gf));
  check(gf.towerTop >= gf.sub - 2, 'results: tower below header');
  await page.screenshot({ path: `${OUT}/${TAG}-${name}-results.png` });
  check(errs.length === 0, 'no page errors ' + errs.join('; '));
  await ctx.close();
}
await browser.close();
console.log(fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);
