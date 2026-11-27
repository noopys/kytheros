// /dash UI: late answers (right / wrong) after the gold is taken, personal links (/d/<token>) vs plain /dash sign-up+play,
// and the enrolled-number guard. LOCAL wrangler dev only by default (BASE=http://localhost:8787); enrolls fake 555-01xx numbers there.
// LIVE=1 BASE=https://kytheros.app mocks every /api/dash* call in the browser instead (writes nothing to production).
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8787', LIVE = !!process.env.LIVE;
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/dash'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const api = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'dashtest-ui-' + Math.random() }, body: JSON.stringify(b) }).then(r => r.json());
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const ANS = 389;
async function page(store, { mock, path = '/dash' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript((s) => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { seenHelp: 1, playerId: 'dashtest-ui-' + Math.random().toString(36).slice(2, 12) + '000000', ...store });
  if (mock) await p.route(/\/api\/dash/, mock);
  await p.goto(BASE + path, { waitUntil: 'networkidle' });
  return { p, ctx, errs };
}
const won = { state: 'won', id: 1, date: '2026-11-21', question: 'The living-presidents club is down to five, and it\'s not getting any younger. Add up their ages today, in years. What\'s the total?', unit: 'years', released_at: Date.now() - 600000, answer: ANS, source: 'https://www.doadb.com/presidents.htm', winner: { name: 'Racer A', elapsed: '2m 4s', elapsed_ms: 124000 } };
const mockFor = (late) => async (r) => { const u = new URL(r.request().url());
  if (u.pathname === '/api/dash') return r.fulfill({ json: { state: 'open', id: won.id, date: won.date, question: won.question, unit: won.unit, released_at: won.released_at } });
  if (u.pathname === '/api/dash/me') return r.fulfill({ json: { name: 'Late Lou', last4: '0142' } });
  if (u.pathname === '/api/dash/answer') { const b = JSON.parse(r.request().postData());
    if (b.phone && b.phone.replace(/\D/g, '').slice(-10) === P3) return r.fulfill({ status: 409, json: { result: 'use_link', field: 'phone', error: "That number is already enrolled. Open your personal Daily Dash link (it's in your texts) to play." } });
    return r.fulfill({ json: { result: 'late', correct: b.answer === ANS, answer: ANS, source: won.source, winner: { name: 'Racer A', elapsed: '2m 4s' }, ...(b.phone ? { token: 'T'.repeat(24), name: b.name, last4: '0000' } : {}) } }); }
  if (u.pathname === '/api/dash/invite') return r.fulfill({ json: { ok: true } });
  if (u.pathname === '/api/dash/enroll') { const b = JSON.parse(r.request().postData()); return r.fulfill({ json: { ok: true, last4: '0000', name: b.name } }); }
  return r.fulfill({ status: 204, body: '' }); };

const R = 10 + Math.floor(Math.random() * 80), P1 = '20255501' + R, P2 = '2025550' + (100 + R + 1 > 199 ? 101 : 100 + R + 1), P3 = '2025550100';
// P1 enrolled -> plays from their personal link; P2 is a brand-new visitor typing phone + name on plain /dash.
let T1 = 'L'.repeat(24);
if (!LIVE) { T1 = (await api('/api/dash/enroll', { phone: P1, name: 'Late Lou', consent: true })).token; await api('/api/dash/enroll', { phone: P3, name: 'Enrolled Ed', consent: true }); }
const sfx = LIVE ? '-live' : '';
for (const [label, guess, right, viaLink] of [['late-right', ANS, true, true], ['late-wrong', 12, false, false]]) {
  console.log(`\n== ${label} (${viaLink ? 'personal link' : 'plain /dash, new visitor'}) ==`);
  const { p, ctx, errs } = await page({}, { mock: LIVE ? mockFor() : null, path: viaLink ? '/d/' + T1 : '/dash' });
  if (viaLink) {
    ok(new URL(p.url()).pathname === '/dash', 'personal link tidies the URL to /dash');
    ok(/Answering as Late Lou/.test(await p.textContent('#gform')) && !(await p.locator('#dash-tel').count()), 'personal link: identified, no phone field');
  } else {
    ok(await p.locator('#dash-tel').isVisible() && await p.locator('#dash-nm').isVisible() && /Playing enrolls you/.test(await p.textContent('.dashlegal')), 'plain /dash: phone + name + consent line');
    await p.screenshot({ path: `${OUT}/plain-dash-form${sfx}.png` });
    await p.fill('#dash-tel', P2); await p.fill('#dash-nm', 'Wrong Wes');
  }
  const pre = await p.textContent('#card');
  ok(!/taken|won by|Racer A/i.test(pre) && !/taken/i.test(await p.textContent('#sub')), 'no spoiler before answering (no "gold is taken" / winner)');
  ok(!(await p.locator('#dash-show').count()), 'no "just show me the answer" link');
  ok(!(await p.locator('.reveal').count()), 'answer not shown before answering');
  ok(/GO FOR GOLD/.test(await p.textContent('#gobtn')), 'button: GO FOR GOLD (same as an unwon dash)');
  await p.fill('#gin', String(guess)); await p.click('#gobtn');
  await p.waitForSelector('.dashlate', { timeout: 5000 });
  const t = await p.textContent('.dashlate');
  ok(right ? /You got it right!/.test(t) : /Not quite\./.test(t), `result: ${t.trim()}`);
  ok(/You didn't win, you were beaten by Racer [A-Z0-9]+\./.test(t), 'says "You didn\'t win, you were beaten by <winner>."');
  ok(await p.locator('.reveal .ans b').textContent() === String(ANS), 'answer revealed after the attempt');
  ok(await p.locator('.verdict').isVisible() && !(await p.locator('.dashmore').getAttribute('open')), 'decluttered: verdict up top, details tucked away');
  if (!viaLink) ok(await p.evaluate(() => !!JSON.parse(localStorage.getItem('kytheros:v1')).dash.token), 'new visitor now remembered by personal token');
  await p.screenshot({ path: `${OUT}/${label}-closed${sfx}.png` });
  await p.click('.dashmore > summary');
  ok(!(await p.locator('.dashinvite, input[aria-label*="Friend"]').count()), 'no friend-invite UI on the web (SMS only)');
  await p.screenshot({ path: `${OUT}/${label}${sfx}.png`, fullPage: true });
  await p.reload({ waitUntil: 'networkidle' });
  ok(await p.locator('.dashlate').isVisible(), 'result remembered after reload');
  ok(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
console.log('\n== enrolled number typed on plain /dash ==');
{ const { p, ctx, errs } = await page({}, { mock: LIVE ? mockFor() : null });
  await p.fill('#gin', '389'); await p.fill('#dash-tel', P3); await p.fill('#dash-nm', 'Imposter'); await p.click('#gobtn');
  await p.waitForSelector('#dash-who-err:not([hidden])', { timeout: 5000 });
  ok(/already enrolled.*personal/i.test(await p.textContent('#dash-who-err')) && !(await p.locator('.dashlate').count()), 'refused: "use your personal link", no result shown');
  await p.screenshot({ path: `${OUT}/plain-dash-use-link${sfx}.png` });
  ok(errs.filter(e => !/409/.test(e)).length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close(); }
await browser.close();
console.log(fails ? `\n${fails} FAIL` : '\nall ok'); process.exit(fails ? 1 : 0);
