import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs';
const URL_ = process.argv[2], PROFILE = process.argv[3] || 'desktop', GUESS = [5, 300, 150, 60, 80, 400];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext(PROFILE === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 900 } });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 120)); });
await p.addInitScript(() => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); document.addEventListener('submit', () => { window.__sub = performance.now(); }, true); });
await p.goto(URL_, { waitUntil: 'networkidle' });
for (let i = 0; i < 6; i++) {
  await p.waitForSelector('#gin', { timeout: 20000 }); const qt = (await p.textContent('.qtext')).slice(0, 40);
  await p.waitForTimeout(2500); await p.fill('#gin', String(GUESS[i])); await p.waitForTimeout(Number(process.env.TW || 0));
  await p.evaluate(() => performance.clearMarks()); await p.click('#gobtn');
  const kyi = await p.waitForSelector('.kyi', { timeout: 20000 }).then(() => true).catch(() => false);
  const badge = kyi ? await p.waitForSelector('.kyi-badge', { timeout: 15000 }).then(() => true).catch(() => false) : false;
  await p.waitForSelector('#next', { timeout: 30000 });
  const t = await p.evaluate(() => { const g = performance.getEntriesByName('ky:paint')[0]?.startTime; return g ? Math.round(g - window.__sub) : null; });
  console.log(`Q${i + 1} "${qt}" anim=${kyi} badge=${badge} submit->first frame ${t} ms`);
  if (i < 5) await p.click('#next');
}
console.log('errors:', errs.length, errs.slice(0, 3));
await b.close();
