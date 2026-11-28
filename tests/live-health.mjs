// Smoke check for a running Kytheros (live or local): API ok, today's puzzle loads (6 questions, no answers), homepage serves,
// and a real browser load of the game shows the first question with no page errors / console errors.
// Usage: BASE=https://kytheros.app node tests/live-health.mjs      exit 0 = healthy, 1 = not (prints each failed check)
import { chromium, devices } from 'playwright-core';
const BASE = (process.env.BASE || 'https://kytheros.app').replace(/\/$/, '');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const get = (p, o) => fetch(BASE + p + (p.includes('?') ? '&' : '?') + 'hc=' + Date.now(), { signal: AbortSignal.timeout(20000), ...o });
try {
  const h = await (await get('/api/health')).json();
  check(h.ok === true && h.days > 0, `/api/health ok (days=${h.days})`);
  const probe = await (await get('/api/puzzle?day=0')).json();
  const open = /open: (\d+)-(\d+)/.exec(probe.error || ''); const day = open ? Number(open[2]) : NaN;
  check(Number.isFinite(day), `today's puzzle day found (${day})`);
  const pz = await (await get(`/api/puzzle?day=${day}`)).json();
  const qs = pz.questions || pz.qs || [];
  check(Array.isArray(qs) && qs.length === 6, `puzzle #${day} has 6 questions`);
  check(!/"answer"\s*:/.test(JSON.stringify(pz)), 'puzzle payload carries no answers');
  const home = await get('/'); const html = await home.text();
  check(home.status === 200 && /<h1[^>]*>Kytheros<\/h1>/.test(html), 'homepage 200 with H1');
  for (const p of ['/about', '/how-to-play', '/sitemap.xml']) { const r = await get(p); check(r.status === 200, `${p} 200`); }
  const browser = await chromium.launch({ executablePath: CHROME });
  try {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Los_Angeles', locale: 'en-US' });
    const page = await ctx.newPage(); const errs = [], bad = [];
    page.on('pageerror', e => errs.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().slice(0, 160)); });
    page.on('response', r => { if (r.status() >= 500 && r.url().startsWith(BASE)) bad.push(r.status() + ' ' + r.url()); });
    await page.goto(BASE + '/?ref=autohealth&hc=' + Date.now(), { waitUntil: 'networkidle', timeout: 30000 });
    await page.waitForSelector('#gin, .res, .qhead', { timeout: 15000 }).then(() => check(true, 'game UI rendered (question or results)'), () => check(false, 'game UI did not render'));
    check(errs.length === 0, 'no page/console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
    check(bad.length === 0, 'no 5xx responses' + (bad.length ? ': ' + bad.join(' | ') : ''));
  } finally { await browser.close(); }
} catch (e) { check(false, 'exception: ' + e.message); }
console.log(fails ? `\n${fails} FAILED` : '\nHEALTHY'); process.exit(fails ? 1 : 0);
