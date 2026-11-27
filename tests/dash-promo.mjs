// Main-game results screen: the Daily Dash sign-up card is no longer shown on the finish screen
// (it remains on /dash results). Plays today's tower with /api/guess (read-only) and MOCKS every
// write (/api/score, /api/share, /api/dash/*), so LIVE runs write nothing.
// Usage: BASE=https://kytheros.app node tests/dash-promo.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8787', OUT = process.env.OUT || '/workspace/kytheros-anim-library/dash'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const writes = [];
async function play(store, label) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce', timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle' || u.pathname === '/api/guess') return r.continue();
    if (u.pathname === '/api/dash/enroll') { const j = JSON.parse(r.request().postData()); writes.push(j); return r.fulfill({ json: { ok: true, last4: j.phone.replace(/\D/g, '').slice(-4), name: j.name, token: 'P'.repeat(24) } }); }
    if (u.pathname === '/api/score') return r.fulfill({ json: { ok: true, total: 42, better: 30, counts: null } });
    if (u.pathname === '/api/share') return r.fulfill({ json: { code: 'MOCK22' } });
    return r.fulfill({ json: {} }); });
  await p.addInitScript((s) => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { seenHelp: 1, playerId: 'promotest-' + Math.random().toString(36).slice(2, 12) + '0000', ...store });
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  for (let i = 0; i < 6; i++) { await p.waitForSelector('#gin'); await p.fill('#gin', '1'); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 15000 }); await p.click('#next'); }
  await p.waitForSelector('.res', { timeout: 15000 }); await p.waitForTimeout(600);
  return { p, ctx, errs };
}
console.log('== not enrolled ==');
{ const { p, ctx, errs } = await play({}, 'new');
  ok(!(await p.locator('.res .dashpromo').count()), 'Daily Dash sign-up is not on the finish screen');
  ok(await p.locator('#share').isVisible() && await p.locator('#cd').count() === 1, 'share button and countdown remain');
  await p.screenshot({ path: `${OUT}/main-results-no-promo.png`, fullPage: true });
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await ctx.close(); }
console.log('== already enrolled ==');
{ const { p, ctx, errs } = await play({ dash: { token: 'E'.repeat(24), name: 'Ed', last4: '0101', tries: {} } }, 'enrolled');
  ok(!(await p.locator('.res .dashpromo').count()), 'no sign-up for an enrolled device either');
  ok(errs.length === 0, 'no page errors ' + errs.join(' | '));
  await ctx.close(); }
await b.close(); console.log(fails ? `${fails} FAIL` : 'all ok'); process.exit(fails ? 1 : 0);
