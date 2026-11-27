// Renders the question + results screens for each font option (preview build only: ?font=a|b).
// Usage: BASE=http://127.0.0.1:8787 node tests/font-shots.mjs [a b current]
import { chromium, devices } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const OUT = process.env.OUT || 'marketing';
const opts = process.argv.slice(2).length ? process.argv.slice(2) : ['a', 'b'];
const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
const day = Number(process.env.DAY || 1);
const ans = []; for (let i = 0; i < 6; i++) ans.push((await post('/api/guess', { day, i, guess: 0 })).answer);
const guesses = ans.map((a, i) => i === 4 ? a + Math.max(1, Math.round(a * 0.1)) : Math.max(1, Math.floor(a * [0.91, 0.82, 0.67, 1, 0, 0.72][i])));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--font-render-hinting=none'] });
for (const o of opts) {
  const name = o === 'current' ? 'font-current' : `font-option-${o}`;
  const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, timezoneId: 'America/Los_Angeles', permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  await p.goto(`${BASE}/?font=${o}&ref=e2etest`, { waitUntil: 'networkidle' }); await p.click('#helpdlg .go');
  for (let i = 0; i < 6; i++) {
    await p.waitForSelector('#gin');
    if (i === 3) { await p.fill('#gin', '3'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/${name}-question.png` }); }
    await p.fill('#gin', String(guesses[i])); await p.click('#gobtn'); await p.waitForSelector('.reveal'); await p.waitForTimeout(900); await p.click('#next');
  }
  await p.waitForSelector('.curve', { timeout: 15000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const c = document.querySelector('#card'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 150); });
  await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/${name}-results.png` });
  await p.click('#share'); console.log(o, JSON.stringify(await p.evaluate(() => navigator.clipboard.readText())));
  await ctx.close();
}
await b.close();
