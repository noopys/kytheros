// Voxel tower check: a full mocked day (exact / under / over guesses, crumble, Q3 ship animation, results, share) on
// mobile 390x844 and desktop, plus the no-WebGL fallback. /api is mocked in the browser, so nothing is written anywhere.
// Usage: BASE=http://127.0.0.1:4173 node tests/stack.mjs   (LIVE=1 BASE=https://kytheros.app for prod: real /api/puzzle only)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const DAYN = Number(process.env.DAY || 12), DATE = process.env.DATE || '2026-11-21';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/stack'; fs.mkdirSync(OUT, { recursive: true });
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAYN - 1];
const GUESSES = (process.env.GUESSES || '10,5,12,100,20,20').split(',').map(Number);   // exact, under, under (ship), over, exact, under
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];

async function day(label, ctxOpts, { webgl = true, shots = true } = {}) {
  console.log(`\n== ${label} ==`);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: webgl ? GL : ['--disable-webgl', '--disable-3d-apis'] });
  const ctx = await browser.newContext({ ...ctxOpts, timezoneId: 'America/Los_Angeles', permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.addInitScript(() => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle' && process.env.LIVE) return r.continue();
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAYN, date: DATE, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = bank[i].a; const over = guess > a;
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: bank[i].fact } }); }
    if (u.pathname === '/api/score' || u.pathname === '/api/today') return r.fulfill({ json: { ok: true, total: 30, average: 400, avg: 400, counts: [{ score: 220, n: 4 }, { score: 380, n: 9 }, { score: 450, n: 12 }, { score: 610, n: 5 }], place: 4, lower: 20, betterThan: 66, enough: true } });
    if (u.pathname === '/api/share') return r.fulfill({ json: { url: 'https://kytheros.app/s/TEST22' } });
    return r.fulfill({ json: { ok: true } }); });
  const t0 = Date.now(); await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  if (webgl) {
    const ok = await p.waitForFunction(() => document.querySelector('.tower.vx-tower') && document.querySelectorAll('.vx').length >= 2, null, { timeout: 10000 }).then(() => true).catch(() => false);
    check(ok, `voxel tower ready (plinth + ? block) ${((Date.now() - t0) / 1000).toFixed(1)} s after navigation`);
  } else {
    await p.waitForTimeout(1500);
    check(await p.locator('.vx').count() === 0 && await p.locator('.plinth canvas').isVisible(), 'no WebGL: pixel-art tower stays, nothing voxel');
  }
  if (shots) await p.screenshot({ path: `${OUT}/${label}-1-empty.png` });
  let total = 0;
  for (let i = 0; i < 6; i++) {
    await p.waitForSelector('#gin'); const g = GUESSES[i], a = bank[i].a;
    await p.fill('#gin', String(g)); await p.click('#gobtn');
    if (g > a && shots) { await p.waitForSelector('.block.vx-crumble', { timeout: 8000 }); await p.waitForTimeout(700); await p.screenshot({ path: `${OUT}/${label}-crumble.png` }); }
    await p.waitForSelector('.reveal', { timeout: 15000 });
    const exp = g > a ? 0 : g === a ? 150 : Math.round(100 * g / a); total += exp;
    const you = await p.textContent('.you');
    check(g > a ? you.includes('over') : you.includes('+' + exp), `Q${i + 1}: ${g} vs ${a} -> ${exp}`);
    await p.waitForTimeout(1300);
    if (webgl) { const n = await p.evaluate(() => [...document.querySelectorAll('#tower > .block')].map((b) => !!b.querySelector('canvas.vx')));
      check(n.length === i + 1 - GUESSES.slice(0, i + 1).filter((x, k) => x > bank[k].a).length && n.every(Boolean), `Q${i + 1}: every stacked block is voxel (${n.length})`); }
    const lbl = await p.evaluate(() => [...document.querySelectorAll('#tower .lbl')].map((l) => l.textContent));
    if (i === 5) check(lbl.join(',') === GUESSES.map((x, k) => x > bank[k].a ? null : '+' + (x === bank[k].a ? 150 : Math.round(100 * x / bank[k].a))).filter(Boolean).join(','), `score badges ${lbl.join(' ')}`);
    if (i === 2 && shots) await p.screenshot({ path: `${OUT}/${label}-2-midday.png` });
    if (i === 0) check(await p.locator('.dashsign').first().isVisible().catch(() => false), 'Daily Dash card visible');
    await p.click('#next');
  }
  await p.waitForFunction(() => /Better than|first players|average is/.test(document.querySelector('.place')?.textContent || ''), null, { timeout: 15000 }).catch(async (e) => { await p.screenshot({ path: '/tmp/stack-fail.png' }); console.log('place:', await p.evaluate(() => document.querySelector('.place')?.textContent), errs); throw e; });
  await p.waitForTimeout(1200);
  check(Number(await p.textContent('#bigt')) === total, `results total ${total}`);
  check(await p.locator('.overtag').count() === 1 && await p.locator('.rubble').count() === 1, 'one over tag + rubble');
  if (shots) { await p.evaluate(() => window.scrollTo(0, 0)); await p.screenshot({ path: `${OUT}/${label}-3-full.png` }); await p.screenshot({ path: `${OUT}/${label}-4-results-full.png`, fullPage: true }); }
  const shareBtn = p.locator('#share'); if (await shareBtn.count()) { await shareBtn.click(); await p.waitForTimeout(800);
    const txt = await p.evaluate(() => navigator.clipboard.readText()).catch(() => '');
    check(/^KYTHEROS #\d+\n.+\nTotal \d+\/900\n\S+$/.test(txt), 'share text format unchanged: ' + JSON.stringify(txt)); }
  // reload restores the finished tower (voxel)
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(webgl ? 2500 : 800);
  const blocks = await p.locator('#tower > .block').count(), vx = await p.locator('#tower > .block canvas.vx').count();
  check(blocks === 5 && (webgl ? vx === 5 : vx === 0), `reload restores tower (${blocks} blocks, ${vx} voxel)`);
  if (shots && webgl) await p.screenshot({ path: `${OUT}/${label}-5-reload.png` });
  if (webgl) console.log('       bake stats', JSON.stringify(await p.evaluate(() => window.__vxStats)));
  check(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close();
}
await day('mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
if (!process.env.QUICK) {
  await day('desktop', { viewport: { width: 1280, height: 900 } });
  await day('nowebgl', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, { webgl: false, shots: false });
}
console.log(fails ? `\n${fails} FAIL` : '\nall ok'); process.exit(fails ? 1 : 0);
