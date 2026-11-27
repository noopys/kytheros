// Count/badge vs fixed Daily Dash sign check (Nov 25 scenes). /api mocked in the browser with FAKE answers.
// Usage: CASES='0:140,5:1500,1:7' OUT=dir node tests/n25-overlap.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const DAYN = 16, DATE = '2026-11-25';
const OUT = process.env.OUT || 'shots/n25'; fs.mkdirSync(OUT, { recursive: true });
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAYN - 1];
const CASES = (process.env.CASES || '0:90,0:1,0:1999,1:66,1:2,1:600,2:14,2:1,2:400,3:9,3:1,3:60,4:1850,4:1,4:2100,5:17,5:1,5:100').split(',').map((s) => s.split(':').map(Number));
const fakeA = (g, kind) => kind === 'x' ? Math.max(1, Math.floor(g * 0.6)) : kind === 'star' ? g : Math.max(2, Math.round(g * 1.6));
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const kinds = (process.env.KINDS || 'check,x,star').split(',');
let n = 0;
for (const [QI, g] of CASES) {
  const kind = kinds[n++ % kinds.length];
  const ctx = await browser.newContext({ viewport: { width: Number(process.env.W || 390), height: Number(process.env.H || 844) }, deviceScaleFactor: 2, isMobile: !process.env.DESKTOP, hasTouch: !process.env.DESKTOP, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAYN, date: DATE, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = i === QI ? fakeA(g, kind) : guess + 3; const over = guess > a;
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: 'https://example.com', fact: 'Test fact.' } }); }
    if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
    return r.fulfill({ json: { ok: true } }); });
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  for (let i = 0; i < QI; i++) { await p.waitForSelector('#gin'); await p.fill('#gin', '1'); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 15000 }); await p.waitForTimeout(400); await p.click('#next'); }
  await p.waitForSelector('#gin'); await p.fill('#gin', String(g)); await p.click('#gobtn');
  await p.waitForSelector('.kyi', { timeout: 5000 });
  await p.waitForFunction(() => { const e = document.querySelector('.kyi-badge'); return e && Number(e.style.opacity) > 0.9; }, null, { timeout: 6000, polling: 'raf' }).catch(() => {});
  await p.waitForTimeout(250);
  const geo = await p.evaluate(() => { const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
    const b = document.querySelector('.kyi-badge'); let br = null; if (b) { const r = b.parentElement.getBoundingClientRect(); const t = b.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px/); const x = r.left + Number(t?.[1] || 0), y = r.top + Number(t?.[2] || 0); br = [x, y, x + b.offsetWidth, y + b.offsetHeight].map(Math.round); }
    const sign = document.querySelector('.dashsign'); const num = document.querySelector('.kyi-count b'), unit = document.querySelector('.kyi-count span');
    // what's on top at the centre of each digit / the badge
    const topAt = (x, y) => { const e = document.elementFromPoint(x, y); return e?.closest('.dashsign') ? 'sign' : 'other'; };
    const nr = num.getBoundingClientRect(), ur = unit.getBoundingClientRect();
    return { sign: sign && !sign.hidden ? R(sign) : null, num: R(num), unit: R(unit), badge: br, text: num.textContent + ' ' + unit.textContent, vw: innerWidth,
      hits: [nr.left + 3, nr.left + nr.width / 2, ur.left + 2, ur.right - 2].map((x) => topAt(x, nr.top + nr.height / 2)) }; });
  const ov = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const label = `q${QI + 1}-${g}-${kind}`;
  console.log(`\n== ${label}: "${geo.text}" sign ${geo.sign} num ${geo.num} unit ${geo.unit} badge ${geo.badge}`);
  check(!ov(geo.sign, geo.num) && !ov(geo.sign, geo.unit), `${label}: count + unit clear of the sign`);
  check(!geo.badge || !ov(geo.sign, geo.badge), `${label}: badge clear of the sign`);
  check(!geo.badge || (geo.badge[0] >= 0 && geo.badge[2] <= geo.vw), `${label}: badge inside viewport`);
  check(geo.num[0] >= 0 && geo.unit[2] <= geo.vw, `${label}: count inside viewport`);
  check(errs.length === 0, `${label}: no console errors ${errs.join(' | ')}`);
  await p.screenshot({ path: `${OUT}/${label}.png`, clip: await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top), width: innerWidth, height: Math.min(innerHeight - Math.max(0, r.top), r.height + 10) }; }) });
  await ctx.close();
}
await browser.close(); console.log(fails ? `\n${fails} FAIL` : '\nall ok'); process.exit(fails ? 1 : 0);
