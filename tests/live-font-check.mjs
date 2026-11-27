// Read-only live check: plays day 1 at 390px, but /api/score is intercepted and answered from GET /api/today, so no row is written.
import { chromium, devices } from 'playwright-core';
const BASE = process.env.BASE || 'https://kytheros.madeofgame.workers.dev';
const OUT = process.env.OUT || 'marketing';
const day = 1;
const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
const ans = []; for (let i = 0; i < 6; i++) ans.push((await post('/api/guess', { day, i, guess: 0 })).answer);
const guesses = ans.map((a, i) => i === 4 ? a + Math.max(1, Math.round(a * 0.1)) : Math.max(1, Math.floor(a * [0.91, 0.82, 0.67, 1, 0, 0.72][i])));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--font-render-hinting=none'] });
const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: 390, height: 844 }, timezoneId: 'America/Los_Angeles', permissions: ['clipboard-read', 'clipboard-write'] });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
let wrote = 0;
await p.route('**/api/score', async (route) => {
  const g = route.request().postDataJSON().guesses; let s = 0;
  for (let i = 0; i < 6; i++) s += g[i] > ans[i] ? 0 : g[i] === ans[i] ? 150 : Math.round(100 * g[i] / ans[i]);
  const r = await (await fetch(`${BASE}/api/today?day=${day}&score=${s}`)).json();
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r) });
});
p.on('request', r => { if (r.url().includes('/api/score') && r.method() === 'POST') wrote++; });
const overflow = () => p.evaluate(() => { const w = document.documentElement.clientWidth; const bad = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1); }).map(e => e.tagName + '.' + e.className).slice(0, 5); return { sw: document.documentElement.scrollWidth, w, bad }; });
await p.goto(`${BASE}/`, { waitUntil: 'networkidle' }); await p.click('#helpdlg .go');
console.log('html class:', await p.evaluate(() => document.documentElement.className), '| body font:', await p.evaluate(() => getComputedStyle(document.body).fontFamily), '| btn font:', await p.evaluate(() => getComputedStyle(document.querySelector('#gobtn')).fontFamily));
console.log('fonts loaded:', await p.evaluate(async () => { await document.fonts.ready; return ['VT323', 'Silkscreen', 'Press Start 2P'].map(f => f + '=' + document.fonts.check(`16px "${f}"`)); }));
for (let i = 0; i < 6; i++) {
  await p.waitForSelector('#gin');
  if (i === 3) { await p.fill('#gin', '3'); await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(300); await p.screenshot({ path: `${OUT}/live-font-a-question.png` }); console.log('question overflow:', JSON.stringify(await overflow())); }
  await p.fill('#gin', String(guesses[i])); await p.click('#gobtn'); await p.waitForSelector('.reveal'); await p.waitForTimeout(900);
  if (i === 0) console.log('reveal overflow:', JSON.stringify(await overflow()));
  await p.click('#next');
}
await p.waitForSelector('.curve', { timeout: 15000 }); await p.waitForTimeout(1200);
await p.evaluate(() => { const c = document.querySelector('#card'); window.scrollTo(0, c.getBoundingClientRect().top + scrollY - 150); });
await p.waitForTimeout(400); await p.screenshot({ path: `${OUT}/live-font-a.png` });
await p.screenshot({ path: `${OUT}/live-font-a-results-full.png`, fullPage: true });
console.log('results overflow:', JSON.stringify(await overflow()), '| cmp:', (await p.textContent('.cmp')).trim());
await p.click('#share'); console.log('share:', JSON.stringify(await p.evaluate(() => navigator.clipboard.readText())));
console.log('score POSTs (all intercepted):', wrote, '| page errors:', errs);
await b.close();
