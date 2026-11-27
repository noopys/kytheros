// Live checks for Leave feedback + merged How to play. Does not submit (that's a one-off in deploy).
// Usage: BASE=https://kytheros.app node tests/feedback.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = (process.env.BASE || 'https://kytheros.app').replace(/\/$/, '');
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const SHOTS = process.env.SHOTS || '/workspace/kytheros-shots/feedback';
mkdirSync(SHOTS, { recursive: true });

let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'ok  ' : 'FAIL') + ' ' + msg); if (!ok) fails++; };

const about = await (await fetch(BASE + '/about')).text();
check(about.includes('HOW TO PLAY') && about.includes('Annapurna Games') && !about.includes('>About Kytheros'), '/about serves How to play');
check(about.includes('canonical') && about.includes(BASE + '/how-to-play'), '/about canonical is /how-to-play');
const how = await (await fetch(BASE + '/how-to-play')).text();
check(how.includes('HOW TO PLAY') && how.includes('Annapurna Games') && how.includes('Leave feedback'), '/how-to-play page');
const sm = await (await fetch(BASE + '/sitemap.xml')).text();
check(sm.includes('/how-to-play') && sm.includes('</loc><changefreq>'), 'sitemap lists /how-to-play and is well-formed');
check(!(await fetch(BASE + '/api/admin/feedback')).ok, 'admin feedback requires a key');
check((await fetch(BASE + '/api/feedback')).status === 405, 'GET /api/feedback is 405');
const hp = await fetch(BASE + '/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: 'bot', website: 'http://spam.test' }) });
check(hp.ok && (await hp.json()).ok === true, 'honeypot returns ok');
const empty = await fetch(BASE + '/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ message: '  ' }) });
check(empty.status === 400, 'empty message is 400');

const browser = await chromium.launch({ executablePath: CHROME, args: ['--font-render-hinting=none'] });
async function shot(name, viewport) {
  const ctx = await browser.newContext({ viewport, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.evaluate(() => { document.querySelector('#helpdlg')?.close?.(); });
  const foot = p.locator('nav.links');
  check(await foot.locator('#leavefb').count() === 1, `${name}: Leave feedback in footer`);
  check(await foot.locator('#howto').count() === 1, `${name}: How to play in footer`);
  check(await foot.locator('a[href="/about"]').count() === 0, `${name}: no separate About link`);
  await p.locator('#howto').click();
  check(await p.locator('#helpdlg').evaluate((d) => d.open), `${name}: How to play opens`);
  check(await p.locator('#helpdlg').innerText().then((t) => t.includes('Annapurna Games')), `${name}: help includes who makes it`);
  await p.screenshot({ path: `${SHOTS}/${name}-howto.png` });
  await p.locator('#helpdlg form button').click();
  await p.locator('#leavefb').click();
  check(await p.locator('#fbdlg').evaluate((d) => d.open), `${name}: feedback opens`);
  check(await p.locator('#fbmsg').isVisible(), `${name}: message field`);
  check(await p.locator('#fbemail').isVisible(), `${name}: optional email`);
  await p.screenshot({ path: `${SHOTS}/${name}-feedback.png` });
  await ctx.close();
}
await shot('mobile', { width: 390, height: 844 });
await shot('desktop', { width: 1280, height: 900 });
await browser.close();
console.log(fails ? `\n${fails} FAILED` : `\nALL PASSED; shots in ${SHOTS}`);
process.exit(fails ? 1 : 0);
